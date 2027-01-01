// 💳 Lesson locks at three levels (functions/_paywall.js, functions/api/unlocks.js): a single lesson, a whole training, or the
// Full Suite. Checks: a lesson is locked with nothing paid; a single approved lesson opens only that lesson; an approved training
// opens all its lessons; an approved Full Suite opens every lesson and every training; a Pending request opens nothing; a free
// training is open; admins see all. Only the Master Account manages the Full Suite and its payment link; any admin decides single
// lessons and sets their links; a trainee can only ask; payment links must be https.
// Run: node --no-warnings .github/scripts/unlocks.mjs   (from the repository root)
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ul-'));
const put = (name, text) => { const p = path.join(tmp, name); fs.writeFileSync(p, text); return pathToFileURL(p).href; };
const utilsUrl = put('_utils.mjs', fs.readFileSync('functions/_utils.js', 'utf8'));
const dtUrl = put('_deck-tracks.mjs', fs.readFileSync('functions/_deck-tracks.js', 'utf8'));
const pwUrl = put('_paywall.mjs', fs.readFileSync('functions/_paywall.js', 'utf8').replace("'./_deck-tracks.js'", `'${dtUrl}'`));
const pw = await import(pwUrl);
const api = await import(put('unlocks.mjs', fs.readFileSync('functions/api/unlocks.js', 'utf8').replace("'../_utils.js'", `'${utilsUrl}'`).replace("'../_paywall.js'", `'${pwUrl}'`)));
const u = await import(utilsUrl);
const { DECK_TRACKS } = await import(dtUrl);

const sql = new DatabaseSync(':memory:');
sql.exec(`CREATE TABLE users (id TEXT, username TEXT, status TEXT, user_type TEXT);
CREATE TABLE heartbeats (username TEXT PRIMARY KEY, full_name TEXT, batch_id TEXT, user_type TEXT, current_case TEXT, last_seen TEXT);
CREATE TABLE site_state (id INTEGER PRIMARY KEY, locked INTEGER, locked_by_batch TEXT, paused INTEGER);
CREATE TABLE activity_log (actor_username TEXT, actor_batch TEXT, action TEXT, details TEXT);
CREATE TABLE trainee_topic_access (trainee_username TEXT, topic_key TEXT, status TEXT, requested_at TEXT, decided_at TEXT, decided_by TEXT, PRIMARY KEY (trainee_username, topic_key));
INSERT INTO users VALUES ('1','ann','Approved','Trainee'), ('2','bob','Approved','Trainee'), ('3','boss','Approved','Admin');`);
const stmt = (q) => { let a = []; const o = { bind: (...x) => { a = x; return o; }, run: async () => { const r = sql.prepare(q).run(...a); return { meta: { changes: r.changes } }; }, first: async () => sql.prepare(q).get(...a) || null, all: async () => ({ results: sql.prepare(q).all(...a) }) }; return o; };
const env = { DB: { prepare: stmt }, TRAINING_DB: { prepare: stmt }, SESSION_SECRET: 'test-secret' };

let failed = 0;
const check = (ok, what) => { console.log((ok ? 'PASS ' : 'FAIL ') + what); if (!ok) failed++; };
const S = (username, userType) => ({ username, userType, batchId: 'B1' });
const ann = S('ann', 'Trainee'), bob = S('bob', 'Trainee'), boss = S('boss', 'Admin'), master = S(u.MASTER_USERNAME, 'Admin');
for (const s of [ann, bob, boss, master]) await u.upsertSessionHeartbeat(env.DB, { username: s.username, fullName: s.username, batchId: 'B1', userType: s.userType });

