// Accounts a trainer makes, and approving or declining a registration that is still waiting.
//
// Four trainers each have their own admin sign-in. An account any of them makes (functions/api/create-user.js) is
// live at once: making it is the decision, so nobody approves it afterwards. A registration that is still waiting
// (an older Admin registration from before the public form made trainee accounts only, or one from before sign-ups were let in at once) is
// approved or declined by any trainer or the Master Account (functions/api/update-status.js).
// Checks: a trainer-made Admin is Approved with no Batch ID and a trainer-made trainee is Approved with one; a
// trainer approves a waiting Admin, as does the Master Account, with no Batch ID; a trainer approves a waiting
// trainee, which issues one; a declined or suspended account is locked out; a suspended account is not approved
// back in; two decisions at the same moment cannot both win; a trainer edits another trainer's account.
// Run: node --no-warnings .github/scripts/admin-approval.mjs   (from the repository root)
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'aa-'));
const put = (name, text) => { const p = path.join(tmp, name); fs.writeFileSync(p, text); return pathToFileURL(p).href; };
const utilsUrl = put('_utils.mjs', fs.readFileSync('functions/_utils.js', 'utf8'));
const load = (name, file) => import(put(name, fs.readFileSync(file, 'utf8').replace("'../_utils.js'", `'${utilsUrl}'`)));
const status = await load('update-status.mjs', 'functions/api/update-status.js');
const create = await load('create-user.mjs', 'functions/api/create-user.js');
const edit = await load('update-user.mjs', 'functions/api/update-user.js');
const access = await load('update-access.mjs', 'functions/api/update-access.js');
const u = await import(utilsUrl);

const sql = new DatabaseSync(':memory:');
sql.exec(`CREATE TABLE users (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT, first_name TEXT, mi TEXT, last_name TEXT, suffix TEXT, email TEXT, status TEXT, user_type TEXT, batch_id TEXT, training_start_date TEXT, password TEXT, created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE heartbeats (username TEXT PRIMARY KEY, full_name TEXT, batch_id TEXT, user_type TEXT, current_case TEXT, last_seen TEXT);
CREATE TABLE deleted_users (username TEXT, user_type TEXT, batch_id TEXT, email TEXT, full_name TEXT, deleted_by TEXT, deleted_at TEXT);
CREATE TABLE activity_log (id INTEGER PRIMARY KEY AUTOINCREMENT, actor_username TEXT, actor_batch TEXT, action TEXT, details TEXT, timestamp TEXT DEFAULT (datetime('now')));
CREATE TABLE site_state (id INTEGER PRIMARY KEY, locked INTEGER, locked_by_batch TEXT, paused INTEGER, updated_at TEXT);
INSERT INTO site_state VALUES (1, 0, NULL, 0, NULL);
INSERT INTO users (username, first_name, last_name, email, status, user_type, batch_id) VALUES
 ('matt','Matt','Gan','m@x','Approved','Admin','B1'),
 ('pendingadmin','Pat','Cruz','p@x','Pending','Admin',NULL),
 ('waitingadmin','Wes','Lim','w@x','Pending','Admin',NULL),
 ('declineme','Dee','Cline','d@x','Pending','Trainee',NULL),
 ('racer','Ray','Sera','r@x','Pending','Trainee',NULL),
 ('pendingtrainee','Nia','Reyes','n@x','Pending','Trainee',NULL);
INSERT INTO heartbeats VALUES ('matt','Matt Gan','B1','Admin',NULL,datetime('now')),
 ('MASTERLEI','System Administrator','MASTER-ADMIN','Admin',NULL,datetime('now'));`);
const stmt = (q) => { let a = []; const o = { bind: (...x) => { a = x; return o; }, run: async () => { const r = sql.prepare(q).run(...a); return { success: true, meta: { changes: Number(r.changes) } }; }, first: async () => sql.prepare(q).get(...a) || null, all: async () => ({ results: sql.prepare(q).all(...a) }) }; return o; };
const env = { DB: { prepare: stmt }, TRAINING_DB: { prepare: stmt }, SESSION_SECRET: 'test-secret', MASTER_ADMIN_PASSWORD: 'master-pw' };

