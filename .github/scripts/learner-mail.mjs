// 📬 The learner emails (functions/_learner-mail.js, functions/api/learner-mail.js, the announcement box in
// functions/api/announcement.js, the learner part of functions/api/unsubscribe.js, the shared day rule in
// functions/_follow-through.js). Checks: who gets them (Approved Trainees who have started; never an admin, a trainer, the
// Master Account, a suspended, pending or half-made account, or someone still in the sign-up follow-through); the inactive
// reminder at 7, 14 and 30 days, then nothing, and a new cycle only after new activity and at most once in 45 days; the weekly
// summary once a week on its weekday and time (Manila), skipped when there is nothing to report; milestones once an event,
// grades released together in one email, nothing from before it first ran; announcements: the "Also email to learners" box,
// once an address, never twice, old ones dropped; one automatic email an address a day across the follow-through and these;
// unsubscribe by kind and for all; per-run and per-day limits; two runs at once send once; a refused address is never
// written to again; an outage gives the email back for a later run and a send with no answer is never sent twice; with no
// mail set up it is a quiet no-op; the admin card's summary, switches and test email are for the Master Account only.
// No real email is sent: Postmark is stubbed.
// Run: node --no-warnings .github/scripts/learner-mail.mjs   (from the repository root)
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'learner-mail-'));
fs.cpSync('functions', path.join(tmp, 'functions'), { recursive: true });
fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
const load = (p) => import(pathToFileURL(path.join(tmp, 'functions', p)).href);
const u = await load('_utils.js');
const g = await load('_growth.js');
const ft = await load('_follow-through.js');
const lm = await load('_learner-mail.js');
const jobs = await load('_growth-jobs.js');
const api = await load('api/learner-mail.js');
const annApi = await load('api/announcement.js');
const unsubApi = await load('api/unsubscribe.js');
const read = (p) => fs.readFileSync(p, 'utf8');

let failed = 0;
const check = (ok, what) => { console.log((ok ? 'PASS ' : 'FAIL ') + what); if (!ok) failed++; };

