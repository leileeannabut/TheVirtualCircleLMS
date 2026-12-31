// Registering on the Portal. There is no approval step: a trainee who signs up is let in straight away, in exactly
// the state an administrator's Approve gives (status, internal batch value, start date), and signs in at once with
// the password just chosen. What stands in for the approval check is tested here too: an "Admin" sign-up is
// refused (the form makes trainee accounts only), the trap field, one account per email (however the mailbox is spelled), the field rules, the
// per-connection limits (IPv6 by /64), the daily cap, the site lock, the optional "I am human" box, and a sign-up
// with the name of an existing, revoked, declined or suspended account waiting for an administrator. A registration left waiting
// from before still cannot sign in until it is approved by hand, and a declined, suspended or revoked account
// stays locked out. Also: the password rule (8+ characters, any of them: it used to be letters and digits only,
// which refused any password with a symbol in it) and the claim-account feature staying gone.
// Run: node --no-warnings .github/scripts/registration.mjs   (from the repository root; Node 22.13+)
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, existsSync } from 'node:fs';

const ROOT = new URL('../../', import.meta.url);
const failures = []; const fail = (m) => failures.push(m);
function d1(db) {
    return { prepare(sql) {
        const make = (args) => ({ bind: (...a) => make(a),
            async run() { const r = db.prepare(sql).run(...args); return { success: true, meta: { changes: r.changes } }; },
            async first() { const r = db.prepare(sql).get(...args); return r === undefined ? null : { ...r }; },
            async all() { return { results: db.prepare(sql).all(...args).map(r => ({ ...r })) }; } });
        return make([]);
    } };
}
const register = await import(new URL('functions/api/register.js', ROOT).href);
const login = await import(new URL('functions/api/login.js', ROOT).href);
const updateStatus = await import(new URL('functions/api/update-status.js', ROOT).href);
const updateAccess = await import(new URL('functions/api/update-access.js', ROOT).href);
const utils = await import(new URL('functions/_utils.js', ROOT).href);

const sql = new DatabaseSync(':memory:');
sql.exec(`CREATE TABLE users (id INTEGER PRIMARY KEY AUTOINCREMENT, first_name TEXT, mi TEXT, last_name TEXT, suffix TEXT, email TEXT, user_type TEXT, batch_id TEXT, username TEXT UNIQUE, password TEXT, status TEXT, training_start_date TEXT, created_at TEXT DEFAULT (datetime('now')));
    CREATE TABLE heartbeats (username TEXT PRIMARY KEY, full_name TEXT, batch_id TEXT, user_type TEXT, current_case TEXT, last_seen TEXT);
    CREATE TABLE activity_log (id INTEGER PRIMARY KEY AUTOINCREMENT, actor_username TEXT, actor_batch TEXT, action TEXT, details TEXT, created_at TEXT DEFAULT (datetime('now')));
    CREATE TABLE deleted_users (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT NOT NULL, user_type TEXT, batch_id TEXT, email TEXT, full_name TEXT, deleted_by TEXT, deleted_at TEXT NOT NULL);
    CREATE TABLE site_state (id INTEGER PRIMARY KEY, locked INTEGER, locked_by_batch TEXT, paused INTEGER, updated_at TEXT);
    INSERT INTO site_state VALUES (1, 0, NULL, 0, NULL);
    INSERT INTO users (first_name, last_name, email, user_type, username, status) VALUES ('Tess', 'Trainer', 'tess@example.com', 'Admin', 'tess', 'Approved');
    INSERT INTO heartbeats VALUES ('tess', 'Tess Trainer', NULL, 'Admin', NULL, datetime('now'));`);
const env = { DB: d1(sql), SESSION_SECRET: 'ci-secret', MASTER_ADMIN_PASSWORD: 'ci-master-pass' };
// Each sign-up comes from its own connection unless a check says otherwise (the per-connection limit has its own check).
let caller = 0;
const post = async (mod, body, { headers = {}, env: e = env } = {}) => {
    const h = Object.assign({ 'Content-Type': 'application/json', 'CF-Connecting-IP': `198.51.100.${++caller % 250}` }, headers);
    const r = await mod.onRequestPost({ request: new Request('http://x/api', { method: 'POST', headers: h, body: JSON.stringify(body) }), env: e });
    return { status: r.status, cookie: r.headers.get('set-cookie') || '', data: await r.json().catch(() => ({})) };
};
const adminCookie = 'tvc_session=' + await utils.createSessionToken({ username: 'tess', userType: 'Admin', fullName: 'Tess Trainer', batchId: null }, env.SESSION_SECRET);
const asAdmin = (mod, body) => post(mod, body, { headers: { cookie: adminCookie } });
// Each sign-up is a different person unless a check says otherwise (a sign-up with the name of an existing account is held).
let person = 0; const letters = (n) => n.toString(26).replace(/[0-9]/g, (d) => 'qrstuvwxyz'[d]);
const signUp = (over) => Object.assign({ firstName: 'Nia', lastName: 'Newbie' + letters(++person), email: 'nia@example.com', userType: 'Trainee', username: 'nia', password: 'Tr@ining2026!', trainingStartDate: '2026-10-05' }, over);
const rowOf = (username) => sql.prepare('SELECT * FROM users WHERE username = ?').get(username);
const signIn = (username, password, portalMode = 'Trainee') => post(login, { portalMode, username, password });
const today = new Date().toISOString().slice(0, 10);