const call = async (who, method, body) => {
    const cookie = 'tvc_session=' + await u.createSessionToken({ ...who, fullName: who.username }, env.SESSION_SECRET);
    const request = new Request('https://portal.example/api/unlocks', { method, headers: { Cookie: cookie, Origin: 'https://portal.example', 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    const res = await (method === 'GET' ? api.onRequestGet : api.onRequestPost)({ request, env });
    return { status: res.status, body: await res.json() };
};

const slugsOf = (track) => Object.keys(DECK_TRACKS).filter(s => DECK_TRACKS[s] === track);
const cm = slugsOf('CM TRAINING'), ea = slugsOf('EA  PA TRAINING-OUTSOURCED MANP'), free = pw.FREE_LESSONS;
check(cm.length > 1 && ea.length > 0 && free.length >= 1 && free.includes('keyboard-shortcuts') && !free.includes('shadowing-etiquette') && !DECK_TRACKS['shadowing-etiquette'], 'the lesson list has paid trainings and the free lessons (Keyboard Shortcuts among them; Shadowing Etiquette is gone)');
check(slugsOf('FREE UPSKILL PROGRAMS').every((s) => free.includes(s)) && slugsOf('VA FOUNDATIONS').every((s) => free.includes(s)) && (await pw.lessonUnlocked(env, ann, slugsOf('VA FOUNDATIONS')[5])), 'the free tier: the VA Foundational and Communication Mastery Suites, whole');
check(!(await pw.lessonUnlocked(env, ann, cm[0])), 'a paid Suite stays locked');

// the Agentic AI Suite is paid: its lessons are its own (not the free VA Foundational Suite's) and all locked until it is bought
const agentic = slugsOf('AGENTIC AI');
check(agentic.length === 3 && agentic.every((s) => !free.includes(s)) && slugsOf('VA FOUNDATIONS').length === 12, 'the Agentic AI Suite has 3 paid lessons, and the VA Foundational Suite its 12 free ones');
for (const s of agentic) check(!(await pw.lessonUnlocked(env, ann, s)), `${s} is locked for a subscriber who has not bought the Suite`);
{
    // its launch price (topics_seed.sql, run on every deploy as INSERT OR IGNORE): set once, and never over the Master Account's own price
    const { DatabaseSync } = await import('node:sqlite'), { readFileSync } = await import('node:fs');
    const d = new DatabaseSync(':memory:'), root = new URL('../../', import.meta.url);
    const seed = () => d.exec(readFileSync(new URL('topics_seed.sql', root), 'utf8').replace(/INSERT INTO/g, 'INSERT OR IGNORE INTO'));
    const price = () => (d.prepare(`SELECT php FROM prices WHERE item = 'topic:AGENTIC AI'`).get() || {}).php;
    d.exec(readFileSync(new URL('schema.sql', root), 'utf8'));
    seed(); check(price() === 19900 && !!d.prepare(`SELECT 1 FROM topics WHERE key = 'AGENTIC AI'`).get(), 'the first deploy adds the Agentic AI Suite at ₱199');
    // the first prices: ₱299 for each paid Suite with lessons (₱399 for the ones that got theirs later, ₱499 for the four systems and growth ones), ₱5,999 for the Full Suite, nothing for a free or an empty one
    const php = Object.fromEntries(d.prepare('SELECT item, php FROM prices').all().map((p) => [p.item, p.php]));
    const LATER = ['BOOKKEEPING', 'SOCIAL MEDIA MANAGEMENT', 'WEBSITE MANAGEMENT', 'LEAD GENERATION OUTREACH', 'CLIENT INTERVIEW PREP', 'PROPERTY DAMAGE', 'REAL ESTATE LAW', 'CUSTOMER SUPPORT', 'ECOMMERCE', 'MEDICAL VA', 'LEMON LAW', 'RECRUITMENT AND HR', 'WEB TECH TOOLS', 'REAL ESTATE VA', 'GRAPHIC DESIGN', 'WORKERS COMPENSATION', 'INSURANCE VA', 'CRIMINAL DEFENSE', 'PROPERTY MANAGEMENT', 'PROJECT MANAGEMENT', 'VIDEO EDITING', 'PODCAST MANAGEMENT', 'EMPLOYMENT LAW', 'SOCIAL SECURITY DISABILITY', 'BANKRUPTCY'], AT499 = ['AUTOMATION UPSKILL', 'LEAN SIX SIGMA', 'SYSTEMS INTEGRATION', 'FUNNELS SEO GEO'];
    const paidTracks = [...new Set(Object.values(DECK_TRACKS))].filter((t) => t && !pw.FREE_TRACKS.includes(t));
    check(php.suite === 599900 && paidTracks.every((t) => php['topic:' + t] === (t === 'AGENTIC AI' ? 19900 : AT499.includes(t) ? 49900 : LATER.includes(t) ? 39900 : 29900)) && [...LATER, ...AT499].every((t) => slugsOf(t).length >= 3) && Object.keys(php).length === paidTracks.length + 1, 'the first deploy prices every paid Suite that has lessons, and the Full Suite');
    d.exec(`UPDATE prices SET php = 100 WHERE item = 'suite'; DELETE FROM prices WHERE item IN ('topic:LITIGATION', 'topic:BOOKKEEPING')`); seed();
    check(d.prepare(`SELECT php FROM prices WHERE item = 'suite'`).get().php === 100 && !d.prepare(`SELECT 1 FROM prices WHERE item IN ('topic:LITIGATION', 'topic:BOOKKEEPING')`).get(), 'later deploys keep prices as the Master Account left them');
    d.exec(`UPDATE prices SET php = 29900 WHERE item = 'topic:AGENTIC AI'`); seed(); check(price() === 29900, 'a later deploy keeps a changed price');
    d.exec(`DELETE FROM prices`); seed(); check(price() === undefined, 'a later deploy keeps a cleared price cleared');
}

check(!(await pw.lessonUnlocked(env, ann, cm[0])), 'with nothing paid a lesson is locked');
for (const f of free) check(await pw.lessonUnlocked(env, ann, f), `the free lesson ${f} is open`);
check(await pw.lessonUnlocked(env, boss, cm[0]), 'an admin reads every lesson');

// a single lesson: never bought (payment is per Suite), only given by an admin as a free preview
let r = await call(ann, 'POST', { action: 'REQUEST_LESSON', slug: cm[0] });
check(r.status === 403, 'a subscriber cannot buy or ask for a single lesson');
r = await call(bob, 'POST', { action: 'DECIDE_LESSON', username: 'ann', slug: cm[0], status: 'Approved' });
check(r.status === 403, 'a trainee cannot unlock a lesson');
r = await call(boss, 'POST', { action: 'DECIDE_LESSON', username: 'ann', slug: cm[0], status: 'Approved' });
check(r.status === 200, 'an admin gives a free lesson preview');
check(await pw.lessonUnlocked(env, ann, cm[0]), 'the preview lesson opens');
check(!(await pw.lessonUnlocked(env, ann, cm[1])), 'the Suite\'s other lessons stay locked');
check(!(await pw.trackUnlocked(env, ann, 'CM TRAINING')), 'a preview does not open the Suite');
r = await call(ann, 'GET');
check(r.body.lessons[cm[0]] === 'Approved', 'the trainee sees their preview lesson');
r = await call(boss, 'POST', { action: 'DECIDE_LESSON', username: 'ann', slug: cm[0], status: 'Revoked' });
check(r.status === 200 && !(await pw.lessonUnlocked(env, ann, cm[0])), 'a revoked preview locks again');
r = await call(boss, 'POST', { action: 'DECIDE_LESSON', username: 'ann', slug: 'no-such-lesson', status: 'Approved' });
check(r.status === 404, 'an unknown lesson is refused');

// a whole training
sql.exec(`INSERT INTO trainee_topic_access VALUES ('ann','CM TRAINING','Approved',NULL,NULL,'boss')`);
check(cm.every(s => true) && (await Promise.all(cm.map(s => pw.lessonUnlocked(env, ann, s)))).every(Boolean), 'an approved training opens all its lessons');
check(!(await pw.lessonUnlocked(env, ann, ea[0])), 'another training stays locked');

// the Full Suite
r = await call(bob, 'POST', { action: 'REQUEST_SUITE' });
check(r.status === 402, 'the Full Suite cannot be asked for: it opens when it is paid for');
sql.exec(`INSERT INTO suite_access (trainee_username, status, requested_at) VALUES ('bob', 'Pending', datetime('now'))`);   // one left from before that rule
check(!(await pw.suiteUnlocked(env, bob)), 'a Pending Full Suite opens nothing');
r = await call(boss, 'POST', { action: 'DECIDE_SUITE', username: 'bob', status: 'Approved' });
check(r.status === 403, 'an ordinary admin cannot approve the Full Suite');
r = await call(boss, 'POST', { action: 'SET_SUITE_LINK', paymentUrl: 'https://pay.example/suite' });
check(r.status === 403, 'an ordinary admin cannot set the Full Suite link');
r = await call(master, 'POST', { action: 'DECIDE_SUITE', username: 'bob', status: 'Approved' });
check(r.status === 200, 'the Master Account approves the Full Suite');
const all = Object.keys(DECK_TRACKS);
check((await Promise.all(all.map(s => pw.lessonUnlocked(env, bob, s)))).every(Boolean), `the Full Suite opens every lesson (${all.length})`);
check(await pw.trackUnlocked(env, bob, 'EA  PA TRAINING-OUTSOURCED MANP'), 'the Full Suite opens every training (program entry)');
r = await call(master, 'POST', { action: 'DECIDE_SUITE', username: 'bob', status: 'Revoked' });
check(r.status === 200 && !(await pw.lessonUnlocked(env, bob, cm[0])), 'a revoked Full Suite locks everything again');
r = await call(master, 'POST', { action: 'GRANT_SUITE', username: 'ann' });
check(r.status === 200 && await pw.lessonUnlocked(env, ann, ea[0]), 'the Master Account gives the Full Suite directly');
r = await call(master, 'POST', { action: 'GRANT_SUITE', username: 'nobody' });
check(r.status === 404, 'an unknown subscriber is refused');

// payment links
r = await call(master, 'POST', { action: 'SET_SUITE_LINK', paymentUrl: 'http://pay.example/suite' });
check(r.status === 400, 'a payment link must be https');
r = await call(master, 'POST', { action: 'SET_SUITE_LINK', paymentUrl: 'https://pay.example/suite' });
check(r.status === 200, 'the Master Account sets the Full Suite link');
r = await call(boss, 'POST', { action: 'SET_LESSON_LINK', slug: cm[1], paymentUrl: 'https://pay.example/lesson' });
check(r.status === 400, 'a single lesson has no payment link (payment is per Suite)');
r = await call(bob, 'GET');
check(r.body.suite.paymentUrl === 'https://pay.example/suite' && !r.body.requests, 'a trainee sees the Full Suite link, not anyone\'s requests');

console.log(failed ? `\n${failed} failed` : '\nUnlocks test passed (single lesson, whole training, Full Suite; who may grant each; https payment links).');
process.exit(failed ? 1 : 0);
