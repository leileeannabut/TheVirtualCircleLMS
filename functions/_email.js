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
        if (!res.ok || (data.ErrorCode && data.ErrorCode !== 0)) return { ok: false, error: `Postmark ${res.status}: ${data.Message || 'refused'}` };
        return { ok: true };
    } catch (e) { return { ok: false, error: 'Postmark could not be reached: ' + e.message }; }
}
