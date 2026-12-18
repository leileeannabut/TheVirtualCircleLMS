// 📧 "A payment to check": the Master Account's email when a trainee submits a payment by typed reference (GCash, GoTyme,
// bank transfer, Wise, PayPal: functions/api/payments.js SUBMIT). Not a routed endpoint.
//
// It goes to PAYMENTS_NOTIFY_EMAIL (default thevirtualcirclevabootcamp@gmail.com) through Postmark's transactional stream
// (functions/_email.js), and needs POSTMARK_SERVER_TOKEN and EMAIL_FROM. Without them nothing is sent and nothing breaks:
// the payment still waits in Financials → "Waiting to verify", as always.
//
// The email carries two buttons, "Payment received: unlock" and "Not received: reject". Each is a signed link to
// /api/payment-decision (functions/api/payment-decision.js):
//   • signed with HMAC-SHA256 under a key derived from SESSION_SECRET for this one purpose (so it can never pass as a
//     session or any other signed thing), over the payment id, the action, the expiry and the payment's reference;
//   • good for 7 days, and only while the payment is still Submitted (so it works once: after a decision it is spent);
//   • opening it never acts by itself (mail scanners open links): the page shows the payment and one button that POSTs.
import { b64url, MASTER_USERNAME } from './_utils.js';
import { sendTransactionalEmail } from './_email.js';

export const DEFAULT_NOTIFY_EMAIL = 'thevirtualcirclevabootcamp@gmail.com';
export const DECISION_TTL_SECONDS = 7 * 24 * 60 * 60;
export const DECISION_ACTIONS = { approve: 'VERIFY', reject: 'REJECT' };
// what the ledger and the activity log record for a decision made from the email
export const EMAIL_DECIDER = MASTER_USERNAME + ' (email link)';
const PURPOSE = 'tvc/payment-decision/v1';

