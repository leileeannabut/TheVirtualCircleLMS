// 💬 The live chat for visitors (functions/api/visitor-chat.js), with the mail stubbed (nothing leaves the machine):
//   • the first message needs a name and a real-looking email; it goes to a person and the team is emailed once; the AI is never asked
//   • the inbox shows the visitor by name with their email; a reply reaches that browser only; no hand-back to the assistant
//   • only a hash of the browser's token is stored, and no IP address; limits on new chats, messages and size; the trap field
// Run: node --no-warnings .github/scripts/visitor-chat.mjs   (from the repository root)
import { DatabaseSync } from 'node:sqlite';
import * as visitor from '../../functions/api/visitor-chat.js';
import * as chat from '../../functions/api/chat.js';
import { createSessionToken, upsertSessionHeartbeat } from '../../functions/_utils.js';

const sql = new DatabaseSync(':memory:');
sql.exec(`CREATE TABLE users (id TEXT, username TEXT, status TEXT, user_type TEXT, first_name TEXT, mi TEXT, last_name TEXT, suffix TEXT, email TEXT);
CREATE TABLE heartbeats (username TEXT PRIMARY KEY, full_name TEXT, batch_id TEXT, user_type TEXT, current_case TEXT, last_seen TEXT);
CREATE TABLE site_state (id INTEGER PRIMARY KEY, locked INTEGER, locked_by_batch TEXT, paused INTEGER);
CREATE TABLE activity_log (actor_username TEXT, actor_batch TEXT, action TEXT, details TEXT);
INSERT INTO users VALUES ('3','lei','Approved','Admin','Lei','','Abut','','');`);
const stmt = (q) => { let a = []; const o = { bind: (...x) => { a = x; return o; }, run: async () => { const r = sql.prepare(q).run(...a); return { meta: { changes: r.changes, last_row_id: Number(r.lastInsertRowid) } }; }, first: async () => sql.prepare(q).get(...a) || null, all: async () => ({ results: sql.prepare(q).all(...a) }) }; return o; };
const batch = async (list) => { const out = []; for (const x of list) out.push(await x.run()); return out; };
const env = { DB: { prepare: stmt, batch }, TRAINING_DB: { prepare: stmt, batch }, SESSION_SECRET: 'test-secret', ANTHROPIC_API_KEY: 'sk-test', POSTMARK_SERVER_TOKEN: 'pm', EMAIL_FROM: 'portal@x.test' };
const mail = []; let ai = 0;
globalThis.fetch = async (url, init = {}) => {
    if (String(url).startsWith('https://api.postmarkapp.com/')) { mail.push(JSON.parse(init.body)); return new Response(JSON.stringify({ ErrorCode: 0 }), { status: 200 }); }
    ai++; throw new Error('no network in this check: ' + url);
};
let failed = 0;
const check = (ok, what) => { console.log((ok ? 'PASS ' : 'FAIL ') + what); if (!ok) failed++; };
const site = 'https://portal.example';
const call = async (cookie, method, body, qs = '', ip = '203.0.113.9', origin = site) => {
    const headers = { Origin: origin, 'Content-Type': 'application/json', 'CF-Connecting-IP': ip }; if (cookie) headers.Cookie = cookie;
    const request = new Request(site + '/api/visitor-chat' + qs, { method, headers, body: body ? JSON.stringify(body) : undefined });
    const r = await (method === 'GET' ? visitor.onRequestGet : visitor.onRequestPost)({ request, env });
    return { status: r.status, body: await r.json(), set: r.headers.get('Set-Cookie') || '' };
};
const lei = { username: 'lei', userType: 'Admin', batchId: 'B1', fullName: 'Lei Abut' };
await upsertSessionHeartbeat(env.DB, lei);
const team = async (method, body, qs = '') => {
    const request = new Request(site + '/api/chat' + qs, { method, headers: { Origin: site, Cookie: 'tvc_session=' + await createSessionToken(lei, env.SESSION_SECRET) }, body: body ? JSON.stringify(body) : undefined });
    const r = await (method === 'GET' ? chat.onRequestGet : chat.onRequestPost)({ request, env }); return { status: r.status, body: await r.json() };
};
const count = (t) => sql.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get().n;

let r = await call('', 'GET');
check(r.status === 200 && r.body.thread === null, 'a new visitor has no chat');
r = await call('', 'POST', { text: 'Hello' });
check(r.status === 400 && r.body.needDetails && !r.set, 'the first message needs a name');
check((await call('', 'POST', { name: 'Mia', email: 'nope', text: 'Hello' })).status === 400, 'and a real-looking email');
check((await call('', 'POST', { name: 'Mia', email: 'mia@x.test', text: '  ' })).status === 400, 'an empty message is refused');
check((await call('', 'POST', { name: 'Mia', email: 'mia@x.test', text: 'Hi' }, '', '203.0.113.9', 'https://evil.example')).status === 403, 'another site cannot post');
r = await call('', 'POST', { name: 'Bot', email: 'b@x.test', text: 'Buy', website: 'http://spam' });
check(r.status === 200 && !r.set && count('chat_visitors') === 0 && mail.length === 0, 'a filled trap field keeps nothing');

