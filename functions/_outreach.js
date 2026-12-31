// 📨 Law firm outreach: short, honest emails to law firms that may be hiring a VA, about /law-firms.html. They go out by themselves
// (the Growth job "outreach") to the firms the Master Account adds on the Growth page. Not a routed endpoint: functions/api/outreach.js.
//
// The rules, all of them checked here at the moment of sending:
//   • its own mailbox: OUTREACH_SCRIPT_URL and OUTREACH_SCRIPT_SECRET (google/outreach-mail.gs in a separate Gmail). Never the LMS
//     mailbox: if both names hold the same address nothing is sent, so trainee emails keep their good name.
//   • nothing goes out until the sender's name and a real postal address are saved (US CAN-SPAM; both are in every email).
//   • two emails a firm, ever: the second 5 days after the first, and only when the mailbox was asked and says there was no reply.
//     Any reply, a bounced address, the unsubscribe link or a request on the law firm page stops that address for good (outreach_stop
//     outlives the row, so a firm that is deleted and pasted again is still not written to).
//   • weekdays, 9 am to 4 pm New York time, a few a run, `perDay` a day.
//   • a row is marked before the send. A send that got no clear answer is not tried again (one email too few beats the same one twice).
import { sendMarketingEmail } from './_email.js';
import { unsubToken, esc, clip, ensureGrowthTables } from './_growth.js';

export const PER_RUN = 2, DAY_MAX = 20, DAY_DEFAULT = 10, GAP_DAYS = 5, CHECK_MAX = 40, LIST_MAX = 500, MAX_FAILS = 3;
export const STATUS = { active: 'Waiting', done: 'Both emails sent', replied: 'They replied', bounced: 'Address does not work', unsubscribed: 'Asked to stop', stopped: 'Stopped by you', unsure: 'Not confirmed' };

export const OUTREACH_TABLES = [
    `CREATE TABLE IF NOT EXISTS outreach_firms (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL UNIQUE, firm TEXT NOT NULL, name TEXT, area TEXT, role TEXT, status TEXT NOT NULL DEFAULT 'active', step INTEGER NOT NULL DEFAULT 0, next_at TEXT, sent1_at TEXT, sent2_at TEXT, fails INTEGER NOT NULL DEFAULT 0, note TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')))`,
    `CREATE INDEX IF NOT EXISTS outreach_firms_due ON outreach_firms (status, next_at)`,
    `CREATE TABLE IF NOT EXISTS outreach_stop (email TEXT PRIMARY KEY, why TEXT, at TEXT NOT NULL DEFAULT (datetime('now')))`,
    `CREATE TABLE IF NOT EXISTS outreach_settings (key TEXT PRIMARY KEY, value TEXT)`
];
export async function ensureOutreach(db) { for (const q of OUTREACH_TABLES) await db.prepare(q).run(); }

