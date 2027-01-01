// 💬 The Help Chat (functions/api/chat.js), with the AI and the mail stubbed (nothing leaves the machine):
//   • a learner's message is answered by the bot in the same request; the bot is told the portal guide, the live Suites and prices,
//     the learner's OWN record and, on an unlocked lesson, its content (never a locked lesson's, never another learner's record)
//   • a question about paying, or "talk to a person", goes straight to a person without the AI; so does anything the bot hands off
//   • a hand-off emails the team once (and again for a new message in a waiting chat only after CHAT_EMAIL_MINUTES)
//   • while a person has the chat the bot stays quiet; an admin takes over, replies, hands back (the bot answers again) and closes
//   • learners see only their own chat; only admins see the inbox or take over; limits on message length and rate
// Run: node --no-warnings .github/scripts/chat.mjs   (from the repository root)
import { DatabaseSync } from 'node:sqlite';
import * as chat from '../../functions/api/chat.js';
import { createSessionToken, upsertSessionHeartbeat } from '../../functions/_utils.js';

const sql = new DatabaseSync(':memory:');
sql.exec(`CREATE TABLE users (id TEXT, username TEXT, status TEXT, user_type TEXT, first_name TEXT, mi TEXT, last_name TEXT, suffix TEXT, email TEXT);
CREATE TABLE heartbeats (username TEXT PRIMARY KEY, full_name TEXT, batch_id TEXT, user_type TEXT, current_case TEXT, last_seen TEXT);
CREATE TABLE site_state (id INTEGER PRIMARY KEY, locked INTEGER, locked_by_batch TEXT, paused INTEGER);
CREATE TABLE activity_log (actor_username TEXT, actor_batch TEXT, action TEXT, details TEXT);
CREATE TABLE topics (key TEXT PRIMARY KEY, name TEXT, sort_order INTEGER);
CREATE TABLE trainee_topic_access (trainee_username TEXT, topic_key TEXT, status TEXT, requested_at TEXT, decided_at TEXT, decided_by TEXT, PRIMARY KEY (trainee_username, topic_key));
CREATE TABLE prices (item TEXT PRIMARY KEY, php INTEGER, usd INTEGER);
CREATE TABLE payments (id INTEGER PRIMARY KEY, username TEXT, item TEXT, item_label TEXT, currency TEXT, amount INTEGER, method TEXT, status TEXT, submitted_at TEXT);
INSERT INTO topics VALUES ('VA FOUNDATIONS','VA Foundational Suite',0), ('CM TRAINING','Case Management Suite',4);
INSERT INTO prices VALUES ('topic:CM TRAINING', 29900, 900), ('suite', 299900, 9900);
INSERT INTO users VALUES ('1','ann','Approved','Trainee','Ann','','Cruz','','ann@x.test'), ('2','bob','Approved','Trainee','Bob','','Reyes','',''), ('3','lei','Approved','Admin','Lei','','Abut','','');
INSERT INTO trainee_topic_access VALUES ('ann','VA FOUNDATIONS','Approved',NULL,NULL,NULL);
INSERT INTO payments VALUES (1,'ann','topic:CM TRAINING','Case Management Suite','PHP',29937,'GCash','Submitted',datetime('now')), (2,'bob','suite','Full Suite','PHP',299911,'GoTyme','Verified',datetime('now'));`);
const stmt = (q) => { let a = []; const o = { bind: (...x) => { a = x; return o; }, run: async () => { const r = sql.prepare(q).run(...a); return { meta: { changes: r.changes, last_row_id: Number(r.lastInsertRowid) } }; }, first: async () => sql.prepare(q).get(...a) || null, all: async () => ({ results: sql.prepare(q).all(...a) }) }; return o; };
const LESSON = { title: 'VA Foundations 1: Welcome to the VA World', slides: [{ title: 'What Is a Virtual Assistant?', blocks: [{ type: 'p', text: 'A remote professional SECRET-LESSON-MARKER' }], notes: 'Notes here.' }, { layout: 'kc', title: 'Knowledge Check', blocks: [] }] };
const LOCKED = { title: 'Case Management Day 1', slides: [{ title: 'Locked', blocks: [{ type: 'p', text: 'LOCKED-LESSON-MARKER' }] }] };
const ASSETS = { fetch: async (u) => {
    const p = new URL(u).pathname;
    if (p === '/decks/data/index.json') return new Response(JSON.stringify([{ slug: 'va-foundations-01-welcome-to-the-va-world', title: LESSON.title, track: 'VA FOUNDATIONS' }, { slug: 'case-management-training-day-1', title: LOCKED.title, track: 'CM TRAINING' }]));
    if (p === '/decks/data/va-foundations-01-welcome-to-the-va-world.json') return new Response(JSON.stringify(LESSON));
    if (p === '/decks/data/case-management-training-day-1.json') return new Response(JSON.stringify(LOCKED));
    return new Response('no', { status: 404 }); } };
