// 🗨 /api/room: the community chat, for signed-in trainees and admins. The rules are in ../_room.js.
//   GET                → { me: { nick, admin, muted }, messages, pins, rev, more, todo (admins: what waits for them) }
//   GET ?rev=<n>       → only what changed since (a message that went away comes back as { id, gone })
//   GET ?before=<id>   → older messages
//   GET ?count=1       → { unread, joined, waiting (admins) }, for the button on the Training Hub
//   POST { action: 'NICK', nick } · { action: 'SEND', text, reply? } · { action: 'DELETE' | 'REPORT', id }
//   POST (admins) { action: 'ALLOW' | 'PIN' | 'UNPIN' | 'MUTE' (for: day | week | always) | 'UNMUTE', id }
import { json, requireSession } from '../_utils.js';
import { ensureRoom, read, unread, setNick, send, act } from '../_room.js';

const noCache = { 'Cache-Control': 'no-store' };
const mayUse = (s) => s.userType === 'Trainee' || s.userType === 'Admin';
async function open(request, env) {
    const auth = await requireSession(request, env);
    if (!auth.ok) return auth.response;
    if (!mayUse(auth.session)) return json({ success: false, error: 'The community chat is for trainees.' }, 403, noCache);
    await ensureRoom(env.TRAINING_DB);
    return auth.session;
}
export async function onRequestGet({ request, env }) {
    try {
        const s = await open(request, env); if (s instanceof Response) return s;
        const q = new URL(request.url).searchParams, n = (k) => Math.max(0, parseInt(q.get(k), 10) || 0);
        return json({ success: true, ...(q.get('count') ? await unread(env.TRAINING_DB, s) : await read(env, s, { rev: q.has('rev') ? n('rev') : null, before: n('before') })) }, 200, noCache);
    } catch (e) { return json({ success: false, error: 'The chat could not be opened. Please try again.' }, 500, noCache); }
}
export async function onRequestPost({ request, env }) {
    try {
        const s = await open(request, env); if (s instanceof Response) return s;
        let b; try { b = await request.json(); } catch (e) { b = null; }
        if (!b || typeof b !== 'object') return json({ success: false, error: 'Invalid request body.' }, 400);
        const origin = new URL(request.url).origin;
        const r = b.action === 'NICK' ? await setNick(env.TRAINING_DB, s, b.nick) : b.action === 'SEND' ? await send(env, s, b, origin) : await act(env, s, b, origin);
        return r.ok ? json({ success: true, waiting: r.waiting }, 200, noCache) : json({ success: false, code: r.code, error: r.error }, r.status || 400, noCache);
    } catch (e) { return json({ success: false, error: 'That did not work. Please try again.' }, 500, noCache); }
}
