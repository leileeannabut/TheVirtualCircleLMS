// Signing out, a new password and a new username, on the real API code with an in-memory D1:
//  - a copied cookie stops working after Log out, a password reset or a rename; other devices and new sign-ins keep working;
//  - a new username takes all of the person's work with it, and nobody else can take the old one;
//  - every table in functions/ that names its person by username is on update-user.js's list;
// and the submissions, Help Chat, Drive and CASE CIRCLE set-up fixes that go with them.
// Run: node --no-warnings .github/scripts/sessions-rename.mjs
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), F = path.join(ROOT, 'functions');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sessions-')); fs.cpSync(F, path.join(tmp, 'functions'), { recursive: true }); fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
const load = (p) => import(pathToFileURL(path.join(tmp, 'functions', p)).href);
let bad = 0; const ok = (c, what) => { if (!c) { bad++; console.log('FAIL ' + what); } else console.log('ok   ' + what); };
const sql = new DatabaseSync(':memory:'); sql.exec(fs.readFileSync(path.join(ROOT, 'schema.sql'), 'utf8'));
const db = { prepare: (q) => { let a = []; const s = { bind: (...x) => { if (x.length > 100) throw new Error('too many SQL variables'); a = x.map((v) => v === undefined ? null : v); return s; }, first: async () => sql.prepare(q).get(...a) || null, all: async () => ({ results: sql.prepare(q).all(...a) }),
    run: async () => { const r = sql.prepare(q).run(...a); return { meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } }; } }; return s; }, batch: async (l) => { const o = []; for (const s of l) o.push(await s.run()); return o; } };
const env = { DB: db, TRAINING_DB: db, SESSION_SECRET: 'test-secret' };
const U = await load('_utils.js'), api = {};
for (const n of ['me', 'heartbeat', 'logout', 'set-password', 'update-user', 'create-user', 'submissions', 'chat', 'drive', 'sim-results', 'announcement']) api[n] = await load(`api/${n}.js`);
const mw = await load('_middleware.js');
const one = (q, ...a) => sql.prepare(q).get(...a);
const call = async (n, cookie, body, q = '') => { const fn = body === undefined ? api[n].onRequestGet : api[n].onRequestPost;
    const r = await fn({ request: new Request(`https://x/api/${n}${q}`, { method: body === undefined ? 'GET' : 'POST', headers: { cookie: 'tvc_session=' + cookie, 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) }), env, waitUntil() {} }); return { status: r.status, ...(await r.json().catch(() => ({}))), cookie: r.headers.get('set-cookie') }; };
const login = async (username, userType = 'Trainee', extra = {}) => { await new Promise((r) => setTimeout(r, 3)); await U.upsertSessionHeartbeat(db, { username, userType }); return U.createSessionToken({ username, userType, fullName: username, batchId: 'B1', ...extra }, env.SESSION_SECRET); };
const addUser = async (username, type, email) => sql.prepare(`INSERT INTO users (username, first_name, last_name, email, status, user_type, batch_id, password) VALUES (?, 'Ana', 'Cruz', ?, 'Approved', ?, 'B1', ?)`).run(username, email, type, await U.hashPassword('old-password'));
await addUser('ana', 'Trainee', 'ana@example.com'); await addUser('boss', 'Admin', 'boss@example.com');
const signedIn = async (c) => (await call('me', c)).status === 200 && (await call('heartbeat', c, {})).status === 200 && (await U.requireSession(new Request('https://x/', { headers: { cookie: 'tvc_session=' + c } }), env)).ok;

// ---------- signing out ----------
let phone = await login('ana'), laptop = await login('ana');
ok(await signedIn(phone) && await signedIn(laptop), 'two devices are signed in');
await call('logout', phone, {});
ok((await call('me', phone)).status === 401 && (await call('heartbeat', phone, {})).status === 401, 'after Log out a copy of that cookie is refused');
ok(await signedIn(laptop) && !(await U.requireSession(new Request('https://x/', { headers: { cookie: 'tvc_session=' + phone } }), env)).ok, 'the other device stays signed in, the copy does not');
const door = await mw.onRequest({ request: new Request('https://x/trainee-login.html', { headers: { cookie: 'tvc_session=' + phone } }), env, next: async () => new Response('page'), waitUntil() {} });
ok(door.status === 200, 'the sign-in page is shown to it, not the Hub');
// a cookie made before this rule has no sid, and one that was renewed is still the same sign-in
const b64 = (s) => Buffer.from(s).toString('base64url'), sign = async (o) => { const b = b64(JSON.stringify(o)), k = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.SESSION_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return b + '.' + Buffer.from(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(b))).toString('base64url'); };
const t0 = Math.floor(Date.now() / 1000) - 3 * 86400, old = await sign({ username: 'ana', userType: 'Trainee', iat: t0, exp: t0 + 30 * 86400 });
ok(await signedIn(old), 'a cookie from before this change still works');
const renewed = /tvc_session=([^;]+)/.exec((await call('heartbeat', old, {})).cookie)[1];
await call('logout', renewed, {});
ok((await call('me', old)).status === 401 && (await call('me', renewed)).status === 401, 'signing out of a renewed cookie ends the one it came from too');