const batch = async (list) => { const out = []; for (const x of list) out.push(await x.run()); return out; };
const env = { DB: { prepare: stmt, batch }, TRAINING_DB: { prepare: stmt, batch }, SESSION_SECRET: 'test-secret', ANTHROPIC_API_KEY: 'sk-test', POSTMARK_SERVER_TOKEN: 'pm', EMAIL_FROM: 'portal@x.test', ASSETS };

// the AI and the mail, stubbed
const aiCalls = [], mail = [];
let nextAi = { reply: 'The Case Management Suite teaches case work.', handoff: false };
globalThis.fetch = async (url, init = {}) => {
    if (String(url).startsWith('https://api.anthropic.com/')) { aiCalls.push(JSON.parse(init.body)); return new Response(JSON.stringify({ content: [{ type: 'text', text: JSON.stringify(nextAi) }], stop_reason: 'end_turn', usage: { input_tokens: 10, output_tokens: 10 } }), { status: 200 }); }
    if (String(url).startsWith('https://api.postmarkapp.com/')) { mail.push(JSON.parse(init.body)); return new Response(JSON.stringify({ ErrorCode: 0 }), { status: 200 }); }
    throw new Error('no network in this check: ' + url);
};

let failed = 0;
const check = (ok, what) => { console.log((ok ? 'PASS ' : 'FAIL ') + what); if (!ok) failed++; };
const S = (username, userType, fullName) => ({ username, userType, batchId: 'B1', fullName });
const ann = S('ann', 'Trainee', 'Ann Cruz'), bob = S('bob', 'Trainee', 'Bob Reyes'), lei = S('lei', 'Admin', 'Lei Abut');
for (const s of [ann, bob, lei]) await upsertSessionHeartbeat(env.DB, { username: s.username, fullName: s.fullName, batchId: 'B1', userType: s.userType });
const call = async (who, method, body, qs = '') => {
    const headers = { Origin: 'https://portal.example', 'Content-Type': 'application/json' };
    if (who) headers.Cookie = 'tvc_session=' + await createSessionToken(who, env.SESSION_SECRET);
    const request = new Request('https://portal.example/api/chat' + qs, { method, headers, body: body ? JSON.stringify(body) : undefined });
    const res = await (method === 'GET' ? chat.onRequestGet : chat.onRequestPost)({ request, env });
    return { status: res.status, body: await res.json() };
};
const sys = () => aiCalls[aiCalls.length - 1].system || '';

let r = await call(null, 'GET');
check(r.status === 401, 'signed out: no chat');
r = await call(ann, 'GET');
check(r.status === 200 && r.body.thread === null, 'a learner with no chat yet');

// the bot answers
r = await call(ann, 'POST', { action: 'SEND', text: 'What does the Case Management Suite cost?' });
check(r.status === 200 && r.body.messages.length === 2 && r.body.messages[0].role === 'user' && r.body.messages[1].role === 'bot' && /case work/.test(r.body.messages[1].text) && r.body.thread.status === 'bot', 'the bot answers in the same request');
check(/TVC Help/.test(sys()) && /Case Management Suite · ₱299/.test(sys()) && /Full Suite \(everything\) · ₱2,999/.test(sys()) && /VA Foundations 1: Welcome/.test(sys()), 'it is told the portal guide, the live Suites, their prices and the lessons');
check(/Unlocked Suites: VA Foundational Suite/.test(sys()) && /GCash · waiting to be checked/.test(sys()) && !/GoTyme/.test(sys()) && !/Bob/.test(sys()), 'it is told the learner\'s OWN record (their pending GCash payment), never another learner\'s');
check(/LESSON CONTENT: none/.test(sys()), 'off a lesson, no lesson content');
r = await call(ann, 'POST', { action: 'SEND', text: 'Explain this lesson simply', lesson: 'va-foundations-01-welcome-to-the-va-world' });
check(/SECRET-LESSON-MARKER/.test(sys()) && !/Knowledge Check/.test(sys().split('LESSON CONTENT (the lesson')[1] || 'Knowledge Check'), 'on an unlocked lesson, the tutor gets the lesson\'s content (and nothing of its Knowledge Check)');
r = await call(ann, 'POST', { action: 'SEND', text: 'Explain this one', lesson: 'case-management-training-day-1' });
check(!/LOCKED-LESSON-MARKER/.test(sys()), 'a lesson the learner hasn\'t unlocked is never given to the tutor');
check(aiCalls[aiCalls.length - 1].messages.some((m) => /Explain this lesson simply/.test(m.content)), 'the conversation so far goes with each question');
check(mail.length === 0, 'answering by itself emails nobody');

