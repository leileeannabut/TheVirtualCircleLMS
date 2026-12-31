// 📧 /api/payment-decision: the two buttons in the Master Account's "Payment to check" email (functions/_payment-notify.js).
// No sign-in: the signed link is the permission, and it is good for one payment, one action (approve or reject), 7 days,
// and only while that payment is still Submitted (so a used link is spent).
//
// GET  ?p&a&e&t → a small page with the payment's details and ONE button. Opening the link changes nothing (mail apps and
//                 scanners open links by themselves).
// POST ?p&a&e&t → does it, then shows what happened. Approve runs exactly what Finance → Verify runs (functions/api/payments.js
//                 decidePayment: unlock, ledger, referral, activity log), recorded as decided by 'MASTERLEI (email link)';
//                 reject runs what Reject runs.
// A changed, expired or wrong link, or a payment already decided, shows a clear message and changes nothing.
// Every request counts toward a per-connection limit (DECISION_LIMIT in 10 minutes).
import { connectionKey, originAllowed, buildFullName } from '../_utils.js';
import { ensureTables, decidePayment, flagOf } from './payments.js';
import { readDecisionLink, checkDecisionLink, DECISION_ACTIONS, EMAIL_DECIDER, money, manilaTime, isSessionItem } from '../_payment-notify.js';

export const DECISION_LIMIT = 30;           // requests per connection per 10 minutes
const BUCKET_SECONDS = 600;
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const page = (title, inner, status = 200) => new Response(`<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><meta name="robots" content="noindex"><title>${esc(title)}</title>
<style>body{margin:0;font-family:system-ui,-apple-system,Segoe UI,sans-serif;background:#f6f3ff;color:#0f1b4d;display:grid;place-items:center;min-height:100vh;padding:16px;box-sizing:border-box}
.card{background:#fff;border:1px solid #e4e2f0;border-radius:18px;padding:28px;max-width:480px;width:100%;box-sizing:border-box}h1{font-size:22px;margin:0 0 12px}p{line-height:1.5}
table{border-collapse:collapse;font-size:14px;margin:8px 0 18px;width:100%}td{padding:5px 0;vertical-align:top}td:first-child{color:#5b6178;padding-right:14px;white-space:nowrap}td:last-child{font-weight:700;word-break:break-word}
button{width:100%;border:0;border-radius:999px;padding:14px;font:800 16px system-ui,sans-serif;cursor:pointer;color:#fff}.ok{background:#127a52}.no{background:#b42318}
small{color:#5b6178}a{color:#2545d3;font-weight:700}</style></head>
<body><div class="card"><h1>${esc(title)}</h1>${inner}<p><small><a href="/core.html#finance">Open Finance</a></small></p></div></body></html>`,
    { status, headers: { 'Content-Type': 'text/html; charset=UTF-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', 'X-Frame-Options': 'DENY', 'Content-Security-Policy': "frame-ancestors 'none'", 'Referrer-Policy': 'no-referrer' } });
const msg = (title, text, status) => page(title, `<p>${esc(text)}</p>`, status);

async function tooMany(db, request) {
    try {
        await db.prepare(`CREATE TABLE IF NOT EXISTS payment_decision_hits (k TEXT NOT NULL, bucket INTEGER NOT NULL, hits INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (k, bucket))`).run();
        const k = connectionKey(request) || 'unknown', b = Math.floor(Date.now() / 1000 / BUCKET_SECONDS);
        await db.prepare(`INSERT INTO payment_decision_hits (k, bucket, hits) VALUES (?, ?, 1) ON CONFLICT(k, bucket) DO UPDATE SET hits = hits + 1`).bind(k, b).run();
        if (Math.random() < 0.05) await db.prepare(`DELETE FROM payment_decision_hits WHERE bucket < ?`).bind(b - 2).run();
        const row = await db.prepare(`SELECT hits FROM payment_decision_hits WHERE k = ? AND bucket = ?`).bind(k, b).first();
        return !!(row && row.hits > DECISION_LIMIT);
    } catch (e) { return false; }   // the counter failing never locks the Master Account out
}

// the link and its payment, checked. → { p, link } | { response }
async function load(request, env) {
    const db = env.TRAINING_DB;
    if (await tooMany(db, request)) return { response: msg('Too many tries', 'Please wait a few minutes and open the link again.', 429) };
    const link = readDecisionLink(request.url);
    const bad = () => ({ response: msg('This link is not valid', 'The link is incomplete or was changed. Use the button in the payment email exactly as it came, or verify the payment in Finance → Waiting to verify. Nothing was changed.', 400) });
    if (!link) return bad();
    await ensureTables(db);
    const p = await db.prepare(`SELECT * FROM payments WHERE id = ?`).bind(link.id).first();
    const state = await checkDecisionLink(env, link, p);
    if (state === 'bad') return bad();
    if (state === 'expired') return { response: msg('This link has expired', 'The buttons in a payment email work for 7 days. Verify or reject this payment in Finance → Waiting to verify. Nothing was changed.', 410) };
    if (p.status !== 'Submitted') {
        return { response: msg('This payment was already decided', `It is ${p.status}${p.decided_by ? ' (by ' + p.decided_by + (p.decided_at ? ', ' + manilaTime(p.decided_at) : '') + ')' : ''}. This link cannot change it. Nothing was changed.`, 409) };
    }
    return { p, link };
}

