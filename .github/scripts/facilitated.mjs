// 🧑‍🏫 Facilitated sessions: weekends only, one person a slot, the owner is emailed, ₱1,000 at the normal checkout after an admin
// accepts, confirmed by the payment, cancelled by its refund. Run: node --no-warnings .github/scripts/facilitated.mjs
import { DatabaseSync } from 'node:sqlite';
const R = new URL('../../', import.meta.url), load = (p) => import(new URL(p, R).href);
const F = await load('functions/_facilitated.js'), api = await load('functions/api/facilitated.js'), pay = await load('functions/api/payments.js'), dec = await load('functions/api/payment-decision.js'), promo = await load('functions/_promo.js'), u = await load('functions/_utils.js');
let bad = 0; const check = (ok, m) => { console.log((ok ? 'PASS ' : 'FAIL ') + m); if (!ok) bad++; };
const d1 = (s) => ({ prepare: (q) => { let a = []; const o = { bind: (...x) => { a = x; return o; }, run: async () => { const r = s.prepare(q).run(...a); return { meta: { changes: r.changes, last_row_id: Number(r.lastInsertRowid) } }; }, first: async () => s.prepare(q).get(...a) ?? null, all: async () => ({ results: s.prepare(q).all(...a) }) }; return o; } });
const acc = new DatabaseSync(':memory:'), trn = new DatabaseSync(':memory:'), mail = [];
globalThis.fetch = async (url, i) => { if (!String(url).startsWith('https://api.postmarkapp.com/')) throw new Error('no network'); mail.push(JSON.parse(i.body)); return new Response('{"ErrorCode":0}'); };
acc.exec(`CREATE TABLE users (id INTEGER PRIMARY KEY, username TEXT, first_name TEXT, mi TEXT, last_name TEXT, suffix TEXT, email TEXT, status TEXT, user_type TEXT, batch_id TEXT);
CREATE TABLE heartbeats (username TEXT PRIMARY KEY, full_name TEXT, batch_id TEXT, user_type TEXT, current_case TEXT, last_seen TEXT); CREATE TABLE site_state (id INTEGER PRIMARY KEY, locked INTEGER, locked_by_batch TEXT, paused INTEGER); INSERT INTO site_state VALUES (1,0,NULL,0);
INSERT INTO users VALUES (1,'nora','Nora',NULL,'New',NULL,'nora@x.example','Approved','Trainee','B1'),(2,'paolo','Paolo',NULL,'Cruz',NULL,'paolo@x.example','Approved','Trainee','B1'),(3,'boss','Ada',NULL,'Min',NULL,'a@x.example','Approved','Admin','B1');
INSERT INTO heartbeats SELECT username, first_name, 'B1', user_type, NULL, datetime('now') FROM users; INSERT INTO heartbeats VALUES ('${u.MASTER_USERNAME}','M','','Admin',NULL,datetime('now'));`);
trn.exec(`CREATE TABLE topics (key TEXT PRIMARY KEY, name TEXT); CREATE TABLE activity_log (actor_username TEXT, actor_batch TEXT, action TEXT, details TEXT); CREATE TABLE trainee_topic_access (trainee_username TEXT, topic_key TEXT, status TEXT, requested_at TEXT, decided_at TEXT, decided_by TEXT, PRIMARY KEY (trainee_username, topic_key));`);
const env = { DB: d1(acc), TRAINING_DB: d1(trn), SESSION_SECRET: 's', POSTMARK_SERVER_TOKEN: 't', EMAIL_FROM: 'f@x.example' };
const O = 'https://p.example', type = { nora: 'Trainee', paolo: 'Trainee', boss: 'Admin', [u.MASTER_USERNAME]: 'Admin' };
const call = async (mod, who, body, q = '') => { const c = who ? { Cookie: 'tvc_session=' + await u.createSessionToken({ username: who, userType: type[who], fullName: who, batchId: 'B1' }, 's') } : {};
    const r = await (body ? mod.onRequestPost : mod.onRequestGet)({ request: new Request(O + '/api/x' + q, { method: body ? 'POST' : 'GET', headers: { ...c, Origin: O }, body: body ? JSON.stringify(body) : undefined }), env }); return { status: r.status, ...(await r.json()) }; };
