// 🧑‍🏫 Facilitated sessions: a trainee asks for one hour with a facilitator, on a Saturday or Sunday (Manila time), for an extra fee.
// Not a routed endpoint: functions/api/facilitated.js is; the fee is paid at the normal checkout (functions/api/payments.js, item
// 'session:<id>', price 'session'). One row a request:
//   Requested → Accepted (an admin said yes: now it can be paid, until pay_by) → Confirmed (the payment was verified)
//   or Declined | Cancelled | Expired (never answered or never paid in time; its place is free again).
// A date and time is held by one live request only (the unique index), whoever asks first.
import { sendTransactionalEmail } from './_email.js';

export const SESSION_FEE_PHP = 100000;                          // ₱1,000 in centavos, until Finance → Suite Prices sets another
export const SESSION_TIMES = [9, 10, 11, 13, 14, 15, 16];       // Manila hours; each session is one hour
export const NOTICE_DAYS = 3, AHEAD_DAYS = 60, PAY_HOURS = 48, MAX_OPEN = 2;
const LIVE = `('Requested', 'Accepted', 'Confirmed')`;
const pad = (n) => String(n).padStart(2, '0');

export async function ensureSessionTable(db) {
    await db.prepare(`CREATE TABLE IF NOT EXISTS facilitated_sessions (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT NOT NULL, day TEXT NOT NULL, hour INTEGER NOT NULL, topic TEXT NOT NULL, note TEXT, status TEXT NOT NULL DEFAULT 'Requested', link TEXT, reason TEXT, pay_by TEXT, created_at TEXT DEFAULT (datetime('now')), decided_at TEXT, decided_by TEXT)`).run();
    await db.prepare(`CREATE UNIQUE INDEX IF NOT EXISTS facilitated_slot ON facilitated_sessions (day, hour) WHERE status IN ${LIVE}`).run();
}

// ---------- dates (always Manila's, UTC+8 all year)
export const manilaToday = (now = Date.now()) => new Date(now + 8 * 3600e3).toISOString().slice(0, 10);
export const startsAt = (s) => Date.parse(`${s.day}T${pad(s.hour)}:00:00+08:00`);
const realDay = (day) => /^\d{4}-\d\d-\d\d$/.test(day) && !isNaN(Date.parse(day + 'T00:00:00Z')) && new Date(day + 'T00:00:00Z').toISOString().slice(0, 10) === day;
export const isWeekend = (day) => realDay(day) && [0, 6].includes(new Date(day + 'T00:00:00Z').getUTCDay());
// every Saturday and Sunday that can be asked for today
export function openDays(now = Date.now()) {
    const out = [], base = Date.parse(manilaToday(now) + 'T00:00:00Z');
    for (let i = NOTICE_DAYS; i <= AHEAD_DAYS; i++) { const d = new Date(base + i * 864e5).toISOString().slice(0, 10); if (isWeekend(d)) out.push(d); }
    return out;
}
export const whenText = (s) => new Date(s.day + 'T00:00:00Z').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
    + ', ' + (s.hour % 12 || 12) + ':00 ' + (s.hour < 12 ? 'AM' : 'PM') + ' (Manila time)';
// "Add to Google Calendar": a link the person presses themselves
export function calendarLink(s) {
    const t = (ms) => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, ''), a = startsAt(s);
    return 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: 'Facilitated session: ' + s.topic, dates: t(a) + '/' + t(a + 3600e3), ctz: 'Asia/Manila', details: s.link ? 'Join: ' + s.link : 'The Virtual Circle VA Bootcamp' });
}

// ---------- places nobody answered or paid for in time go back on the calendar (never one with a payment being checked)
export async function sweepSessions(db, now = Date.now()) {
    const day = manilaToday(now), hour = new Date(now + 8 * 3600e3).getUTCHours();
    const [, { results }] = await Promise.all([db.prepare(`UPDATE facilitated_sessions SET status = 'Expired' WHERE status = 'Requested' AND (day < ? OR (day = ? AND hour <= ?))`).bind(day, day, hour).run(),
        db.prepare(`SELECT id FROM facilitated_sessions WHERE status = 'Accepted' AND pay_by <= ?`).bind(new Date(now).toISOString()).all()]);
    for (const r of results || []) if (!(await paymentOf(db, r.id))) await db.prepare(`UPDATE facilitated_sessions SET status = 'Expired' WHERE id = ? AND status = 'Accepted'`).bind(r.id).run();
}
// the live payment for a session ('Submitted' or 'Verified'), if there is one
export async function paymentOf(db, id) {
    try { return await db.prepare(`SELECT id, status FROM payments WHERE item = ? AND status IN ('Submitted', 'Verified') ORDER BY id DESC LIMIT 1`).bind('session:' + id).first(); }
    catch (e) { return null; /* no payments yet */ }
}

// ---------- what the checkout asks (payments.js itemInfo / setAccess)
export async function sessionItem(db, item) {
    const id = /^session:(\d{1,9})$/.exec(item);
    if (!id) return null;
    await ensureSessionTable(db); await sweepSessions(db);
    const s = await db.prepare(`SELECT * FROM facilitated_sessions WHERE id = ?`).bind(Number(id[1])).first();
    return s ? { kind: 'session', id: s.id, username: s.username, status: s.status, label: 'Facilitated session, ' + whenText(s).replace(/^\w+, /, '') } : null;
}
// paid: it is confirmed (also when its time to pay had just run out, if nobody took the place); refunded: it is cancelled
export async function sessionPaid(db, id, paid, by) {
    try {
        if (paid) await db.prepare(`UPDATE facilitated_sessions SET status = 'Confirmed' WHERE id = ? AND status IN ('Accepted', 'Expired')`).bind(id).run();
        else await db.prepare(`UPDATE facilitated_sessions SET status = 'Cancelled', reason = 'The payment was refunded.', decided_at = datetime('now'), decided_by = ? WHERE id = ? AND status IN ('Accepted', 'Confirmed')`).bind(by, id).run();
    } catch (e) { if (!/UNIQUE/i.test(String(e && e.message))) throw e; /* the place was taken meanwhile: it stays Expired, and the admin page says so */ }
}

// ---------- the trainee's emails
export async function mailTrainee(env, s, subject, lines) {
    try {
        const u = await env.DB.prepare(`SELECT email, first_name FROM users WHERE username = ?`).bind(s.username).first();
        const to = String((u && u.email) || '').trim();
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)) return { ok: false, error: 'This account has no email address.' };
        const text = [u.first_name ? `Hi ${String(u.first_name).trim()},` : 'Hi,', '', ...lines, '', 'The Virtual Circle VA Bootcamp'].join('\n');
        return await sendTransactionalEmail(env, { to, subject, text, tag: 'facilitated', log: { kind: 'facilitated', username: s.username, ref: 'session #' + s.id } });
    } catch (e) { return { ok: false, error: e.message }; }
}
export const confirmedLines = (s) => [`Your facilitated session is confirmed.`, '', 'When: ' + whenText(s), 'About: ' + s.topic, s.link ? 'Join here: ' + s.link : 'We will email you the link to join before the session.', '', 'Add it to your Google Calendar:', calendarLink(s)];
