// 💬 /api/visitor-chat: the live chat on the public pages (visitor-chat.js), for a visitor who is not signed in. It goes straight to a
// person: the AI never answers here. The team is emailed and replies from the Chat Inbox (functions/api/chat.js, the same tables).
//
//   GET  ?since=<id>&seen=1   → { thread, messages, unread }   (this browser's own chat, or thread: null)
//   POST { name, email, text, page?, website }   the first message (name and email required) · { text } after that
//                             → { messages (new), thread }     (website: a trap field, must be empty)
//
// Which chat is whose: a random token in an HttpOnly cookie; only its SHA-256 is kept (chat_visitors.id = 'visitor:<hash>', which
// can't be a username). No IP address is stored: the per-connection limit is in this worker's memory, for a few minutes.
import { json, originAllowed, getCookie, connectionKey } from '../_utils.js';
import { ensureChatTables, openThread, addMsg, pub, clip, tellTeam, learnerGet, MAX_TEXT, MSG_LIMIT } from './chat.js';
import { EMAIL_RE } from './lead.js';

export const NEW_PER_CONN = 3, DAY_CAP = 100, MAX_BODY = 8192;
const COOKIE = 'tvc_visitor_chat', WINDOW_MS = 10 * 60 * 1000, KEEP_S = 30 * 86400;
const noCache = { 'Cache-Control': 'no-store' };
const recent = new Map();   // connection → [times of new chats]: memory only
export const _resetLimits = () => recent.clear();   // (the checks)

let ok = false;
async function ensureTables(db) {
    await ensureChatTables(db);
    if (ok) return;
    await db.prepare(`CREATE TABLE IF NOT EXISTS chat_visitors (id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL, page TEXT, created_at TEXT DEFAULT (datetime('now')))`).run();
    ok = true;
}
async function idOf(token) {
    const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('visitor-chat:' + token)));
    return 'visitor:' + [...h].map((b) => b.toString(16).padStart(2, '0')).join('');
}
async function visitorOf(request, db) {
    const token = getCookie(request, COOKIE) || '';
    if (!/^[0-9a-f]{64}$/.test(token)) return null;
    return db.prepare(`SELECT id, name, email FROM chat_visitors WHERE id = ?`).bind(await idOf(token)).first();
}
function tooManyNew(request) {
    const key = connectionKey(request); if (!key) return false;
    const now = Date.now(), list = (recent.get(key) || []).filter((t) => now - t < WINDOW_MS);
    if (list.length >= NEW_PER_CONN) return true;
    list.push(now); recent.set(key, list);
    if (recent.size > 5000) for (const k of recent.keys()) { recent.delete(k); if (recent.size < 2500) break; }
    return false;
}

export async function onRequestGet({ request, env }) {
    try {
        const db = env.TRAINING_DB;
        await ensureTables(db);
        const v = await visitorOf(request, db);
        if (!v) return json({ success: true, thread: null, messages: [], unread: 0 }, 200, noCache);
        return learnerGet(env, { username: v.id }, new URL(request.url));
    } catch (e) { return json({ success: false, error: 'The chat did not load.' }, 500, noCache); }
}

export async function onRequestPost({ request, env }) {
    if (!originAllowed(request)) return json({ success: false, error: 'Wrong origin.' }, 403, noCache);
    let b;
    try {
        const t = await request.text();
        if (t.length > MAX_BODY) return json({ success: false, error: 'That message is too long.' }, 413, noCache);
        b = JSON.parse(t);
    } catch (e) { return json({ success: false, error: 'Invalid request body.' }, 400, noCache); }
    if (!b || typeof b !== 'object') return json({ success: false, error: 'Invalid request body.' }, 400, noCache);
    if (b.website) return json({ success: true, thread: null, messages: [] }, 200, noCache);   // a bot filled the trap field: keep nothing
    const text = clip(b.text, MAX_TEXT);
    if (!text) return json({ success: false, error: 'Type a message first.' }, 400, noCache);
    try {
        const db = env.TRAINING_DB, headers = { ...noCache };
        await ensureTables(db);
        let v = await visitorOf(request, db);
        if (!v) {
            const name = clip(String(b.name || '').replace(/[<>"{}\\\r\n]/g, ''), 60), email = String(b.email || '').trim().toLowerCase();
            if (!name) return json({ success: false, error: 'Please enter your name.', needDetails: true }, 400, noCache);
            if (email.length > 254 || !EMAIL_RE.test(email)) return json({ success: false, error: 'Please enter a valid email address.', needDetails: true }, 400, noCache);
            const today = await db.prepare(`SELECT COUNT(*) AS n FROM chat_visitors WHERE created_at > datetime('now', '-1 day')`).first();
            if ((today && today.n >= DAY_CAP) || tooManyNew(request)) return json({ success: false, error: 'The chat is very busy right now. Please try again later.' }, 429, noCache);
            const token = [...crypto.getRandomValues(new Uint8Array(32))].map((x) => x.toString(16).padStart(2, '0')).join('');
            v = { id: await idOf(token), name, email };
            await db.prepare(`INSERT INTO chat_visitors (id, name, email, page) VALUES (?, ?, ?, ?)`).bind(v.id, name, email, clip(b.page, 120)).run();
            headers['Set-Cookie'] = `${COOKIE}=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${KEEP_S}`;
        }
        const n = await db.prepare(`SELECT COUNT(*) AS n FROM chat_messages m JOIN chat_threads t ON t.id = m.thread_id WHERE t.username = ? AND m.role = 'user' AND m.created_at > datetime('now', '-10 minutes')`).bind(v.id).first();
        if (n && n.n >= MSG_LIMIT) return json({ success: false, error: 'That\'s a lot of messages in a short time. Please wait a few minutes.' }, 429, headers);
        let t = await openThread(db, v.id);
        const fresh = t.status !== 'human', out = [await addMsg(db, t, 'user', text)];
        if (fresh) {
            await db.prepare(`UPDATE chat_threads SET status = 'human', needs_human = 1, reason = 'Live chat from the website' WHERE id = ?`).bind(t.id).run();
            t = await openThread(db, v.id, false);
            out.push(await addMsg(db, t, 'system', 'Thanks! Our team has been told and will reply right here. If you leave, we can write to your email address.'));
        }
        if (fresh || !t.agent) await tellTeam(env, request, t, v.id, text, fresh);
        return json({ success: true, thread: pub(t), messages: out }, 200, headers);
    } catch (e) { return json({ success: false, error: 'That did not send. Please try again.' }, 500, noCache); }
}