export const notifyAddress = (env) => {
    const a = String((env && env.PAYMENTS_NOTIFY_EMAIL) || '').trim();
    return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(a) ? a : DEFAULT_NOTIFY_EMAIL;
};
export const money = (minor, cur) => (cur === 'USD' ? '$' : '₱') + (Number(minor || 0) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
// a stored UTC time ('2026-12-18 08:53:16') as Manila time, e.g. "Dec 18, 2026, 4:53 PM (Manila time)"
export function manilaTime(stored) {
    const d = stored ? new Date(String(stored).replace(' ', 'T') + (/[zZ]|[+-]\d\d:?\d\d$/.test(String(stored)) ? '' : 'Z')) : new Date();
    const t = isNaN(d) ? new Date() : d;
    try { return t.toLocaleString('en-US', { timeZone: 'Asia/Manila', year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) + ' (Manila time)'; }
    catch (e) { return t.toISOString().replace('T', ' ').slice(0, 16) + ' UTC'; }
}
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ------------------------------------------------------------------ signed links */
async function purposeKey(env) {
    const secret = String((env && env.SESSION_SECRET) || '');
    if (!secret) return null;
    const enc = new TextEncoder();
    const root = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const derived = await crypto.subtle.sign('HMAC', root, enc.encode(PURPOSE));
    return crypto.subtle.importKey('raw', derived, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
}
async function sign(env, id, action, exp, reference) {
    const key = await purposeKey(env);
    if (!key) return '';
    return b64url(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode([Number(id), action, Number(exp), String(reference || '')].join('|'))));
}
// the link for one decision on one payment (now: seconds, for the checks)
export async function decisionUrl(env, origin, payment, action, now = Math.floor(Date.now() / 1000)) {
    if (!DECISION_ACTIONS[action]) throw new Error('unknown action');
    const exp = now + DECISION_TTL_SECONDS;
    const t = await sign(env, payment.id, action, exp, payment.reference);
    if (!t) return '';
    return `${origin}/api/payment-decision?p=${Number(payment.id)}&a=${action}&e=${exp}&t=${t}`;
}
// The link's fields, read from its address. → { id, action, exp, token } (or null when something is missing)
export function readDecisionLink(url) {
    const q = new URL(url).searchParams;
    const id = /^\d{1,12}$/.test(q.get('p') || '') ? Number(q.get('p')) : 0;
    const action = q.get('a') || '', exp = /^\d{1,12}$/.test(q.get('e') || '') ? Number(q.get('e')) : 0, token = q.get('t') || '';
    if (!id || !DECISION_ACTIONS[action] || !exp || !token) return null;
    return { id, action, exp, token };
}
// Is this link genuine for this payment, and not expired? → 'ok' | 'bad' | 'expired'
export async function checkDecisionLink(env, link, payment, now = Math.floor(Date.now() / 1000)) {
    if (!link || !payment) return 'bad';
    const want = await sign(env, payment.id, link.action, link.exp, payment.reference);
    if (!want || want.length !== link.token.length) return 'bad';
    let d = 0; for (let i = 0; i < want.length; i++) d |= want.charCodeAt(i) ^ link.token.charCodeAt(i);
    if (d !== 0) return 'bad';
    if (link.exp > now + DECISION_TTL_SECONDS + 60) return 'bad';   // (never longer than a link is given for)
    return link.exp < now ? 'expired' : 'ok';
}

/* ------------------------------------------------------------------ the email */
// p: the payment row; who: { username, fullName }. Never throws, never in the way of the submission. → { ok, error, skipped }
export async function notifyOwnerOfPayment(env, origin, p, who) {
    try {
        if (!(env && env.POSTMARK_SERVER_TOKEN && env.EMAIL_FROM)) return { ok: false, skipped: true, error: 'Email is not configured.' };
        const [approve, reject] = await Promise.all([decisionUrl(env, origin, p, 'approve'), decisionUrl(env, origin, p, 'reject')]);
        const name = String((who && who.fullName) || '').trim() || p.username;
        const amount = money(p.amount, p.currency) + ' (' + p.currency + ')';
        const rows = [['Trainee', name], ['Username', p.username], ['Suite', p.item_label || p.item], ['Amount', amount], ['Method', p.method],
            ['Reference', p.reference], ['Name on the payment', p.payer_name || '(not given)'], ['Submitted', manilaTime(p.submitted_at)]];
        const subject = `Payment to check: ${money(p.amount, p.currency)} by ${p.method} from ${name}`;
        const fin = origin ? origin + '/core.html' : '';
        const text = [`${name} says they paid for ${p.item_label || p.item}. Check your ${p.method} account for this payment, then choose below.`, '',
            ...rows.map(([k, v]) => `${k}: ${v}`), '',
            ...(approve ? ['Payment received: unlock', approve, '', 'Not received: reject', reject, '',
                'Each button opens a page that shows the payment first. Nothing changes until you press the button on that page. The links work once and expire in 7 days.']
                : ['Open Financials to verify or reject it.']),
            'You can also do this in Financials → Waiting to verify.', '', 'The Virtual Circle VA Bootcamp'].join('\n');
        const btn = (href, label, bg, fg) => `<a href="${esc(href)}" style="display:inline-block;margin:0 8px 8px 0;padding:12px 18px;border-radius:999px;background:${bg};color:${fg};font-weight:800;text-decoration:none">${esc(label)}</a>`;
        const html = `<div style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;color:#0f1b4d;max-width:560px">
<p style="font-size:16px">${esc(name)} says they paid for <b>${esc(p.item_label || p.item)}</b>. Check your ${esc(p.method)} account for this payment, then choose below.</p>
<table style="border-collapse:collapse;font-size:14px;margin:12px 0">${rows.map(([k, v]) => `<tr><td style="padding:4px 14px 4px 0;color:#5b6178">${esc(k)}</td><td style="padding:4px 0;font-weight:700">${esc(v)}</td></tr>`).join('')}</table>
${approve ? `<p>${btn(approve, 'Payment received: unlock', '#127a52', '#fff')}${btn(reject, 'Not received: reject', '#b42318', '#fff')}</p>
<p style="font-size:12px;color:#5b6178">Each button opens a page that shows the payment first. Nothing changes until you press the button on that page. The links work once and expire in 7 days.</p>` : '<p>Open Financials to verify or reject it.</p>'}
<p style="font-size:12px;color:#5b6178">You can also do this in Financials → Waiting to verify${fin ? ` (<a href="${esc(fin)}">open the admin page</a>)` : ''}.</p></div>`;
        return await sendTransactionalEmail(env, { to: notifyAddress(env), subject, text, html, tag: 'payment-to-check' });
    } catch (e) { return { ok: false, error: e.message }; }
}
