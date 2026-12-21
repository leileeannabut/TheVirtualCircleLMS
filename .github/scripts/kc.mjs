// ✅ Knowledge Checks (functions/api/kc.js): asked and graded on the server, saved to the learner's record.
//   • GET sends the questions in a new order with their options shuffled, and never an answer or an explanation
//   • only someone who may open the lesson takes its check (a locked Suite: 403; signed out: 401; a lesson with none: 404)
//   • POST needs every question answered; it grades on the server, returns the review with each correct answer and why
//   • a trainee's attempt is saved (kc_attempts, and simulator_results as "Knowledge Check"); best score and attempts add up;
//     an admin's preview is graded and never saved; KC_DAILY_LIMIT attempts a lesson a day
// Run: node --no-warnings .github/scripts/kc.mjs   (from the repository root)
import { DatabaseSync } from 'node:sqlite';
import * as kc from '../../functions/api/kc.js';
import { KC_BANK } from '../../functions/_kc-bank.js';
import { createSessionToken, upsertSessionHeartbeat, MASTER_USERNAME } from '../../functions/_utils.js';

const SLUG = 'case-management-training-day-1';   // a paid lesson (VA Foundations is the free tier)
const FREE_SLUG = 'va-foundations-01-welcome-to-the-va-world';
const sql = new DatabaseSync(':memory:');
sql.exec(`CREATE TABLE users (id TEXT, username TEXT, status TEXT, user_type TEXT);
CREATE TABLE heartbeats (username TEXT PRIMARY KEY, full_name TEXT, batch_id TEXT, user_type TEXT, current_case TEXT, last_seen TEXT);
CREATE TABLE site_state (id INTEGER PRIMARY KEY, locked INTEGER, locked_by_batch TEXT, paused INTEGER);
CREATE TABLE activity_log (actor_username TEXT, actor_batch TEXT, action TEXT, details TEXT);
CREATE TABLE trainee_topic_access (trainee_username TEXT, topic_key TEXT, status TEXT, requested_at TEXT, decided_at TEXT, decided_by TEXT, PRIMARY KEY (trainee_username, topic_key));
INSERT INTO users VALUES ('1','ann','Approved','Trainee'), ('2','bob','Approved','Trainee'), ('3','boss','Approved','Admin');
INSERT INTO trainee_topic_access VALUES ('ann','CM TRAINING','Approved',NULL,NULL,NULL);`);
const stmt = (q) => { let a = []; const o = { bind: (...x) => { a = x; return o; }, run: async () => { const r = sql.prepare(q).run(...a); return { meta: { changes: r.changes, last_row_id: Number(r.lastInsertRowid) } }; }, first: async () => sql.prepare(q).get(...a) || null, all: async () => ({ results: sql.prepare(q).all(...a) }) }; return o; };
const env = { DB: { prepare: stmt }, TRAINING_DB: { prepare: stmt }, SESSION_SECRET: 'test-secret' };
let failed = 0;
const check = (ok, what) => { console.log((ok ? 'PASS ' : 'FAIL ') + what); if (!ok) failed++; };
const S = (username, userType) => ({ username, userType, batchId: 'B1' });
const ann = S('ann', 'Trainee'), bob = S('bob', 'Trainee'), boss = S('boss', 'Admin');
for (const s of [ann, bob, boss]) await upsertSessionHeartbeat(env.DB, { username: s.username, fullName: s.username, batchId: 'B1', userType: s.userType });
const call = async (who, method, body, qs = '') => {
    const headers = { Origin: 'https://portal.example', 'Content-Type': 'application/json' };
    if (who) headers.Cookie = 'tvc_session=' + await createSessionToken({ ...who, fullName: who.username === 'ann' ? 'Ann Cruz' : who.username }, env.SESSION_SECRET);
    const request = new Request('https://portal.example/api/kc' + qs, { method, headers, body: body ? JSON.stringify(body) : undefined });
    const res = await (method === 'GET' ? kc.onRequestGet : kc.onRequestPost)({ request, env });
    return { status: res.status, body: await res.json() };
};
const bank = KC_BANK[SLUG];
const right = Object.fromEntries(bank.questions.map((q) => [q.id, q.answer]));
const wrong = Object.fromEntries(bank.questions.map((q) => [q.id, (q.answer + 1) % q.options.length]));