// payments and "a person": straight to the team, without the AI
const ai0 = aiCalls.length;
r = await call(ann, 'POST', { action: 'SEND', text: 'Paano magbayad sa GCash?' });
check(r.body.thread.status === 'human' && r.body.thread.waiting && /team/.test(r.body.messages[1].text) && aiCalls.length === ai0, 'a question about paying goes to a person, without asking the AI');
check(mail.length === 1 && /Help Chat: Ann Cruz needs a person/.test(mail[0].Subject) && /A question about paying/.test(mail[0].TextBody) && /chat-inbox\.html\?thread=/.test(mail[0].TextBody), 'the team is emailed once, with why and a link to the chat');
r = await call(ann, 'POST', { action: 'SEND', text: 'Hello? Still there?' });
check(r.body.messages.length === 1 && aiCalls.length === ai0, 'while it waits for a person, the bot stays quiet');
check(mail.length === 1, 'a second message soon after doesn\'t email again (at most every 30 minutes)');
sql.exec(`UPDATE chat_threads SET emailed_at = datetime('now', '-31 minutes')`);
await call(ann, 'POST', { action: 'SEND', text: 'Any update?' });
check(mail.length === 2 && /is waiting/.test(mail[1].Subject), 'after 30 minutes, a new message emails the team again');

// the inbox
check((await call(ann, 'GET', null, '?view=inbox')).status === 403, 'a learner cannot open the inbox');
check((await call(bob, 'POST', { action: 'TAKE_OVER', thread: 1 })).status === 403, 'a learner cannot take a chat over');
r = await call(lei, 'GET', null, '?view=inbox');
check(r.status === 200 && r.body.waiting === 1 && r.body.threads[0].name === 'Ann Cruz' && r.body.threads[0].waiting && r.body.threads[0].unread >= 3, 'the inbox lists the waiting chat first, with the learner\'s name and unread count');
r = await call(lei, 'GET', null, '?view=inbox&thread=1');
check(r.body.messages.length >= 9 && /Unlocked Suites/.test(r.body.record) && r.body.thread.reason === 'A question about paying', 'an admin opens the chat with the whole conversation and the learner\'s record');
r = await call(lei, 'POST', { action: 'REPLY', thread: 1, text: 'Hi Ann, it\'s Lei. Your GCash payment is being checked today.' });
check(r.status === 200 && r.body.messages[0].role === 'system' && /Lei Abut from The Virtual Circle joined/.test(r.body.messages[0].text) && r.body.messages[1].role === 'admin' && r.body.thread.agent === 'Lei Abut', 'replying takes the chat over and the learner is told who joined');
r = await call(ann, 'GET', null, '?since=0');
check(r.body.unread === 1 && r.body.messages.some((m) => m.role === 'admin' && m.author === 'Lei Abut') && r.body.thread.agent === 'Lei Abut', 'the learner sees the reply in their chat (and an unread count)');
r = await call(ann, 'GET', null, '?since=0&seen=1');
check(r.body.unread === 0 && (await call(ann, 'GET', null, '?since=0')).body.unread === 0, 'opening the chat marks it read');
const ai1 = aiCalls.length;
r = await call(ann, 'POST', { action: 'SEND', text: 'Thank you!' });
check(r.body.messages.length === 1 && aiCalls.length === ai1, 'while a person has the chat, the bot stays quiet');
r = await call(lei, 'POST', { action: 'HAND_BACK', thread: 1 });
check(r.body.thread.status === 'bot' && /handed the chat back/.test(r.body.messages[0].text), 'handing back');
r = await call(ann, 'POST', { action: 'SEND', text: 'What is the Skills Lab?' });
check(r.body.messages[1].role === 'bot' && aiCalls.length === ai1 + 1, 'after a hand-back, the bot answers again');

// the bot hands off by itself
nextAi = { reply: 'I\'m not sure about certificates.', handoff: true, reason: 'Certificate question' };
r = await call(ann, 'POST', { action: 'SEND', text: 'When do I get my certificate?' });
check(r.body.thread.waiting && /team/.test(r.body.messages[1].text) && mail.some((m) => /Certificate question/.test(m.TextBody)), 'when the bot can\'t answer, it hands off and the team is emailed with its reason');
nextAi = { reply: 'ok', handoff: false };

// one learner, one chat; others can't see it
r = await call(bob, 'GET', null, '?since=0');
check(r.body.thread === null, 'another learner sees none of Ann\'s chat');
r = await call(bob, 'POST', { action: 'HUMAN' });
check(r.body.thread.waiting && r.body.thread.id !== 1, '"Talk to a person" starts a hand-off in their own chat');
r = await call(lei, 'POST', { action: 'CLOSE', thread: r.body.thread.id });
check(r.body.thread.status === 'closed', 'an admin closes a chat');
r = await call(bob, 'POST', { action: 'SEND', text: 'Hi again' });
check(r.body.thread.status === 'bot' && r.body.messages[1].role === 'bot', 'a new message after a close starts a fresh chat with the bot');
r = await call(ann, 'POST', { action: 'NEW' });
check(r.body.thread.status === 'bot' && sql.prepare(`SELECT status FROM chat_threads WHERE id = 1`).get().status === 'closed', 'a learner can start a new chat');
check((await call(lei, 'POST', { action: 'SEND', text: 'hi' })).status === 403, 'admins answer from the inbox, not the learner chat');

