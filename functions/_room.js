// 🗨 The community chat (not a routed endpoint; api/room.js answers the page /community-chat.html): one room for every signed-in trainee
// and the team. This file holds the rules: nicknames, what waits for an OK, limits, who may do what.
//   • People pick a nickname the first time. Other trainees see only that; admins also see who it is.
//   • A message shows at once, unless it has a link, an email address, a phone number or a bad word: then only its sender and the
//     admins see it until an admin says OK.
//   • Anyone can delete their own message or report another's. Three people's reports hide a message until an admin looks.
//   • Admins delete, OK, pin, and mute (a day, a week or for good).
// Tables (TRAINING_DB, made on first use): room_members (one a person), room_messages (rev goes up at every change, so a page asks
// only for what changed since), room_reports.
import { MASTER_USERNAME, buildFullName, logActivity, runAll } from './_utils.js';
import { sendTransactionalEmail } from './_email.js';
import { notifyAddress } from './_payment-notify.js';

export const MAX_TEXT = 600, PAGE = 50, BURST = 8, BURST_MINUTES = 2, DAILY = 200, HIDE_AT = 3, NICK_DAYS = 30, EMAIL_MINUTES = 60;
export const MUTES = { day: 1, week: 7, always: 36500 };
let made = false;
export async function ensureRoom(db) {
    if (made) return;
    await runAll(db, [
        `CREATE TABLE IF NOT EXISTS room_members (username TEXT PRIMARY KEY, nick TEXT NOT NULL, nick_key TEXT NOT NULL UNIQUE, nick_at TEXT NOT NULL, joined_at TEXT NOT NULL, muted_until TEXT, seen INTEGER NOT NULL DEFAULT 0)`,
        `CREATE TABLE IF NOT EXISTS room_messages (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT NOT NULL, staff INTEGER NOT NULL DEFAULT 0, text TEXT NOT NULL, reply_to INTEGER, status TEXT NOT NULL DEFAULT 'shown', why TEXT, pinned INTEGER NOT NULL DEFAULT 0, rev INTEGER NOT NULL, created_at TEXT NOT NULL)`,
        `CREATE INDEX IF NOT EXISTS room_messages_rev ON room_messages (rev)`,
        `CREATE INDEX IF NOT EXISTS room_messages_user ON room_messages (username, created_at)`,
        `CREATE TABLE IF NOT EXISTS room_reports (message_id INTEGER NOT NULL, username TEXT NOT NULL, created_at TEXT NOT NULL, PRIMARY KEY (message_id, username))`,
        `CREATE TABLE IF NOT EXISTS room_state (k TEXT PRIMARY KEY, v TEXT)`
    ]);
    made = true;
}
const now = () => new Date().toISOString(), ago = (minutes) => new Date(Date.now() - minutes * 60000).toISOString();
const NEXT = `(SELECT COALESCE(MAX(rev), 0) + 1 FROM room_messages)`;
export const clean = (s, n) => String(s == null ? '' : s).normalize('NFC').replace(/[\u0000-\u0009\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, n);

/* ---------- words */
const LINK = /https?:|www\.|\b[a-z0-9-]+\.(?:com|net|org|io|me|ph|co|app|dev|xyz|info|biz|shop|site|online|link|ly|gg|top|club|vip|live|tv|page|store)\b/i;
const EMAIL = /[^\s@]+\s*(?:@|\(at\)|\[at\])\s*[^\s@]+\.[a-z]{2,}/i;
const PHONE = /(?:\+|\b)\d(?:[\s().-]*\d){8,}/;   // nine digits or more, however they are spaced
const BAD = /\b(?:f+u+c+k\w*|motherf\w*|sh[i1]t\w*|b[i1]tch\w*|c[u]nt\w*|wh[o0]re\w*|slut\w*|n[i1]gg\w*|f[a4]gg?[o0]t\w*|retard\w*|putang?\s*ina\w*|tang\s*ina\w*|p[u0]ta\b|g[a4]g[o0]\b|b[o0]b[o0]\b|t[a4]rant[a4]d[o0]|ul[o0]l|k[a4]nt[u0]t\w*)/i;
// '' = it shows at once; otherwise why it waits for an OK
export function waitsFor(text) {
    const t = String(text).replace(/[\u00ad]/g, '');
    if (EMAIL.test(t)) return 'an email address';
    if (LINK.test(t)) return 'a link';
    if (PHONE.test(t)) return 'a phone number';
    return BAD.test(t) ? 'a word we check' : '';
}
const RESERVED = /admin|moderator|virtualcircle|thecircle|support|helpdesk|staff|trainer|coach|official|facilitator|owner|tvc/;
export const nickKey = (n) => n.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's').replace(/7/g, 't').replace(/[^\p{L}\p{N}]/gu, '');
// → { nick } or { error }
export function checkNick(raw, { admin = false, username = '' } = {}) {
    const nick = clean(raw, 60).replace(/\s+/g, ' '), key = nickKey(nick);
    if (key.length < 2 || nick.length > 24) return { error: 'Use 2 to 24 letters or numbers.' };
    if (!/^[\p{L}\p{M}\p{N} ._'’-]+$/u.test(nick)) return { error: 'Use only letters, numbers, spaces, dots and dashes.' };
    if (waitsFor(nick) || BAD.test(key)) return { error: 'Please choose another nickname.' };
    if (!admin && RESERVED.test(key)) return { error: 'That name is kept for our team. Please choose another.' };
    if (!admin && username && key === nickKey(username)) return { error: 'Please don’t use your sign-in username. Choose another nickname.' };
    return { nick, key };
}

/* ---------- people */
export const memberOf = (db, username) => db.prepare(`SELECT * FROM room_members WHERE username = ?`).bind(username).first();
export async function setNick(db, s, raw) {
    const admin = s.userType === 'Admin', c = checkNick(raw, { admin, username: s.username }), was = await memberOf(db, s.username);
    if (c.error) return { status: 400, error: c.error };
    if (was && was.nick === c.nick) return { ok: true };
    if (was && !admin && was.nick_at > ago(NICK_DAYS * 1440)) return { status: 429, error: `You can change your nickname once every ${NICK_DAYS} days.` };
    const other = await db.prepare(`SELECT 1 AS x FROM room_members WHERE nick_key = ? AND username <> ?`).bind(c.key, s.username).first();
    if (other) return { status: 409, error: 'Someone already uses that nickname. Please choose another.' };
    const t = now();
    try {
        await db.prepare(`INSERT INTO room_members (username, nick, nick_key, nick_at, joined_at, seen) VALUES (?, ?, ?, ?, ?, (SELECT COALESCE(MAX(id), 0) FROM room_messages))
            ON CONFLICT(username) DO UPDATE SET nick = excluded.nick, nick_key = excluded.nick_key, nick_at = excluded.nick_at`).bind(s.username, c.nick, c.key, t, t).run();
    } catch (e) { return { status: 409, error: 'Someone already uses that nickname. Please choose another.' }; }   // (two people at the same moment)
    if (was) await db.prepare(`UPDATE room_messages SET rev = ${NEXT} WHERE username = ? AND id > (SELECT COALESCE(MAX(id), 0) - ${PAGE * 2} FROM room_messages)`).bind(s.username).run();
    return { ok: true };
}
const muted = (m) => !!(m && m.muted_until && m.muted_until > now());

/* ---------- reading */
const COLS = `m.id, m.username, m.staff, m.text, m.reply_to, m.status, m.why, m.pinned, m.rev, m.created_at, u.nick, u.muted_until,
    (SELECT COUNT(*) FROM room_reports r WHERE r.message_id = m.id) AS reports, q.text AS q_text, q.status AS q_status, qu.nick AS q_nick`;
const FROM = `FROM room_messages m LEFT JOIN room_members u ON u.username = m.username LEFT JOIN room_messages q ON q.id = m.reply_to LEFT JOIN room_members qu ON qu.username = q.username`;
// What this person may know of a message. Never a username or a real name, except to an admin.
function view(r, s) {
    const admin = s.userType === 'Admin', mine = r.username === s.username;
    if (r.status === 'deleted' || (r.status !== 'shown' && !admin && !mine)) return { id: r.id, gone: true };
    return { id: r.id, nick: r.nick || 'Someone', mine, staff: !!r.staff, text: r.text, at: r.created_at, pinned: !!r.pinned,
        ...(r.reply_to && r.q_text != null ? { reply: r.q_status === 'shown' ? { id: r.reply_to, nick: r.q_nick || 'Someone', text: r.q_text.slice(0, 120) } : { id: r.reply_to, gone: true } } : {}),
        ...(r.status === 'waiting' && (admin || mine) ? { waiting: r.why } : {}), ...(r.status === 'hidden' ? { waiting: 'reported' } : {}),
        ...(admin ? { reports: Number(r.reports) || 0, username: r.username, muted: !!(r.muted_until && r.muted_until > now()) } : {}) };
}
async function withNames(env, s, list) {   // (an admin sees who each person is)
    if (s.userType !== 'Admin') return list;
    const names = {};
    await Promise.all([...new Set(list.filter((m) => m.username).map((m) => m.username))].map(async (u) => {
        try { names[u] = u === MASTER_USERNAME ? 'Master Account' : buildFullName(await env.DB.prepare(`SELECT first_name, mi, last_name, suffix FROM users WHERE username = ?`).bind(u).first()) || u; } catch (e) { names[u] = u; }
    }));
    return list.map((m) => (m.username ? { ...m, name: names[m.username] } : m));
}
const TODO = `(m.status IN ('waiting', 'hidden') OR (m.status = 'shown' AND EXISTS (SELECT 1 FROM room_reports r WHERE r.message_id = m.id)))`;   // what an admin should look at
const all = async (q) => (await q.all()).results || [];
export async function unread(db, s) {
    const m = await memberOf(db, s.username);
    const r = await db.prepare(`SELECT COUNT(*) AS n FROM room_messages WHERE status = 'shown' AND username <> ? AND id > ? AND created_at > ?`).bind(s.username, m ? m.seen : 0, ago(14 * 1440)).first();
    const w = s.userType === 'Admin' ? await db.prepare(`SELECT COUNT(*) AS n FROM room_messages m WHERE ${TODO}`).first() : null;
    return { unread: Number(r.n) || 0, joined: !!m, ...(w ? { waiting: Number(w.n) || 0 } : {}) };
}
// rev: only what changed since. before: older messages. Neither: the newest page, the pinned ones and what waits for an admin.
export async function read(env, s, { rev = null, before = 0 } = {}) {
    const db = env.TRAINING_DB, admin = s.userType === 'Admin', m = await memberOf(db, s.username), mayRead = !!m;
    const me = { nick: m ? m.nick : '', admin, muted: muted(m) ? (m.muted_until > ago(-400 * 1440) ? 'always' : m.muted_until) : '' };
    if (!mayRead) return { me, messages: [], rev: 0 };
    const top = await db.prepare(`SELECT COALESCE(MAX(rev), 0) AS rev, COALESCE(MAX(id), 0) AS id FROM room_messages`).first();
    if (top.id > m.seen && !before) await db.prepare(`UPDATE room_members SET seen = ? WHERE username = ?`).bind(top.id, s.username).run();
    const vis = admin ? `m.status <> 'deleted'` : `(m.status = 'shown' OR (m.username = ? AND m.status <> 'deleted'))`, bind = admin ? [] : [s.username];
    let rows, more;
    if (rev !== null) rows = await all(db.prepare(`SELECT ${COLS} ${FROM} WHERE m.rev > ? ORDER BY m.rev, m.id LIMIT 300`).bind(rev));
    else {
        rows = await all(db.prepare(`SELECT ${COLS} ${FROM} WHERE ${vis} ${before ? 'AND m.id < ?' : ''} ORDER BY m.id DESC LIMIT ${PAGE + 1}`).bind(...bind, ...(before ? [before] : [])));
        more = rows.length > PAGE; rows = rows.slice(0, PAGE).reverse();
    }
    const show = async (list) => withNames(env, s, list.map((r) => view(r, s)));
    const out = { me, messages: await show(rows), rev: rev !== null && rows.length === 300 ? rows[299].rev - 1 : Math.max(rev || 0, Number(top.rev) || 0) };
    if (more !== undefined) out.more = more;
    if (!before) {
        out.pins = await show(await all(db.prepare(`SELECT ${COLS} ${FROM} WHERE m.pinned = 1 AND m.status = 'shown' ORDER BY m.id DESC LIMIT 3`)));
        if (admin) out.todo = await show(await all(db.prepare(`SELECT ${COLS} ${FROM} WHERE ${TODO} ORDER BY m.id LIMIT 50`)));
    }
    return out;
}

/* ---------- writing */
async function tellOwner(env, origin, what, text) {   // at most once an hour: the page shows the rest
    try {
        const db = env.TRAINING_DB, r = await db.prepare(`INSERT INTO room_state (k, v) VALUES ('emailed_at', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v WHERE room_state.v < ?`).bind(now(), ago(EMAIL_MINUTES)).run();
        if (!r.meta.changes) return;
        await sendTransactionalEmail(env, { to: String(env.CHAT_NOTIFY_EMAIL || '').trim() || notifyAddress(env), subject: `Community chat: ${what}`, tag: 'room-check', log: { kind: 'room-check', ref: 'community chat' },
            text: `${what}.\n\n"${text.slice(0, 400)}"\n\nOpen the chat to allow or delete it: ${origin}/community-chat.html\n\nYou get at most one of these emails an hour. Everything that waits for you is listed at the top of the chat.\n\nThe Virtual Circle VA Bootcamp` });
    } catch (e) { /* the page lists it */ }
}
export async function send(env, s, body, origin) {
    const db = env.TRAINING_DB, m = await memberOf(db, s.username), admin = s.userType === 'Admin', text = clean(body.text, MAX_TEXT + 1);
    if (!m) return { status: 409, code: 'NICK', error: 'Choose a nickname first.' };
    if (muted(m)) return { status: 403, code: 'MUTED', error: 'You can read the chat, but you can’t post right now. Press Help if you have a question.' };
    if (!text) return { status: 400, error: 'Type a message first.' };
    if (text.length > MAX_TEXT) return { status: 400, error: `That message is too long. Keep it under ${MAX_TEXT} characters.` };
    if (!admin) {
        const c = await db.prepare(`SELECT SUM(created_at > ?) AS burst, COUNT(*) AS day, SUM(text = ? AND created_at > ?) AS same FROM room_messages WHERE username = ? AND created_at > ?`).bind(ago(BURST_MINUTES), text, ago(30), s.username, ago(1440)).first();
        if (Number(c.same)) return { status: 409, error: 'You already sent that.' };
        if (Number(c.burst) >= BURST || Number(c.day) >= DAILY) return { status: 429, error: 'You’re sending messages very fast. Please wait a minute.' };
    }
    const why = admin ? '' : waitsFor(text), to = parseInt(body.reply, 10) || 0;
    const q = to ? await db.prepare(`SELECT id FROM room_messages WHERE id = ? AND status = 'shown'`).bind(to).first() : null;
    await db.prepare(`INSERT INTO room_messages (username, staff, text, reply_to, status, why, rev, created_at) VALUES (?, ?, ?, ?, ?, ?, ${NEXT}, ?)`).bind(s.username, admin ? 1 : 0, text, q ? q.id : null, why ? 'waiting' : 'shown', why || null, now()).run();
    if (why) await tellOwner(env, origin, `A message with ${why} is waiting for your OK`, text);
    return { ok: true, waiting: why || undefined };
}
const setRow = (db, id, set, ...b) => db.prepare(`UPDATE room_messages SET ${set}, rev = ${NEXT} WHERE id = ?`).bind(...b, id).run();
export async function act(env, s, body, origin) {
    const db = env.TRAINING_DB, admin = s.userType === 'Admin', a = String(body.action || ''), id = parseInt(body.id, 10) || 0;
    if (!await memberOf(db, s.username)) return { status: 409, code: 'NICK', error: 'Choose a nickname first.' };
    const m = await db.prepare(`SELECT * FROM room_messages WHERE id = ? AND status <> 'deleted'`).bind(id).first();
    if (!m || (m.status !== 'shown' && !admin && m.username !== s.username)) return { status: 404, error: 'That message is no longer here.' };
    const log = (what, more) => logActivity(db, s.username, s.batchId, what, { message: id, ...more });
    if (a === 'DELETE') {
        if (!admin && m.username !== s.username) return { status: 403, error: 'You can delete only your own messages.' };
        await setRow(db, id, `status = 'deleted', pinned = 0, text = ''`); await db.prepare(`DELETE FROM room_reports WHERE message_id = ?`).bind(id).run();
        if (admin && m.username !== s.username) await log('ROOM_DELETE', { from: m.username });
        return { ok: true };
    }
    if (a === 'REPORT') {
        if (m.username === s.username) return { status: 400, error: 'That is your own message.' };
        const r = await db.prepare(`INSERT OR IGNORE INTO room_reports (message_id, username, created_at) VALUES (?, ?, ?)`).bind(id, s.username, now()).run();
        const n = (await db.prepare(`SELECT COUNT(*) AS n FROM room_reports WHERE message_id = ?`).bind(id).first()).n;
        if (r.meta.changes) { await setRow(db, id, `status = CASE WHEN ? >= ${HIDE_AT} AND staff = 0 AND status = 'shown' THEN 'hidden' ELSE status END`, n); await tellOwner(env, origin, 'Someone reported a message', m.text); }
        return { ok: true };
    }
    if (!admin) return { status: 403, error: 'Only our team can do that.' };
    if (a === 'ALLOW') { await setRow(db, id, `status = 'shown', why = NULL`); await db.prepare(`DELETE FROM room_reports WHERE message_id = ?`).bind(id).run(); return { ok: true }; }
    if (a === 'PIN' || a === 'UNPIN') {
        if (a === 'PIN' && m.status !== 'shown') return { status: 400, error: 'Allow the message first.' };
        if (a === 'PIN' && Number((await db.prepare(`SELECT COUNT(*) AS n FROM room_messages WHERE pinned = 1 AND id <> ?`).bind(id).first()).n) >= 3) return { status: 409, error: 'Three messages are pinned already. Unpin one first.' };
        await setRow(db, id, `pinned = ?`, a === 'PIN' ? 1 : 0); return { ok: true };
    }
    if (a === 'MUTE' || a === 'UNMUTE') {
        if (m.staff) return { status: 400, error: 'That is someone on the team.' };
        const days = MUTES[body.for]; if (a === 'MUTE' && !days) return { status: 400, error: 'Choose how long.' };
        await db.prepare(`UPDATE room_members SET muted_until = ? WHERE username = ?`).bind(a === 'MUTE' ? ago(-days * 1440) : null, m.username).run();
        await setRow(db, id, `why = why`); await log('ROOM_' + a, { person: m.username, ...(a === 'MUTE' ? { for: body.for } : {}) });
        return { ok: true };
    }
    return { status: 400, error: 'Unknown action.' };
}