check(!!bank && bank.questions.length >= 10, `the pilot lesson's Knowledge Check is in the server bank (${bank ? bank.questions.length : 0} questions)`);
let r = await call(null, 'GET', null, '?slug=' + SLUG);
check(r.status === 401, 'signed out: refused');
r = await call(bob, 'GET', null, '?slug=' + SLUG);
check(r.status === 403 && r.body.locked, 'a trainee whose Suite is locked cannot take its check');
check((await call(bob, 'GET', null, '?slug=' + FREE_SLUG)).status === 200, 'any signed-in trainee can take a free-tier lesson\'s check');
r = await call(ann, 'GET', null, '?slug=no-such-lesson');
check(r.status === 404, 'a lesson with no Knowledge Check: 404');
r = await call(ann, 'GET', null, '?slug=' + SLUG);
const g1 = r.body;
check(r.status === 200 && g1.total === bank.questions.length && g1.pass === 80 && g1.mine.attempts === 0, 'an unlocked trainee gets the questions, the pass mark and no attempts yet');
const txt = JSON.stringify(g1);
check(!/"answer"/.test(txt) && !/"why"/.test(txt) && !bank.questions.some((q) => txt.includes(q.why)), 'no answer and no explanation is ever sent with the questions');
check(g1.questions.every((q) => q.options.length >= 2 && q.options.every((o) => typeof o.id === 'number' && o.text)), 'each option carries only an id and its text');
let shuffledQ = false, shuffledO = false;
for (let i = 0; i < 6 && !(shuffledQ && shuffledO); i++) {
    const g = (await call(ann, 'GET', null, '?slug=' + SLUG)).body;
    if (g.questions.map((q) => q.id).join() !== bank.questions.map((q) => q.id).join()) shuffledQ = true;
    if (g.questions.some((q) => q.options.map((o) => o.id).join() !== q.options.map((_, k) => k).sort((a, b) => a - b).join())) shuffledO = true;
}
check(shuffledQ && shuffledO, 'questions and options come in a new order');

r = await call(ann, 'POST', { slug: SLUG, answers: { q1: 0 } });
check(r.status === 400 && /every question/.test(r.body.error), 'every question must be answered before grading');
r = await call(bob, 'POST', { slug: SLUG, answers: right });
check(r.status === 403, 'a locked trainee cannot submit either');
r = await call(ann, 'POST', { slug: SLUG, answers: wrong });
check(r.status === 200 && r.body.score === 0 && !r.body.passed && r.body.saved && r.body.review.every((x) => !x.right && x.answerText && x.why), 'all wrong: 0%, not passed, saved, and the review shows each correct answer and why');
const half = Object.fromEntries(bank.questions.map((q, i) => [q.id, i % 2 ? q.answer : (q.answer + 1) % q.options.length]));
r = await call(ann, 'POST', { slug: SLUG, answers: half });
check(r.body.correct === Math.floor(bank.questions.length / 2) && r.body.score === Math.round(r.body.correct / r.body.total * 100), `partial: ${r.body.correct}/${r.body.total} = ${r.body.score}%`);
r = await call(ann, 'POST', { slug: SLUG, answers: right });
check(r.body.score === 100 && r.body.passed && r.body.mine.attempts === 3 && r.body.mine.best === 100 && r.body.mine.passed, 'all right: 100%, passed; three attempts, best 100%');
const rows = sql.prepare(`SELECT * FROM kc_attempts WHERE username = 'ann' ORDER BY id`).all();
check(rows.length === 3 && rows.map((x) => x.score).join() === [0, r.body.score === 100 ? Math.round(Math.floor(bank.questions.length / 2) / bank.questions.length * 100) : -1, 100].join(), 'every attempt is kept in kc_attempts');
const sim = sql.prepare(`SELECT * FROM simulator_results WHERE username = 'ann' AND simulator = 'Knowledge Check' ORDER BY id`).all();
check(sim.length === 3 && sim[2].score === 100 && sim[2].scenario === bank.title && /12\/12 correct · passed/.test(sim[2].summary), 'each attempt is also on the learner\'s record with their other scores (simulator_results)');
check(sql.prepare(`SELECT COUNT(*) AS n FROM activity_log WHERE action = 'KNOWLEDGE_CHECK'`).get().n === 3, 'each attempt is in the activity log');
r = await call(ann, 'GET', null, '?slug=' + SLUG);
check(r.body.mine.best === 100 && r.body.mine.attempts === 3 && r.body.mine.last.score === 100, 'the lesson shows their best score and attempts');
r = await call(boss, 'POST', { slug: SLUG, answers: right });
check(r.status === 200 && r.body.score === 100 && r.body.saved === false && sql.prepare(`SELECT COUNT(*) AS n FROM kc_attempts WHERE username = 'boss'`).get().n === 0, 'an admin can preview and is graded, but nothing is saved');
for (let i = 0; i < kc.KC_DAILY_LIMIT; i++) sql.prepare(`INSERT INTO kc_attempts (username, slug, score, correct, total, passed) VALUES ('ann', ?, 0, 0, 12, 0)`).run(SLUG);
r = await call(ann, 'POST', { slug: SLUG, answers: right });
check(r.status === 429, `more than ${kc.KC_DAILY_LIMIT} attempts a day at one lesson are refused`);
check(kc.TRACK_PROGRAM['STANDARD TRAINING'] === 'FT' && kc.TRACK_PROGRAM['CM TRAINING'] === 'CM', 'a lesson in a course with its own store also reaches that course (FT, CM, EA, PD)');

console.log(failed ? `\n${failed} failed` : '\nKnowledge Check test passed (server-side questions and grading, lesson locks, saved attempts, admin preview, limits).');
process.exit(failed ? 1 : 0);
