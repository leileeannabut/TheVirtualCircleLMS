// 🆕 "New registration": one short email to the owner when someone signs up (functions/api/register.js). Not a routed endpoint.
//
// Goes to SIGNUP_NOTIFY_EMAIL, or else where the payment emails go (PAYMENTS_NOTIFY_EMAIL, default thevirtualcirclevabootcamp@gmail.com).
// It never holds up or breaks a sign-up, and stays out of the way of the emails that matter more on a free Gmail account
// (about 100 a day): it keeps GMAIL_RESERVE free for payment emails, and stops after SIGNUP_ALERTS_PER_DAY. Each one is in the
// email log (Financials → 🛡 Monitor) as "new-registration".
import { sendMarketingEmail, marketingConfigured, ensureEmailLog } from './_email.js';
import { notifyAddress, manilaTime } from './_payment-notify.js';

export const SIGNUP_ALERTS_PER_DAY = 30;
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const signupAddress = (env) => {
    const a = String((env && env.SIGNUP_NOTIFY_EMAIL) || '').trim();
    return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(a) ? a : notifyAddress(env);
};

export async function notifyOwnerOfSignup(env, origin, { name, username, email, letIn }) {
    try {
        if (!marketingConfigured(env)) return { ok: false, error: 'not set up' };
        const db = env.TRAINING_DB;
        await ensureEmailLog(db);
        const row = await db.prepare(`SELECT COUNT(*) AS n FROM email_log WHERE kind = 'new-registration' AND ok = 1 AND sent_at > datetime('now', '-1 day')`).first();
        if (row && Number(row.n) >= SIGNUP_ALERTS_PER_DAY) return { ok: false, capped: true };
        const state = letIn ? 'They are in: no approval needed.' : 'This sign-up is on hold. Check it in Log-in Approvals.';
        const url = origin + (letIn ? '/core.html#users' : '/core.html#registrations');
        const lines = [['Name', name], ['Username', username], ['Email', email], ['When', manilaTime()]];
        return await sendMarketingEmail(env, {
            to: signupAddress(env),
            subject: `${letIn ? '🆕 New registration' : '⏳ Registration on hold'}: ${name}`,
            text: lines.map(([k, v]) => `${k}: ${v}`).join('\n') + `\n\n${state}\n${url}`,
            html: `<div style="font-family:Arial,sans-serif;font-size:15px;color:#0f1b4d;line-height:1.6">${lines.map(([k, v]) => `<div><b>${k}:</b> ${esc(v)}</div>`).join('')}<p>${state}</p><p><a href="${esc(url)}" style="background:#f5b915;color:#0f1b4d;font-weight:bold;padding:10px 18px;border-radius:999px;text-decoration:none">Open the admin page</a></p></div>`,
            tag: 'new-registration', log: { kind: 'new-registration', username }
        });
    } catch (e) { return { ok: false, error: e.message }; }   // the sign-up itself is already saved
}