const line = (v, n) => clip(v, n * 2).replace(/\s+/g, ' ').slice(0, n);
const EMAIL = /^[^\s@,;<>"']+@[^\s@,;<>"']+\.[a-z]{2,}$/;
export const cleanEmail = (v) => { const e = String(v || '').trim().toLowerCase(); return e.length <= 200 && EMAIL.test(e) ? e : ''; };

/* ------------------------------------------------------------------ settings and the mailbox */
export async function settingsOf(db) {
    await ensureOutreach(db);
    const m = Object.fromEntries(((await db.prepare(`SELECT key, value FROM outreach_settings`).all()).results || []).map((r) => [r.key, r.value || '']));
    return { sender: m.sender || '', address: m.address || '', perDay: Math.min(DAY_MAX, Math.max(1, parseInt(m.perDay, 10) || DAY_DEFAULT)) };
}
export async function saveSettings(db, b) {
    await ensureOutreach(db);
    const sender = line(b.sender, 80), address = line(b.address, 200), perDay = Math.min(DAY_MAX, Math.max(1, parseInt(b.perDay, 10) || DAY_DEFAULT));
    if (!sender) return { ok: false, error: 'Type the name the emails are signed with.' };
    if (address.length < 15 || !/\d/.test(address) || !/[,\s]/.test(address)) return { ok: false, error: 'Type your full postal address: street or PO box, city, postal code and country.' };
    for (const [k, v] of Object.entries({ sender, address, perDay: String(perDay) })) await db.prepare(`INSERT INTO outreach_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`).bind(k, v).run();
    return { ok: true };
}
const bare = (v) => String(v || '').trim().replace(/^["'<]+|["'>]+$/g, '').replace(/\/u\/\d+\//, '/').replace(/[/?]+$/, '');
export function mailbox(env) {
    const url = bare(env.OUTREACH_SCRIPT_URL);
    if (!url || !env.OUTREACH_SCRIPT_SECRET) return { ok: false, why: 'The outreach mailbox is not connected yet (OUTREACH_SCRIPT_URL and OUTREACH_SCRIPT_SECRET in Cloudflare).' };
    if (url === bare(env.GMAIL_SCRIPT_URL)) return { ok: false, why: 'OUTREACH_SCRIPT_URL is the LMS mailbox. Use the script made in the separate outreach Gmail.' };
    return { ok: true, url };
}
export function missing(env, s) {
    const m = mailbox(env);
    return [m.ok ? '' : m.why, s.sender ? '' : 'Your name is not saved yet.', s.address ? '' : 'Your postal address is not saved yet.'].filter(Boolean);
}
const senderEnv = (env, s) => ({ GMAIL_SCRIPT_URL: mailbox(env).url, GMAIL_SCRIPT_SECRET: env.OUTREACH_SCRIPT_SECRET, EMAIL_FROM_NAME: s.sender });
const ownNames = (t) => String(t || '').replace(/GMAIL_SCRIPT_/g, 'OUTREACH_SCRIPT_').replace(/send-mail\.gs/g, 'outreach-mail.gs');

// Which of these addresses wrote back, and which bounced? → { ok, replied: [], bounced: [] }. No clear answer is never "no reply".
export async function askMailbox(env, emails) {
    if (!emails.length) return { ok: true, replied: [], bounced: [] };
    try {
        const res = await fetch(mailbox(env).url, { method: 'POST', redirect: 'follow', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ secret: env.OUTREACH_SCRIPT_SECRET, check: emails }) });
        const d = await res.json();
        if (d.error) return { ok: false, error: String(d.error).slice(0, 200) };
        if (!Array.isArray(d.replied) || !Array.isArray(d.bounced)) return { ok: false, error: 'the mailbox runs another script: paste the whole of google/outreach-mail.gs' };
        const mine = (a) => a.map((x) => String(x).toLowerCase()).filter((x) => emails.includes(x));
        return { ok: true, replied: mine(d.replied), bounced: mine(d.bounced) };
    } catch (e) { return { ok: false, error: 'the mailbox did not answer' }; }
}

/* ------------------------------------------------------------------ the emails */
export function emailFor(step, f, s, base, unsub) {
    const hi = f.name ? `Hi ${f.name},` : `Hello ${f.firm} team,`, page = `${base}/law-firms.html`;
    const p = step === 1 ? [
        f.role ? `I saw that ${f.firm} is hiring for this role: ${f.role}.` : `I am writing in case ${f.firm} works with virtual assistants, or plans to.`,
        `I run The Virtual Circle. We train virtual assistants for law firms. Your VA takes short lessons${f.area ? ` in ${f.area}` : ''}, then practises on case files and due dates in practice systems that work like the ones in a law office. All the clients are made up, so no client data is needed.`,
        `The basics are free, so your VA can try them before you pay for anything:\n${page}`,
        `Would you like me to send you a lesson list${f.area ? ` for ${f.area}` : ''}? Just reply to this email.`
    ] : [
        `One more note, then I will leave it with you. If you tell me what your VA will do in the first week, I can tell you which lessons fit and what they cost.`,
        `This is the page for law firms:\n${page}`
    ];
    const foot = `This is a marketing email from The Virtual Circle.\n${s.address}`, stop = 'Not useful? Reply "no" and I will not write again, or stop these emails here:';
    const html = `<div style="font:16px/1.6 Arial,sans-serif;color:#1a1a1a;max-width:600px"><p>${esc(hi)}</p>${p.map((x) => `<p>${esc(x).replace(esc(page), `<a href="${esc(page)}">${esc(page)}</a>`).replace(/\n/g, '<br>')}</p>`).join('')}<p>${esc(s.sender)}<br>The Virtual Circle</p><p style="font-size:13px;color:#555">${esc(foot).replace(/\n/g, '<br>')}<br>${esc(stop.replace(/, or stop these emails here:$/, ''))}, or <a href="${esc(unsub)}">stop these emails</a>.</p></div>`;
    return { subject: step === 1 ? (f.role ? 'Training for your new VA' : 'Training for law firm VAs') : 'One more note about VA training', text: [hi, ...p, `${s.sender}\nThe Virtual Circle`, `${foot}\n${stop}\n${unsub}`].join('\n\n'), html };
}

const tokenFor = (env, f) => unsubToken(env, { id: 'outreach-' + f.id, email: f.email });
export const outreachUnsubUrl = async (env, base, f) => `${base}/api/unsubscribe?o=${f.id}&t=${await tokenFor(env, f)}`;
async function stopAddress(db, email, status, why) {
    await db.prepare(`INSERT INTO outreach_stop (email, why) VALUES (?, ?) ON CONFLICT(email) DO NOTHING`).bind(email, why).run();
    await db.prepare(`UPDATE outreach_firms SET status = ?, next_at = NULL, note = ? WHERE email = ?`).bind(status, why, email).run();
}
export async function unsubscribeOutreach(env, id, token) {
    const db = env.TRAINING_DB; await ensureOutreach(db);
    const f = await db.prepare(`SELECT id, email FROM outreach_firms WHERE id = ?`).bind(id).first();
    if (!f) return false;
    const want = await tokenFor(env, f), got = String(token || '');
    if (got.length !== want.length) return false;
    let d = 0; for (let i = 0; i < want.length; i++) d |= want.charCodeAt(i) ^ got.charCodeAt(i);
    if (d) return false;
    await stopAddress(db, f.email, 'unsubscribed', 'Used the stop link');
    return true;
}

/* ------------------------------------------------------------------ the list */
// One firm a line: Firm, email, contact name, practice area, role they are hiring for. (a header line, tabs and "quoted, commas" are fine)
const cells = (l) => {
    if (l.includes('\t')) return l.split('\t');
    const out = []; let c = '', q = false;
    for (let i = 0; i < l.length; i++) { const x = l[i]; if (x === '"') { if (q && l[i + 1] === '"') { c += x; i++; } else q = !q; } else if (x === ',' && !q) { out.push(c); c = ''; } else c += x; }
    return [...out, c];
};
export async function addFirms(db, text) {
    await ensureOutreach(db);
    const lines = String(text || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean), out = { added: 0, skipped: [] };
    if (lines.length > LIST_MAX) return { ok: false, error: `At most ${LIST_MAX} firms at a time.` };
    for (const [i, l] of lines.entries()) {
        const [firm, mail, name, area, role] = cells(l).map((x) => line(x, 120)), email = cleanEmail(mail);
        if (!i && /^(e-?mail|email address)$/i.test(mail || '')) continue;
        const no = (why) => out.skipped.push({ line: i + 1, firm: firm || l.slice(0, 60), why });
        if (!firm || !email) { no(firm && !mail ? 'no email address' : 'needs a firm name, then its email address'); continue; }
        if (await db.prepare(`SELECT 1 AS x FROM outreach_stop WHERE email = ?`).bind(email).first()) { no('this address asked us to stop, replied before, or does not work'); continue; }
        const r = await db.prepare(`INSERT INTO outreach_firms (email, firm, name, area, role, next_at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(email) DO NOTHING`).bind(email, firm, name || '', area || '', role || '', new Date().toISOString()).run();
        if (r.meta.changes) out.added++; else no('already on the list');
    }
    return { ok: true, ...out };
}
export async function stopFirm(db, id) {
    const f = await db.prepare(`SELECT email FROM outreach_firms WHERE id = ?`).bind(id).first();
    if (!f) return { ok: false, error: 'That firm is not on the list.' };
    await stopAddress(db, f.email, 'stopped', 'Stopped by you'); return { ok: true };
}

/* ------------------------------------------------------------------ the run */
// US federal holidays (and the weekday a weekend one is observed on): law offices are closed, so nothing is sent
export function usHoliday(y, m, d) {
    const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay(), nth = Math.ceil(d / 7), last = d + 7 > new Date(Date.UTC(y, m, 0)).getUTCDate();
    const fixed = [[1, 1], [6, 19], [7, 4], [11, 11], [12, 25]];
    const on = (yy, mm, dd) => fixed.some(([a, b]) => a === mm && b === dd);
    const near = (n) => { const x = new Date(Date.UTC(y, m - 1, d + n)); return on(x.getUTCFullYear(), x.getUTCMonth() + 1, x.getUTCDate()); };
    if (on(y, m, d) || (wd === 5 && near(1)) || (wd === 1 && near(-1))) return true;
    if (wd === 1) return (m === 1 && nth === 3) || (m === 2 && nth === 3) || (m === 5 && last) || (m === 9 && nth === 1) || (m === 10 && nth === 2);
    return m === 11 && ((wd === 4 && nth === 4) || (wd === 5 && d >= 23 && d <= 29));   // (Thanksgiving, and the Friday after)
}
export function openNow(now) {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', year: 'numeric', month: 'numeric', day: 'numeric', weekday: 'short', hour: 'numeric', hourCycle: 'h23' }).formatToParts(now).map((x) => [x.type, x.value]));
    return !/Sat|Sun/.test(p.weekday) && !usHoliday(+p.year, +p.month, +p.day) && +p.hour >= 9 && +p.hour < 16;
}
const sentToday = async (db, day) => (await db.prepare(`SELECT COALESCE(SUM((substr(sent1_at, 1, 10) = ?) + (sent2_at IS NOT NULL AND substr(sent2_at, 1, 10) = ?)), 0) AS n FROM outreach_firms WHERE sent1_at IS NOT NULL`).bind(day, day).first()).n;

export async function runOutreach(env, base, { manual = false, now = new Date() } = {}) {
    const db = env.TRAINING_DB, s = await settingsOf(db), gaps = missing(env, s);
    if (gaps.length) return { status: 'skipped', note: 'Not sending yet: ' + gaps.join(' ') };
    if (!/^https:\/\//.test(base || '')) return { status: 'skipped', note: 'No site address yet: open the Growth page once.' };
    await ensureGrowthTables(db);   // (the stop links' key is kept there)
    if (!openNow(now)) return { status: 'ok', note: 'Outside sending hours (weekdays, 9 am to 4 pm New York time, US holidays left out).' };
    const at = now.toISOString();
    let changed = 0;
    // 1. who wrote back, asked on the law firm page, or cannot be reached: before anything is sent
    try {
        const asked = (await db.prepare(`SELECT f.email FROM outreach_firms f JOIN community_briefs b ON lower(b.email) = f.email WHERE f.status IN ('active', 'done')`).all()).results || [];
        for (const f of asked) { await stopAddress(db, f.email, 'replied', 'Sent a request on the site'); changed++; }
    } catch (e) { if (!/no such table/i.test(e.message)) throw e; }
    const seen = ((await db.prepare(`SELECT email FROM outreach_firms WHERE status IN ('active', 'done') AND step > 0 AND sent1_at > ? ORDER BY CASE WHEN status = 'active' AND next_at <= ? THEN 0 ELSE 1 END, sent1_at DESC LIMIT ?`)
        .bind(new Date(now.getTime() - 45 * 864e5).toISOString(), at, CHECK_MAX).all()).results || []).map((f) => f.email);
    const ask = await askMailbox(env, seen);
    if (!ask.ok) return { status: 'error', note: `Nothing sent: replies could not be checked (${ask.error}).`, changed };
    for (const e of ask.bounced) { await stopAddress(db, e, 'bounced', 'The email came back'); changed++; }
    for (const e of ask.replied) { await stopAddress(db, e, 'replied', 'Replied: see the outreach Gmail'); changed++; }
    // (many bad addresses: the list is wrong, and more of it would mark the mailbox as spam)
    const w = await db.prepare(`SELECT COUNT(*) AS n, SUM(status = 'bounced') AS bad FROM (SELECT status FROM outreach_firms WHERE step > 0 ORDER BY sent1_at DESC LIMIT 20)`).first();
    if (w.n >= 5 && w.bad / w.n >= 0.3) return { status: 'error', note: `Paused: ${w.bad} of the last ${w.n} addresses do not work. Remove them and check the rest of the list, then it goes on.`, changed };
    // 2. the emails that are due
    const room = Math.min(PER_RUN, s.perDay - await sentToday(db, at.slice(0, 10)));
    if (room <= 0) return { status: 'ok', note: `Today's ${s.perDay} emails are sent.`, changed };
    const due = (await db.prepare(`SELECT * FROM outreach_firms WHERE status = 'active' AND step < 2 AND next_at <= ? ORDER BY step DESC, next_at, id LIMIT ?`).bind(at, room).all()).results || [];
    let sent = 0, error = '';
    for (const f of due) {
        if (f.step === 1 && !seen.includes(f.email)) continue;   // (its replies were not looked at in this run)
        if (await db.prepare(`SELECT 1 AS x FROM outreach_stop WHERE email = ?`).bind(f.email).first()) { await stopAddress(db, f.email, 'stopped', 'On the stop list'); continue; }
        const step = f.step + 1, col = step === 1 ? 'sent1_at' : 'sent2_at', mail = { to: f.email, ...emailFor(step, f, s, base, await outreachUnsubUrl(env, base, f)) };   // (written before the row is marked: if this fails, nothing changed)
        const took = await db.prepare(`UPDATE outreach_firms SET step = ?, ${col} = ?, next_at = NULL, status = 'unsure', note = 'Sending' WHERE id = ? AND step = ? AND status = 'active'`).bind(step, at, f.id, f.step).run();
        if (!took.meta.changes) continue;
        const r = await sendMarketingEmail(senderEnv(env, s), mail);
        if (r.ok) {
            await db.prepare(`UPDATE outreach_firms SET status = ?, next_at = ?, note = '', fails = 0 WHERE id = ? AND status = 'unsure'`).bind(step === 2 ? 'done' : 'active', step === 2 ? null : new Date(now.getTime() + GAP_DAYS * 864e5).toISOString(), f.id).run(); sent++; continue;
        }
        error = ownNames(r.error);
        if (r.refused) { await stopAddress(db, f.email, 'bounced', 'The mailbox refused this address'); changed++; continue; }
        // (the script said it did not send, or never ran: put the row back. No answer at all: it may have gone, so it stays "not confirmed".)
        if (/could not be reached|answered \d+$/.test(r.error)) { await db.prepare(`UPDATE outreach_firms SET note = 'No answer from the mailbox: look in its Sent folder' WHERE id = ?`).bind(f.id).run(); changed++; }
        else await db.prepare(`UPDATE outreach_firms SET status = CASE WHEN fails + ? >= ${MAX_FAILS} THEN 'stopped' ELSE 'active' END, step = ?, ${col} = NULL, next_at = ?, fails = fails + ?, note = ? WHERE id = ?`).bind(r.quota ? 0 : 1, f.step, new Date(now.getTime() + 3600e3).toISOString(), r.quota ? 0 : 1, error.slice(0, 200), f.id).run();
        break;
    }
    if (error && !sent) return { status: 'error', note: `Not sent: ${error}`, changed };
    return { status: 'ok', note: sent ? `Sent ${sent} email(s) to law firms.` : 'No law firm email is due.', changed: changed + sent };
}

export async function sendTest(env, base, to, step) {
    const s = await settingsOf(env.TRAINING_DB), gaps = missing(env, s), email = cleanEmail(to);
    if (gaps.length) return { ok: false, error: gaps.join(' ') };
    if (!email) return { ok: false, error: 'Type an email address for the test.' };
    const m = emailFor(+step === 2 ? 2 : 1, { firm: 'Sample Law', name: 'Sam', area: 'personal injury', role: 'Intake VA' }, s, base, `${base}/law-firms.html`);
    const r = await sendMarketingEmail(senderEnv(env, s), { to: email, ...m, subject: '[Test] ' + m.subject });
    return r.ok ? r : { ok: false, error: ownNames(r.error) };
}
export async function summary(env, base) {
    const db = env.TRAINING_DB, s = await settingsOf(db);
    const firms = (await db.prepare(`SELECT id, email, firm, name, area, role, status, step, next_at, sent1_at, sent2_at, note FROM outreach_firms ORDER BY CASE status WHEN 'replied' THEN 0 WHEN 'unsure' THEN 1 WHEN 'active' THEN 2 ELSE 3 END, id DESC LIMIT 1000`).all()).results || [];
    const counts = Object.fromEntries(((await db.prepare(`SELECT status, COUNT(*) AS n FROM outreach_firms GROUP BY status`).all()).results || []).map((r) => [r.status, r.n]));
    const look = { firm: 'Sample Law', name: 'Sam', area: 'personal injury', role: 'Intake VA' }, shown = { sender: s.sender || '[your name]', address: s.address || '[your postal address]' };
    return { settings: s, missing: missing(env, s), firms, counts, labels: STATUS, sentToday: await sentToday(db, new Date().toISOString().slice(0, 10)),
        preview: [1, 2].map((n) => { const m = emailFor(n, look, shown, base, '[stop link]'); return { subject: m.subject, text: m.text }; }) };
}
