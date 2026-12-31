// /api/my-path: the one next step on the Training Hub and after a Knowledge Check. Run: node --no-warnings .github/scripts/my-path.mjs
import { DatabaseSync } from 'node:sqlite';
const R = new URL('../../', import.meta.url), load = (p) => import(new URL(p, R).href);
const path = await load('functions/api/my-path.js'), u = await load('functions/_utils.js'), { DECK_ORDER, DECK_TRACKS } = await load('functions/_deck-tracks.js');
let bad = 0; const check = (ok, m) => { console.log((ok ? 'PASS ' : 'FAIL ') + m); if (!ok) bad++; };
const d1 = (s) => ({ prepare: (q) => { let a = []; const o = { bind: (...x) => { a = x; return o; }, run: async () => { const r = s.prepare(q).run(...a); return { meta: { changes: r.changes } }; },
    first: async () => s.prepare(q).get(...a) ?? null, all: async () => ({ results: s.prepare(q).all(...a) }) }; return o; } });
const acc = new DatabaseSync(':memory:'), trn = new DatabaseSync(':memory:');
acc.exec(`CREATE TABLE users (id INTEGER PRIMARY KEY, username TEXT, first_name TEXT, mi TEXT, last_name TEXT, suffix TEXT, status TEXT, user_type TEXT, batch_id TEXT);
CREATE TABLE heartbeats (username TEXT PRIMARY KEY, full_name TEXT, batch_id TEXT, user_type TEXT, current_case TEXT, last_seen TEXT);
CREATE TABLE site_state (id INTEGER PRIMARY KEY, locked INTEGER, locked_by_batch TEXT, paused INTEGER); INSERT INTO site_state VALUES (1,0,NULL,0);
INSERT INTO users VALUES (1,'nora','Nora',NULL,'New',NULL,'Approved','Trainee','B1'); INSERT INTO heartbeats VALUES ('nora','Nora','B1','Trainee',NULL,datetime('now'));`);
trn.exec(`CREATE TABLE trainee_topic_access (trainee_username TEXT, topic_key TEXT, status TEXT); CREATE TABLE suite_access (trainee_username TEXT, status TEXT); CREATE TABLE trainee_lesson_access (trainee_username TEXT, lesson_slug TEXT, status TEXT);`);
const env = { DB: d1(acc), TRAINING_DB: d1(trn), SESSION_SECRET: 's' };
const cookie = 'tvc_session=' + await u.createSessionToken({ sub: 1, username: 'nora', userType: 'Trainee', fullName: 'Nora New', batchId: 'B1' }, 's');
const get = async (q = '', c = cookie) => { const r = await path.onRequestGet({ request: new Request('https://x/api/my-path' + q, { headers: c ? { Cookie: c } : {} }), env }); return { status: r.status, ...(await r.json()) }; };
const VA = DECK_ORDER.filter((s) => DECK_TRACKS[s] === 'VA FOUNDATIONS'), LIEN = DECK_ORDER.filter((s) => DECK_TRACKS[s] === 'LIEN NEGOTIATION');
const opened = (slug, at, who = 'nora') => trn.prepare('INSERT INTO lesson_opens VALUES (?,?,?,?)').run(who, slug, at, at);
const kc = (slug, score, who = 'nora') => trn.prepare('INSERT INTO kc_attempts (username, slug, score, correct, total, passed) VALUES (?,?,?,1,1,?)').run(who, slug, score, score >= 80 ? 1 : 0);

check((await get('', '')).status === 401, 'signed out: refused');
let d = await get();
check(VA.length === 12 && VA[0] === path.FIRST_LESSON && VA[11].includes('-12-'), 'the first Suite is in teaching order, 1 to 12');
check(LIEN[0].endsWith('part-1') && LIEN[1].endsWith('part-2'), 'Part 1 comes before Part 2');
check(d.card.kind === 'start' && d.card.slug === VA[0], 'a brand-new trainee is offered lesson 1');
opened('tool:kb', '2026-01-01'); d = await get(); check(d.card.kind === 'start', 'opening a tool is not a lesson');
opened(VA[0], '2026-01-02'); kc(VA[0], 60); d = await get();
check(d.card.kind === 'continue' && d.card.slug === VA[0] && d.lessons[VA[0]].best === 60 && !d.lessons[VA[0]].passed, 'opened, not passed: carry on with it');
kc(VA[0], 90); kc(VA[1], 100, 'somebody'); d = await get('?after=' + VA[0]);
check(d.card.kind === 'next' && d.card.slug === VA[1] && d.lessons[VA[0]].passed && !d.lessons[VA[1]], "passed: the next lesson, and nobody else's scores");
check(d.next.slug === VA[1] && d.next.open === true, 'after the check: the next lesson, open');
d = await get('?after=' + LIEN[0]); check(d.next.slug === LIEN[1] && d.next.open === false, 'a next lesson in a Suite they have not unlocked is marked locked');
d = await get('?after=' + VA[11]); check(d.next === null, 'nothing follows the last lesson of a Suite');
d = await get('?after=__proto__'); check(d.status === 200 && d.next === null, 'a made-up lesson is ignored');
for (const s of VA) kc(s, 85); d = await get(); check(d.card.kind === 'done', 'every check passed: the Suite is done');
if (bad) { console.log(bad + ' check(s) FAILED'); process.exit(1); } console.log('my-path passed');
