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
// 📮 Two ways to send, both through the functions below:
//   • the LMS Gmail, free and with no domain of its own: a Google Apps Script web app (google/send-mail.gs) that sends from the
//     Google account it runs as. GMAIL_SCRIPT_URL (the web app's /exec address) and GMAIL_SCRIPT_SECRET (the password set in the
//     script's properties). A free Gmail account sends about 100 emails a day: GMAIL_RESERVE of them are kept for the emails
//     about payments, and a send past the limit comes back as { quota: true } (nothing went out: it is tried again tomorrow).
//     Optional: EMAIL_FROM_NAME (the name shown, default "The Virtual Circle"), EMAIL_REPLY_TO.
//   • Postmark: POSTMARK_SERVER_TOKEN and EMAIL_FROM (an address on a verified domain). Used whenever it is set.
export const mailProvider = (env) => (env && env.POSTMARK_SERVER_TOKEN && env.EMAIL_FROM) ? 'postmark'
    : (env && env.GMAIL_SCRIPT_URL && env.GMAIL_SCRIPT_SECRET) ? 'gmail' : null;
export const NOT_SET_UP = 'Email is not set up yet (in Cloudflare: GMAIL_SCRIPT_URL and GMAIL_SCRIPT_SECRET for the Gmail script, or POSTMARK_SERVER_TOKEN and EMAIL_FROM for Postmark)';
export const GMAIL_BATCH = 10;      // emails a request to the script (each takes about a second; a run must not wait long)
export const GMAIL_RESERVE = 15;    // of the day's Gmail allowance, kept for payment emails (marketing stops this many short)
export const GMAIL_LIMIT_NOTE = "Gmail's daily sending limit is reached; the rest go out tomorrow.";
// → { ok, error, quota, results: [{ ok } | { refused, error } | { unsent, error? }] } (unsent: not tried, because the day's allowance
//   ran out, or, with error, because something went wrong there; everything after the first unsent is unsent too)
// The address as Google serves it to everyone: spaces and quotes that came along with a paste are dropped, and so is the "/u/1/" a
// browser adds when several Google accounts are signed in (that form asks for a sign-in).
export const gmailScriptUrl = (env) => String((env && env.GMAIL_SCRIPT_URL) || '').trim().replace(/^["'<]+|["'>]+$/g, '').replace(/^(https:\/\/script\.google\.com\/macros)\/u\/\d+\//, '$1/');
// Google answers a wrong set-up with a web page and a 200: what that page means, and what to do about it. Never shows the address.
export function gmailPageMeans(url, finalUrl, page) {
    const said = String(page || '').replace(/<(script|style|head)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&#39;|&rsquo;/g, "'").replace(/&nbsp;/g, ' ').replace(/https?:\/\/\S+/g, '').replace(/\s+/g, ' ').trim();
    const redeploy = 'Deploy > Manage deployments > pencil > Version: New version > Deploy';
    if (/^https:\/\/script\.google\.com\/.*\/(edit|projects)\b|\/home\//.test(url)) return 'GMAIL_SCRIPT_URL is the address of the script editor. It must be the Web app URL that ends in /exec (Deploy > Manage deployments).';
    if (/\/dev\/?(\?|$)/.test(url)) return 'GMAIL_SCRIPT_URL ends in /dev, the test address only you can open. Use the Web app URL that ends in /exec (Deploy > Manage deployments).';
    if (/script\.google\.com/.test(url) && !/\/exec\/?(\?|$)/.test(url)) return 'GMAIL_SCRIPT_URL is not a Web app address. It must be the one that ends in /exec (Deploy > Manage deployments).';
    if (/function not found:? ?doPost/i.test(said)) return `the deployed script has no doPost. Paste the whole of google/send-mail.gs, save, then ${redeploy}.`;
    if (/accounts\.google\.com|ServiceLogin/i.test(finalUrl + ' ' + String(page || '').slice(0, 4000)) || /^sign in\b|need (permission|access)|access denied/i.test(said)) return `Google asks for a sign-in. Set "Who has access" to Anyone (not "Anyone with Google account") and "Execute as" to Me: ${redeploy}.`;
    if (/authoriz|permission|権限|MailApp/i.test(said)) return `the script is not allowed to send email yet. Open the script's /exec address in a browser and press Allow (or Run checkSetUp in the editor), tick every box, then ${redeploy}.`;
    if (/unable to open the file|does not exist|not found/i.test(said)) return 'Google finds no script at GMAIL_SCRIPT_URL (deleted, archived or a character is missing). Copy the Web app URL again (Deploy > Manage deployments).';
    return `Google showed a page instead of the script's answer${said ? `: "${said.slice(0, 160)}"` : ''}. Check that it is deployed as a Web app that "Anyone" can open, and that GMAIL_SCRIPT_URL is its /exec address.`;
}
async function viaGmail(env, messages, reserve) {
    try {
        const url = gmailScriptUrl(env);
        const res = await fetch(url, {
            method: 'POST', redirect: 'follow', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({ secret: env.GMAIL_SCRIPT_SECRET, reserve, name: env.EMAIL_FROM_NAME || 'The Virtual Circle', replyTo: env.EMAIL_REPLY_TO || '',
                messages: messages.map((m) => ({ to: m.to, subject: m.subject, text: m.text, html: m.html || '' })) })
        });
        const body = await res.text().catch(() => '');
        let data = null; try { data = JSON.parse(body); } catch { /* a web page */ }
        if (!data || typeof data !== 'object') return { ok: false, error: `The Gmail script answered ${res.status}, but ${gmailPageMeans(url, res.url || '', body)}` };
        if (!res.ok) return { ok: false, error: `The Gmail script answered ${res.status}` };
        if (data.error) return { ok: false, error: 'The Gmail script: ' + data.error, quota: !!data.quota };
        if (!Array.isArray(data.results)) return { ok: false, error: 'The Gmail script answered, but not to an email: GMAIL_SCRIPT_URL is another script or an old version of this one. Paste google/send-mail.gs again, save, then Deploy > Manage deployments > pencil > Version: New version > Deploy.' };
        return { ok: true, results: data.results };
    } catch (e) { return { ok: false, error: 'The Gmail script could not be reached: ' + e.message }; }
}
async function oneViaGmail(env, msg, reserve) {
    const r = await viaGmail(env, [msg], reserve);
    if (!r.ok) return r.quota ? { ok: false, quota: true, error: GMAIL_LIMIT_NOTE } : r;
    const x = r.results[0] || { unsent: true };
    if (x.ok) return { ok: true };
    if (x.unsent) return x.error ? { ok: false, error: 'Gmail: ' + x.error } : { ok: false, quota: true, error: GMAIL_LIMIT_NOTE };
    return { ok: false, error: 'Gmail: ' + (x.error || 'refused'), refused: !!x.refused };
}

export const marketingConfigured = (env) => !!mailProvider(env);
// 📬 log: { kind, username, ref } records this one email in email_log (Financials → 🛡 Monitor), as every transactional email is:
// the sign-up follow-up and the learner emails pass it, so the Master Account sees each one sent or not, and why.
export async function sendMarketingEmail(env, m) {
    const out = await sendMarketingEmailRaw(env, m);
    if (m && m.log) await logEmail(env, m, out);
    return out;
}
async function sendMarketingEmailRaw(env, { to, subject, text, html, unsubscribeUrl, tag }) {
    if (!marketingConfigured(env)) return { ok: false, error: NOT_SET_UP + '.' };
    if (mailProvider(env) === 'gmail') return oneViaGmail(env, { to, subject, text, html }, GMAIL_RESERVE);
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
    if (!marketingConfigured(env)) return { ok: false, error: NOT_SET_UP + '.', sent: 0, refused: [] };
    if (!messages.length) return { ok: true, sent: 0, refused: [] };
    // (Gmail: the first GMAIL_BATCH only, in order; `unsent` is how many at the END did not go, this call or the day's limit,
    //  and the caller keeps them for its next call. None sent at all because of the limit: { ok: false, quota: true }.)
    if (mailProvider(env) === 'gmail') {
        const part = messages.slice(0, GMAIL_BATCH);
        const r = await viaGmail(env, part, GMAIL_RESERVE);
        if (!r.ok) return { ok: false, error: r.quota ? GMAIL_LIMIT_NOTE : r.error, quota: !!r.quota, sent: 0, refused: [] };
        let done = part.length;
        for (let i = 0; i < part.length; i++) { const x = r.results[i]; if (!x || x.unsent) { done = i; break; } }
        if (!done) { const x = r.results[0]; return x && x.error ? { ok: false, error: 'Gmail: ' + x.error, sent: 0, refused: [] } : { ok: false, quota: true, error: GMAIL_LIMIT_NOTE, sent: 0, refused: [] }; }
        const refused = [];
        for (let i = 0; i < done; i++) if (!r.results[i].ok) refused.push(i);   // (only { refused } come before the first unsent)
        return { ok: true, sent: done - refused.length, refused, unsent: messages.length - done };
    }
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
// 📬 Every transactional email is recorded in email_log (TRAINING_DB): what it was, to whom, and whether it went out, so the
// Master Account can see in Financials → 🛡 Monitor that the automated emails really were sent (or why not). log: { kind,
// username, ref } (optional; the tag is the kind). Recording never gets in the way of sending.
export async function ensureEmailLog(db) {
    await db.prepare(`CREATE TABLE IF NOT EXISTS email_log (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT, to_addr TEXT, subject TEXT, username TEXT, ref TEXT, ok INTEGER NOT NULL, error TEXT, provider TEXT, sent_at TEXT DEFAULT (datetime('now')))`).run();
}
async function logEmail(env, m, out) {
    try {
        const db = env && env.TRAINING_DB;
        if (!db) return;
        await ensureEmailLog(db);
        const l = m.log || {};
        await db.prepare(`INSERT INTO email_log (kind, to_addr, subject, username, ref, ok, error, provider) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
            .bind(String(l.kind || m.tag || 'portal').slice(0, 40), String(m.to || '').slice(0, 200), String(m.subject || '').slice(0, 200), l.username || null, l.ref ? String(l.ref).slice(0, 80) : null,
                out && out.ok ? 1 : 0, out && !out.ok ? String(out.error || 'not sent').slice(0, 300) : null, mailProvider(env) || 'none').run();
        if (Math.random() < 0.02) await db.prepare(`DELETE FROM email_log WHERE sent_at < datetime('now', '-180 days')`).run();
    } catch (e) { /* the log is a courtesy */ }
}
export async function sendTransactionalEmail(env, m) {
    const out = await sendTransactionalEmailRaw(env, m);
    await logEmail(env, m, out);
    return out;
}
async function sendTransactionalEmailRaw(env, { to, subject, text, html, tag }) {
    if (!mailProvider(env)) return { ok: false, error: NOT_SET_UP + '.' };
    if (mailProvider(env) === 'gmail') return oneViaGmail(env, { to, subject, text, html }, 0);   // (no reserve: these use it)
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