// ---------- a new password ----------
laptop = await login('ana'); await call('heartbeat', laptop, {});
const boss = await login('boss', 'Admin');
await call('update-user', boss, { userId: 1, password: 'brand-new-1' });
ok((await call('me', laptop)).status === 401 && (await call('heartbeat', laptop, {})).status === 401, 'a password set by an admin ends every earlier sign-in');
laptop = await login('ana'); ok(await signedIn(laptop), 'signing in again works');
await call('set-password', '', { mode: 'forgot', username: 'ana', email: 'ana@example.com', newPassword: 'brand-new-2' });
ok((await call('me', laptop)).status === 401 && await signedIn(await login('ana')), 'so does Forgot password');

// ---------- a new username ----------
await call('chat', await login('ana'), { action: 'HUMAN', text: 'My private question' });
sql.exec(`INSERT INTO certificates (code, username, topic_key) VALUES ('C1', 'ana', 'ea'); INSERT INTO payments (username, item, currency, amount) VALUES ('ana', 'ea', 'PHP', 1); INSERT INTO pings (text, target) VALUES ('hi', 'ana')`);
const before = await login('ana');
let r = await call('update-user', boss, { userId: 1, username: 'ana_new' });
ok(r.success && one(`SELECT username u FROM certificates`).u === 'ana_new' && one(`SELECT username u FROM chat_threads`).u === 'ana_new' && one(`SELECT username u FROM payments`).u === 'ana_new' && one(`SELECT target u FROM pings`).u === 'ana_new', 'certificates, chat, payments and pings follow the new username');
r = await call('create-user', boss, { firstName: 'Some', lastName: 'Stranger', username: 'ana', email: 's@example.com', password: 'stranger-pass', userType: 'Trainee', batchId: 'B100926' });
ok(r.status === 409, 'nobody else can take the old username (' + r.status + ')');
await addUser('ana', 'Trainee', 's@example.com');   // (even if someone did)
ok((await call('me', before)).status === 401, 'an old cookie never opens the account of whoever has the old name'); sql.exec(`DELETE FROM users WHERE username = 'ana'`);
ok((await call('update-user', boss, { userId: 1, username: 'ana' })).success, 'they can have their own old username back');
// every table keyed by a username is on the list
const on = new Set(api['update-user'].KEYED_BY_USERNAME.map(([t, c]) => t + '.' + c)), skip = new Set(['users.username', 'heartbeats.username', 'deleted_users.username', 'retired_usernames.username', 'revoke_jobs.username']);
const files = fs.readdirSync(F, { recursive: true }).filter((f) => f.endsWith('.js')).map((f) => fs.readFileSync(path.join(F, f), 'utf8')).concat(fs.readFileSync(path.join(ROOT, 'schema.sql'), 'utf8')), missing = new Set();
for (const s of files) for (const m of s.matchAll(/CREATE TABLE IF NOT EXISTS (\w+)\s*\(([\s\S]*?)(?:`|;\n)/g)) for (const c of m[2].matchAll(/(?:^|[,(\n])\s*(username|trainee_username|actor_username|referred|referrer|target) TEXT/g)) if (!on.has(m[1] + '.' + c[1]) && !skip.has(m[1] + '.' + c[1])) missing.add(m[1] + '.' + c[1]);
ok(!missing.size, 'every table named by username is moved' + (missing.size ? ': add ' + [...missing].join(', ') + ' to KEYED_BY_USERNAME' : ''));

// ---------- submissions ----------
const ana = await login('ana'), boss2 = await login('boss', 'Admin');
sql.exec(`INSERT INTO activities (id, title, questions, status, open_deadline) VALUES (1, 'Quiz', '[]', 'Published', 1)`);
const send = () => call('submissions', ana, { action: 'SUBMIT', activityId: 1, activityTitle: 'Quiz', notes: 'My answer', answers: [] });
const two = await Promise.all([send(), send()]);
ok(two.every((x) => x.success) && one(`SELECT COUNT(*) n FROM submissions`).n === 1, 'a double press makes one graded row');
ok((await call('submissions', ana, { action: 'SUBMIT', activityId: 1, activityTitle: 'Quiz', notes: 'A better answer', answers: [] })).id > 0 && one(`SELECT COUNT(*) n FROM submissions`).n === 2, 'a changed answer still counts as a new try');
sql.prepare(`UPDATE submissions SET ai_review = ?`).run(JSON.stringify({ traineeCommentary: 'Nice', keyToCorrection: 'K', adminCommentary: 'secret', insights: 'secret', gradingSuggestion: 'secret', suggestedScore: 40 }));
const mine = (await call('submissions', ana)).submissions[0].ai_review, theirs = (await call('submissions', boss2)).submissions[0].ai_review;
ok(mine.traineeCommentary === 'Nice' && !JSON.stringify(mine).includes('secret') && mine.suggestedScore === undefined && theirs.adminCommentary === 'secret', "the grader's notes go to admins only");
for (let i = 0; i < 230; i++) sql.exec(`INSERT INTO submissions (activity_id, trainee_username) VALUES (1, 'ana')`);
const ids = sql.prepare(`SELECT id FROM submissions`).all().map((x) => x.id);
ok((await call('submissions', boss2, { action: 'DELETE_SUBMISSIONS', submissionIds: ids })).deleted === ids.length && one(`SELECT COUNT(*) n FROM submissions`).n === 0, `Delete all works past 100 (${ids.length})`);

// ---------- Help Chat ----------
const thread = one(`SELECT id FROM chat_threads`).id;
await call('chat', boss2, { action: 'REPLY', thread, text: 'Here is your answer' }); await call('chat', boss2, { action: 'CLOSE', thread });
ok(one(`SELECT status s FROM chat_threads WHERE id = ?`, thread).s === 'closed', 'the team replied and closed the chat');
r = await call('chat', ana, undefined, '?seen=1'); ok(r.messages.some((m) => m.text === 'Here is your answer'), 'the learner still gets the reply');
ok((await call('chat', ana, { action: 'HUMAN', text: 'One more thing' })).thread.id !== thread, 'and writing again starts a new chat');

// ---------- small ones ----------
ok(U.getCookie(new Request('https://x/', { headers: { cookie: 'tvc_session=%E0' } }), 'tvc_session') === null, 'a broken cookie reads as signed out');
const nul = await mw.onRequest({ request: new Request('https://x/api/login', { method: 'POST', body: 'null', headers: { 'content-length': '4' } }), env, next: async () => { throw new Error('reached the route'); }, waitUntil() {} });
ok(nul.status === 400, 'a body of null gets a 400');
ok((await call('announcement', boss2, null)).status === 400, 'and so does one that is not an object');
await call('sim-results', ana, { simulator: 'S', score: null }); ok(one(`SELECT score s FROM simulator_results WHERE simulator = 'S'`).s === null, 'no score stays no score');
ok(api.drive.driveConfigured({ DRIVE_CLIENT_ID: 'a', DRIVE_CLIENT_SECRET: 'b' }) && api.drive.driveConfigured({ GOOGLE_CLIENT_ID: 'a', GOOGLE_CLIENT_SECRET: 'b' }) && !U.googleRequired({ DRIVE_CLIENT_ID: 'a' }), 'setting up the Drive backup does not change who can sign in');
ok(!/^export (const|let|var) /m.test(fs.readFileSync(path.join(ROOT, 'apps/vault/src/index.js'), 'utf8')), "VAult's Worker exports no plain values (Cloudflare refuses to start one that does)");
const cv = new DatabaseSync(':memory:'), cvSql = fs.readFileSync(path.join(ROOT, 'apps/casevine/schema.sql'), 'utf8'); cv.exec(cvSql); cv.exec(cvSql);
ok(cv.prepare(`UPDATE case_id_counter SET value = value + 1 WHERE id = 1 RETURNING value`).get().value === 1 && ['deleted_users', 'case_versions', 'cases', 'print_sequence_counter'].every((t) => cv.prepare(`SELECT 1 FROM sqlite_master WHERE name = ?`).get(t)), 'a new CASE CIRCLE database has every table it needs');
console.log(bad ? `\n${bad} failed` : '\nSign-out, rename and submission checks passed.'); process.exit(bad ? 1 : 0);