const ask = (who, day, hour, topic = 'Practice calls') => call(api, who, { action: 'REQUEST', day, hour, topic }), row = (id) => trn.prepare('SELECT * FROM facilitated_sessions WHERE id = ?').get(id);

const now = Date.parse('2026-12-31T17:00:00Z');   // already January 1 in Manila
check(F.manilaToday(now) === '2027-01-01' && F.openDays(now)[0] === '2027-01-09' && F.openDays(now).every((d) => [0, 6].includes(new Date(d + 'T00:00:00Z').getUTCDay())), 'every day offered is a Saturday or Sunday, by the Manila calendar');
check(!F.isWeekend('2027-01-08') && F.isWeekend('2027-01-09') && F.isWeekend('2027-01-10') && !F.isWeekend('2027-01-11') && !F.isWeekend('2027-02-30') && !F.isWeekend('x'), 'Friday and Monday are refused, and so are made-up dates');
check(F.whenText({ day: '2027-01-09', hour: 13 }) === 'Saturday, January 9, 2027, 1:00 PM (Manila time)' && F.calendarLink({ day: '2027-01-09', hour: 13, topic: 'x' }).includes('20270109T050000Z%2F20270109T060000Z'), 'the calendar link is the right hour');

check((await call(api, '')).status === 401, 'signed out: refused');
let d = await call(api, 'nora'); const [A, B, C] = d.days;
check(d.fee === 100000 && d.days.length >= 14 && d.mine.length === 0, 'a trainee sees the ₱1,000 fee and the open weekend days');
const friday = new Date(Date.parse(d.days.find((x) => new Date(x + 'T00:00:00Z').getUTCDay() === 6) + 'T00:00:00Z') - 864e5).toISOString().slice(0, 10);
check((await ask('nora', friday, 10)).error.includes('Saturdays and Sundays only'), 'a weekday is refused by the server');
check((await ask('nora', A, 12)).status === 400 && (await ask('nora', '2020-01-04', 10)).status === 400 && (await ask('nora', A, 10, '')).status === 400, 'an hour not offered, a past weekend and no topic are refused');
check((await ask('boss', A, 10)).status === 403, 'an admin does not request');
d = await ask('nora', A, 10, 'Lien lesson 2\r\nBcc: x'); const id = d.id;
check(d.success && mail.length === 1 && mail[0].To === 'thevirtualcirclevabootcamp@gmail.com' && /^Session request: nora, (Saturday|Sunday)/.test(mail[0].Subject) && mail[0].TextBody.includes('Lien lesson 2 Bcc: x') && mail[0].TextBody.includes(O + '/facilitated.html'), 'the owner is emailed at once, with who, when, what and the link');
check((await ask('paolo', A, 10)).status === 409 && (await call(api, 'paolo')).taken.includes(A + '|10'), 'the same hour cannot be asked for twice');
await ask('nora', B, 10); check((await ask('nora', C, 10)).status === 409, 'two sessions coming up at most');

