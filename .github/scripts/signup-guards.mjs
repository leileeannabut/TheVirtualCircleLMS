// What a brand-new account can touch, now that a trainee is let in at sign-up with no approval step:
// 1. the AI: a trainee with no Suite yet has a daily allowance of their own (AI_FREE_ACCOUNT_DAILY), so throwaway
//    accounts cannot use up the budget everyone shares; a trainee with a Suite, and a trainer, are not counted;
// 2. Master Control's list says why a sign-up that is waiting was held (GET /api/users: heldWhy), so the
//    administrator knows what to look at before approving, and it can decline several at once.
// Run: node --no-warnings .github/scripts/signup-guards.mjs   (from the repository root; Node 22.13+)
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';

const ROOT = new URL('../../', import.meta.url);
const failures = []; const fail = (m) => failures.push(m);
const simAi = await import(new URL('functions/api/sim-ai.js', ROOT).href);
const users = await import(new URL('functions/api/users.js', ROOT).href);
const register = await import(new URL('functions/api/register.js', ROOT).href);
const utils = await import(new URL('functions/_utils.js', ROOT).href);

const sql = new DatabaseSync(':memory:');
sql.exec(`CREATE TABLE users (id INTEGER PRIMARY KEY AUTOINCREMENT, first_name TEXT, mi TEXT, last_name TEXT, suffix TEXT, email TEXT, user_type TEXT, batch_id TEXT, username TEXT UNIQUE, password TEXT, status TEXT, training_start_date TEXT, created_at TEXT DEFAULT (datetime('now')));
    CREATE TABLE heartbeats (username TEXT PRIMARY KEY, full_name TEXT, batch_id TEXT, user_type TEXT, current_case TEXT, last_seen TEXT);
    CREATE TABLE activity_log (id INTEGER PRIMARY KEY AUTOINCREMENT, actor_username TEXT, actor_batch TEXT, action TEXT, details TEXT, created_at TEXT DEFAULT (datetime('now')));
    CREATE TABLE deleted_users (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT NOT NULL, user_type TEXT, batch_id TEXT, email TEXT, full_name TEXT, deleted_by TEXT, deleted_at TEXT NOT NULL);
    CREATE TABLE site_state (id INTEGER PRIMARY KEY, locked INTEGER, locked_by_batch TEXT, paused INTEGER, updated_at TEXT);
    CREATE TABLE trainee_topic_access (trainee_username TEXT, topic_key TEXT, status TEXT, PRIMARY KEY (trainee_username, topic_key));
    CREATE TABLE suite_access (trainee_username TEXT PRIMARY KEY, status TEXT);
    CREATE TABLE payments (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT, status TEXT, amount INTEGER, method TEXT);
    INSERT INTO site_state VALUES (1, 0, NULL, 0, NULL);
    INSERT INTO users (first_name, last_name, email, user_type, username, status, batch_id) VALUES ('Tess', 'Trainer', 'tess@example.com', 'Admin', 'tess', 'Approved', NULL),
        ('Nia', 'New', 'nia@example.com', 'Trainee', 'nia', 'Approved', 'B010126'), ('Pia', 'Paid', 'pia@example.com', 'Trainee', 'pia', 'Approved', 'B010126'),
        ('Una', 'Unlocked', 'una@example.com', 'Trainee', 'una', 'Approved', 'B010126'), ('Sue', 'Suite', 'sue@example.com', 'Trainee', 'sue', 'Approved', 'B010126');
    INSERT INTO payments (username, status, amount, method) VALUES ('pia', 'Verified', 0, 'Promo'), ('nia', 'Submitted', 500, 'GCash');
    INSERT INTO trainee_topic_access VALUES ('una', 'VA FOUNDATIONS', 'Approved'), ('nia', 'CM TRAINING', 'Pending');
    INSERT INTO suite_access VALUES ('sue', 'Approved');`);
