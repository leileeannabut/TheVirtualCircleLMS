// Shared by /api/email-practice and /api/email-inbound (Email Replies simulator).
export function deliveryConfigured(env) {
    return !!(env.POSTMARK_SERVER_TOKEN && env.EMAIL_FROM && env.EMAIL_INBOUND_ADDRESS && env.EMAIL_INBOUND_SECRET);
}

export async function ensureEmailTable(db) {
    await db.prepare(`CREATE TABLE IF NOT EXISTS email_practice (
        token TEXT PRIMARY KEY,
        email_id TEXT NOT NULL,
        to_addr TEXT NOT NULL,
        who_name TEXT,
        who_batch TEXT,
        program TEXT,
        sent_at TEXT NOT NULL,
        ip TEXT,
        reply_text TEXT,
        reply_from TEXT,
        replied_at TEXT
    )`).run();
}

// 📧 Marketing email (the Growth suite's nurture sequence, functions/_growth-jobs.js). Needs only POSTMARK_SERVER_TOKEN and
// EMAIL_FROM. It goes out on POSTMARK_MARKETING_STREAM (default 'broadcast': Postmark keeps marketing mail off the transactional
// 'outbound' stream; make a Broadcast stream in Postmark, or set the variable to the stream's ID). Each message carries a
// one-click List-Unsubscribe header (RFC 8058). → { ok, error }
export const marketingConfigured = (env) => !!(env.POSTMARK_SERVER_TOKEN && env.EMAIL_FROM);
export async function sendMarketingEmail(env, { to, subject, text, html, unsubscribeUrl, tag }) {
    if (!marketingConfigured(env)) return { ok: false, error: 'Email is not configured (POSTMARK_SERVER_TOKEN and EMAIL_FROM).' };
    try {
        const res = await fetch('https://api.postmarkapp.com/email', {
            method: 'POST',
            headers: { 'Accept': 'application/json', 'Content-Type': 'application/json', 'X-Postmark-Server-Token': env.POSTMARK_SERVER_TOKEN },
            body: JSON.stringify({
                From: env.EMAIL_FROM, To: to, Subject: subject, TextBody: text, HtmlBody: html || undefined,
                MessageStream: env.POSTMARK_MARKETING_STREAM || 'broadcast', Tag: tag || 'growth-nurture', TrackOpens: false,
                Headers: unsubscribeUrl ? [{ Name: 'List-Unsubscribe', Value: `<${unsubscribeUrl}>` }, { Name: 'List-Unsubscribe-Post', Value: 'List-Unsubscribe=One-Click' }] : undefined
            })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || (data.ErrorCode && data.ErrorCode !== 0)) return { ok: false, error: `Postmark ${res.status}: ${data.Message || 'refused'}`, refused: data.ErrorCode === 300 || data.ErrorCode === 406 };   // refused: this address only (invalid, bounced or unsubscribed at Postmark), not the set-up
        return { ok: true };
    } catch (e) { return { ok: false, error: 'Postmark could not be reached: ' + e.message }; }
}

// 📬 Many marketing emails at once (The Circle's Job Drop and Radar, functions/_community-mail.js): Postmark's batch endpoint,
// at most 500 messages a call. Each message: { to, subject, text, html, unsubscribeUrl }. → { ok, error, sent, refused: [index] }
// (a refused message is one Postmark will not send to: an address that bounced or unsubscribed there; the rest still go).
export const BATCH_MAX = 500;
export async function sendMarketingBatch(env, messages, tag) {
    if (!marketingConfigured(env)) return { ok: false, error: 'Email is not configured (POSTMARK_SERVER_TOKEN and EMAIL_FROM).', sent: 0, refused: [] };
    if (!messages.length) return { ok: true, sent: 0, refused: [] };
    if (messages.length > BATCH_MAX) return { ok: false, error: 'Too many messages for one batch.', sent: 0, refused: [] };
    try {
        const res = await fetch('https://api.postmarkapp.com/email/batch', {
            method: 'POST',
            headers: { 'Accept': 'application/json', 'Content-Type': 'application/json', 'X-Postmark-Server-Token': env.POSTMARK_SERVER_TOKEN },
            body: JSON.stringify(messages.map((m) => ({
                From: env.EMAIL_FROM, To: m.to, Subject: m.subject, TextBody: m.text, HtmlBody: m.html || undefined,
                MessageStream: env.POSTMARK_MARKETING_STREAM || 'broadcast', Tag: tag || 'circle', TrackOpens: false,
                Headers: m.unsubscribeUrl ? [{ Name: 'List-Unsubscribe', Value: `<${m.unsubscribeUrl}>` }, { Name: 'List-Unsubscribe-Post', Value: 'List-Unsubscribe=One-Click' }] : undefined
            })))
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !Array.isArray(data)) return { ok: false, error: `Postmark ${res.status}: ${(data && data.Message) || 'refused'}`, sent: 0, refused: [] };
        const refused = [];
        data.forEach((d, i) => { if (d && d.ErrorCode) refused.push(i); });
        // Some messages refused: those recipients are skipped and the rest go. Every message refused is a set-up problem (a wrong
        // stream, an unverified or mistyped sender), unless each was refused as 406: an address that bounced or unsubscribed at Postmark.
        const setup = data.find((d) => d && d.ErrorCode && d.ErrorCode !== 406);
        if (refused.length === messages.length && setup) return { ok: false, error: `Postmark refused every message: ${setup.Message || 'error ' + setup.ErrorCode}`, sent: 0, refused: [] };
        return { ok: true, sent: messages.length - refused.length, refused };
    } catch (e) { return { ok: false, error: 'Postmark could not be reached: ' + e.message, sent: 0, refused: [] }; }
}

// 🧾 One email to one person about something they just did (a payment received and a Suite unlocked, functions/api/paymongo.js).
// Needs only POSTMARK_SERVER_TOKEN and EMAIL_FROM; without them nothing is sent. It goes out on Postmark's transactional
// stream (POSTMARK_TRANSACTIONAL_STREAM, default 'outbound', the one every Postmark server starts with), with no
// unsubscribe header: it is a receipt, not marketing. html is optional (a plain-text body always goes too). → { ok, error }
// (Also the Master Account's "payment to check" email: functions/_payment-notify.js.)
export async function sendTransactionalEmail(env, { to, subject, text, html, tag }) {
    if (!(env.POSTMARK_SERVER_TOKEN && env.EMAIL_FROM)) return { ok: false, error: 'Email is not configured (POSTMARK_SERVER_TOKEN and EMAIL_FROM).' };
    try {
        const res = await fetch('https://api.postmarkapp.com/email', {
            method: 'POST',
            headers: { 'Accept': 'application/json', 'Content-Type': 'application/json', 'X-Postmark-Server-Token': env.POSTMARK_SERVER_TOKEN },
            body: JSON.stringify({ From: env.EMAIL_FROM, To: to, Subject: subject, TextBody: text, HtmlBody: html || undefined, MessageStream: env.POSTMARK_TRANSACTIONAL_STREAM || 'outbound', Tag: tag || 'portal', TrackOpens: false })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || (data.ErrorCode && data.ErrorCode !== 0)) return { ok: false, error: `Postmark ${res.status}: ${data.Message || 'refused'}` };
        return { ok: true };
    } catch (e) { return { ok: false, error: 'Postmark could not be reached: ' + e.message }; }
}