// 1. a password with symbols in it is accepted, and the trainee is let in straight away: no approval to wait for
let r = await post(register, signUp());
if (r.status !== 200 || !r.data.success) fail(`a password with symbols in it was refused: ${r.status} ${JSON.stringify(r.data)}`);
if (r.data.status !== 'Approved' || r.data.canSignIn !== true) fail(`the page should be told the account is ready to sign in: ${JSON.stringify(r.data)}`);
const row = rowOf('nia');
// 🔓 and signed in by the sign-up itself: the same session a sign-in gives, a trainee's, for this person only
if (r.data.signedIn !== true || !/tvc_session=/.test(r.cookie) || !/HttpOnly/i.test(r.cookie)) fail(`a new trainee should be signed in by the sign-up: ${JSON.stringify(r.data)}`);
else {
    const s = await utils.verifySessionToken(r.cookie.match(/tvc_session=([^;]+)/)[1], env.SESSION_SECRET);
    if (!s || s.username !== 'nia' || s.userType !== 'Trainee' || s.sub !== row.id) fail(`the sign-up session is wrong: ${JSON.stringify(s)}`);
    if (/password|pbkdf2/i.test(JSON.stringify(r.data))) fail('the sign-up answer shows something of the password');
}
{   // where the site asks for a Google account first, the sign-up gives no session
    const g = await post(register, signUp({ username: 'gwen', email: 'gwen@example.com' }), { env: { ...env, GOOGLE_CLIENT_ID: 'x.apps.googleusercontent.com' } });
    if (g.status !== 200 || g.data.signedIn || /tvc_session=/.test(g.cookie)) fail(`with Google sign-in on, a sign-up must not start a session: ${JSON.stringify(g.data)}`);
}
if (!row) fail('the registration was not written');
else {
    if (row.status !== 'Approved') fail(`a new trainee should be let in straight away, not be ${row.status}`);
    if (!/^B\d{6}$/.test(row.batch_id || '') || row.batch_id !== await utils.nextBatchId(null, 'Trainee', today)) fail(`a new trainee should get the internal batch value of today's date: ${row.batch_id}`);
    if (row.training_start_date !== today) fail(`training starts the day they sign up (a date sent by the page is ignored): ${row.training_start_date}`);
    if (!/^pbkdf2:/.test(row.password)) fail('the password was not hashed');
}
// ...in exactly the state an administrator's Approve gives a registration that was left waiting
sql.prepare("INSERT INTO users (first_name, last_name, email, user_type, username, password, status, training_start_date) VALUES ('Old', 'Waiting', 'old@example.com', 'Trainee', 'oldwaiting', ?, 'Pending', ?)").run(row ? row.password : 'x', today);
r = await signIn('oldwaiting', signUp().password);
if (r.status !== 403 || r.cookie) fail(`a registration left waiting from before must not sign in until it is approved by hand: ${r.status}`);
r = await asAdmin(updateStatus, { userId: rowOf('oldwaiting').id, newStatus: 'Approved' });
if (r.status !== 200 || !r.data.success) fail(`an administrator could not approve a registration left waiting: ${r.status} ${JSON.stringify(r.data)}`);
{
    const approved = rowOf('oldwaiting');
    for (const col of ['status', 'batch_id', 'training_start_date', 'user_type']) {
        if (row && approved[col] !== row[col]) fail(`a sign-up and an Approve differ in ${col}: ${row[col]} (sign-up) and ${approved[col]} (Approve)`);
    }
    r = await signIn('oldwaiting', signUp().password);
    if (r.status !== 200 || !/tvc_session=/.test(r.cookie)) fail(`once approved by hand, the older registration should sign in: ${r.status}`);
}
// ...and the two paths share one piece of code, so they cannot drift apart
for (const f of ['functions/api/register.js', 'functions/api/create-user.js']) {
    if (!/newAccountState\(/.test(readFileSync(new URL(f, ROOT), 'utf8'))) fail(`${f} should store a new account through newAccountState (functions/_utils.js)`);
}
if (!/approvedAccountState\(/.test(readFileSync(new URL('functions/api/update-status.js', ROOT), 'utf8'))) fail('update-status.js should approve through approvedAccountState (functions/_utils.js)');
for (const f of ['functions/api/register.js', 'functions/api/create-user.js']) {
    if (/VALUES\s*\([^)]*'Pending'/.test(readFileSync(new URL(f, ROOT), 'utf8'))) fail(`${f} writes 'Pending' into every new account again`);
}

// 2. the same password signs in at once: no administrator, no password edit, nothing in between
r = await signIn('nia', signUp().password);
if (r.status !== 200 || !/tvc_session=/.test(r.cookie)) fail(`the password just registered with doesn't sign in straight away: ${r.status} ${JSON.stringify(r.data)}`);
r = await signIn('nia', 'Tr@ining2026');
if (r.status === 200 || r.cookie) fail('a wrong password signed in');

// 2b. an administrator can still stop that account afterwards: suspended, declined or put back to waiting, it is locked out
r = await asAdmin(updateAccess, { userId: rowOf('nia').id, newStatus: 'Suspended' });
if (r.status !== 200) fail(`an administrator could not suspend an account that was let in at sign-up: ${r.status} ${JSON.stringify(r.data)}`);
r = await signIn('nia', signUp().password);
if (r.status !== 403 || r.cookie) fail(`a suspended account signed in: ${r.status}`);
r = await asAdmin(updateStatus, { userId: rowOf('nia').id, newStatus: 'Approved' });
if (r.status !== 409 || rowOf('nia').status !== 'Suspended') fail(`a suspended account must come back through Restore, not Approve: ${r.status} ${rowOf('nia').status}`);
r = await asAdmin(updateAccess, { userId: rowOf('nia').id, newStatus: 'Approved' });
r = await signIn('nia', signUp().password);
if (r.status !== 200 || !r.cookie) fail(`a restored account should sign in again: ${r.status}`);
r = await asAdmin(updateStatus, { userId: rowOf('nia').id, newStatus: 'Rejected' });
if (r.status !== 200 || rowOf('nia').status !== 'Rejected') fail(`an administrator could not decline an account: ${r.status} ${JSON.stringify(r.data)}`);
r = await signIn('nia', signUp().password);
if (r.status !== 403 || r.cookie) fail(`a declined account signed in: ${r.status}`);
r = await post(register, signUp({ username: 'nia' }));
if (r.status !== 409) fail(`a declined account's username should stay taken: ${r.status}`);

// 2c. the public form makes trainee accounts only: an "Admin" sign-up is refused and nothing is written
r = await post(register, signUp({ userType: 'Admin', username: 'sneaky', email: 'sneaky@example.com', firstName: 'Sly', lastName: 'Stranger' }));
if (r.status !== 400 || r.data.success || rowOf('sneaky')) fail(`an Admin sign-up from the public form should be refused, with nothing written: ${r.status} ${JSON.stringify(r.data)} ${JSON.stringify(rowOf('sneaky') || null)}`);
if (!/trainee accounts only/i.test(r.data.error || '')) fail(`a refused Admin sign-up should say the form is for trainees: ${r.data.error}`);
// An Admin registration left waiting from before that change (seeded here as the old form stored it) is still
// managed by hand: it cannot sign in while it waits, and an administrator approves or declines it.
sql.prepare(`INSERT INTO users (first_name, last_name, email, user_type, username, password, status) VALUES ('Sly', 'Stranger', 'sneaky@example.com', 'Admin', 'sneaky', ?, 'Pending')`).run(await utils.hashPassword(signUp().password));
for (const mode of ['Admin', 'Trainee']) {
    r = await signIn('sneaky', signUp().password, mode);
    if (r.status === 200 || r.cookie) fail(`an Admin registration that is still waiting signed in through the ${mode} sign-in`);
}
r = await asAdmin(updateStatus, { userId: rowOf('sneaky').id, newStatus: 'Approved' });
if (r.status !== 200 || rowOf('sneaky').status !== 'Approved' || rowOf('sneaky').batch_id) fail(`an administrator approves an Admin sign-up by hand, with no batch value: ${r.status} ${JSON.stringify(rowOf('sneaky'))}`);
for (const junk of ['admin', 'Master', 'Trainer', '']) {
    r = await post(register, signUp({ userType: junk, username: 'junk' + junk.length, email: `junk${junk.length}@example.com` }));
    if (r.status !== 400 || rowOf('junk' + junk.length)) fail(`a made-up account type ${JSON.stringify(junk)} was accepted: ${r.status}`);
}
// the switch that brings the approval step back: off = every sign-up waits again
r = await post(register, signUp({ username: 'waiter', email: 'waiter@example.com' }), { env: { ...env, AUTO_APPROVE_REGISTRATIONS: 'off' } });
if (r.status !== 200 || r.data.status !== 'Pending' || rowOf('waiter').status !== 'Pending' || rowOf('waiter').batch_id) fail(`with AUTO_APPROVE_REGISTRATIONS off a sign-up should wait as before: ${JSON.stringify(r.data)}`);

// 2d. what stands in for the approval check
const before = () => sql.prepare('SELECT COUNT(*) AS n FROM users').get().n;
let n = before();
r = await post(register, signUp({ username: 'robot', email: 'robot@example.com', website: 'http://spam.example' }));
if (r.status === 200 || r.data.success || before() !== n) fail(`a sign-up that filled the hidden trap field was taken: ${r.status}`);
r = await post(register, signUp({ username: 'twin', email: 'OLD@example.com' }));
if (r.status !== 409 || before() !== n) fail(`a second account on the same email (any capitals) should be refused: ${r.status} ${JSON.stringify(r.data)}`);
for (const [over, what] of [[{ username: 'ab' }, 'a two-letter username'], [{ username: 'bad name!' }, 'a username with a space and a symbol'], [{ username: 'x'.repeat(31) }, 'a 31-character username'],
    [{ firstName: '<script>' }, 'a first name with markup'], [{ lastName: 'x'.repeat(61) }, 'a 61-character last name'], [{ email: 'not-an-email' }, 'a bad email'], [{ email: 'a'.repeat(250) + '@example.com' }, 'an over-long email']]) {
    r = await post(register, signUp(Object.assign({ username: 'fmt' + caller, email: `fmt${caller}@example.com` }, over)));
    if (r.status !== 400 || before() !== n) fail(`${what} should be refused: ${r.status} ${JSON.stringify(r.data)}`);
}
r = await post(register, signUp({ username: 'crosssite', email: 'cross@example.com' }), { headers: { Origin: 'https://evil.example' } });
if (r.status !== 403 || before() !== n) fail(`a sign-up posted from another site should be refused: ${r.status}`);
r = await post(register, signUp({ username: 'toobig', email: 'big@example.com', suffix: 'x'.repeat(5000) }));
if (r.status !== 413 || before() !== n) fail(`an oversized sign-up should be refused: ${r.status}`);
sql.exec('UPDATE site_state SET locked = 1');
r = await post(register, signUp({ username: 'lockedout', email: 'locked@example.com' }));
if (r.status !== 423 || before() !== n) fail(`no sign-ups while the site is locked: ${r.status}`);
sql.exec('UPDATE site_state SET locked = 0');
// one connection: its first 5 sign-ups in an hour are let in, the next ones wait for an administrator, and past 20
// attempts it is refused (another connection is not held up)
{
    const from = { headers: { 'CF-Connecting-IP': '203.0.113.77' } };
    let last;
    for (let i = 0; i < 21; i++) last = await post(register, signUp({ username: 'burst' + i, email: `burst${i}@example.com` }), from);
    if (last.status !== 429 || rowOf('burst20')) fail(`the 21st sign-up in an hour from one connection should be refused: ${last.status}`);
    if (!rowOf('burst4') || rowOf('burst4').status !== 'Approved') fail('the 5th sign-up from one connection should still be let in');
    // (no sign-up waits for an administrator: up to the refusal, every one is let in, and only noted in the log)
    if (!rowOf('burst5') || rowOf('burst5').status !== 'Approved') fail(`the 6th sign-up in an hour from one connection should be let in (nothing waits): ${JSON.stringify(rowOf('burst5'))}`);
    if (!rowOf('burst19') || rowOf('burst19').status !== 'Approved') fail('the 20th sign-up from one connection should be let in (nothing waits)');
    if (sql.prepare("SELECT COUNT(*) AS n FROM users WHERE username LIKE 'burst%' AND status = 'Pending'").get().n) fail('a sign-up from a busy connection was left waiting');
    r = await post(register, signUp({ username: 'elsewhere', email: 'elsewhere@example.com' }));
    if (r.status !== 200 || r.data.status !== 'Approved') fail(`another connection was held up by the first one's limit: ${r.status}`);
    const tight = { headers: { 'CF-Connecting-IP': '203.0.113.78' }, env: { ...env, REGISTER_RATE_LIMIT: '1' } };
    r = await post(register, signUp({ username: 'tight1', email: 'tight1@example.com' }), tight);
    const r2 = await post(register, signUp({ username: 'tight2', email: 'tight2@example.com' }), tight);
    let refusedAt = 0;
    for (let i = 3; i <= 6 && !refusedAt; i++) if ((await post(register, signUp({ username: 'tight' + i, email: `tight${i}@example.com` }), tight)).status === 429) refusedAt = i;
    if (r.data.status !== 'Approved' || r2.data.status !== 'Approved' || refusedAt !== 5) fail(`REGISTER_RATE_LIMIT should set when one connection is refused (4 times the limit): ${r.data.status} ${r2.data.status} refused at ${refusedAt}`);
    // an attempt that makes no account (the username is taken) does not use up the connection's let-ins
    const fumble = { headers: { 'CF-Connecting-IP': '203.0.113.79' }, env: { ...env, REGISTER_RATE_LIMIT: '2' } };
    for (let i = 0; i < 3; i++) await post(register, signUp({ username: 'tess', email: `fumble${i}@example.com` }), fumble);
    r = await post(register, signUp({ username: 'fumble_ok', email: 'fumble_ok@example.com' }), fumble);
    if (r.status !== 200 || r.data.status !== 'Approved') fail(`a person who first tried taken usernames should still be let in: ${r.status} ${JSON.stringify(r.data)}`);
    // per day as well as per hour: the hour's count is clear, the day's is not
    const dayKey = '203.0.113.80', hourNow = Math.floor(Date.now() / 3600000);
    sql.prepare('INSERT INTO register_rate (ip, bucket, hits, made) VALUES (?, ?, 10, 10)').run(dayKey, hourNow - 5);
    r = await post(register, signUp({ username: 'dayfull', email: 'dayfull@example.com' }), { headers: { 'CF-Connecting-IP': dayKey } });
    if (r.status !== 200 || r.data.status !== 'Approved') fail(`the 11th sign-up in a day from one connection should be let in (nothing waits): ${r.status} ${JSON.stringify(r.data)}`);
    sql.prepare('INSERT INTO register_rate (ip, bucket, hits, made) VALUES (?, ?, 10, 10)').run('203.0.113.81', hourNow - 30);
    r = await post(register, signUp({ username: 'dayold', email: 'dayold@example.com' }), { headers: { 'CF-Connecting-IP': '203.0.113.81' } });
    if (r.data.status !== 'Approved') fail(`sign-ups from more than a day ago should not count against a connection: ${JSON.stringify(r.data)}`);
    // IPv6: one home or phone holds a whole /64, so every address in it is one connection
    const v6 = (tail) => ({ headers: { 'CF-Connecting-IP': '2001:db8:aa:bb:' + tail }, env: { ...env, REGISTER_RATE_LIMIT: '2' } });
    const six = [];
    for (const [i, tail] of ['1:2:3:4', 'ffff::1', '0:0:0:9'].entries()) six.push((await post(register, signUp({ username: 'six' + i, email: `six${i}@example.com` }), v6(tail))).data.status);
    for (let i = 3; i < 9; i++) six.push((await post(register, signUp({ username: 'six' + i, email: `six${i}@example.com` }), v6('0:0:0:' + (i + 10)))).status);
    if (six.slice(0, 3).join() !== 'Approved,Approved,Approved' || six[8] !== 429 || six.slice(3, 8).some(x => x !== 200)) fail(`addresses in one IPv6 /64 should share one limit (refused past 4 times it): ${six}`);
    r = await post(register, signUp({ username: 'six_other', email: 'six_other@example.com' }), { headers: { 'CF-Connecting-IP': '2001:db8:aa:cc::1' }, env: { ...env, REGISTER_RATE_LIMIT: '2' } });
    if (r.data.status !== 'Approved') fail(`another IPv6 /64 is another connection: ${JSON.stringify(r.data)}`);
    if (utils.connectionKey(new Request('http://x', { headers: { 'CF-Connecting-IP': '2001:DB8::1' } })) !== utils.connectionKey(new Request('http://x', { headers: { 'CF-Connecting-IP': '2001:db8:0:0:ffff::2' } }))) fail('connectionKey should give one key for a whole IPv6 /64, however the address is written');
}
// a flood in one day: past the daily cap a sign-up is no longer let in by itself, and far past it is refused
{
    const count = sql.prepare("SELECT COUNT(*) AS n FROM users WHERE user_type = 'Trainee'").get().n;
    r = await post(register, signUp({ username: 'overcap', email: 'overcap@example.com' }), { env: { ...env, REGISTER_DAY_CAP: String(count) } });
    if (r.status !== 200 || r.data.status !== 'Approved') fail(`past the daily cap a sign-up should still be let in (nothing waits): ${r.status} ${JSON.stringify(r.data)}`);
    r = await post(register, signUp({ username: 'wayover', email: 'wayover@example.com' }), { env: { ...env, REGISTER_DAY_CAP: '1' } });
    if (r.status !== 429 || rowOf('wayover')) fail(`far past the daily cap sign-ups should be refused for the day: ${r.status}`);
}
// someone an administrator already turned away does not walk straight back in under a new username
sql.prepare("INSERT INTO deleted_users (username, user_type, email, full_name, deleted_by, deleted_at) VALUES ('gone', 'Trainee', 'Gone@example.com', 'Gone Person', 'tess', datetime('now'))").run();
r = await post(register, signUp({ username: 'gone' }));
if (r.status !== 409) fail(`a revoked account's username should stay retired: ${r.status}`);
r = await post(register, signUp({ username: 'gone_again', email: 'gone@example.com' }));
if (r.status !== 403 || rowOf('gone_again')) fail(`a revoked person signing up again should be refused, not let in: ${r.status} ${JSON.stringify(r.data)}`);
r = await signIn('gone_again', signUp().password);
if (r.status === 200 || r.cookie) fail('a revoked person signed up again and signed in');
r = await post(register, signUp({ username: 'nia_again' }));   // nia@example.com was declined above
if (r.status !== 403 || rowOf('nia_again')) fail(`a declined person signing up again should be refused: ${r.status} ${JSON.stringify(r.data)}`);
// ...nor under a new username AND a new email address: emails are not confirmed, so the name is what is compared
{
    const held = (username) => { const l = sql.prepare("SELECT details FROM activity_log WHERE action = 'register' AND actor_username = ?").get(username); return l ? (JSON.parse(l.details).held || []).join('; ') : ''; };
    r = await post(register, signUp({ username: 'gone_newmail', email: 'fresh1@example.com', firstName: 'Gone', lastName: 'Person' }));
    if (r.status !== 409 || r.data.code !== 'NAME_IN_USE' || rowOf('gone_newmail')) fail(`a revoked person back with a new username and a new email should be refused: ${r.status} ${JSON.stringify(r.data)}`);
    sql.prepare("INSERT INTO deleted_users (username, user_type, email, full_name, deleted_by, deleted_at) VALUES ('gone2', 'Trainee', 'gone2@example.com', 'María Q. Dela Cruz Jr.', 'tess', datetime('now'))").run();
    r = await post(register, signUp({ username: 'maria_back', email: 'fresh2@example.com', firstName: 'maria', lastName: 'DELA-CRUZ' }));
    if (rowOf('maria_back')) fail('a revoked name written with other capitals, accents and punctuation (and a middle initial on file) should still be refused');
    // a suspended account's person, and a declined one
    sql.prepare("INSERT INTO users (first_name, last_name, email, user_type, username, status, batch_id) VALUES ('Sam', 'Suspended', 'sam@example.com', 'Trainee', 'sam', 'Suspended', 'B010126'), ('Dee', 'Declined', 'dee@example.com', 'Trainee', 'dee', 'Rejected', 'B010126')").run();
    for (const [first, last, name] of [['Sam', 'Suspended', 'sam_two'], ['Dee', 'Declined', 'dee_two']]) {
        r = await post(register, signUp({ username: name, email: name + '@example.com', firstName: first, lastName: last }));
        if (r.status !== 409 || rowOf(name)) fail(`${first} ${last} signing up again with a new username and email should be refused: ${r.status} ${JSON.stringify(r.data)}`);
        r = await signIn(name, signUp().password);
        if (r.status === 200 || r.cookie) fail(`${first} ${last} walked back in under a new username and email`);
    }
    // the same name as a trainee who is in good standing: the training tools find a trainee by name (Case Circle's
    // portal-login.js), so a second one is looked at by a person before it can open anything
    r = await post(register, signUp({ username: 'real_one', email: 'real_one@example.com', firstName: 'Rhea', lastName: 'Real' }));
    if (r.data.status !== 'Approved') fail(`the first Rhea Real should be let in: ${JSON.stringify(r.data)}`);
    r = await post(register, signUp({ username: 'copycat', email: 'copycat@example.com', firstName: ' rhea ', lastName: 'REAL', mi: 'X' }));
    if (r.status !== 409 || r.data.code !== 'NAME_IN_USE' || rowOf('copycat')) fail(`a sign-up with the name of an existing account should be refused: ${r.status} ${JSON.stringify(r.data)}`);
    r = await signIn('copycat', signUp().password);
    if (r.status === 200 || r.cookie) fail('a sign-up that took an existing trainee\'s name signed in');
    // ...however the middle initial and suffix on file are folded into the two boxes (Case Circle reads them both ways)
    sql.prepare("INSERT INTO users (first_name, mi, last_name, suffix, email, user_type, username, status, batch_id) VALUES ('Ivo', 'Q', 'Initial', 'Jr.', 'ivo@example.com', 'Trainee', 'ivo', 'Approved', 'B010126')").run();
    for (const [i, [first, last]] of [['Ivo Q', 'Initial'], ['Ivo', 'Initial Jr'], ['Ivo Q.', 'Initial Jr.'], ['ivo', 'initial']].entries()) {
        r = await post(register, signUp({ username: 'ivo_copy' + i, email: `ivo_copy${i}@example.com`, firstName: first, lastName: last }));
        if (r.status !== 409) fail(`"${first}" + "${last}" is Ivo Q. Initial Jr. to the training tools and should be refused: ${r.status} ${JSON.stringify(r.data)}`);
    }
    r = await post(register, signUp({ username: 'rhea_cousin', email: 'cousin@example.com', firstName: 'Rhea', lastName: 'Realm' }));
    if (r.data.status !== 'Approved') fail(`a different name should not be held: ${JSON.stringify(r.data)}`);
    r = await post(register, signUp({ username: 'trainer_twin', email: 'twin@example.com', firstName: 'Tess', lastName: 'Trainer' }));
    if (r.status !== 409 || rowOf('trainer_twin')) fail('a trainee sign-up with a trainer\'s name should be refused');
    // an older sign-up left waiting is still decided by an administrator by hand
    r = await asAdmin(updateStatus, { userId: rowOf('waiter').id, newStatus: 'Approved' });
    if (r.status !== 200 || rowOf('waiter').status !== 'Approved') fail(`an administrator could not approve a waiting sign-up: ${r.status}`);

    // the same mailbox spelled another way: Gmail ignores dots and +tags
    r = await post(register, signUp({ username: 'gm_first', email: 'Jane.Doe@gmail.com' }));
    if (r.data.status !== 'Approved') fail(`a Gmail sign-up should be let in: ${JSON.stringify(r.data)}`);
    n = before();
    for (const mail of ['janedoe@gmail.com', 'j.a.n.e.doe+2@gmail.com', 'jane.doe@googlemail.com']) {
        r = await post(register, signUp({ username: 'gm' + caller, email: mail }));
        if (r.status !== 409 || r.data.code !== 'EMAIL_IN_USE' || before() !== n) fail(`${mail} is the same mailbox as Jane.Doe@gmail.com and should be refused: ${r.status} ${JSON.stringify(r.data)}`);
    }
    r = await post(register, signUp({ username: 'plus_tag', email: 'old+again@example.com' }));
    if (r.status !== 409) fail(`old+again@example.com is old@example.com's mailbox and should be refused: ${r.status}`);
    r = await post(register, signUp({ username: 'dots_matter', email: 'o.ld@example.com' }));
    if (r.status !== 200 || r.data.status !== 'Approved') fail(`dots only fold on Gmail: o.ld@example.com is its own mailbox: ${r.status} ${JSON.stringify(r.data)}`);
    r = await post(register, signUp({ username: 'gone_plus', email: 'gone2+new@example.com' }));
    if (r.status !== 403 || rowOf('gone_plus')) fail(`a revoked email with a +tag added should be refused: ${r.status} ${JSON.stringify(r.data)}`);
}
// a phone types a curly apostrophe: O’Brien is a name, and is stored with the plain one
r = await post(register, signUp({ username: 'obrien', email: 'obrien@example.com', firstName: 'D\u2019Angelo', lastName: 'O\u2019Brien' }));
if (r.status !== 200 || !rowOf('obrien') || rowOf('obrien').last_name !== "O'Brien" || rowOf('obrien').first_name !== "D'Angelo") fail(`a name typed with a curly apostrophe should be accepted: ${r.status} ${JSON.stringify(r.data)} ${JSON.stringify(rowOf('obrien') || null)}`);
// the "I am human" box (Cloudflare Turnstile): off until both keys are set, then a sign-up without a good answer is refused
{
    const get = async (e) => (await (await register.onRequestGet({ request: new Request('http://x/api/register'), env: e })).json());
    if ((await get(env)).turnstileSiteKey !== null || (await get({ ...env, TURNSTILE_SITE_KEY: 'site-key' })).turnstileSiteKey !== null) fail('the human check should be off until both Turnstile keys are set');
    const on = { ...env, TURNSTILE_SITE_KEY: 'site-key', TURNSTILE_SECRET_KEY: 'ci-turnstile' };
    const page = await get(on);
    if (page.turnstileSiteKey !== 'site-key' || /ci-turnstile/.test(JSON.stringify(page))) fail(`the page should be given the site key and never the secret: ${JSON.stringify(page)}`);
    const realFetch = globalThis.fetch; const asked = [];
    let answer = () => new Response(JSON.stringify({ success: false }), { status: 200 });
    globalThis.fetch = async (url, init) => { asked.push({ url: String(url), body: String(init && init.body) }); return answer(); };
    try {
        n = before();
        r = await post(register, signUp({ username: 'nobox', email: 'nobox@example.com' }), { env: on });
        if (r.status !== 400 || r.data.code !== 'HUMAN_CHECK' || before() !== n || asked.length) fail(`with the human check on, a sign-up with no answer should be refused without asking Cloudflare: ${r.status} ${JSON.stringify(r.data)}`);
        r = await post(register, signUp({ username: 'badbox', email: 'badbox@example.com', turnstileToken: 'wrong' }), { env: on });
        if (r.status !== 400 || before() !== n) fail(`a failed human check should be refused: ${r.status}`);
        if (!asked.length || !/siteverify/.test(asked[0].url) || !/secret=ci-turnstile/.test(asked[0].body) || !/response=wrong/.test(asked[0].body)) fail(`the answer should be checked with Cloudflare: ${JSON.stringify(asked)}`);
        answer = () => new Response(JSON.stringify({ success: true }), { status: 200 });
        r = await post(register, signUp({ username: 'goodbox', email: 'goodbox@example.com', turnstileToken: 'right' }), { env: on });
        if (r.status !== 200 || r.data.status !== 'Approved') fail(`a passed human check should let the trainee in: ${r.status} ${JSON.stringify(r.data)}`);
        answer = () => { throw new Error('network down'); };
        r = await post(register, signUp({ username: 'nocloud', email: 'nocloud@example.com', turnstileToken: 'right' }), { env: on });
        if (r.status !== 200 || r.data.status !== 'Approved') fail(`when Cloudflare cannot be asked, the sign-up should still be let in (nothing waits): ${r.status} ${JSON.stringify(r.data)}`);
    } finally { globalThis.fetch = realFetch; }
}
// two sign-ups for one username (different capitals) or one email at the same instant: only one is written
{
    const both = await Promise.all([post(register, signUp({ username: 'RaceMe', email: 'race1@example.com' })), post(register, signUp({ username: 'raceme', email: 'race2@example.com' }))]);
    const made = sql.prepare("SELECT COUNT(*) AS n FROM users WHERE lower(username) = 'raceme'").get().n;
    if (made !== 1 || both.filter(x => x.status === 200).length !== 1 || both.filter(x => x.status === 409).length !== 1) fail(`two sign-ups at once for one username made ${made} accounts: ${both.map(x => x.status)}`);
    const mail = await Promise.all([post(register, signUp({ username: 'mail_a', email: 'samebox@example.com' })), post(register, signUp({ username: 'mail_b', email: 'samebox@example.com' }))]);
    const boxes = sql.prepare("SELECT COUNT(*) AS n FROM users WHERE email = 'samebox@example.com'").get().n;
    if (boxes !== 1 || mail.filter(x => x.status === 200).length !== 1) fail(`two sign-ups at once for one email made ${boxes} accounts: ${mail.map(x => x.status)}`);
}
// every account that exists is whole: let in with a batch value (a trainee) or waiting with none. Never half of each.
for (const u of sql.prepare("SELECT username, status, user_type, batch_id FROM users WHERE username != 'tess'").all()) {
    const whole = u.status === 'Pending' ? !u.batch_id : u.user_type === 'Admin' ? !u.batch_id : /^B\d{6}$/.test(u.batch_id || '');
    if (!whole) fail(`${u.username} was left half-made: ${JSON.stringify(u)}`);
}
// the activity log says what happened to each sign-up
{
    const log = sql.prepare("SELECT details FROM activity_log WHERE action = 'register' AND actor_username = 'elsewhere'").get();
    if (!log || JSON.parse(log.details).status !== 'Approved') fail(`the activity log should record that a sign-up was let in: ${log && log.details}`);
}

// 3. eight characters is the only rule, and it is the same one the registration page applies
for (const [pw, ok] of [['abcdefgh', true], ['12345678', true], ['!@#$%^&*()', true], ['pass phrase with spaces', true], ['Short1', false], ['', false]]) {
    const name = 'u' + Math.random().toString(36).slice(2, 8);   // (one account per email now, so each gets its own)
    const res = await post(register, signUp({ username: name, email: name + '@example.com', password: pw }));
    const accepted = res.status === 200;
    if (accepted !== ok) fail(`${JSON.stringify(pw)} should be ${ok ? 'accepted' : 'refused'}: ${res.status} ${JSON.stringify(res.data)}`);
}
{
    const js = readFileSync(new URL('portal.js', ROOT), 'utf8');
    const at = js.indexOf('function validateRegPassword(');
    if (at < 0) fail('validateRegPassword is gone from portal.js');
    else {
        let i = js.indexOf('{', at), depth = 0;
        for (; i < js.length; i++) { if (js[i] === '{') depth++; else if (js[i] === '}' && --depth === 0) break; }
        const validate = new Function(`${js.slice(at, i + 1)}\nreturn validateRegPassword;`)();
        for (const [pw, ok] of [['Tr@ining2026!', true], ['!@#$%^&*()', true], ['Short1', false]]) {
            if (!validate(pw) !== ok) fail(`the registration page and the server disagree about ${JSON.stringify(pw)}`);
        }
    }
}

// 4. the claim-account feature is gone: there is no page, no endpoint, and nothing points at one
for (const f of ['claim.html', 'functions/api/claim.js', 'functions/api/import-registrations.js']) {
    if (existsSync(new URL(f, ROOT))) fail(`${f} is back: the claim-account feature was removed`);
}
for (const f of ['trainee-login.html', 'functions/api/login.js', 'app.js', 'portal.js']) {
    const t = readFileSync(new URL(f, ROOT), 'utf8');
    if (/claim\.html|\/api\/claim\b|CLAIM_REQUIRED|unclaimed:/.test(t)) fail(`${f} still refers to the claim-account feature`);
}

// 5. what the registrant reads: nothing promises a wait for approval any more, and the pop-up that could not be closed is gone
{
    const stale = /once (your account is|an administrator) approv|wait for approval|administrator approves it|It's approved, then|Get approved|approves your (account|registration)|pending admin approval|Not approved yet/i;
    for (const f of ['registration.html', 'start.html', 'bootcamp.html', 'blueprint.html', 'trainee-login.html', 'index.html', 'portal.js', 'functions/api/login.js', 'functions/api/set-password.js', 'functions/api/ticket-login.js', 'functions/api/launch.js']) {
        const hit = stale.exec(readFileSync(new URL(f, ROOT), 'utf8'));
        if (hit) fail(`${f} still tells people to wait for approval: "${hit[0]}"`);
    }
    const page = readFileSync(new URL('registration.html', ROOT), 'utf8'), portal = readFileSync(new URL('portal.js', ROOT), 'utf8');
    if (!/sign in straight away/i.test(page)) fail('registration.html should say plainly that a trainee signs in straight away');
    if (!/id="reg-website"/.test(page) || !/website:/.test(portal)) fail('the registration page lost its trap field (reg-website), or portal.js no longer sends it');
    if (!/data\.status !== 'Pending'/.test(portal) || !/Your account is ready/.test(portal)) fail('portal.js should tell a new trainee the account is ready, and only a held sign-up that an administrator checks it');
    if (/ApprovalPopup|tvcApprovalPopup|lap-card|aria-modal/.test(portal)) fail('the approval pop-up that could not be closed is back in portal.js');
    if (!/PendingNote/.test(portal)) fail('portal.js lost the small note that counts registrations still waiting');
}

if (failures.length) { console.log(`${failures.length} failure(s):`); failures.forEach((f, i) => console.log(`${i + 1}. ${f}`)); process.exit(1); }
console.log('Registration test passed (any password of 8+ characters; a trainee is let in at sign-up in the same state an Approve gives and signs in at once; an Admin sign-up is refused; the anti-abuse checks hold; older, declined, suspended and revoked accounts stay out; no page promises a wait for approval; and the claim-account feature is gone).');