r = await call('', 'POST', { name: 'Mia <b>', email: 'Mia@X.test', text: 'How much is the Full Suite?', page: '/hire.html' });
const mia = r.set.split(';')[0];
check(r.status === 200 && r.body.thread.waiting && r.body.messages[0].role === 'user' && r.body.messages[1].role === 'system', 'the first message goes straight to a person');
check(/^tvc_visitor_chat=[0-9a-f]{64};/.test(r.set) && /HttpOnly/.test(r.set) && /Secure/.test(r.set) && /SameSite=Lax/.test(r.set), 'the browser gets an HttpOnly, Secure cookie');
const row = sql.prepare(`SELECT * FROM chat_visitors`).get();
check(row.name === 'Mia b' && row.email === 'mia@x.test' && !JSON.stringify(row).includes(mia.split('=')[1]) && !JSON.stringify(row).includes('203.0.113'), 'only a hash of the token is stored, and no IP address');
check(mail.length === 1 && /Live chat: Mia b/.test(mail[0].Subject) && /mia@x\.test/.test(mail[0].TextBody) && /chat-inbox\.html\?thread=1/.test(mail[0].TextBody) && !/visitor:/.test(mail[0].TextBody), 'the team is emailed, with the email address and a link');
r = await call(mia, 'POST', { text: 'Are you there?' });
check(r.status === 200 && r.body.messages.length === 1 && mail.length === 1 && !r.set, 'a second message needs no details and does not email again at once');

r = await team('GET', null, '?view=inbox');
check(r.body.waiting === 1 && r.body.threads[0].name === 'Mia b (website visitor)', 'the inbox lists the visitor, waiting');
r = await team('GET', null, '?view=inbox&thread=1');
check(r.body.thread.visitor && r.body.thread.email === 'mia@x.test' && /not signed in/.test(r.body.record) && /hire\.html/.test(r.body.record), 'the chat shows who they said they are and the page');
r = await team('POST', { action: 'REPLY', thread: 1, text: 'Hi Mia, it is Lei.' });
check(r.status === 200 && r.body.thread.agent === 'Lei Abut', 'the team replies');
check((await team('POST', { action: 'HAND_BACK', thread: 1 })).status === 400, 'a visitor is not handed to the assistant');
r = await call(mia, 'GET', null, '?since=0');
check(r.body.unread === 1 && r.body.messages.some((m) => m.role === 'admin' && m.author === 'Lei Abut'), 'the reply reaches the visitor, unread');
check((await call(mia, 'GET', null, '?since=0&seen=1')).body.unread === 0, 'opening the chat marks it read');

r = await call('', 'POST', { name: 'Ben', email: 'ben@x.test', text: 'Hi' });
const ben = r.set.split(';')[0];
r = await call(ben, 'GET', null, '?since=0');
check(!JSON.stringify(r.body).includes('Full Suite'), 'another visitor sees only their own chat');
check((await call('tvc_visitor_chat=' + row.id.slice(8), 'GET')).body.thread === null, 'the stored hash does not open a chat');

await team('POST', { action: 'CLOSE', thread: 1 });
r = await call(mia, 'POST', { text: 'One more thing' });
check(r.status === 200 && r.body.thread.id !== 1 && r.body.thread.waiting, 'writing after a close starts a new chat, with no details asked again');

check((await call('', 'POST', { name: 'C', email: 'c@x.test', text: 'x'.repeat(9000) })).status === 413, 'an oversized message is refused');
check((await call('', 'POST', { name: 'C', email: 'c@x.test', text: 'Hi' })).status === 200 && (await call('', 'POST', { name: 'D', email: 'd@x.test', text: 'Hi' })).status === 429, `more than ${visitor.NEW_PER_CONN} new chats from one connection are refused`);
for (let i = 0; i < chat.MSG_LIMIT; i++) await call(ben, 'POST', { text: 'spam' });
check((await call(ben, 'POST', { text: 'again' })).status === 429, `more than ${chat.MSG_LIMIT} messages in 10 minutes are refused`);
for (let i = 0; i < visitor.DAY_CAP; i++) sql.prepare(`INSERT INTO chat_visitors (id, name, email) VALUES (?, 'x', 'x@x.test')`).run('visitor:t' + i);
check((await call('', 'POST', { name: 'E', email: 'e@x.test', text: 'Hi' }, '', '198.51.100.7')).status === 429, 'the daily cap on new chats holds');
check(ai === 0, 'the AI was never asked');

console.log(failed ? `\n${failed} failed` : '\nVisitor live chat test passed.');
process.exit(failed ? 1 : 0);