// limits
r = await call(ann, 'POST', { action: 'SEND', text: '   ' });
check(r.status === 400, 'an empty message is refused');
r = await call(ann, 'POST', { action: 'SEND', text: 'x'.repeat(5000) });
check(r.status === 200 && sql.prepare(`SELECT MAX(LENGTH(text)) AS n FROM chat_messages WHERE role = 'user'`).get().n === chat.MAX_TEXT, `a long message is cut to ${chat.MAX_TEXT} characters`);
for (let i = 0; i < chat.MSG_LIMIT; i++) sql.prepare(`INSERT INTO chat_messages (thread_id, role, text) VALUES ((SELECT MAX(id) FROM chat_threads WHERE username = 'ann'), 'user', 'spam')`).run();
r = await call(ann, 'POST', { action: 'SEND', text: 'one more' });
check(r.status === 429, `more than ${chat.MSG_LIMIT} messages in 10 minutes are refused`);
check(chat.PAYMENT_RE.test('how do I pay?') && chat.PAYMENT_RE.test('I already paid but it is locked') && !chat.PAYMENT_RE.test('how much is the CM Suite?'), 'paying questions go to a person; a price question doesn\'t');

// on a lesson about payments, the lesson's own words stay with the tutor; the learner's own payment still goes to a person
check(!chat.isPaymentQuestion('What is a refund request in this lesson?', true) && chat.isPaymentQuestion('I already paid but it is locked', true) && chat.isPaymentQuestion('how do I pay?', true) && chat.isPaymentQuestion('refund please', false), 'on a lesson, only their own payment goes to a person');
// an answer cut off, or wrapped in words, is never shown as raw JSON
check(chat.readAnswer('```json\n{"reply":"Hi","handoff":false}\n```').reply === 'Hi' && chat.readAnswer('{"reply":"Line one\\nand mo').reply === 'Line one\nand mo' && chat.readAnswer('Plain words').reply === 'Plain words' && chat.readAnswer('{"rep').reply === '', 'a cut-off or wrapped answer still reads as a sentence');
// waiting counts for the dashboard, and back to the assistant while nobody has joined
sql.prepare(`DELETE FROM chat_messages WHERE text = 'spam'`).run();
const waiting = async () => (await call(lei, 'GET', null, '?view=waiting')).body.waiting, w0 = await waiting();
r = await call(bob, 'POST', { action: 'HUMAN' }); const bobs = r.body.thread.id;
check(await waiting() === w0 + 1 && (await call(bob, 'GET', null, '?view=waiting')).status === 403, 'the dashboard counts the chats waiting; a learner cannot ask');
r = await call(bob, 'POST', { action: 'BOT' });
check(r.body.thread.status === 'bot' && await waiting() === w0, 'nobody has joined: the learner goes back to the assistant');
r = await call(bob, 'POST', { action: 'SEND', text: 'What does the Case Management Suite teach?' });
check(r.body.messages.some((m) => m.role === 'bot'), 'and it answers again');
await call(bob, 'POST', { action: 'HUMAN' }); await call(lei, 'POST', { action: 'TAKE_OVER', thread: bobs });
r = await call(bob, 'POST', { action: 'BOT' });
check(r.body.thread.status === 'human', 'once a person has joined, the chat stays with them');
// an answer in a chat the learner has since replaced would never be seen
await call(bob, 'POST', { action: 'NEW' });
r = await call(lei, 'POST', { action: 'REPLY', thread: bobs, text: 'Hello?' });
check(r.status === 409 && r.body.newer && r.body.newer !== bobs, 'a reply to a replaced chat points to the newer one');
// a long chat shows its newest messages
const cur = r.body.newer; for (let i = 0; i < 230; i++) sql.prepare(`INSERT INTO chat_messages (thread_id, role, text) VALUES (?, 'bot', ?)`).run(cur, 'm' + i);
r = await call(bob, 'GET', null, '?since=0');
check(r.body.messages.length === 200 && r.body.messages[199].text === 'm229', 'a long chat shows its newest 200 messages, in order');

console.log(failed ? `\n${failed} failed` : '\nHelp Chat test passed (bot answers with the learner\'s own record and lessons, payment hand-offs, emails, take over and hand back, privacy, limits).');
process.exit(failed ? 1 : 0);