async function details(env, p) {
    let name = '';
    try { name = buildFullName(env.DB ? await env.DB.prepare(`SELECT first_name, mi, last_name, suffix FROM users WHERE username = ?`).bind(p.username).first() : null); } catch (e) { /* the name is a courtesy */ }
    const rows = [['Trainee', name || p.username], ['Username', p.username], [isSessionItem(p) ? 'For' : 'Suite', p.item_label || p.item], ['Amount', money(p.amount, p.currency) + ' (' + p.currency + ')'],
        ['Method', p.method], ...(p.intent_code ? [['Payment code', p.intent_code]] : []), ['Reference', p.reference], ...(p.sender_account ? [['Sent from', p.sender_account]] : []),
        ['Name on the payment', p.payer_name || '(not given)'], ['Submitted', manilaTime(p.submitted_at)]];
    // 🛡 the account's flag and the receipt screenshot (evidence only: the money must be in the Master Account's own history)
    let flag = null, receipt = '';
    try { flag = await flagOf(env.TRAINING_DB, p.username); } catch (e) { /* courtesy */ }
    try { const r = await env.TRAINING_DB.prepare(`SELECT data FROM payment_receipts WHERE payment_id = ?`).bind(p.id).first(); if (r && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(r.data)) receipt = r.data; } catch (e) { /* none */ }
    const warn = flag && flag.rejections ? `<p style="padding:10px 12px;border-radius:10px;background:#fde4e1;color:#b42318;font-weight:800">⚠ Flagged account: ${flag.rejections} earlier payment${flag.rejections === 1 ? ' was' : 's were'} rejected${flag.lastReason ? ' (last: ' + esc(flag.lastReason) + ')' : ''}.</p>` : '';
    const check = `<p style="font-size:13px;padding:10px 12px;border-radius:10px;background:#fff6cf">Check in <b>your own ${esc(p.method)} app's history</b>, never the screenshot alone: an incoming <b>${esc(money(p.amount, p.currency))}</b> (this exact amount)${p.intent_code ? ` with <b>${esc(p.intent_code)}</b> in the message` : ''}${p.sender_account ? ` from <b>${esc(p.sender_account)}</b>` : ''}.</p>`;
    const img = receipt ? `<p><small>Receipt screenshot they sent:</small><br><img src="${receipt}" alt="Receipt screenshot" style="max-width:100%;border:1px solid #e4e2f0;border-radius:12px;margin-top:6px"></p>` : '<p><small>No receipt screenshot.</small></p>';
    return { name: name || p.username, table: `${warn}<table>${rows.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}</table>${check}${img}` };
}

export async function onRequestGet({ request, env }) {
    try {
        const got = await load(request, env);
        if (got.response) return got.response;
        const { p, link } = got, d = await details(env, p), u = new URL(request.url);
        const approve = link.action === 'approve';
        return page(approve ? 'Payment received?' : 'Payment not received?', `<p>${approve
            ? `Check that this payment is in your ${esc(p.method)} account. Pressing the button ${isSessionItem(p) ? 'confirms' : 'unlocks'} <b>${esc(p.item_label || p.item)}</b> for ${esc(d.name)} at once.`
            : `Pressing the button marks this payment as not received. Nothing is unlocked, ${esc(d.name)} sees that it could not be confirmed, and the account is flagged (a second rejection stops it paying).`}</p>${d.table}
            <form method="POST" action="${esc(u.pathname + u.search)}"><button type="submit" class="${approve ? 'ok' : 'no'}">${approve ? (isSessionItem(p) ? 'Payment received: confirm the session' : 'Payment received: unlock') : 'Not received: reject'}</button></form>
            <p><small>Nothing has changed yet. This link works once and expires in 7 days.</small></p>`);
    } catch (e) { return msg('Please try again', 'Something went wrong on our side. Please open the link again in a minute. Nothing was changed.', 500); }
}

export async function onRequestPost({ request, env }) {
    try {
        if (!originAllowed(request)) return msg('This link is not valid', 'Open the link from the payment email. Nothing was changed.', 403);
        const got = await load(request, env);
        if (got.response) return got.response;
        const { p, link } = got, d = await details(env, p);
        const approve = link.action === 'approve';
        const out = await decidePayment(env, p, DECISION_ACTIONS[link.action], { by: EMAIL_DECIDER, actor: EMAIL_DECIDER.split(' ')[0], via: 'email link',
            note: approve ? null : 'Not received (marked from the payment email)' });
        if (!out.ok) return msg('This payment was already decided', out.error + ' Nothing was changed.', 409);
        if (approve && out.warning) return page('Payment recorded, still locked', `<p>The payment is recorded as Verified. ${esc(out.warning)}</p>${d.table}`);
        return approve
            ? page(isSessionItem(p) ? 'Confirmed' : 'Unlocked', `<p><b>${esc(p.item_label || p.item)}</b> is now ${isSessionItem(p) ? 'confirmed' : 'unlocked'} for ${esc(d.name)}. The payment is recorded as Verified in Finance.</p>${d.table}`)
            : page('Rejected', `<p>The payment is marked as not received. Nothing was unlocked. ${esc(d.name)} will see that it could not be confirmed.</p>${d.table}`);
    } catch (e) { return msg('Please try again', 'Something went wrong on our side. Please open the link again in a minute.', 500); }
}
