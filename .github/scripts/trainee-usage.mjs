// 📊 Trainee usage on the admin's Program Access page (functions/api/trainee-usage.js, functions/_last-active.js,
// functions/_lesson-opens.js, app.js renderProgramAccess). Checks: only an admin can read it; "last active" is kept past
// sign-out (the heartbeats row is deleted then); online only while a heartbeat is fresh; the last thing opened and the counts
// are right; a heartbeat and a lesson reload write at most once every 10 minutes; recordLessonOpen still says "first open"
// only once; a lesson_opens made before last_at existed gets it by itself; schema.sql and the revoke purge know the new
// table; the Trainees table has no Grant access picker and shows the usage line, the "Not active in 7+ days" filter and sort.
// Run: node --no-warnings .github/scripts/trainee-usage.mjs   (from the repository root)
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { pathToFileURL } from 'node:url';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'trainee-usage-'));
fs.cpSync('functions', path.join(tmp, 'functions'), { recursive: true });
fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
const load = (p, q = '') => import(pathToFileURL(path.join(tmp, 'functions', p)).href + q);
const u = await load('_utils.js');
const usageApi = await load('api/trainee-usage.js');
const beatApi = await load('api/heartbeat.js');
const loginApi = await load('api/login.js');
const logoutApi = await load('api/logout.js');
const la = await load('_last-active.js');
const lo = await load('_lesson-opens.js');
const purge = await load('_purge.js');

let failed = 0;
const check = (ok, what) => { console.log((ok ? 'PASS ' : 'FAIL ') + what); if (!ok) failed++; };

const d1 = (sql) => ({ prepare: (q) => { let a = []; const o = {
    bind: (...x) => { a = x.map((v) => v === undefined ? null : typeof v === 'boolean' ? Number(v) : v); return o; },
    run: async () => { const r = sql.prepare(q).run(...a); return { meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } }; },
    first: async () => sql.prepare(q).get(...a) ?? null,
    all: async () => ({ results: sql.prepare(q).all(...a) }) }; return o; } });
const acc = new DatabaseSync(':memory:'), trn = new DatabaseSync(':memory:');
acc.exec(`CREATE TABLE users (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT UNIQUE, first_name TEXT, mi TEXT, last_name TEXT, suffix TEXT, email TEXT, status TEXT, user_type TEXT, batch_id TEXT, training_start_date TEXT, password TEXT, created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE heartbeats (username TEXT PRIMARY KEY, full_name TEXT, batch_id TEXT, user_type TEXT, current_case TEXT, last_seen TEXT);
CREATE TABLE activity_log (id INTEGER PRIMARY KEY AUTOINCREMENT, actor_username TEXT, actor_batch TEXT, action TEXT, details TEXT, timestamp TEXT DEFAULT (datetime('now')), created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE site_state (id INTEGER PRIMARY KEY, locked INTEGER, locked_by_batch TEXT, paused INTEGER);
INSERT INTO site_state VALUES (1, 0, NULL, 0);
CREATE TABLE deleted_users (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT NOT NULL, user_type TEXT, batch_id TEXT, email TEXT, full_name TEXT, deleted_by TEXT, deleted_at TEXT NOT NULL);`);
const pw = await u.hashPassword('Secret-pass-123');
const addUser = acc.prepare(`INSERT INTO users (username, first_name, last_name, email, status, user_type, batch_id, password) VALUES (?, ?, ?, ?, 'Approved', ?, 'B1', ?)`);
addUser.run('ann', 'Ann', 'Lee', 'ann@example.com', 'Trainee', pw);
addUser.run('bea', 'Bea', 'Cruz', 'bea@example.com', 'Trainee', pw);
addUser.run('cy', 'Cy', 'Go', 'cy@example.com', 'Trainee', pw);
addUser.run('boss', 'Boss', 'Admin', 'boss@example.com', 'Admin', pw);
// (the training database starts without lesson_opens, as a fresh site does: the code makes it)
trn.exec(`CREATE TABLE submissions (id INTEGER PRIMARY KEY AUTOINCREMENT, trainee_username TEXT, activity_id INTEGER, submitted_at TEXT DEFAULT (datetime('now')));
CREATE TABLE simulator_results (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT, full_name TEXT, simulator TEXT, created_at TEXT);
INSERT INTO submissions (trainee_username, activity_id) VALUES ('ann', 1), ('ann', 2), ('bea', 1);
INSERT INTO simulator_results (username, simulator, created_at) VALUES ('ann', 'calls', '2026-01-01'), ('ann', 'calls', '2026-01-02'), ('ann', 'calls', '2026-01-03');`);
const env = { DB: d1(acc), TRAINING_DB: d1(trn), SESSION_SECRET: 'test-secret-test-secret-test-secret' };
const cookieFor = async (username, userType) => 'tvc_session=' + await u.createSessionToken({ username, userType, fullName: username, batchId: 'B1' }, env.SESSION_SECRET);
const admin = await cookieFor('boss', 'Admin'), annC = await cookieFor('ann', 'Trainee');
const getUsage = async (cookie) => { const r = await usageApi.onRequestGet({ request: new Request('https://p/api/trainee-usage', { headers: cookie ? { cookie } : {} }), env }); return { status: r.status, body: await r.json().catch(() => ({})) }; };
const beat = (cookie) => beatApi.onRequestPost({ request: new Request('https://p/api/heartbeat', { method: 'POST', headers: { cookie, 'Content-Type': 'application/json' }, body: JSON.stringify({ fullName: 'x' }) }), env });
const kept = (name) => (acc.prepare(`SELECT last_at FROM last_active WHERE username = ?`).get(name) || {}).last_at;