const failures = [];
const check = (ok, m) => { console.log((ok ? 'PASS ' : 'FAIL ') + m); if (!ok) failures.push(m); };
const cookieFor = async (username, userType, batchId = 'B1') => 'tvc_session=' + await u.createSessionToken({ username, userType, fullName: username, batchId }, env.SESSION_SECRET);
const req = (cookie, body) => new Request('https://p/api/x', { method: 'POST', headers: { cookie, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const read = async (res) => ({ status: res.status, body: await res.json().catch(() => ({})) });
const idOf = (username) => sql.prepare(`SELECT id FROM users WHERE username = ?`).get(username).id;
const rowOf = (username) => sql.prepare(`SELECT status, batch_id FROM users WHERE username = ?`).get(username);
// Is a session for this account still let through? (what every signed-in request is checked against)
const letThrough = async (username, userType) => { sql.prepare(`INSERT OR REPLACE INTO heartbeats VALUES (?, ?, NULL, ?, NULL, datetime('now'))`).run(username, username, userType); return (await u.requireSession(new Request('https://p/api/x', { headers: { cookie: await cookieFor(username, userType) } }), env)).ok; };

const trainer = await cookieFor('matt', 'Admin');
const master = await cookieFor('MASTERLEI', 'Admin', 'MASTER-ADMIN');

// A trainer may set an admin account up — that part is theirs.
let r = await read(await create.onRequestPost({
    request: req(trainer, { userType: 'Admin', firstName: 'Dana', lastName: 'Ortiz', email: 'dana.ortiz@example.com', username: 'danao', password: 'a-good-password!' }), env
}));
check(r.status === 200 && r.body.success, `a trainer may create an Admin / Trainer account: ${r.status} ${r.body.error || ''}`);
// It is live at once: a trainer making it is the decision, so nobody approves it afterwards.
check(r.body.user && r.body.user.status === 'Approved' && rowOf('danao') && rowOf('danao').status === 'Approved', `and it works at once, with nobody asked to approve it: ${rowOf('danao') && rowOf('danao').status}`);
check(rowOf('danao') && !rowOf('danao').batch_id, `a trainer-made Admin is given no Batch ID: ${rowOf('danao') && rowOf('danao').batch_id}`);
check(await letThrough('danao', 'Admin'), 'and its session is let through straight away');
// A trainee a trainer makes is live at once too, with the same Batch ID an Approve gives (B + MMDDYY of the start date).
r = await read(await create.onRequestPost({
    request: req(trainer, { userType: 'Trainee', firstName: 'Tom', lastName: 'Reyes', email: 'tom.reyes@example.com', username: 'tomr', password: 'a-good-password!', trainingStartDate: '2026-10-05' }), env
}));
check(r.status === 200 && rowOf('tomr') && rowOf('tomr').status === 'Approved', `a trainer-made trainee works at once: ${r.status} ${rowOf('tomr') && rowOf('tomr').status}`);
check(rowOf('tomr') && rowOf('tomr').batch_id === 'B100526' && rowOf('tomr').batch_id === await u.nextBatchId(null, 'Trainee', '2026-10-05'), `with the Batch ID an Approve gives: ${rowOf('tomr') && rowOf('tomr').batch_id}`);

// A registration still waiting (an older Admin registration from the old public form): any trainer may decide it.
r = await read(await status.onRequestPost({ request: req(trainer, { userId: idOf('waitingadmin'), newStatus: 'Approved' }), env }));
check(r.status === 200 && r.body.success, `a trainer approves an older Admin registration: ${r.status} ${r.body.error || ''}`);
check(rowOf('waitingadmin').status === 'Approved', 'the account is Approved');
check(!rowOf('waitingadmin').batch_id, `and is given no Batch ID: ${rowOf('waitingadmin').batch_id}`);

// The Master Account may too.
r = await read(await status.onRequestPost({ request: req(master, { userId: idOf('pendingadmin'), newStatus: 'Approved' }), env }));
check(r.status === 200 && r.body.success, `the Master Account approves an older Admin registration: ${r.status} ${r.body.error || ''}`);
check(rowOf('pendingadmin').status === 'Approved', 'the admin account is Approved');
// A Batch ID is a batch of trainees going through the course together; a trainer is in no batch.
check(!rowOf('pendingadmin').batch_id, `and is given no Batch ID: ${rowOf('pendingadmin').batch_id}`);

// A trainee's registration is unchanged: any trainer approves it.
r = await read(await status.onRequestPost({ request: req(trainer, { userId: idOf('pendingtrainee'), newStatus: 'Approved' }), env }));
check(r.status === 200 && r.body.success, `a trainer still approves a trainee: ${r.status} ${r.body.error || ''}`);
check(rowOf('pendingtrainee').status === 'Approved', 'the trainee is Approved');
check(/^B\d{6}$/.test(rowOf('pendingtrainee').batch_id || ''), `with a Batch ID: ${rowOf('pendingtrainee').batch_id}`);

// Declining still works, and locks the person out.
check(!(await letThrough('declineme', 'Trainee')), 'a registration still waiting is not let through');
r = await read(await status.onRequestPost({ request: req(trainer, { userId: idOf('declineme'), newStatus: 'Rejected' }), env }));
check(r.status === 200 && rowOf('declineme').status === 'Rejected' && !rowOf('declineme').batch_id, `a trainer declines a registration: ${r.status} ${rowOf('declineme').status}`);
check(!(await letThrough('declineme', 'Trainee')), 'a declined account is locked out');
// ...and so does declining or suspending an account that is already in (one a trainer made, live at once).
check(await letThrough('tomr', 'Trainee'), 'an account that is in is let through');
r = await read(await access.onRequestPost({ request: req(trainer, { userId: idOf('tomr'), newStatus: 'Suspended' }), env }));
check(r.status === 200 && rowOf('tomr').status === 'Suspended' && !(await letThrough('tomr', 'Trainee')), `suspending it locks the person out: ${r.status} ${rowOf('tomr').status}`);
r = await read(await status.onRequestPost({ request: req(trainer, { userId: idOf('tomr'), newStatus: 'Approved' }), env }));
check(r.status === 409 && rowOf('tomr').status === 'Suspended', `a suspended account is not approved back in from Registrations (Restore does that): ${r.status} ${rowOf('tomr').status}`);
r = await read(await access.onRequestPost({ request: req(trainer, { userId: idOf('tomr'), newStatus: 'Approved' }), env }));
check(r.status === 200 && rowOf('tomr').status === 'Approved' && rowOf('tomr').batch_id === 'B100526' && await letThrough('tomr', 'Trainee'), 'Restore brings it back, Batch ID unchanged');
r = await read(await status.onRequestPost({ request: req(trainer, { userId: idOf('tomr'), newStatus: 'Rejected' }), env }));
check(r.status === 200 && rowOf('tomr').status === 'Rejected' && !(await letThrough('tomr', 'Trainee')), `declining an account that is already in locks the person out: ${r.status} ${rowOf('tomr').status}`);
r = await read(await status.onRequestPost({ request: req(await cookieFor('tomr', 'Trainee'), { userId: idOf('racer'), newStatus: 'Approved' }), env }));
check(r.status !== 200 && rowOf('racer').status === 'Pending', `only an administrator approves: ${r.status}`);

// Two administrators decide the same registration at the same moment (one declines while the other's Approve is
// between reading the account and writing it): the second is told to look again, and the first decision stands.
{
    const racing = { ...env, DB: { prepare: (q) => { if (/^\s*UPDATE users SET status/.test(q)) sql.exec(`UPDATE users SET status = 'Rejected' WHERE username = 'racer'`); return stmt(q); } } };
    r = await read(await status.onRequestPost({ request: req(trainer, { userId: idOf('racer'), newStatus: 'Approved' }), env: racing }));
    check(r.status === 409 && r.body.code === 'CHANGED_MEANWHILE', `the Approve that lost the race is refused: ${r.status} ${r.body.code || ''}`);
    check(rowOf('racer').status === 'Rejected' && !rowOf('racer').batch_id, `and the account is left whole, as the other administrator decided: ${JSON.stringify(rowOf('racer'))}`);
}

// Any trainer edits another trainer's account (functions/api/update-user.js).
r = await read(await edit.onRequestPost({ request: req(trainer, { userId: idOf('pendingadmin'), email: 'pat.cruz@example.com' }), env }));
check(r.status === 200 && r.body.success, `a trainer edits another trainer's account: ${r.status} ${r.body.error || ''}`);
check(sql.prepare(`SELECT email FROM users WHERE username = 'pendingadmin'`).get().email === 'pat.cruz@example.com', 'the change is saved');

fs.rmSync(tmp, { recursive: true, force: true });
if (failures.length) { console.error(`\n${failures.length} check(s) failed.`); process.exit(1); }
console.log('\nAll good.');