const start = (who, sid, method = 'GCash') => call(pay, who, { action: 'START', item: 'session:' + sid, method });
await call(pay, u.MASTER_USERNAME, { action: 'SET_SETTINGS', gcash: { number: '0917 123 4567' } });
check((await start('nora', id)).status === 409, 'nothing to pay before it is accepted');
check((await call(api, 'nora', { action: 'ACCEPT', id })).status === 403 && (await call(api, 'paolo', { action: 'CANCEL', id })).status === 404 && (await call(api, 'nora', null, '?view=all')).status === 403, "a trainee cannot accept, touch someone else's, or see the list");
check((await call(api, 'boss', { action: 'ACCEPT', id, link: 'javascript:alert(1)' })).status === 400, 'the meeting link must be https');
mail.length = 0; d = await call(api, 'boss', { action: 'ACCEPT', id, link: 'https://meet.example/abc' });
check(d.success && !d.mail && mail[0].To === 'nora@x.example' && mail[0].TextBody.includes('₱1,000') && !mail[0].TextBody.includes('meet.example'), 'accepted: the trainee is emailed to pay, without the meeting link');
d = await call(api, 'nora'); check(d.mine.find((m) => m.id === id).status === 'Accepted' && !d.mine.some((m) => m.link), 'the link waits until it is paid');
// a friend's first-Suite discount is not for this, and is not used up by it
trn.exec(`INSERT INTO referrals (referred, referrer) VALUES ('nora', 'paolo')`);
check((await start('paolo', id)).status === 404, "nobody pays for another trainee's session");
let st = await start('nora', id); check(st.success && st.base === 100000 && st.amount > 100000 && st.amount < 100100 && st.currency === 'PHP', '₱1,000 at checkout, never discounted');
const submit = (s, ref, n) => call(pay, 'nora', { action: 'SUBMIT', item: 'session:' + id, method: 'GCash', code: s.code, reference: ref, sender: '09175550001', receipt: 'data:image/png;base64,' + Buffer.from([0x89, 0x50, 0x4e, 0x47, n]).toString('base64') });
mail.length = 0; d = await submit(st, '1009876543210', 1);
check(d.success && mail.some((m) => /confirm the session/.test(m.TextBody)), 'the owner is emailed the payment to check');
check((await call(api, 'nora', { action: 'CANCEL', id })).status === 409, 'a session with a payment on it is not cancelled by a press');
trn.prepare(`UPDATE facilitated_sessions SET pay_by = '2020-01-01T00:00:00Z' WHERE id = ?`).run(id); await call(api, 'paolo'); check(row(id).status === 'Accepted', 'a payment being checked holds the place past the pay-by time');
mail.length = 0; const p1 = d.id; d = await call(pay, u.MASTER_USERNAME, { action: 'VERIFY', id: p1 });
check(d.success && row(id).status === 'Confirmed' && mail[0].Subject === 'Your facilitated session is confirmed' && mail[0].TextBody.includes('https://meet.example/abc'), 'the payment is verified: confirmed, and the link is emailed');
d = await call(api, 'nora'); check(d.mine.find((m) => m.id === id).link === 'https://meet.example/abc' && d.mine.find((m) => m.id === id).calendar, 'the trainee sees the link and the calendar button');
check(!trn.prepare('SELECT 1 FROM trainee_topic_access').get() && !trn.prepare('SELECT 1 FROM suite_access').get() && !trn.prepare('SELECT paid_at FROM referrals').get().paid_at, 'it unlocks no Suite and counts for no referral');
check((await promo.offerFor(env.TRAINING_DB, 'nora', 'topic:CM TRAINING', null)).kind === 'friend', "the friend's discount on the first Suite is still there");
d = await call(pay, u.MASTER_USERNAME, null, '?view=ledger'); check(d.summary.byKind.session.PHP === st.amount && d.summary.byKind.topic.PHP === 0, 'Finance counts it apart from the Suites');
await call(pay, u.MASTER_USERNAME, { action: 'REFUND', id: p1 }); check(row(id).status === 'Cancelled' && !(await call(api, 'paolo')).taken.includes(A + '|10'), 'refunded: cancelled, and the hour is free again');
// not paid in time
d = await ask('paolo', A, 10); const id2 = d.id; await call(api, 'boss', { action: 'ACCEPT', id: id2 });
trn.prepare(`UPDATE facilitated_sessions SET pay_by = '2020-01-01T00:00:00Z' WHERE id = ?`).run(id2); await call(api, 'nora'); check(row(id2).status === 'Expired', 'not paid in time: the hour opens up again');
mail.length = 0; d = await ask('paolo', A, 11); await call(api, 'boss', { action: 'DECLINE', id: d.id, reason: 'I am away that day.' }); check(row(d.id).status === 'Declined' && mail.at(-1).TextBody.includes('I am away that day.'), 'declined: the trainee is told why');
await call(pay, u.MASTER_USERNAME, { action: 'SET_PRICE', item: 'session', php: '1500', usd: '' }); check((await call(api, 'nora')).fee === 150000 && (await call(pay, 'nora', { action: 'START', item: 'session', method: 'GCash' })).status === 404, 'the fee is changed in Finance, and is never paid for by itself');
if (bad) { console.log(bad + ' check(s) FAILED'); process.exit(1); } console.log('facilitated sessions passed');