/* ---- 1. only an admin reads it */
let r = await getUsage(annC);
check(r.status === 403 || r.status === 401, `a trainee cannot read everyone's usage (${r.status})`);
r = await getUsage('');
check(r.status === 401, `nobody signed in cannot read it (${r.status})`);
// (requireSession wants a live heartbeat: the admin has one)
acc.exec(`INSERT INTO heartbeats VALUES ('boss', 'Boss', 'B1', 'Admin', NULL, datetime('now'))`);
r = await getUsage(admin);
check(r.status === 200 && r.body.success && typeof r.body.usage === 'object', `an admin reads it (${r.status})`);
check(Array.isArray(r.body.unavailable) && r.body.unavailable.length === 0, 'tables not made yet read as empty, not as a failure: ' + JSON.stringify(r.body.unavailable));

/* ---- 2. last active: a sign-in and a heartbeat keep it, sign-out does not take it */
const login = await loginApi.onRequestPost({ request: new Request('https://p/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ portalMode: 'Trainee', username: 'ann', password: 'Secret-pass-123' }) }), env });
check(login.status === 200 && !!kept('ann'), `signing in keeps when they were here (${login.status}, ${kept('ann')})`);
acc.prepare(`UPDATE last_active SET last_at = ? WHERE username = 'ann'`).run(new Date(Date.now() - 5 * 60000).toISOString());
const fiveAgo = kept('ann');
let b = await beat(annC);
check(b.status === 200 && kept('ann') === fiveAgo, 'a heartbeat 5 minutes after the last one kept writes nothing (throttled)');
acc.prepare(`UPDATE last_active SET last_at = ? WHERE username = 'ann'`).run(new Date(Date.now() - 11 * 60000).toISOString());
b = await beat(annC);
check(b.status === 200 && Date.now() - Date.parse(kept('ann')) < 60000, 'a heartbeat 11 minutes after moves it to now');
check(await la.touchLastActive(env.DB, 'ann') === false, 'and another one at once writes nothing');
r = await getUsage(admin);
check(r.body.usage.ann && r.body.usage.ann.online === true, 'with a fresh heartbeat they are online now');
await logoutApi.onRequestPost({ request: new Request('https://p/api/logout', { method: 'POST', headers: { cookie: annC } }), env });
r = await getUsage(admin);
check(!acc.prepare(`SELECT 1 FROM heartbeats WHERE username = 'ann'`).get() && r.body.usage.ann.online === false && Date.now() - Date.parse(r.body.usage.ann.last_active) < 60000,
    'after signing out they are not online, and "last active" is still there');

/* ---- 3. online only while the heartbeat is fresh */
acc.exec(`INSERT INTO heartbeats VALUES ('bea', 'Bea', 'B1', 'Trainee', NULL, datetime('now', '-10 minutes'))`);
r = await getUsage(admin);
check(r.body.usage.bea.online === false && !!r.body.usage.bea.last_active, 'a heartbeat 10 minutes old is not "online now", but still counts as last active');
acc.exec(`UPDATE heartbeats SET last_seen = datetime('now', '-30 seconds') WHERE username = 'bea'`);
r = await getUsage(admin);
check(r.body.usage.bea.online === true, 'a heartbeat 30 seconds old is online now');
// someone from before last_active existed: their last sign-in in the activity log is used
acc.exec(`INSERT INTO activity_log (actor_username, action, timestamp) VALUES ('cy', 'login', '2026-11-01 08:00:00'), ('cy', 'login', '2026-11-20 09:30:00'), ('cy', 'logout', '2026-12-01 10:00:00')`);
r = await getUsage(admin);
check(r.body.usage.cy && r.body.usage.cy.last_active === '2026-11-20T09:30:00.000Z', 'an older sign-in in the activity log counts as last active: ' + (r.body.usage.cy || {}).last_active);

/* ---- 4. lesson opens: first open still told once, later opens move last_at, throttled */
check(await lo.recordLessonOpen(env, 'ann', 'day-1-litigation-overview') === true, 'the first open of a lesson is told as the first');
check(await lo.recordLessonOpen(env, 'ann', 'day-1-litigation-overview') === false, 'opening it again is not');
check(trn.prepare(`SELECT COUNT(*) AS n FROM lesson_opens WHERE username = 'ann'`).get().n === 1, 'and it is kept once');
const row = () => trn.prepare(`SELECT first_at, last_at FROM lesson_opens WHERE username = 'ann' AND slug = 'day-1-litigation-overview'`).get();
const old5 = new Date(Date.now() - 5 * 60000).toISOString(), old20 = new Date(Date.now() - 20 * 60000).toISOString();
trn.prepare(`UPDATE lesson_opens SET first_at = ?, last_at = ? WHERE username = 'ann'`).run(old20, old5);
await lo.recordLessonOpen(env, 'ann', 'day-1-litigation-overview');
check(row().last_at === old5, 'a reload 5 minutes after the last writes nothing (throttled)');
trn.prepare(`UPDATE lesson_opens SET last_at = ? WHERE username = 'ann'`).run(old20);
await lo.recordLessonOpen(env, 'ann', 'day-1-litigation-overview');
check(row().first_at === old20 && Date.now() - Date.parse(row().last_at) < 60000, 'one 20 minutes after moves last_at to now and leaves first_at');
trn.prepare(`UPDATE lesson_opens SET last_at = NULL WHERE username = 'ann'`).run();
await lo.recordLessonOpen(env, 'ann', 'day-1-litigation-overview');
check(!!row().last_at, 'a row kept before last_at existed gets it on the next open');
// the newest open is "now training on"; counts by kind
trn.prepare(`UPDATE lesson_opens SET last_at = ? WHERE username = 'ann'`).run(old20);
trn.prepare(`INSERT INTO lesson_opens (username, slug, first_at, last_at) VALUES ('ann', 'claims-specialist-training', ?, ?), ('ann', 'tool:kb', ?, ?), ('ann', 'program:CM TRAINING', ?, ?), ('bea', 'tool:flashcards', ?, NULL)`)
    .run(old20, old20, old20, new Date(Date.now() - 2 * 60000).toISOString(), old20, old20, '2026-10-01T00:00:00.000Z');
r = await getUsage(admin);
const a = r.body.usage.ann;
check(a.last_open && a.last_open.slug === 'tool:kb', 'the last thing opened is the newest one: ' + JSON.stringify(a.last_open));
check(a.lessons_opened === 2 && a.tools_opened === 1 && a.programs_opened === 1, `lessons, tools and programs are counted apart (${a.lessons_opened} / ${a.tools_opened} / ${a.programs_opened})`);
check(a.submissions === 2 && a.sim_runs === 3 && r.body.usage.bea.submissions === 1, `work handed in and simulator runs are counted (${a.submissions}, ${a.sim_runs})`);
// a Knowledge Check is filed with the simulator results too (api/kc.js): it is its own count, never a simulator run
check(a.checks === 0, 'someone who took no Knowledge Check has none');
trn.exec(`CREATE TABLE kc_attempts (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT, slug TEXT, score INTEGER, passed INTEGER, created_at TEXT);
INSERT INTO kc_attempts (username, slug, score, passed, created_at) VALUES ('ann', 'l1', 60, 0, '2026-01-04 01:00:00'), ('ann', 'l1', 90, 1, '2026-01-04 02:00:00'), ('ann', 'l2', 90, 1, '2026-01-04 03:00:00'), ('di', 'l1', 90, 1, '2026-02-04 03:00:00');
INSERT INTO simulator_results (username, simulator, created_at) VALUES ('ann', 'Knowledge Check', '2026-01-04T01:00:00.000Z'), ('ann', 'Knowledge Check', '2026-01-04T02:00:00.000Z'), ('ann', 'Knowledge Check', '2026-01-04T03:00:00.000Z'), ('ed', 'Call Simulator', '2026-03-01T03:00:00.000Z');`);
{
    const now2 = (await getUsage(admin)).body.usage;
    check(now2.ann.sim_runs === 3 && now2.ann.checks === 2, `Knowledge Checks are not simulator runs, and count once a lesson (${now2.ann.sim_runs} runs, ${now2.ann.checks} checks)`);
    check(now2.di.last_active === '2026-02-04T03:00:00.000Z' && now2.di.sim_runs === 0 && now2.ed.last_active === '2026-03-01T03:00:00.000Z', 'a check or a graded practice call also counts as being here');
    check(!Object.keys(now2.ann).some((k) => k.startsWith('_')), 'nothing internal is sent');
}
check(r.body.usage.bea.last_open && r.body.usage.bea.last_open.slug === 'tool:flashcards' && r.body.usage.bea.last_open.at === '2026-10-01T00:00:00.000Z', 'with no last_at the first open is the time');
check(!r.body.usage.cy.last_open && r.body.usage.cy.lessons_opened === 0, 'someone who opened nothing has no last open');

/* ---- 5. an older lesson_opens (no last_at) is brought up to date by itself, safely */
const old = new DatabaseSync(':memory:');
old.exec(`CREATE TABLE lesson_opens (username TEXT NOT NULL, slug TEXT NOT NULL, first_at TEXT NOT NULL, PRIMARY KEY (username, slug));
INSERT INTO lesson_opens VALUES ('x', 'a', '2026-01-01T00:00:00.000Z');`);
const lo2 = await load('_lesson-opens.js', '?again=1');
check(await lo2.recordLessonOpen({ TRAINING_DB: d1(old) }, 'x', 'a') === false && !!old.prepare(`SELECT last_at FROM lesson_opens`).get().last_at, 'an older table gets last_at, and the old row is not told as a first open');
const lo3 = await load('_lesson-opens.js', '?again=2');
check(await lo3.recordLessonOpen({ TRAINING_DB: d1(old) }, 'x', 'b') === true, 'and adding it again is harmless');

/* ---- 6. schema.sql and the purge */
const read = (f) => fs.readFileSync(f, 'utf8');
const schema = read('schema.sql');
const fresh = new DatabaseSync(':memory:'); fresh.exec(schema); fresh.exec(schema);
const cols = (dbx, tb) => dbx.prepare(`SELECT name FROM pragma_table_info('${tb}')`).all().map((c) => c.name).sort().join();
check(cols(fresh, 'last_active') === cols(acc, 'last_active') && cols(fresh, 'lesson_opens') === cols(trn, 'lesson_opens'), 'schema.sql makes last_active and lesson_opens with the columns the code makes');
acc.exec(`INSERT INTO deleted_users (username, deleted_at) VALUES ('gone', datetime('now')); INSERT INTO last_active VALUES ('gone', '2026-01-01T00:00:00.000Z');`);
const swept = await purge.purgeRevokedLeftovers(env);
check(!acc.prepare(`SELECT 1 FROM last_active WHERE username = 'gone'`).get() && swept.removed['accounts.last_active'] === 1, 'a revoked account left in last_active is swept');
check(/DELETE FROM last_active WHERE username = \?/.test(read('functions/_purge.js')), 'a revocation deletes their last_active row');

/* ---- 7. the page: no Grant access picker; the usage line, the filter and the sort */
const app = read('app.js');
check(!/Grant access<\/button>/.test(app) && !/pa-add-/.test(app) && !/const grantable/.test(app), 'the Trainees table has no Grant access picker');
check(/: boss \? btn\('btn-ghost', '↩ Undo revoke'/.test(app), 'only the Master Account can undo a revoke');
check(/fetch\('\/api\/trainee-usage'/.test(app.slice(app.indexOf('async function loadProgramAccess'), app.indexOf('const PA_HIDDEN'))), 'usage is loaded with the access list');
const start = app.indexOf('let __paTopics = [], __paAccess = [];'), end = app.indexOf('// 🔑 Program Access & Requests in the menu');
const els = {};
const ctx = { window: {}, console, Date, Map, Number, String, Math, Object, Array, Promise, isNaN,
    escapeHtml: (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'),
    document: { getElementById: (id) => els[id] || (els[id] = { id, innerHTML: '', value: '', textContent: '', classList: { toggle() {} } }), querySelectorAll: () => [] },
    __usersCache: [], loadUsersData: async () => {}, canEditUser: () => true, escapeJs: (s) => String(s ?? '').replace(/\\/g, '\\\\').replace(/'/g, "\\'"), loadUsersDataOnce: async () => {}, topicsOnce: async () => ({}), lessonIndexOnce: async () => [], fetch: async () => ({ json: async () => ({}) }) };
vm.createContext(ctx);
vm.runInContext(app.slice(start, end) + `
;globalThis.__set = (topics, access, usage, lessons) => { __paTopics = topics; __paAccess = access; __paUsage = usage; __paLessons = lessons; };
globalThis.__view = paSetView;`, ctx);
const now = Date.parse('2026-12-18T12:00:00Z');
const ago = (ms) => new Date(now - ms).toISOString(), H = 3600e3, D = 24 * H;
ctx.__usersCache = [
    { id: 1, username: 'ann', fullName: 'Ann Lee', status: 'Approved', userType: 'Trainee', created_at: '2026-12-01 00:00:00' },
    { id: 2, username: 'bea', fullName: 'Bea Cruz', status: 'Approved', userType: 'Trainee', created_at: '2026-12-01 00:00:00' },
    { id: 3, username: 'cy', fullName: 'Cy Go', status: 'Approved', userType: 'Trainee', created_at: '2026-12-13 12:00:00' },
    { id: 4, username: 'dee', fullName: 'Dee Uy', status: 'Approved', userType: 'Trainee', created_at: '2026-11-01 00:00:00' }];
ctx.__set([{ key: 'CM TRAINING', name: 'CM' }, { key: 'STANDARD TRAINING', name: 'Std' }],
    [{ trainee_username: 'ann', topic_key: 'CM TRAINING', status: 'Approved' }, { trainee_username: 'bea', topic_key: 'STANDARD TRAINING', status: 'Denied' }],
    { now: new Date(now).toISOString(), usage: {
        ann: { online: false, last_active: ago(2 * H), last_open: { slug: 'case-management-training-day-2', at: ago(2 * H) }, lessons_opened: 4, submissions: 2, sim_runs: 3, tools_opened: 0 },
        bea: { online: true, last_active: ago(60e3), last_open: { slug: 'tool:kb', at: ago(5 * 60e3) }, lessons_opened: 1, submissions: 0, sim_runs: 0 },
        dee: { online: false, last_active: ago(20 * D), last_open: null, lessons_opened: 0, submissions: 0, sim_runs: 0 } } },
    new Map([['case-management-training-day-2', { title: 'Case Management Training Day 2', track: 'CM TRAINING' }]]));
vm.runInContext('renderProgramAccess()', ctx);
let html = els['program-access-list'].innerHTML;
check(!/Grant access/.test(html) && !/pa-add-/.test(html) && !/class="pa-grant"/.test(html), 'the rendered table has no Grant access picker');
check(/Active 2 hours ago/.test(html) && /pa-act ok/.test(html), 'a trainee active 2 hours ago reads so, in green');
check(/Now training on: <b>Case Management Training Day 2 \(Case Management Suite\)<\/b>/.test(html), 'what they are training on is named, with its Suite');
check(/Online now/.test(html) && /The Vault \(practice tool\)/.test(html), 'someone online now, on a practice tool, reads so');
check(/Signed up 5 days ago, never active/.test(html) && /pa-act old/.test(html), 'someone who signed up and never came reads so');
check(/Active 3 weeks ago/.test(html), 'someone away 20 days reads so');
const popup = (name) => vm.runInContext(`paSuitesHtml(paPerson('${name}'))`, ctx), rowsOf = (h) => (h.match(/class="pa-first"/g) || []).length;
check(rowsOf(html) === 4 && ['ann', 'bea', 'cy', 'dee'].every((n, i) => html.includes(`openEditUser(${i + 1})`) && html.includes(`suspendUser(${i + 1})`) && html.includes(`revokeUser(${i + 1},`)), 'one row a trainee, with Edit, Suspend and Revoke for the whole account on it');
check(/class="pa-suite ">Case Management Suite</.test(html) && /class="pa-suite off">[^<]*: revoked</.test(html), 'the row names their Suites, and says which one is revoked');
let pop = popup('ann');
check(/4 lessons opened/.test(pop) && /2 pieces of work handed in/.test(pop) && /0 Knowledge Checks taken/.test(pop) && /3 simulator runs/.test(pop), 'the counts are shown in the pop-up');
check(/>⏸ Suspend</.test(pop) && />Revoke</.test(pop) && />Mark completed</.test(pop), "the pop-up has each Suite's Mark completed, Suspend and Revoke");
check(!/Grant Access/.test(html) && !/'GRANT'/.test(pop + popup('bea')) && !/type="checkbox"/.test(pop), 'an ordinary admin sees no way to grant, or to undo a revoke');
{ const was = ctx.getSession; ctx.getSession = () => ({ username: 'MASTERLEI', userType: 'Admin' }); vm.runInContext('renderProgramAccess()', ctx);
  const h = els['program-access-list'].innerHTML; check((h.match(/>Grant Access</g) || []).length === rowsOf(h) && /paOpenSuite\('ann'\)/.test(h), 'the Master Account sees one "Grant Access" button for each trainee');
  pop = popup('ann'); check(/type="checkbox" value="STANDARD TRAINING"/.test(pop) && !/type="checkbox" value="CM TRAINING"/.test(pop), 'its pop-up offers the Suites they do not have yet');
  check(/'GRANT'\)">↩ Undo revoke/.test(popup('bea').replace(/&#39;/g, "'")), 'and an undo for a revoked one');
  const all = ctx.__usersCache; ctx.__usersCache = [...all, { id: 9, username: 'boss', fullName: 'Bo Ss', status: 'Approved', userType: 'Admin' }, { id: 10, username: "o'b", fullName: "Pat O'Brien", email: 'pat@example.com', status: 'Suspended', userType: 'Trainee' }]; vm.runInContext('renderProgramAccess()', ctx);
  const g = els['program-access-list'].innerHTML; check(/🧑‍🏫 Admins/.test(g) && /openEditUser\(9\)/.test(g) && !/paOpenSuite\('boss'\)/.test(g), 'the admins are on the same page, in a section of their own, with nothing to grant');
  check(/reactivateUser\(10\)/.test(g) && !/suspendUser\(10\)/.test(g) && /pat@example\.com/.test(g) && !/type="checkbox"/.test(popup("o\\'b")), 'a suspended account shows Restore, its email, and cannot be granted anything');
  ctx.__usersCache = all; ctx.getSession = was; vm.runInContext('renderProgramAccess()', ctx); }
check(/Not active in 7\+ days \(2\)/.test(html), 'the filter says how many are not active in 7+ days');
ctx.__view('show', 'idle7');
html = els['program-access-list'].innerHTML;
check(/Cy Go/.test(html) && /Dee Uy/.test(html) && !/Ann Lee/.test(html) && !/Bea Cruz/.test(html), 'the "Not active in 7+ days" filter shows only them');
ctx.__view('show', 'all'); ctx.__view('sort', 'idle');
html = els['program-access-list'].innerHTML;
const pos = (n) => html.indexOf(n);
check(pos('Cy Go') < pos('Dee Uy') && pos('Dee Uy') < pos('Ann Lee') && pos('Ann Lee') < pos('Bea Cruz'), 'sorting by longest not active puts never-active first and online now last');
ctx.__set([{ key: 'CM TRAINING', name: 'CM' }], [], null, null); ctx.__view('sort', 'name');
check(/Usage could not be loaded/.test(els['program-access-list'].innerHTML), 'with no usage the table still shows, and says so');
check(!/[\u2014]/.test(read('functions/api/trainee-usage.js') + read('functions/_last-active.js') + app.slice(start, end)), 'no long dashes in the new wording');

console.log(failed ? `\n${failed} failed` : '\nall passed');
process.exit(failed ? 1 : 0);
