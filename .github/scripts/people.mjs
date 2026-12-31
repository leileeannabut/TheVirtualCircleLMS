// 🪪 A practice score reaches the trainee who earned it, whatever their name looks like, and someone closed on the Portal is closed
// in RING CIRCLE, CASE CIRCLE and VAult too. Run: node --no-warnings .github/scripts/people.mjs
import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { DatabaseSync } from 'node:sqlite';
const load = (p) => import(pathToFileURL(path.resolve(p)).href);
const res = await load('functions/api/call-results.js'), st = await load('functions/api/account-status.js'), P = await load('functions/_people.js'), L = await load('functions/api/launch.js');
const d1 = (s) => ({ prepare: (q) => { let a = []; const o = { bind: (...x) => { a = x; return o; }, run: async () => { const r = s.prepare(q).run(...a); return { meta: { changes: r.changes } }; }, first: async () => s.prepare(q).get(...a) ?? null, all: async () => ({ results: s.prepare(q).all(...a) }) }; return o; } });
let bad = 0, n = 0; const ok = (m, v, x) => { n++; if (!v) { bad++; console.error('✗ ' + m, x === undefined ? '' : JSON.stringify(x)); } };
const acc = new DatabaseSync(':memory:'), trn = new DatabaseSync(':memory:');
acc.exec(`CREATE TABLE users (id INTEGER PRIMARY KEY, username TEXT, first_name TEXT, mi TEXT, last_name TEXT, suffix TEXT, status TEXT, user_type TEXT, batch_id TEXT);
CREATE TABLE deleted_users (username TEXT, user_type TEXT, batch_id TEXT, full_name TEXT);
INSERT INTO users VALUES (1,'maryann','Mary Ann',NULL,'Dela Cruz',NULL,'Approved','Trainee','B1'), (2,'juan','Juan','P','Dela Cruz','Jr.','Approved','Trainee','B1'), (3,'rev','Rita',NULL,'Lim',NULL,'Revoked','Trainee','B1'), (4,'boss','Mary',NULL,'Ann Dela Cruz',NULL,'Approved','Admin',''), (5,'t1','Ana',NULL,'Go',NULL,'Approved','Trainee','B1'), (6,'t2','Ana',NULL,'Go',NULL,'Approved','Trainee','B1');
INSERT INTO deleted_users VALUES ('gone','Trainee','B1','Gina Tan');`);
const env = { DB: d1(acc), TRAINING_DB: d1(trn), AI_GATEWAY_SECRET: 'k' };
const post = async (mod, body, key = 'k') => { const r = await mod.onRequestPost({ env, request: new Request('https://x.example/api', { method: 'POST', headers: { 'X-Gateway-Key': key }, body: JSON.stringify(body) }) }); return { s: r.status, ...(await r.json()) }; };
const call = (first, last) => post(res, { first, last, batch: 'B1', via: 'ringcircle', call: { id: 'c1', program: 'FT', line: 'Reception Mock Calls', title: 'T', score: 88 } });
for (const [f, l, who] of [['Mary', 'Ann Dela Cruz', 'maryann'], ['Mary Ann Dela', 'Cruz', 'maryann'], ['Mary Ann', 'Dela Cruz', 'maryann'], ['Juan Dela', 'Cruz', 'juan'], ['Juan', 'P. Dela Cruz, Jr.', 'juan']]) { const r = await call(f, l); ok(`"${f} | ${l}" reaches ${who}`, r.username === who, r); }
ok('a stranger is still kept by name', (await call('Zed', 'Nobody')).username.startsWith('cms:'));
trn.exec(`INSERT INTO simulator_results (username, full_name, simulator, scenario, score, details, created_at) VALUES ('cms:mary ann dela cruz','Mary Ann Dela Cruz','Call Simulator','old',70,'{"batch":"B1"}','2026-12-01'), ('cms:ana go','Ana Go','Call Simulator','old',70,'{"batch":"B1"}','2026-12-01')`);
ok('an earlier lost score is put on its account, once', (await P.relinkResults(env)) === 1 && (await P.relinkResults(env)) === 0 && trn.prepare(`SELECT username FROM simulator_results WHERE scenario = 'old' AND full_name LIKE 'Mary%'`).get().username === 'maryann');
ok('a name two trainees share is left alone', trn.prepare(`SELECT username FROM simulator_results WHERE full_name = 'Ana Go'`).get().username === 'cms:ana go');
const is = async (name, batch = 'B1') => (await post(st, { name, batch })).ok;
ok('account status: approved in, revoked out, removed out, unknown left to the app', (await is('Mary Ann Dela Cruz')) === true && (await is('Rita Lim')) === false && (await is('Gina Tan')) === false && (await is('Zed Nobody')) === true);
ok('and only with the shared key', (await post(st, { name: 'Rita Lim' }, 'no')).s === 401);
// the apps' own side
globalThis.fetch = async (u, o) => { calls.push(String(u)); return st.onRequestPost({ env, request: new Request(u, o) }); }; const calls = [];
const app = { AI_GATEWAY_SECRET: 'k', PORTAL_URL: 'https://portal.example' };
for (const f of ['apps/ringcircle/src/portal.js', 'apps/casevine/functions/_still.js']) { const m = await load(f); calls.length = 0;
    ok(f + ': a revoked trainee is out, an approved one in, asked once in 5 minutes', (await m.stillAllowed(app, 'Rita Lim', 'B1')) === false && (await m.stillAllowed(app, 'Mary Ann Dela Cruz', 'B1')) && (await m.stillAllowed(app, 'Rita Lim', 'B1')) === false && calls.length === 2, calls);
    ok(f + ': with no key everyone stays', await m.stillAllowed({ PORTAL_URL: 'https://portal.example' }, 'Rita Lim', 'B1')); }
// CASE CIRCLE has no AI_GATEWAY_SECRET on the live site: the key made from the shared sign-in secret works, and only that one
{ const c = await load('apps/casevine/functions/_still.js'); env.PORTAL_SSO_SECRET = 'sso'; const k = await c.siteKey({ PORTAL_SSO_SECRET: 'sso' });
  ok('both sides make the same key, and it is not the secret', k === await P.siteKey(env) && k.length === 64 && !k.includes('sso'));
  ok('a graded call with it counts, on the right account', (await post(res, { first: 'Mary', last: 'Ann Dela Cruz', batch: 'B1', call: { id: 'c2', program: 'FT', line: 'L', title: 'T', score: 90 } }, k)).username === 'maryann');
  ok('another secret does not pass', (await post(res, { first: 'A', last: 'B', call: {} }, await c.siteKey({ PORTAL_SSO_SECRET: 'other' }))).s === 401 && (await post(st, { name: 'x' }, '')).s === 401); }
const rc = await load('apps/ringcircle/src/portal.js'), sc = await load('apps/ringcircle/src/scenarios.js');
ok('Open CASE CIRCLE goes through the Portal with the case file', rc.portalCaseLink(app, 'MC-01') === 'https://portal.example/api/launch?tool=cms&to=casefile&mock=MC-01');
ok('RING CIRCLE and the Portal name the same CASE CIRCLE address', new URL(sc.cmsUrl({ COURSE_DOMAIN: 'x.example' })).host === new URL(L.SSO_TOOLS.cms.replace('COURSE_DOMAIN', 'x.example')).host);
console.log(bad ? `${bad} of ${n} FAILED` : `people passed (${n} checks)`); process.exit(bad ? 1 : 0);
