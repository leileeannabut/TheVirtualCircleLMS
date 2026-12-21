// 🛡 /api/payment-monitor: Financials → 🛡 Monitor, the Master Account's snapshot of everything that could be a fake payment,
// whether every automated email went out, and who holds access that no confirmed payment is behind (to remove it).
// Master Account only. Read-only: the changes it leads to go through the endpoints that own them (Verify / Reject and
// CLEAR_FLAG / CLEAR_STALE on /api/payments; Program Access → Deny on /api/topics; the Full Suite on /api/unlocks).
//
// GET ?days=30 (1–365) → {
//   attempts:  every checkout attempt in the window (payment_intents: code, exact amount, status Open / Used / Expired, emailed?)
//   payments:  every payment in the window, with its code, sender, receipt and how long it waited
//   flags:     accounts with rejected payments (blocked at BLOCK_AFTER)
//   receipts:  the same receipt image sent on more than one payment
//   senders:   one sending account (GCash number, Wise name…) used by more than one subscriber
//   emails:    every automated email (email_log) in the window: kind, to, sent or not and why
//   emailStats:{ <kind>: { sent, failed } }
//   access:    every open Suite / Full Suite access, with what is behind it (a payment, a free promo, or nothing: granted by
//              hand), the unlock email's fate, and when they were last seen
//   names:     { username: full name }, mailOn: is email set up
// }
import { json, requireSession, isMaster, buildFullName } from '../_utils.js';
import { ensureTables, BLOCK_AFTER, INTENT_HOURS } from './payments.js';
import { ensureEmailLog, mailProvider } from '../_email.js';

const noCache = { 'Cache-Control': 'no-store' };

export async function onRequestGet({ request, env }) {
    const auth = await requireSession(request, env);
    if (!auth.ok) return auth.response;
    if (!isMaster(auth.session)) return json({ success: false, error: 'The payment monitor is for the Master Account only.' }, 403, noCache);
    const db = env.TRAINING_DB;
    const days = Math.min(365, Math.max(1, parseInt(new URL(request.url).searchParams.get('days'), 10) || 30));
    const since = `-${days} days`;
    try {
        await ensureTables(db);
        await ensureEmailLog(db);
        await db.prepare(`UPDATE payment_intents SET status = 'Expired' WHERE status = 'Open' AND expires_at <= datetime('now')`).run();
        const all = async (q, ...a) => ((await db.prepare(q).bind(...a).all()).results || []);
        const [attempts, payments, flags, receipts, senders, emails, emailStats, topicAccess, suiteAccess, paidRows, unlockMail] = await Promise.all([
            all(`SELECT code, username, item, method, currency, base, amount, status, payment_id, created_at, expires_at, notified_at FROM payment_intents WHERE created_at > datetime('now', ?) ORDER BY created_at DESC LIMIT 2000`, since),
            all(`SELECT id, username, item, item_label, currency, amount, method, reference, payer_name, sender_account, intent_code, receipt_sha IS NOT NULL AS has_receipt, status, note, submitted_at, decided_at, decided_by, promo,
                    CAST((julianday(COALESCE(decided_at, datetime('now'))) - julianday(submitted_at)) * 24 AS REAL) AS hours_waited
                 FROM payments WHERE submitted_at > datetime('now', ?) OR status = 'Submitted' ORDER BY id DESC LIMIT 2000`, since),
            all(`SELECT username, rejections, blocked, last_reason, updated_at, cleared_by FROM payment_flags WHERE rejections > 0 OR blocked = 1 ORDER BY blocked DESC, rejections DESC`),
            all(`SELECT r.sha, COUNT(*) AS n, GROUP_CONCAT(p.id) AS ids, GROUP_CONCAT(DISTINCT p.username) AS users FROM payment_receipts r JOIN payments p ON p.id = r.payment_id GROUP BY r.sha HAVING COUNT(*) > 1`),
            all(`SELECT sender_account AS sender, method, COUNT(DISTINCT username) AS n, GROUP_CONCAT(DISTINCT username) AS users FROM payments WHERE sender_account IS NOT NULL AND sender_account != '' GROUP BY sender_account, method HAVING COUNT(DISTINCT username) > 1`),
            all(`SELECT id, kind, to_addr, subject, username, ref, ok, error, provider, sent_at FROM email_log WHERE sent_at > datetime('now', ?) ORDER BY id DESC LIMIT 1000`, since),
            all(`SELECT kind, SUM(ok) AS sent, SUM(1 - ok) AS failed FROM email_log WHERE sent_at > datetime('now', ?) GROUP BY kind`, since),
            all(`SELECT trainee_username AS username, 'topic:' || topic_key AS item, status, decided_at, decided_by FROM trainee_topic_access WHERE status IN ('Approved', 'Passed')`),
            all(`SELECT trainee_username AS username, 'suite' AS item, status, decided_at, decided_by FROM suite_access WHERE status = 'Approved'`),
            all(`SELECT username, item, MAX(amount) AS amount, MAX(id) AS id, GROUP_CONCAT(DISTINCT method) AS methods FROM payments WHERE status = 'Verified' GROUP BY username, item`),
            all(`SELECT username, MAX(ok) AS ok, MAX(sent_at) AS at, MAX(error) AS error FROM email_log WHERE kind = 'payment-unlock' AND username IS NOT NULL GROUP BY username`)
        ]);
        // who is who, and when they were last seen (users and heartbeats are in DB)
        const names = {}, seen = {}, emailOf = {};
        try {
            for (const u of ((await env.DB.prepare(`SELECT * FROM users`).all()).results || [])) { names[u.username] = buildFullName(u) || u.username; emailOf[u.username] = u.email || ''; }
            for (const h of ((await env.DB.prepare(`SELECT username, last_seen FROM heartbeats`).all()).results || [])) seen[h.username] = h.last_seen;
        } catch (e) { /* names are a courtesy */ }
        const paid = {}; for (const r of paidRows) paid[r.username + '|' + r.item] = r;
        const mailed = {}; for (const m of unlockMail) mailed[m.username] = m;
        const access = [...suiteAccess, ...topicAccess].map((a) => {
            const own = paid[a.username + '|' + a.item], full = a.item !== 'suite' && paid[a.username + '|suite'];
            const by = own || full || null;
            const source = by ? (Number(by.amount) > 0 ? 'paid' : 'free') : 'granted';
            return { ...a, source, paymentId: by ? by.id : null, methods: by ? by.methods : '', viaFullSuite: !own && !!full,
                lastSeen: seen[a.username] || null, hasEmail: !!emailOf[a.username], unlockEmail: mailed[a.username] ? { ok: !!mailed[a.username].ok, at: mailed[a.username].at, error: mailed[a.username].error } : null };
        });
        return json({ success: true, days, blockAfter: BLOCK_AFTER, intentHours: INTENT_HOURS, mailOn: !!mailProvider(env), attempts, payments, flags, receipts, senders, emails,
            emailStats: Object.fromEntries(emailStats.map((s) => [s.kind, { sent: Number(s.sent) || 0, failed: Number(s.failed) || 0 }])), access, names }, 200, noCache);
    } catch (e) { return json({ success: false, error: e.message }, 500, noCache); }
}
