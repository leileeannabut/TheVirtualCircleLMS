// 🎯 The work a trainee chooses: one free first lesson, the path built from it, and the offer only after a pass.
// Run: node --no-warnings .github/scripts/niche.mjs
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
const R = new URL('../../', import.meta.url), load = (p) => import(new URL(p, R).href);
const N = await load('functions/_niche.js'), api = await load('functions/api/niche.js'), path = await load('functions/api/my-path.js'), pw = await load('functions/_paywall.js'), ft = await load('functions/_follow-through.js'), u = await load('functions/_utils.js');
let bad = 0; const check = (ok, m) => { console.log((ok ? 'PASS ' : 'FAIL ') + m); if (!ok) bad++; };
const d1 = (s) => ({ prepare: (q) => { let a = []; const o = { bind: (...x) => { a = x; return o; }, run: async () => ({ meta: { changes: s.prepare(q).run(...a).changes } }), first: async () => s.prepare(q).get(...a) ?? null, all: async () => ({ results: s.prepare(q).all(...a) }) }; return o; } });
const acc = new DatabaseSync(':memory:'), trn = new DatabaseSync(':memory:');
acc.exec(`CREATE TABLE users (id INTEGER PRIMARY KEY, username TEXT, first_name TEXT, mi TEXT, last_name TEXT, suffix TEXT, status TEXT, user_type TEXT, batch_id TEXT);
CREATE TABLE heartbeats (username TEXT PRIMARY KEY, full_name TEXT, batch_id TEXT, user_type TEXT, current_case TEXT, last_seen TEXT);
CREATE TABLE last_active (username TEXT, last_at TEXT); CREATE TABLE site_state (id INTEGER PRIMARY KEY, locked INTEGER, locked_by_batch TEXT, paused INTEGER); INSERT INTO site_state VALUES (1,0,NULL,0);
INSERT INTO users VALUES (1,'nora','Nora',NULL,'New',NULL,'Approved','Trainee','B1'),(2,'boss','Boss',NULL,'Lee',NULL,'Approved','Admin','B1'); INSERT INTO last_active VALUES ('nora', datetime('now'));
INSERT INTO heartbeats VALUES ('nora','Nora','B1','Trainee',NULL,datetime('now')),('boss','Boss','B1','Admin',NULL,datetime('now'));`);
trn.exec(`CREATE TABLE trainee_topic_access (trainee_username TEXT, topic_key TEXT, status TEXT); CREATE TABLE payments (username TEXT, status TEXT, amount INTEGER); CREATE TABLE simulator_results (username TEXT, simulator TEXT, scenario TEXT, score INTEGER);`);
const env = { DB: d1(acc), TRAINING_DB: d1(trn), SESSION_SECRET: 's' };
const ck = async (sub, username, userType) => 'tvc_session=' + await u.createSessionToken({ sub, username, userType, fullName: username, batchId: 'B1' }, 's');
const nora = await ck(1, 'nora', 'Trainee'), boss = await ck(2, 'boss', 'Admin');
const post = async (body, c = nora, origin = 'https://x') => { const r = await api.onRequestPost({ env, request: new Request('https://x/api/niche', { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json', ...(c ? { Cookie: c } : {}) }, body: JSON.stringify(body) }) }); return { status: r.status, ...(await r.json()) }; };
const get = async (q = '') => (await path.onRequestGet({ env, request: new Request('https://x/api/my-path' + q, { headers: { Cookie: nora } }) })).json();
const ses = { username: 'nora', userType: 'Trainee' }, can = (s) => pw.lessonUnlocked(env, ses, s);
const open = (s, at) => trn.prepare('INSERT INTO lesson_opens VALUES (?,?,?,?)').run('nora', s, at, at), kc = (s, v) => trn.prepare('INSERT INTO kc_attempts (username, slug, score, correct, total, passed) VALUES (?,?,?,1,1,?)').run('nora', s, v, v >= 80 ? 1 : 0);
const IMM = N.lessonsOf('IMMIGRATION LAW'), BK = N.lessonsOf('BOOKKEEPING'), VA1 = path.FIRST_LESSON;

// the lists agree, and point at real tasks
const w = {}; new Function('window', 'document', 'location', fs.readFileSync(new URL('niche.js', R), 'utf8'))(w, {}, {});
const shown = w.VCNiche.GROUPS.flatMap((g) => Object.keys(g[2]));
check(shown.slice().sort().join() === N.CHOICES.slice().sort().join(), `the page offers exactly the Suites the server takes (${shown.length})`);
check(w.VCNiche.GROUPS.every((g) => Object.keys(g[2]).length <= 7), 'never more than seven choices on one screen');
for (const [track, t] of Object.entries(N.TASKS)) { const h = fs.readFileSync(new URL(`simulators/${t.page}.html`, R), 'utf8'), f = /\/simulators\/cms\/(?!cms-)(?!outcomes)([a-z]+)\.js/.exec(h)[1], js = fs.readFileSync(new URL(`simulators/cms/${f}.js`, R), 'utf8');
    if (!N.CHOICES.includes(track) || !js.includes(`'${t.sim}'`) || !new RegExp(`id: ${t.id},[\\s\\S]{0,40}?title: ['"\`]${t.title}`).test(js)) check(false, `${track}: task "${t.title}" of ${t.sim}`); }
check(N.sampleOf('FREE UPSKILL PROGRAMS') === '' && N.sampleOf('VA FOUNDATIONS') === '' && N.sampleOf('BUSINESS LAW') !== '', 'a free Suite gives no sample; a paid one with several lessons does');

check((await post({ track: 'BOOKKEEPING' }, '')).status === 401 && (await post({ track: 'BOOKKEEPING' }, boss)).status === 403 && (await post({ track: 'BOOKKEEPING' }, nora, 'https://evil')).status === 403, 'only a signed-in trainee, from this site');
for (const b of [{ track: 'VA FOUNDATIONS' }, { track: 'FREE UPSKILL PROGRAMS' }, { track: 'nope' }, { track: 5 }, {}]) check((await post(b)).status === 400, 'refused: ' + JSON.stringify(b));
let d = await get(); check(d.niche === null && d.offer === null && d.card.slug === VA1, 'nobody asked yet: lesson 1 of the free Suite');
await post({ track: '' }); d = await get(); check(d.niche.track === '' && d.card.slug === VA1, 'not sure yet: the same, and not asked again');
let r = await post({ track: 'BOOKKEEPING' }); check(r.success && r.slug === BK[0] && await can(BK[0]) && !(await can(BK[1])), 'choosing opens the first lesson of that Suite, and only that');
r = await post({ track: 'IMMIGRATION LAW' }); check(r.success && await can(IMM[0]) && !(await can(BK[0])), 'changing the choice moves the free lesson; there is never a second one');
check(!(await ft.subscribers(env, [{ username: 'nora' }])).has('nora'), 'the free lesson does not count as a purchase (the getting-started emails go on)');
d = await get(); check(d.card.kind === 'start' && d.card.slug === IMM[0] && d.niche.lessons === IMM.length && !d.niche.opened && d.offer === null, 'the next step is that lesson, with no offer yet');
open(IMM[0], '2026-01-02'); r = await post({ track: 'BOOKKEEPING' }); check(r.status === 409 && await can(IMM[0]) && !(await can(BK[0])), 'once it is opened the choice stays');
kc(IMM[0], 60); d = await get(); check(d.offer === null && d.card.kind === 'continue', 'a failed check brings no offer');
kc(IMM[0], 90); d = await get('?after=' + IMM[0]); check(d.card.kind === 'task' && d.card.href === '/simulators/petition-circle.html?task=1' && d.offer.left.length === IMM.length - 1 && d.next.open === false, 'passed: the practice task next, and the offer names the other lessons');
trn.prepare('INSERT INTO simulator_results VALUES (?,?,?,?)').run('nora', 'Petition Circle', 'Task 1: Open a new naturalization file', 70); check(!(await get()).niche.task.done, 'a task under 80 is not done');
trn.prepare('INSERT INTO simulator_results VALUES (?,?,?,?)').run('nora', 'Petition Circle', 'Task 1: Open a new naturalization file', 85); d = await get();
check(d.niche.task.done && d.card.kind === 'next' && d.card.slug === VA1, 'task done: there is still a free lesson to go on with, never a dead end');
trn.prepare(`INSERT INTO trainee_topic_access VALUES ('nora', 'IMMIGRATION LAW', 'Approved')`).run(); d = await get(); check(d.offer === null && d.niche.unlocked && d.card.slug === IMM[1], 'bought: no more offer, and lesson 2 is next');
if (bad) { console.log(bad + ' check(s) FAILED'); process.exit(1); } console.log('niche passed');