const d1 = { prepare(q) { const make = (args) => ({ bind: (...a) => make(a),
    async run() { const r = sql.prepare(q).run(...args); return { success: true, meta: { changes: r.changes } }; },
    async first() { const r = sql.prepare(q).get(...args); return r === undefined ? null : { ...r }; },
    async all() { return { results: sql.prepare(q).all(...args).map(r => ({ ...r })) }; } }); return make([]); },
    async batch(list) { const out = []; for (const s of list) out.push(await s.run()); return out; } };
const env = { DB: d1, TRAINING_DB: d1, SESSION_SECRET: 'ci-secret', AI_FREE_ACCOUNT_DAILY: '3' };
const cookieOf = async (username, userType) => {
    await utils.upsertSessionHeartbeat(d1, { username, fullName: username, batchId: 'B010126', userType });
    return 'tvc_session=' + await utils.createSessionToken({ username, userType, fullName: username, batchId: 'B010126' }, env.SESSION_SECRET);
};

// 1. the AI allowance. (No AI key is set here, so a request that is let through ends in an error from the gateway:
// what is checked is whether THIS limit stopped it.)
const realFetch = globalThis.fetch;
globalThis.fetch = async () => new Response('{}', { status: 500 });
try {
    const ask = async (username, userType, e = env) => {
        const r = await simAi.onRequestPost({ request: new Request('https://portal.example/api/sim-ai', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://portal.example', cookie: await cookieOf(username, userType) }, body: JSON.stringify({ module: 'calls', system: 's', messages: [{ role: 'user', text: 'hello' }] }) }), env: e });
        const d = await r.json().catch(() => ({}));
        return { status: r.status, stopped: r.status === 429 && d.scope === 'free-account', error: d.error || '' };
    };
    const first = [];
    for (let i = 0; i < 3; i++) first.push((await ask('nia', 'Trainee')).stopped);
    if (first.some(Boolean)) fail(`a new trainee's first requests of the day should go through: ${first}`);
    const fourth = await ask('nia', 'Trainee');
    if (!fourth.stopped) fail(`a trainee with no Suite should be stopped past the daily allowance: ${JSON.stringify(fourth)}`);
    if (/—/.test(fourth.error) || !/tomorrow/.test(fourth.error)) fail(`the refusal should say plainly when it opens again: ${fourth.error}`);
    for (const who of ['pia', 'una', 'sue']) {
        let stopped = false;
        for (let i = 0; i < 6; i++) stopped = stopped || (await ask(who, 'Trainee')).stopped;
        if (stopped) fail(`${who} has a Suite (claimed, unlocked or the full Suite) and should not be on the free allowance`);
    }
    let adminStopped = false;
    for (let i = 0; i < 6; i++) adminStopped = adminStopped || (await ask('tess', 'Admin')).stopped;
    if (adminStopped) fail('a trainer should not be on the free allowance');
    // tomorrow it opens again
    sql.exec(`UPDATE ai_free_account_day SET day = date('now', '-1 day')`);
    if ((await ask('nia', 'Trainee')).stopped) fail('the allowance should open again the next day');
    // the default is roomy enough for a few practice calls
    sql.exec('DELETE FROM ai_free_account_day');
    let any = false;
    for (let i = 0; i < 80; i++) any = any || (await ask('nia', 'Trainee', { ...env, AI_FREE_ACCOUNT_DAILY: undefined })).stopped;
    if (any || !(await ask('nia', 'Trainee', { ...env, AI_FREE_ACCOUNT_DAILY: undefined })).stopped) fail('the default allowance should be 80 requests a day');
} finally { globalThis.fetch = realFetch; }

// 2. no sign-up waits (the owner's decision), in Master Control's list
{
    const post = (body, ip) => register.onRequestPost({ request: new Request('http://x/api/register', { method: 'POST', headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': ip }, body: JSON.stringify(body) }), env });
    const base = { email: 'copy@example.com', userType: 'Trainee', username: 'copycat', password: 'Tr@ining2026!' };
    const copyTry = await post({ ...base, firstName: 'Nia', lastName: 'New' }, '198.51.100.1');                                   // the name of an existing trainee: refused
    const adminTry = await post({ ...base, firstName: 'Ada', lastName: 'Admin', userType: 'Admin', username: 'ada', email: 'ada@example.com' }, '198.51.100.2');   // refused: the form makes trainee accounts only
    await post({ ...base, firstName: 'Fay', lastName: 'Fine', username: 'fay', email: 'fay@example.com' }, '198.51.100.3');      // nothing wrong: let in
    const r = await users.onRequestGet({ request: new Request('http://x/api/users', { headers: { cookie: await cookieOf('tess', 'Admin') } }), env, waitUntil: () => {} });
    const list = await r.json();
    const of = (name) => (Array.isArray(list) ? list : []).find(u => u.username === name) || {};
    if (copyTry.status !== 409 || of('copycat').username) fail(`a sign-up with an existing trainee's name is refused at once, never left waiting: ${copyTry.status} ${JSON.stringify(of('copycat'))}`);
    if (adminTry.status !== 400 || of('ada').username) fail(`an Admin sign-up from the public form should be refused and never reach the list: ${adminTry.status} ${JSON.stringify(of('ada'))}`);
    if (of('fay').status !== 'Approved' || of('fay').heldWhy !== undefined) fail(`an account that is in has no "held because": ${JSON.stringify(of('fay'))}`);
    if (JSON.stringify(list).includes('pbkdf2:')) fail('the users list must never carry a password');
    const tr = await users.onRequestGet({ request: new Request('http://x/api/users', { headers: { cookie: await cookieOf('nia', 'Trainee') } }), env, waitUntil: () => {} });
    if (tr.status === 200) fail('a trainee read the users list');
}
{
    const app = readFileSync(new URL('app.js', ROOT), 'utf8');
    if (!/Held because: \$\{escapeHtml\(/.test(app)) fail('app.js should show why a registration was held, escaped');
    if (!/function declinePickedRegistrations\(/.test(app) || !/class="reg-pick"/.test(app) || !/id="reg-decline-picked"/.test(app)) fail('Master Control lost the way to decline several registrations at once');
    for (const fn of ['approveRegistration', 'rejectRegistration', 'declinePickedRegistrations']) {
        const at = app.indexOf('async function ' + fn + '('), body = app.slice(at, app.indexOf('\n}\n', at));
        if (at < 0 || !/refreshPendingNote\(\)/.test(body)) fail(`${fn} should refresh the corner note at once (refreshPendingNote), not leave it for the next poll`);
    }
    // every page that loads portal.js carries a version on the tag, so a browser holding the old copy (with the
    // pop-up that could not be closed) fetches the new one
    for (const f of ['admin-login.html', 'attendance.html', 'community-admin.html', 'core.html', 'growth.html', 'programs.html', 'progress.html', 'referrals.html', 'registration.html', 'simulators.html', 'system.html', 'trainee-login.html']) {
        const h = readFileSync(new URL(f, ROOT), 'utf8');
        if (!/<script src="\/?portal\.js\?v=\d+"><\/script>/.test(h) || /<script src="\/?portal\.js"/.test(h)) fail(`${f} should load portal.js with a version (portal.js?v=...)`);
    }
    // Case Circle (which the Portal's sign-up status flows into) no longer tells anyone to approve registrations
    for (const f of ['apps/casevine/blueprint-content.js', 'apps/casevine/README.md']) {
        const hit = /Approve the registrations|Once approved, |approves every registration|still approves the registration/.exec(readFileSync(new URL(f, ROOT), 'utf8'));
        if (hit) fail(`${f} still describes an approval step: "${hit[0]}"`);
    }
}

if (failures.length) { console.log(`${failures.length} failure(s):`); failures.forEach((f, i) => console.log(`${i + 1}. ${f}`)); process.exit(1); }
console.log('Sign-up guards test passed (a trainee with no Suite has a daily AI allowance of their own; Master Control says why a sign-up was held, declines several at once and refreshes the note; portal.js is loaded with a version; Case Circle no longer describes an approval step).');