// ---- two databases, as on the live site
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
CREATE TABLE last_active (username TEXT PRIMARY KEY, last_at TEXT NOT NULL);
INSERT INTO site_state VALUES (1, 0, NULL, 0);`);
trn.exec(`CREATE TABLE activity_log (id INTEGER PRIMARY KEY AUTOINCREMENT, actor_username TEXT, actor_batch TEXT, action TEXT, details TEXT, timestamp TEXT DEFAULT (datetime('now')), created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE site_settings (key TEXT PRIMARY KEY, value TEXT, updated_by TEXT, updated_at TEXT);
CREATE TABLE submissions (id INTEGER PRIMARY KEY AUTOINCREMENT, activity_id INTEGER, activity_title TEXT, trainee_username TEXT, trainee_name TEXT, notes TEXT, answers TEXT, auto_score INTEGER, status TEXT, score INTEGER, feedback TEXT, ai_review TEXT, submitted_at TEXT, graded_at TEXT);
CREATE TABLE trainee_topic_access (trainee_username TEXT, topic_key TEXT, status TEXT, requested_at TEXT, decided_at TEXT, decided_by TEXT, PRIMARY KEY (trainee_username, topic_key));
CREATE TABLE topics (key TEXT PRIMARY KEY, name TEXT, sort_order INTEGER DEFAULT 0, payment_url TEXT);
INSERT INTO topics (key, name) VALUES ('CM TRAINING', 'Case Management Suite'), ('FREE UPSKILL PROGRAMS', 'Communication Mastery Suite');`);
const env = { DB: d1(acc), TRAINING_DB: d1(trn), SESSION_SECRET: 'test-secret-test-secret-test-secret', COURSE_DOMAIN: 'course.example',
    ASSETS: { fetch: async (req) => new URL(req.url).pathname === '/decks/data/index.json' ? new Response(read('decks/data/index.json')) : new Response('', { status: 404 }) } };
const one = (q, ...a) => trn.prepare(q).get(...a);

// ---- Postmark, stubbed (single and batch): nothing leaves this machine
const outbox = []; let mail = 'ok', attempts = 0; const refuse = new Set(), tried = {};
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, init) => {
    if (!String(url).startsWith('https://api.postmarkapp.com/')) throw new Error('unexpected request to ' + url);
    attempts++;
    const body = JSON.parse(init.body);
    if (mail === 'hang') return new Promise(() => {});
    if (mail === 'down') return new Response(JSON.stringify({ Message: 'Service unavailable' }), { status: 500 });
    if (Array.isArray(body)) {
        return new Response(JSON.stringify(body.map((m) => { tried[m.To] = (tried[m.To] || 0) + 1; if (refuse.has(m.To)) return { ErrorCode: 406, Message: 'Inactive recipient' }; outbox.push(m); return { ErrorCode: 0, Message: 'OK' }; })), { status: 200 });
    }
    tried[body.To] = (tried[body.To] || 0) + 1;
    if (refuse.has(body.To)) return new Response(JSON.stringify({ ErrorCode: 406, Message: 'Inactive recipient' }), { status: 422 });
    outbox.push(body);
    return new Response(JSON.stringify({ ErrorCode: 0, Message: 'OK' }), { status: 200 });
};
const to = (name) => `${name}@example.com`;
const got = (addr, tag) => outbox.filter((m) => m.To === addr && (!tag || m.Tag === tag));
const n = (name, tag) => got(to(name), tag).length;

// ---- time: T0 is a Monday 02:00 UTC (10 AM in Manila), well in the past so every stage runs on its own clock
const DAY = 86400000;
let T0 = Math.floor((Date.now() - 200 * DAY) / DAY) * DAY + 2 * 3600000;
while (new Date(T0).getUTCDay() !== 1) T0 -= DAY;
const at = (days, minutes = 0) => new Date(T0 + days * DAY + minutes * 60000);
const sqlTime = (d) => d.toISOString().slice(0, 19).replace('T', ' ');

// ---- the accounts
const add = (username, { status = 'Approved', type = 'Trainee', email, first = 'Lina', password = 'hash', created = at(-60) } = {}) =>
    acc.prepare(`INSERT INTO users (username, first_name, last_name, email, status, user_type, batch_id, password, created_at) VALUES (?, ?, 'Cruz', ?, ?, ?, 'B1', ?, ?)`)
        .run(username, first, email === undefined ? to(username) : email, status, type, password, sqlTime(created));
const opened = (name, slug, when) => trn.prepare(`INSERT INTO lesson_opens (username, slug, first_at, last_at) VALUES (?, ?, ?, ?) ON CONFLICT(username, slug) DO UPDATE SET last_at = excluded.last_at`).run(name, slug, when.toISOString(), when.toISOString());
const active = (name, when) => acc.prepare(`INSERT INTO last_active (username, last_at) VALUES (?, ?) ON CONFLICT(username) DO UPDATE SET last_at = excluded.last_at`).run(name, when.toISOString());
const DAY2 = 'case-management-training-day-2';

await lm.ensureLearnerTables(env.TRAINING_DB);
await lm.ensureLearnerTables(env.TRAINING_DB);
await ft.ensureFollowUpTables(env.TRAINING_DB);

// learners on the inactive clock (opened a lesson 8 days before T0)
// no progress: the sign-up follow-through's (sam shares tia's address, sib shares tib's; the follow-through takes in the
// first account made on an address, so these two are made before tia and tib)
add('newbie'); add('sam', { email: 'shared1@example.com' }); add('sib', { email: 'shared2@example.com', created: at(0) });
const IDLE = ['ina', 'ivy', 'una', 'ula', 'tia', 'tib'];
for (const x of IDLE) add(x, { first: x === 'ina' ? 'Ina' : 'Lina' });
add('rex', { email: 'refuse@example.com' }); refuse.add('refuse@example.com');
acc.prepare(`UPDATE users SET email = 'shared1@example.com' WHERE username = 'tia'`).run();
acc.prepare(`UPDATE users SET email = 'shared2@example.com' WHERE username = 'tib'`).run();
// never a learner email, though they have progress: an admin, a trainer, suspended, pending, no password of their own, no address
const NEVER = ['boss', 'tom', 'sus', 'pen', 'unset', 'nomail'];
add('boss', { type: 'Admin' }); add('tom', { type: 'Trainer' }); add('sus', { status: 'Suspended' }); add('pen', { status: 'Pending' });
add('unset', { password: 'set-password:abc' }); add('nomail', { email: '' });
add('fresh'); add('gone');
for (const x of [...IDLE, 'rex', ...NEVER]) opened(x, DAY2, at(-8));
opened('fresh', DAY2, at(-2)); opened('gone', DAY2, at(-100));
// later clocks: two at once, an outage, a send with no answer, the per-run limit
for (const x of ['cona', 'conb']) { add(x); opened(x, DAY2, at(20)); }
for (const x of ['dn1', 'dn2']) { add(x); opened(x, DAY2, at(22, 12 * 60)); }
add('hang1'); opened('hang1', DAY2, at(25));
const CAPS = Array.from({ length: 14 }, (x, i) => 'cap' + String(i + 1).padStart(2, '0'));
for (const x of CAPS) { add(x); opened(x, DAY2, at(28)); }
// milestones (kept active so the reminder leaves them be)
for (const x of ['mia', 'gus', 'olga']) { add(x); opened(x, 'case-management-training-day-1', at(-1)); active(x, at(100)); }
// the weekly summary
for (const x of ['wes', 'quiet']) { add(x); opened(x, 'career-upskill-01-articulation-training', at(-30)); active(x, at(100)); }

const BASE = 'https://portal.example';
const run = (when, opts = {}) => lm.runLearnerMail(env, BASE, { manual: true, now: when, ...opts });
const only = async (...kinds) => { for (const k of lm.SWITCHES) await lm.setKind(env.TRAINING_DB, k, kinds.includes(k)); };

/* ---- 1. mail not set up: a quiet no-op */
let r = await run(at(-1));
check(r.status === 'skipped' && /Email is not set up yet/.test(r.note) && attempts === 0 && outbox.length === 0, 'with no mail set up nothing is sent, the mail service is not asked, and the note says so');
let sum = await lm.summary(env);
check(sum.email === false && /not set up/.test(sum.last.note) && sum.on === true, 'the admin summary shows email is not set up, and the job is on by default');
env.POSTMARK_SERVER_TOKEN = 'pm-test'; env.EMAIL_FROM = 'hello@portal.example';

/* ---- 2. unsubscribe links: by kind, for all, and a wrong link */
const link = async (who, kind) => new URL(await lm.learnerUnsubUrl(env, BASE, who, kind));
let res = await unsubApi.onRequestGet({ request: new Request(await link('una', 'inactive')), env });
let page = await res.text();
check(res.status === 200 && /You are unsubscribed/.test(page) && /Stop all emails from us instead/.test(page) && one(`SELECT off_inactive AS a, off_all AS b FROM learner_mail_prefs WHERE username = 'una'`).a === 1, 'an unsubscribe link for one kind turns that kind off, and offers "stop all"');
res = await unsubApi.onRequestPost({ request: new Request(await link('ula', 'all'), { method: 'POST' }), env });
check(res.status === 200 && one(`SELECT off_all AS a FROM learner_mail_prefs WHERE username = 'ula'`).a === 1, "the mail app's one-click button (POST) turns everything off");
const bad = await link('ivy', 'all'); bad.searchParams.set('t', 'x'.repeat(32));
res = await unsubApi.onRequestGet({ request: new Request(bad), env });
check(res.status === 400 && !one(`SELECT 1 AS x FROM learner_mail_prefs WHERE username = 'ivy'`), 'a changed link unsubscribes nobody');

/* ---- 3. the inactive reminder, and who gets it */
await only('inactive');
// the follow-through emails sam (shared1) today; sib is let in today and waits 2 days
let f = await ft.runFollowThrough(env, BASE, { manual: true, now: at(0) });
check(n('newbie', 'followup-1') === 1 && got('shared1@example.com', 'followup-1').length === 1 && got('shared2@example.com').length === 0, 'the follow-through emails the sign-ups with no progress (the set-up for the one-a-day rule)');
r = await run(at(0, 10));
const ina1 = got(to('ina'), 'learner-inactive');
check(r.status === 'ok' && ina1.length === 1 && n('ivy', 'learner-inactive') === 1 && got('shared2@example.com', 'learner-inactive').length === 1, 'a learner with no activity for 7 days gets "pick up where you left off"');
check(/^Ina, pick up where you left off$/.test(ina1[0].Subject) && /Case Management Training Part 2/.test(ina1[0].TextBody) && /Case Management Suite/.test(ina1[0].TextBody) && /programs\.html/.test(ina1[0].TextBody),
    'it names their last lesson and its Suite, with a button to the course menu');
check(/api\/unsubscribe\?u=ina&(amp;)?k=inactive&(amp;)?t=/.test(ina1[0].HtmlBody) && /k=all/.test(ina1[0].HtmlBody) && ina1[0].Headers && /k=all/.test(ina1[0].Headers[0].Value), 'it carries an unsubscribe link for the kind and for all, and the one-click header');
check(NEVER.every((x) => outbox.filter((m) => m.To === to(x) && /^learner/.test(m.Tag)).length === 0), 'never to an admin, a trainer, a suspended or pending account, one with no password of its own or no address');
check(n('newbie', 'learner-inactive') === 0 && n('fresh') === 0 && n('gone') === 0, 'not to someone in the sign-up follow-through, someone active 2 days ago, or someone away more than 90 days');
check(n('una') === 0 && n('ula') === 0, 'not to someone who turned the reminder off, or everything off');
check(tried['refuse@example.com'] === 1 && !!one(`SELECT 1 AS x FROM auto_mail_refused WHERE email = 'refuse@example.com'`) && /refused/.test(r.note), 'a refused address is written down');
check(got('shared1@example.com').length === 1, 'one email an address a day: the learner on an address the follow-through wrote to today waits');
// the other way round: a learner email went to shared2 today, so the follow-through holds sib's email to tomorrow
trn.prepare(`UPDATE signup_followup SET next_at = ? WHERE username = 'sib'`).run(at(0).toISOString());
f = await ft.runFollowThrough(env, BASE, { manual: true, now: at(0, 20) });
check(got('shared2@example.com').length === 1 && one(`SELECT step FROM signup_followup WHERE username = 'sib'`).step === 0 && !one(`SELECT 1 AS x FROM signup_followup_sends WHERE username = 'sib'`), 'and the follow-through waits too when a learner email went to that address today');
f = await ft.runFollowThrough(env, BASE, { manual: true, now: at(1) });
r = await run(at(1, 10));
check(got('shared2@example.com', 'followup-1').length === 1 && got('shared1@example.com', 'learner-inactive').length === 1, 'the next day both go');
check(one(`SELECT COUNT(*) AS n FROM auto_mail_day WHERE email = 'shared1@example.com'`).n === 2 && one(`SELECT COUNT(*) AS n FROM auto_mail_day WHERE email = 'shared2@example.com'`).n === 2, 'each shared address had one automatic email a day');

active('ivy', at(3));
r = await run(at(6));
check(n('ina', 'learner-inactive') === 2 && /Your training is waiting/.test(got(to('ina')).pop().Subject) && n('ivy', 'learner-inactive') === 1, 'again at 14 days; someone who came back in between does not get it');
r = await run(at(11, 60));
check(n('ivy', 'learner-inactive') === 1 && n('ina', 'learner-inactive') === 2, 'new activity starts the clock again, but a new cycle waits until 45 days after the last one began');
r = await run(at(22));
const ina3 = got(to('ina')).pop();
check(n('ina', 'learner-inactive') === 3 && /we saved your place/.test(ina3.Subject) && /last reminder/.test(ina3.TextBody), 'and at 30 days, the last one');

/* ---- 4. two runs at once, an outage, no answer, the limits (on the same reminder) */
const pair = await Promise.all([run(at(28)), run(at(28))]);
check(n('cona') === 1 && n('conb') === 1 && pair[0].sent.inactive + pair[1].sent.inactive >= 2, 'two runs at once: each person gets one email');
mail = 'down';
r = await run(at(30));
check(r.status === 'error' && /stopped on an error/.test(r.note) && n('dn1') === 0 && n('dn2') === 0 && !one(`SELECT 1 AS x FROM learner_mail_sends WHERE username IN ('dn1', 'dn2')`) && !one(`SELECT 1 AS x FROM auto_mail_day WHERE username IN ('dn1', 'dn2')`),
    'the mail service is down: the run stops, nothing is recorded as sent, and the claims are given back');
mail = 'ok';
r = await run(at(30, 40));
check(n('dn1') === 1 && n('dn2') === 1, 'and they go on a later run');
mail = 'hang';
r = await run(at(33), { sendTimeoutMs: 30 });
check(r.status === 'error' && /did not answer in time/.test(r.note) && !!one(`SELECT 1 AS x FROM learner_mail_sends WHERE username = 'hang1' AND done = 0`), 'a send that got no answer keeps its claim');
mail = 'ok';
const triedHang = tried[to('hang1')];
r = await run(at(33, 5)); r = await run(at(33, 40));
check(tried[to('hang1')] === triedHang && one(`SELECT step FROM learner_inactive WHERE username = 'hang1'`).step === 1 && /could not be confirmed/.test(r.note), 'and it is never sent again: after a while it is taken as sent');
r = await run(at(36));
check(r.sent.inactive === lm.PER_RUN && CAPS.filter((x) => n(x) === 1).length <= lm.PER_RUN, `never more than ${lm.PER_RUN} a run`);
r = await run(at(36, 40));
check(CAPS.every((x) => n(x) === 1), 'the rest go on the next run, each once');
const D37 = at(37).toISOString().slice(0, 10);
for (let i = 0; i < lm.ALL_DAILY_CAP; i++) trn.prepare(`INSERT INTO auto_mail_day (email, day, username, kind, at) VALUES (?, ?, 'filler', 'followup-1', ?)`).run(`f${i}@example.com`, D37, at(37).toISOString());
const before37 = outbox.length;
r = await run(at(37, 60));
check(outbox.length === before37 && /limit is reached/.test(r.note), `the follow-through and the learner emails together: never more than ${lm.ALL_DAILY_CAP} a day`);
trn.prepare(`DELETE FROM auto_mail_day WHERE username = 'filler'`).run();
for (let i = 0; i < lm.DAILY_CAP; i++) trn.prepare(`INSERT INTO learner_mail_sends (username, kind, key, email, day, sent_at, done) VALUES (?, 'inactive', 'x', ?, ?, ?, 1)`).run('filler' + i, `f${i}@example.com`, D37, at(37, i).toISOString());
r = await run(at(37, 120));
check(outbox.length === before37 && /limit is reached/.test(r.note), `never more than ${lm.DAILY_CAP} learner emails a day`);
trn.prepare(`DELETE FROM learner_mail_sends WHERE username LIKE 'filler%'`).run();

r = await run(at(40));
check(n('ina', 'learner-inactive') === 3 && n('ivy', 'learner-inactive') === 1, 'after 30 days it stops; and the 45-day wait still holds');
r = await run(at(46)); r = await run(at(46, 40));   // (two runs: the cap01..cap14 reminders fill the first run's limit of 10)
check(n('ivy', 'learner-inactive') === 2 && /we saved your place/.test(got(to('ivy')).pop().Subject), 'once 45 days have passed a new cycle starts, at the step their time away has reached');
active('ina', at(47));
r = await run(at(55));
check(n('ina', 'learner-inactive') === 4 && /pick up where you left off/.test(got(to('ina')).pop().Subject), 'a later lapse starts a new cycle from the first email');
check(tried['refuse@example.com'] === 1 && n('una') === 0 && n('ula') === 0, 'the refused address was never tried again, and the unsubscribes held throughout');

/* ---- 5. milestones (as if learner emails began on day 60: nothing from before then is dug up) */
await only('milestone');
trn.prepare(`DELETE FROM growth_settings WHERE key = 'learner_mail:state'`).run();
trn.prepare(`INSERT INTO trainee_topic_access (trainee_username, topic_key, status, decided_at) VALUES ('olga', 'CM TRAINING', 'Passed', ?)`).run(sqlTime(at(59, 20 * 60)));
r = await run(at(60));
check(r.status === 'ok' && n('olga') === 0, 'the first run sends nothing for a Suite passed before learner emails began');
trn.prepare(`INSERT INTO trainee_topic_access (trainee_username, topic_key, status, decided_at) VALUES ('mia', 'CM TRAINING', 'Passed', ?)`).run(sqlTime(at(60, 30)));
const sub = (who, title, score, submitted, graded) => trn.prepare(`INSERT INTO submissions (activity_title, trainee_username, status, score, submitted_at, graded_at) VALUES (?, ?, 'Graded', ?, ?, ?)`).run(title, who, score, sqlTime(submitted), sqlTime(graded)).lastInsertRowid;
sub('gus', 'Client Intake Quiz', 90, at(59), at(60, 60)); sub('gus', 'Case Notes Activity', 80, at(59), at(60, 61)); sub('gus', 'Docketing Drill', 70, at(59), at(60, 62));
sub('gus', 'Auto Quiz', 100, at(60, 60), at(60, 60));   // (graded automatically when handed in: not an event)
r = await run(at(60, 70));
const miaM = got(to('mia'), 'learner-milestone');
check(miaM.length === 1 && miaM[0].Subject === 'You completed the Case Management Suite!' && /TVC-[A-Z2-9]{4}-[A-Z2-9]{4}/.test(miaM[0].TextBody) && /certificate\.html\?code=TVC-/.test(miaM[0].HtmlBody),
    'a Suite completed: one email, with its certificate (issued now) and a button to it');
check(!!one(`SELECT 1 AS x FROM certificates WHERE username = 'mia' AND topic_key = 'CM TRAINING'`), 'the certificate exists');
check(n('olga') === 0, 'and never later either');
check(n('gus', 'learner-milestone') === 0 && /waits 20 minutes/.test(r.note), 'grades released a moment ago wait, so a batch goes together');
r = await run(at(60, 90));
const gusM = got(to('gus'), 'learner-milestone');
check(gusM.length === 1 && gusM[0].Subject === '3 new scores are in' && /Client Intake Quiz: 90%/.test(gusM[0].TextBody) && /Docketing Drill: 70%/.test(gusM[0].TextBody) && !/Auto Quiz/.test(gusM[0].TextBody),
    'three grades released together: one email listing them; a grade given automatically on hand-in is not one');
sub('mia', 'Late Quiz', 95, at(59), at(60, 95));
r = await run(at(60, 130));
check(n('mia', 'learner-milestone') === 1 && n('gus', 'learner-milestone') === 1, 'nothing is sent twice (the certificate is not sent again on its own), and a second email the same day waits');
r = await run(at(61, 10));
check(n('mia', 'learner-milestone') === 2 && got(to('mia')).pop().Subject === 'Your score is in: Late Quiz' && n('gus', 'learner-milestone') === 1, 'it goes the next day; one email an event');

/* ---- 6. the weekly summary: Mondays from 9 AM Manila; W is a Monday 10 AM Manila */
await only('weekly');
const W = 70;   // (T0 + 70 days is a Monday)
opened('wes', 'case-management-training-day-1', at(W - 3)); opened('wes', DAY2, at(W - 2));
trn.prepare(`INSERT INTO trainee_topic_access (trainee_username, topic_key, status, decided_at) VALUES ('wes', 'CM TRAINING', 'Approved', ?)`).run(sqlTime(at(0)));
sub('wes', 'Handed In Quiz', 80, at(W - 2), at(W - 2)); sub('wes', 'Older Work', 90, at(W - 12), at(W - 1));
opened('quiet', DAY2, at(W - 20)); active('quiet', at(W - 9));
opened('una', 'career-upskill-01-articulation-training', at(W - 1));
r = await run(at(W - 1));
check(n('wes', 'learner-weekly') === 0, 'not on a Sunday');
r = await run(at(W, -120));
check(n('wes', 'learner-weekly') === 0, 'not on Monday before 9 AM Manila');
r = await run(at(W));
const wesM = got(to('wes'), 'learner-weekly');
check(wesM.length === 1 && /your week in training/.test(wesM[0].Subject) && /Lessons opened: 2/.test(wesM[0].TextBody) && /Work handed in: 1/.test(wesM[0].TextBody)
    && /Scores released: 2 \(average 85%\)/.test(wesM[0].TextBody) && /Next up: Case Management Training Part 3: Uninsured & Underinsured Claims in the Case Management Suite/.test(wesM[0].TextBody),
    'Monday 10 AM Manila: lessons opened, work handed in, scores released and the next lesson to open');
check(n('una', 'learner-weekly') === 1, 'someone who turned only the reminder off still gets the summary');
check(n('quiet') === 0 && n('ina', 'learner-weekly') === 0, 'nothing to report this week: no email');
r = await run(at(W + 1)); r = await run(at(W + 4));
check(n('wes', 'learner-weekly') === 1, 'once a week');
r = await run(at(W + 7));
check(n('wes', 'learner-weekly') === 1, 'and the next week, with nothing new, nothing');

/* ---- 7. announcements: the box in Broadcast & Ping, once an address */
await only('announce');
const session = async (who) => 'tvc_session=' + await u.createSessionToken({ username: who.username, userType: who.userType, batchId: 'B1', fullName: who.username }, env.SESSION_SECRET);
const bossS = { username: 'boss', userType: 'Admin' }, masterS = { username: 'MASTERLEI', userType: 'Admin' }, inaS = { username: 'ina', userType: 'Trainee' };
for (const s of [bossS, masterS, inaS]) await u.upsertSessionHeartbeat(env.DB, { username: s.username, fullName: s.username, batchId: 'B1', userType: s.userType });
const call = async (mod, who, method, url, body) => {
    const h = { Origin: BASE, 'Content-Type': 'application/json' };
    if (who) h.Cookie = await session(who);
    const res = await (method === 'GET' ? mod.onRequestGet : mod.onRequestPost)({ request: new Request(BASE + url, { method, headers: h, body: body ? JSON.stringify(body) : undefined }), env });
    return { status: res.status, body: await res.json().catch(() => null) };
};
let a = await call(annApi, bossS, 'POST', '/api/announcement', { text: 'Ticker only today', email: false });
check(a.status === 200 && a.body.email.queued === false && one(`SELECT COUNT(*) AS n FROM learner_announcements`).n === 0, 'with "Also email to learners" unticked, nothing is emailed');
a = await call(annApi, bossS, 'POST', '/api/announcement', { text: 'New practice activities are open this week.' });
check(a.status === 200 && a.body.email.queued === true && one(`SELECT COUNT(*) AS n FROM learner_announcements WHERE state = 'queued'`).n === 1, 'ticked (the default): it is queued for email');
a = await call(annApi, bossS, 'POST', '/api/announcement', { text: 'New practice activities are open this week.' });
check(a.body.email.queued === false && a.body.email.duplicate === true && one(`SELECT COUNT(*) AS n FROM learner_announcements`).n === 1, 'the same words posted again a moment later are not queued twice');
check((await call(annApi, inaS, 'POST', '/api/announcement', { text: 'hello' })).status === 403, 'only an admin can post one');
check(/id="announce-email" checked/.test(read('core.html')) && /Also email to learners/.test(read('core.html')) && /getElementById\('announce-email'\)/.test(read('app.js')), 'the Broadcast box has "Also email to learners", ticked by default');
trn.prepare(`INSERT INTO learner_announcements (text, by, created_at, state) VALUES ('Old news', 'boss', ?, 'queued')`).run(new Date(Date.now() - 8 * DAY).toISOString());
await call(unsubApi, null, 'GET', (await link('ivy', 'announce')).pathname + (await link('ivy', 'announce')).search);
const nA = outbox.length;
r = await lm.runLearnerMail(env, BASE, { manual: true });
const ann = outbox.slice(nA).filter((m) => m.Tag === 'learner-announce');
const addrs = ann.map((m) => m.To);
check(ann.length > 0 && new Set(addrs).size === addrs.length && ann.every((m) => /New practice activities are open this week\./.test(m.TextBody) && m.Subject === 'News from The Virtual Circle'), 'it goes out in a batch, once an address');
check(addrs.includes(to('newbie')) && addrs.includes(to('ina')) && addrs.includes(to('una')) && addrs.filter((x) => /shared1/.test(x)).length === 1, 'to approved trainees, learners or not yet started, one email a shared address');
check(NEVER.every((x) => !addrs.includes(to(x))) && !addrs.includes(to('ula')) && !addrs.includes(to('ivy')) && !addrs.includes('refuse@example.com') && tried['refuse@example.com'] === 1,
    'never to an admin, a trainer, a suspended or pending account; not to someone who turned it off or everything off; never to a refused address');
check(one(`SELECT state FROM learner_announcements WHERE text = 'Old news'`).state === 'expired' && !ann.some((m) => /Old news/.test(m.TextBody)), `an announcement still unsent after ${lm.ANNOUNCE_DAYS} days is dropped`);
check(one(`SELECT state FROM learner_announcements WHERE text LIKE 'New practice%'`).state === 'done', 'and the announcement is marked done');
const nB = outbox.length;
r = await lm.runLearnerMail(env, BASE, { manual: true });
check(outbox.length === nB, 'never twice');

/* ---- 8. the job, and its switch */
check(g.JOBS.includes('learner_mail') && g.JOB_DEFAULT_ON.learner_mail === 1, 'it is one of the Auto Marketer jobs, on unless switched off');
await g.putSetting(env.TRAINING_DB, 'canonical_url', BASE);
for (const j of g.JOBS) trn.prepare(`INSERT INTO growth_jobs (job, enabled) VALUES (?, ?) ON CONFLICT(job) DO UPDATE SET enabled = excluded.enabled`).run(j, j === 'followup' || j === 'learner_mail' ? 1 : 0);
trn.prepare(`DELETE FROM growth_settings WHERE key = 'learner_mail:state'`).run();
let ran = await jobs.runScheduled(env);
check(ran.length === 2 && ran[0].job === 'followup' && ran[1].job === 'learner_mail', 'the schedule runs it by itself, right after the follow-through');
ran = await jobs.runScheduled(env);
check(ran[1].note === 'Checked a short while ago.', `it checks at most every ${lm.MIN_GAP_MINUTES} minutes`);
trn.prepare(`UPDATE growth_jobs SET enabled = 0 WHERE job = 'learner_mail'`).run();
ran = await jobs.runScheduled(env);
check(!ran.some((x) => x.job === 'learner_mail'), 'switched off in the Jobs list: it does not run');
trn.prepare(`UPDATE growth_jobs SET enabled = 1 WHERE job = 'learner_mail'`).run();
await only();
r = await run(at(W + 30));
check(r.sent.inactive === 0 && /switched off/i.test(r.note), 'every kind switched off: nothing is sent');

/* ---- 9. the admin card: summary, switches, test email (Master Account only) */
let s = await call(api, masterS, 'GET', '/api/learner-mail?view=summary');
sum = s.body && s.body.summary;
check(s.status === 200 && sum.email === true && sum.kinds.inactive.sent === outbox.filter((m) => m.Tag === 'learner-inactive').length
    && sum.kinds.milestone.sent === 3 && sum.kinds.weekly.sent === 2 && sum.kinds.announce.sent === ann.length && sum.refused === 1 && sum.unsubscribed.all === 1 && sum.unsubscribed.inactive === 1,
    `the summary counts the emails sent per kind (${JSON.stringify(sum && sum.kinds)})`);
check(!/@example\.com|"ina"/.test(JSON.stringify(sum)), 'it holds numbers only: no names, no addresses');
check((await call(api, bossS, 'GET', '/api/learner-mail?view=summary')).status === 403 && (await call(api, inaS, 'GET', '/api/learner-mail?view=summary')).status === 403, 'the summary is for the Master Account only');
s = await call(api, masterS, 'POST', '/api/learner-mail', { action: 'KIND', kind: 'weekly', on: true });
check(s.status === 200 && (await lm.kindSwitches(env.TRAINING_DB)).weekly === true && (await lm.kindSwitches(env.TRAINING_DB)).inactive === false, 'one switch a kind');
check((await call(api, bossS, 'POST', '/api/learner-mail', { action: 'KIND', kind: 'weekly', on: false })).status === 403, 'and only the Master Account can flip it');
const rowsBefore = one(`SELECT COUNT(*) AS n FROM learner_mail_sends`).n, nT = outbox.length;
for (const k of lm.SWITCHES) {
    s = await call(api, masterS, 'POST', '/api/learner-mail', { action: 'TEST', kind: k, to: 'Owner@Example.com' });
    const t = outbox[outbox.length - 1];
    check(s.status === 200 && t.To === 'owner@example.com' && t.Subject.startsWith('[Test] ') && !t.Headers && t.Tag === 'learner-test' && /This is a test/.test(t.TextBody), `the ${k} test goes to the address typed, and only there`);
}
check(outbox.length === nT + 5 && one(`SELECT COUNT(*) AS n FROM learner_mail_sends`).n === rowsBefore, 'and the tests change nothing');
check((await call(api, masterS, 'POST', '/api/learner-mail', { action: 'TEST', kind: 'weekly', to: 'nope' })).status === 400 && (await call(api, masterS, 'POST', '/api/learner-mail', { action: 'TEST', kind: 'x', to: 'a@example.com' })).status === 400
    && (await call(api, bossS, 'POST', '/api/learner-mail', { action: 'TEST', kind: 'weekly', to: 'a@example.com' })).status === 403 && (await call(api, inaS, 'POST', '/api/learner-mail', { action: 'TEST', kind: 'weekly', to: 'a@example.com' })).status === 403
    && outbox.length === nT + 5, 'a bad address or kind is refused, and nobody but the Master Account can send a test');
delete env.POSTMARK_SERVER_TOKEN;
check((await call(api, masterS, 'POST', '/api/learner-mail', { action: 'TEST', kind: 'weekly', to: 'a@example.com' })).status === 400, 'no test without mail set up');
trn.prepare(`INSERT INTO learner_announcements (text, by, created_at, state) VALUES ('Waiting news', 'boss', ?, 'queued')`).run(new Date().toISOString());
r = await lm.runLearnerMail(env, BASE, { manual: true });
check(r.status === 'skipped' && /1 announcement\(s\) wait/.test(r.note), 'with no mail set up, a queued announcement waits and the note says so');
env.POSTMARK_SERVER_TOKEN = 'pm-test';

/* ---- 10. copy, schema and purge */
check(outbox.every((m) => !/[—–]/.test(m.Subject + m.TextBody + (m.HtmlBody || ''))), 'no dashes used as punctuation in any email');
check(outbox.filter((m) => /^learner-(inactive|weekly|milestone|announce)$/.test(m.Tag)).every((m) => /api\/unsubscribe\?u=/.test(m.HtmlBody) && /api\/unsubscribe\?u=/.test(m.TextBody)), 'every learner email has a working unsubscribe link');
const schema = read('schema.sql');
const T = ['learner_mail_sends', 'auto_mail_day', 'auto_mail_refused', 'learner_mail_prefs', 'learner_inactive', 'learner_announcements', 'learner_announce_sends'];
const fresh2 = new DatabaseSync(':memory:'); fresh2.exec(schema); fresh2.exec(schema);
check(T.every((tb) => !!fresh2.prepare(`SELECT 1 AS x FROM sqlite_master WHERE name = ?`).get(tb)), 'schema.sql makes the tables, safe to run twice');
const cols = (dbx, tb) => dbx.prepare(`SELECT name FROM pragma_table_info('${tb}')`).all().map((c) => c.name).sort().join();
check(T.every((tb) => cols(fresh2, tb) === cols(trn, tb)), 'and they match the ones the code makes');
const purge = read('functions/_purge.js');
check(T.filter((tb) => tb !== 'learner_announcements').every((tb) => purge.split(`'${tb}'`).length >= 3), "a revoked account's rows in them are purged with the rest");

globalThis.fetch = realFetch;
// 📬 each learner email sent one by one is in the email log (Financials → 🛡 Monitor) with its person and kind
{
    const one = outbox.filter((m) => /^learner-(inactive|weekly|milestone)$/.test(m.Tag));
    const log = trn.prepare(`SELECT * FROM email_log WHERE kind LIKE 'learner-%' AND ok = 1`).all();
    check(one.length > 0 && log.length === one.length && log.every((x) => x.username && /^learner-(inactive|weekly|milestone)$/.test(x.kind)),
        `every learner email sent one by one is in the email log with its person and kind (${log.length} of ${one.length})`);
}
/* ---- 11. the welcome email: once, at sign-up, to new trainees only (its own databases) */
{
    globalThis.fetch = async (url, init) => {
        if (!String(url).startsWith('https://api.postmarkapp.com/')) throw new Error('unexpected request to ' + url);
        const b = JSON.parse(init.body); got.tries++;
        if (got.down) return new Response('{"Message":"down"}', { status: 500 });
        got.push(b); return new Response('{"ErrorCode":0,"Message":"OK"}', { status: 200 });
    };
    const got = Object.assign([], { tries: 0, down: false });
    const a2 = new DatabaseSync(':memory:'), t2 = new DatabaseSync(':memory:');
    a2.exec(schema); t2.exec(schema);
    const e2 = { ...env, DB: d1(a2), TRAINING_DB: d1(t2), POSTMARK_SERVER_TOKEN: 'pm-test' };
    // (the tables are made once a process, so this second site runs its own copy of the code)
    fs.cpSync(path.join(tmp, 'functions'), path.join(tmp, 'two/functions'), { recursive: true });
    const g = await load('../two/functions/_growth.js'), lm = await load('../two/functions/_learner-mail.js'), register = await load('../two/functions/api/register.js');
    await lm.ensureLearnerTables(e2.TRAINING_DB);
    await g.putSetting(e2.TRAINING_DB, 'canonical_url', BASE);
    let ip = 0;
    const join = async (username, first, last, email) => {
        const later = [];
        const res = await register.onRequestPost({ env: e2, waitUntil: (p) => later.push(p), request: new Request('https://portal.example/api/register', { method: 'POST',
            headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': `203.0.113.${++ip}` }, body: JSON.stringify({ firstName: first, lastName: last, email, userType: 'Trainee', username, password: 'Secret#Pass9' }) }) });
        const before = got.length;
        await Promise.all(later);
        return { status: res.status, ok: (await res.json()).success, waited: later.length, before };
    };
    const to2 = (x) => got.filter((m) => m.To === x), again = (h) => lm.runLearnerMail(e2, BASE, { manual: true, now: new Date(Date.now() + h * 3600000) });
    const old = (name, h) => a2.prepare(`INSERT INTO users (username, first_name, last_name, email, status, user_type, password, created_at) VALUES (?, 'Old', 'One', ?, 'Approved', 'Trainee', 'hash', datetime('now', ?))`).run(name, name + '@old.example', `-${h} hours`);
    old('early', 3); old('longago', 900);
    // (each sign-up also sends the owner one "New registration" email, functions/_signup-notify.js: counted apart from the learner's)
    const alerts = () => got.filter((m) => m.Tag === 'new-registration').length;
    let j = await join('nora_v', 'Nora', 'Vale', 'nora@new.example');
    const m = to2('nora@new.example')[0];
    check(j.ok && j.waited === 2 && alerts() === 1 && to2('nora@new.example').length === 1, 'signing up sends one welcome email, and the owner one alert, after the answer');
    check(m && m.Subject === 'Nora, welcome to The Virtual Circle' && /Your username is nora_v\./.test(m.TextBody) && /VA Foundational Suite/.test(m.TextBody) && m.TextBody.includes(BASE + '/programs.html'), 'with their name, their username, the free Suites and the way in');
    check(m && !/Secret#Pass9|undefined|null|[—–]|\bAI\b/.test(m.Subject + m.TextBody + m.HtmlBody) && /k=all/.test(m.TextBody) && !/k=welcome/.test(m.TextBody + m.HtmlBody), 'never the password, and a link that stops all emails');
    check(t2.prepare(`SELECT COUNT(*) AS n FROM email_log WHERE kind = 'learner-welcome' AND username = 'nora_v' AND ok = 1`).get().n === 1, 'and it is in the email log');
    await again(0); await again(1); await again(26);
    check(to2('nora@new.example').length === 1, 'never a second one');
    check(got.length - alerts() === 1, 'nobody who signed up before it was switched on gets one');
    got.down = true;
    j = await join('pia_v', 'Pia', 'Vega', 'pia@new.example');
    check(j.ok && to2('pia@new.example').length === 0, 'the mail service is down: the sign-up still works');
    got.down = false; await again(1);
    check(to2('pia@new.example').length === 1, 'and the next run sends it');
    await again(2);
    check(to2('pia@new.example').length === 1, 'once');
    await lm.setKind(e2.TRAINING_DB, 'welcome', false);
    const tries = got.tries;
    j = await join('quin_v', 'Quin', 'Voss', 'quin@new.example');
    check(j.ok && got.tries === tries + 1 && to2('quin@new.example').length === 0, 'switched off: no welcome (only the owner alert), and the sign-up works');
    await lm.setKind(e2.TRAINING_DB, 'welcome', true);
    t2.prepare(`INSERT INTO growth_jobs (job, enabled) VALUES ('learner_mail', 0) ON CONFLICT(job) DO UPDATE SET enabled = 0`).run();
    j = await join('rae_v', 'Rae', 'Vinn', 'rae@new.example');
    check(j.ok && got.tries === tries + 2 && to2('rae@new.example').length === 0, 'the whole job switched off: none either');
    t2.prepare(`UPDATE growth_jobs SET enabled = 1 WHERE job = 'learner_mail'`).run();
    j = await join('nora_two', 'Nell', 'Other', 'nora@new.example');
    check(!j.ok && j.waited === 0, 'a refused sign-up sends nothing');
    globalThis.fetch = realFetch;
}
console.log(failed ? `\n${failed} check(s) FAILED` : '\nAll learner email checks passed.');
fs.rmSync(tmp, { recursive: true, force: true });
process.exit(failed ? 1 : 0);
