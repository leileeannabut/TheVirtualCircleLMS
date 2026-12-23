// 🔔 The sign-up follow-through (functions/_follow-through.js, functions/_lesson-opens.js, functions/api/follow-through.js,
// follow-through.js on programs.html, the Growth page's card). Checks: who is in and who is not (status, user type, email,
// progress of every kind, earlier unsubscribes); people who signed up before it existed start at email 1; never more than the
// per-run and daily limits; the four emails go at the right gaps, each once, four at most; two runs at once send once; it
// stops on progress, on a closed account and on unsubscribe; a refused address is skipped for good and an outage is tried
// again; with no mail set up it does nothing and says so; the job's switch off sends nothing; the test email goes to the
// admin only; the course menu's strip is for trainees with no progress only. Also: one email address is in the sequence once
// (a second account on it, an unsubscribe, a refused address and the cap of four all go by address); a subscriber is left
// out; a practice tool or the flash cards opened is progress; an account let in late waits its 2 days; a database error is
// never read as "no progress"; a send that was cut off or got no answer is not sent again and not counted as sent; one bad
// address cannot hold up the rest. No real email is sent: Postmark is stubbed.
// Run: node --no-warnings .github/scripts/follow-through.mjs   (from the repository root)
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'follow-through-'));
fs.cpSync('functions', path.join(tmp, 'functions'), { recursive: true });
fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
const load = (p) => import(pathToFileURL(path.join(tmp, 'functions', p)).href);
const u = await load('_utils.js');
const g = await load('_growth.js');
const ft = await load('_follow-through.js');
const lo = await load('_lesson-opens.js');
const jobs = await load('_growth-jobs.js');
const api = await load('api/follow-through.js');
const launchApi = await load('api/launch.js');
const unsubApi = await load('api/unsubscribe.js');
const mw = await load('_middleware.js');
const tracks = await load('_deck-tracks.js');

let failed = 0;
const check = (ok, what) => { console.log((ok ? 'PASS ' : 'FAIL ') + what); if (!ok) failed++; };

// ---- two separate databases, as on the live site (accounts in one, everything else in the other), and the course store
// (dbFail: a pattern; a statement that matches it fails as the live database does when it cannot be reached)
let dbFail = null;
const lost = (q) => { if (dbFail && dbFail.test(q)) throw new Error('D1_ERROR: Network connection lost.'); };
const d1 = (sql) => ({ prepare: (q) => { let a = []; const o = {
    bind: (...x) => { a = x.map((v) => v === undefined ? null : typeof v === 'boolean' ? Number(v) : v); return o; },
    run: async () => { lost(q); const r = sql.prepare(q).run(...a); return { meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } }; },
    first: async () => { lost(q); return sql.prepare(q).get(...a) ?? null; },
    all: async () => { lost(q); return { results: sql.prepare(q).all(...a) }; } }; return o; } });
const acc = new DatabaseSync(':memory:'), trn = new DatabaseSync(':memory:');
acc.exec(`CREATE TABLE users (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT UNIQUE, first_name TEXT, mi TEXT, last_name TEXT, suffix TEXT, email TEXT, status TEXT, user_type TEXT, batch_id TEXT, training_start_date TEXT, password TEXT, created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE heartbeats (username TEXT PRIMARY KEY, full_name TEXT, batch_id TEXT, user_type TEXT, current_case TEXT, last_seen TEXT);
CREATE TABLE activity_log (id INTEGER PRIMARY KEY AUTOINCREMENT, actor_username TEXT, actor_batch TEXT, action TEXT, details TEXT, timestamp TEXT DEFAULT (datetime('now')), created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE site_state (id INTEGER PRIMARY KEY, locked INTEGER, locked_by_batch TEXT, paused INTEGER);
INSERT INTO site_state VALUES (1, 0, NULL, 0);`);
// (the training database starts with only some of the progress tables: the rest are made lazily on the live site too)
trn.exec(`CREATE TABLE activity_log (id INTEGER PRIMARY KEY AUTOINCREMENT, actor_username TEXT, actor_batch TEXT, action TEXT, details TEXT, timestamp TEXT DEFAULT (datetime('now')), created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE submissions (id INTEGER PRIMARY KEY AUTOINCREMENT, trainee_username TEXT, activity_id INTEGER);
CREATE TABLE trainee_topic_access (trainee_username TEXT, topic_key TEXT, status TEXT, PRIMARY KEY (trainee_username, topic_key));
CREATE TABLE suite_access (trainee_username TEXT PRIMARY KEY, status TEXT);`);
const kv = new Map();
const env = { DB: d1(acc), TRAINING_DB: d1(trn), SESSION_SECRET: 'test-secret-test-secret-test-secret', COURSE_DOMAIN: 'course.example', PORTAL_SSO_SECRET: 'sso-test-secret-sso-test-secret', COURSE_KV: { get: async (k) => kv.get(k) ?? null, put: async (k, v) => { kv.set(k, v); }, delete: async (k) => { kv.delete(k); } } };
const one = (q, ...a) => trn.prepare(q).get(...a);
const row = (name) => one(`SELECT * FROM signup_followup WHERE username = ?`, name);

// ---- Postmark, stubbed: nothing leaves this machine
const outbox = []; let mail = 'ok'; const refuse = new Set(), flaky = new Set(), tried = {}; let attempts = 0;
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, init) => {
    if (!String(url).startsWith('https://api.postmarkapp.com/')) throw new Error('unexpected request to ' + url);
    attempts++;
    const m = JSON.parse(init.body);
    tried[m.To] = (tried[m.To] || 0) + 1;
    if (mail === 'hang') return new Promise(() => {});   // (the mail service never answers)
    if (flaky.has(m.To)) return new Response(JSON.stringify({ ErrorCode: 10, Message: 'Bad request for this one' }), { status: 500 });
    if (mail === 'down') return new Response(JSON.stringify({ Message: 'Service unavailable' }), { status: 500 });
    if (refuse.has(m.To)) return new Response(JSON.stringify({ ErrorCode: 406, Message: 'Inactive recipient' }), { status: 422 });
    outbox.push(m);
    return new Response(JSON.stringify({ ErrorCode: 0, Message: 'OK' }), { status: 200 });
};
const sentTo = (to, tag) => outbox.filter((m) => m.To === to && (!tag || m.Tag === tag)).length;

// ---- the accounts. T0 is "now" for the first run; everything is 40 days in the past so the last stage can run on the real clock.
// (T0 is 06:00 UTC of its day, whatever time this runs: no stage's runs may straddle midnight, since one address gets one email a UTC day)
const DAY = 86400000, T0 = Math.floor((Date.now() - 40 * DAY) / DAY) * DAY + 6 * 3600000;
const at = (days, minutes = 0) => new Date(T0 + days * DAY + minutes * 60000);
const sqlTime = (d) => d.toISOString().slice(0, 19).replace('T', ' ');
const add = (username, { status = 'Approved', type = 'Trainee', email, first = 'Ana', last = 'Cruz', batch = 'B1', password = 'hash', created = at(-10) } = {}) =>
    acc.prepare(`INSERT INTO users (username, first_name, last_name, email, status, user_type, batch_id, password, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(username, first, last, email === undefined ? `${username}@example.com` : email, status, type, batch, password, created ? sqlTime(created) : null);
add('ann'); add('nulltype', { type: null }); add('olddate', { created: null });
add('asker'); add('holder', { first: 'Hol', last: 'Der' }); add('suiteholder'); add('lessonholder'); add('paid'); add('gifted');
add('late', { status: 'Pending' }); add('latepw', { password: 'set-password:abc' });
add('cat', { status: 'Pending' }); add('dan', { status: 'Rejected' }); add('eve', { status: 'Suspended' }); add('rev', { status: 'Revoked' });
add('boss', { type: 'Admin' }); add('nomail', { email: '' }); add('badmail', { email: 'not-an-email' }); add('newpw', { password: 'set-password:abc' });
add('lead'); add('circ'); add('refused', { email: 'refuse@example.com' });
add('fresh', { created: at(-1) });
add('twin1', { email: 'shared@example.com' }); add('twin2', { email: 'shared@example.com' });
add('odd', { first: 'visit evil.com now' });
const SIGNALS = ['lesson', 'submit', 'sim', 'calsim', 'review', 'draft', 'actcheck', 'drafting', 'cert', 'passed'];
for (const s of SIGNALS) add('p_' + s);
const BACKLOG = Array.from({ length: 30 }, (x, i) => 'bk' + String(i + 1).padStart(2, '0'));
for (const b of BACKLOG) add(b);

await ft.ensureFollowUpTables(env.TRAINING_DB);   // (makes its own tables and lesson_opens; safe to repeat)
await ft.ensureFollowUpTables(env.TRAINING_DB);
trn.exec(`CREATE TABLE simulator_results (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT, full_name TEXT);
CREATE TABLE calsim_records (username TEXT, data TEXT);
CREATE TABLE gcal_reviews (username TEXT); CREATE TABLE gcal_drafts (username TEXT); CREATE TABLE gcal_activity_checks (username TEXT);
CREATE TABLE drafting_drafts (username TEXT); CREATE TABLE certificates (code TEXT PRIMARY KEY, username TEXT);
CREATE TABLE community_members (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT, emails_off INTEGER DEFAULT 0);
INSERT INTO lesson_opens (username, slug, first_at) VALUES ('p_lesson', 'some-lesson', '2026-01-01T00:00:00.000Z');
INSERT INTO submissions (trainee_username) VALUES ('p_submit');
INSERT INTO simulator_results (username) VALUES ('p_sim');
INSERT INTO calsim_records (username) VALUES ('p_calsim');
INSERT INTO gcal_reviews VALUES ('p_review'); INSERT INTO gcal_drafts VALUES ('p_draft'); INSERT INTO gcal_activity_checks VALUES ('p_actcheck');
INSERT INTO drafting_drafts VALUES ('p_drafting'); INSERT INTO certificates VALUES ('C1', 'p_cert');
INSERT INTO trainee_topic_access VALUES ('p_passed', 'CM TRAINING', 'Passed');
INSERT INTO trainee_topic_access VALUES ('asker', 'CM TRAINING', 'Pending');
INSERT INTO trainee_topic_access VALUES ('holder', 'CM TRAINING', 'Approved');
INSERT INTO trainee_topic_access VALUES ('gifted', 'CM TRAINING', 'Approved');
INSERT INTO suite_access VALUES ('suiteholder', 'Approved');
CREATE TABLE trainee_lesson_access (trainee_username TEXT, lesson_slug TEXT, status TEXT, decided_by TEXT);
INSERT INTO trainee_lesson_access (trainee_username, lesson_slug, status) VALUES ('lessonholder', 'some-lesson', 'Approved');
CREATE TABLE payments (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT, item TEXT, amount INTEGER, method TEXT, status TEXT);
INSERT INTO payments (username, item, amount, method, status) VALUES ('paid', 'suite', 150000, 'GCash', 'Verified');
INSERT INTO payments (username, item, amount, method, status) VALUES ('asker', 'suite', 150000, 'GCash', 'Submitted');
INSERT INTO community_members (email, emails_off) VALUES ('CIRC@example.com', 1);`);
// (given access by hand: these two have signed in since, 'gifted' never has)
acc.exec(`CREATE TABLE last_active (username TEXT PRIMARY KEY, last_at TEXT NOT NULL); INSERT INTO last_active VALUES ('holder', '2026-01-01'), ('lessonholder', '2026-01-01');`);
await g.ensureGrowthTables(env.TRAINING_DB);
trn.prepare(`INSERT INTO growth_leads (email, status, consent_at) VALUES ('lead@example.com', 'unsubscribed', '2026-01-01')`).run();

const BASE = 'https://portal.example';
const run = (when, opts = {}) => ft.runFollowThrough(env, BASE, { manual: true, now: when, ...opts });
// the people who should get the whole sequence if nothing changes
const PLAIN = ['gifted', 'ann', 'nulltype', 'olddate', 'asker', 'odd', ...BACKLOG];
const HOLDERS = ['holder', 'suiteholder', 'lessonholder', 'paid'];
const NEVER = ['cat', 'dan', 'eve', 'rev', 'boss', 'nomail', 'badmail', 'newpw', 'lead', 'circ', ...HOLDERS, ...SIGNALS.map((s) => 'p_' + s)];

/* ---- 1. mail not set up: a quiet no-op that still takes people in and says how many wait */
let r = await run(at(0));
check(r.status === 'skipped' && /Email is not set up yet/.test(r.note) && outbox.length === 0 && attempts === 0, 'with no mail set up nothing is sent, nothing is asked of the mail service, and the note says so');
check(r.enrolled > 0 && row('ann') && row('ann').status === 'active' && row('ann').step === 0, 'people are still taken into the sequence, at email 0 of 4');
check(!row('cat') && !row('dan') && !row('eve') && !row('rev') && !row('boss') && !row('nomail') && !row('badmail') && !row('newpw'),
    'never taken in: Pending, Rejected, Suspended, Revoked, an Admin, no email, a bad email, an account that has no password of its own yet');
check(!!row('nulltype') && !!row('olddate') && !!row('fresh'), 'taken in: an account with no user type (a trainee), one with no sign-up date, and a brand-new one');
for (const s of SIGNALS) check(row('p_' + s).status === 'already' && row('p_' + s).next_at === null, `someone who had already started never enters the sequence: ${s}`);
check(HOLDERS.every((n) => row(n).status === 'subscribed' && row(n).next_at === null), 'a subscriber never enters it: an unlocked training, the Full Suite, a single unlocked lesson, a confirmed payment');
check(row('gifted').status === 'active', 'still in: someone given access by hand, with no payment, who has never signed in');
trn.prepare(`UPDATE signup_followup SET status = 'subscribed', next_at = NULL, stopped_at = enrolled_at WHERE username = 'gifted'`).run();   // how older runs wrote them down
{ const again = await run(at(0, 0)); check(row('gifted').status === 'active' && row('gifted').next_at && again.enrolled === 1 && row('holder').status === 'subscribed', 'and one set aside as a subscriber before comes back in, once; a real subscriber does not'); }
check(row('asker').status === 'active', 'still in: someone who only asked for an unlock, or whose payment is not confirmed');
check(row('twin1').status === 'active' && row('twin2').status === 'duplicate', 'two accounts with one email address: the older one is in, the other is set aside');
check(r.enrolled === one(`SELECT COUNT(*) AS n FROM signup_followup WHERE status IN ('active', 'unsubscribed')`).n && r.aside.already === SIGNALS.length && r.aside.subscribed === HOLDERS.length && r.aside.duplicate === 1,
    'the run counts as taken in only the people who really entered');
let sum = await ft.summary(env);
check(sum.email === false && sum.on === true && sum.active > 0 && sum.sentByStep.join() === '0,0,0,0' && sum.dueNow > 0, 'the admin summary says email is not set up and how many are waiting');
check(sum.stopped.progress === 0 && sum.stopped.subscribed === 0 && sum.never.already === SIGNALS.length && sum.never.subscribed === HOLDERS.length && sum.never.duplicate === 1,
    'and it does not count people who were never in the sequence as "stopped because they started"');
env.POSTMARK_SERVER_TOKEN = 'test-token'; env.EMAIL_FROM = 'hello@example.com';
r = await ft.runFollowThrough(env, '', { manual: true, now: at(0, 1) });
check(r.status === 'skipped' && /No site address/.test(r.note) && outbox.length === 0, 'with no site address to link to, nothing is sent either');

/* ---- 2. the backlog: people who signed up before this existed start at email 1, a few a run */
refuse.add('refuse@example.com');
r = await run(at(0, 5));
check(ft.PER_RUN <= 10 && r.status === 'ok' && r.sent === ft.PER_RUN && outbox.length === ft.PER_RUN, `the first run sends ${ft.PER_RUN} emails, not the whole backlog (${r.sent})`);
check(outbox.every((m) => m.Tag === 'followup-1'), 'every one of them is email 1');
check(new Set(outbox.map((m) => m.To)).size === outbox.length, 'nobody gets two');
for (let i = 0; i < 6; i++) await run(at(0, 10 + i));
check(PLAIN.every((n) => sentTo(`${n}@example.com`, 'followup-1') === 1) && PLAIN.every((n) => sentTo(`${n}@example.com`) === 1), 'after a few runs everyone with no progress has email 1, once, and nothing else');
check(row('lead').status === 'unsubscribed' && row('circ').status === 'unsubscribed', 'an address that unsubscribed from the funnel emails or The Circle is stopped before any email');
check(NEVER.every((n) => sentTo(`${n}@example.com`) === 0) && sentTo('not-an-email') === 0, 'nobody else was emailed (progress, other statuses, admins, unsubscribed)');
check(sentTo('fresh@example.com') === 0 && row('fresh').status === 'active', 'a sign-up from yesterday is in the sequence but not emailed yet');
check(sentTo('shared@example.com') === 1, 'two accounts with one email address: that address gets one email, not two');
check(row('refused').status === 'refused' && sentTo('refuse@example.com') === 0, 'an address the mail service refuses is marked and skipped');
// (two accounts are let in only now, 10 days after they signed up: one approved late, one whose first password is set today)
acc.prepare(`UPDATE users SET status = 'Approved' WHERE username = 'late'`).run();
acc.prepare(`UPDATE users SET password = 'hash' WHERE username = 'latepw'`).run();
const before = attempts; await run(at(0, 30));
check(attempts === before, 'and it is never tried again');
sum = await ft.summary(env);
check(one(`SELECT done FROM signup_followup_sends WHERE username = 'refused'`).done === 2 && sum.sentByStep[0] === outbox.length && sum.sentByStep[0] === one(`SELECT COUNT(*) AS n FROM signup_followup_sends`).n - 1,
    'a refused address keeps its claim but is not counted as an email sent');
check(row('late').status === 'active' && row('late').next_at === at(2, 30).toISOString() && row('latepw').next_at === at(2, 30).toISOString() && sentTo('late@example.com') === 0 && sentTo('latepw@example.com') === 0,
    'an account let in long after it signed up waits 2 days from the day it was let in, not from the sign-up date');
// 📬 each email is in the email log (Financials → 🛡 Monitor), sent or refused, with the person and which email it was
{
    const log = trn.prepare(`SELECT * FROM email_log WHERE kind LIKE 'followup-%' ORDER BY id`).all();
    check(log.filter((x) => x.ok).length === outbox.length && log.filter((x) => x.ok).every((x) => x.kind === 'followup-1' && x.username && x.ref === 'email 1 of 4' && outbox.some((m) => m.To === x.to_addr)),
        `every follow-up email that went out is in the email log with its person and "email 1 of 4" (${log.filter((x) => x.ok).length} of ${outbox.length})`);
    check(log.some((x) => !x.ok && x.username === 'refused' && x.to_addr === 'refuse@example.com' && x.error), 'the refused address is in the email log as not sent, with the reason');
    const ppl = await ft.people(env);
    const ann = ppl.find((x) => x.username === 'ann');
    check(ann && ann.status === 'active' && ann.sends.length === 1 && ann.sends[0].step === 1 && ann.sends[0].state === 'sent' && ann.nextAt, 'person by person: someone emailed once shows email 1 sent and when the next is due');
    const ref = ppl.find((x) => x.username === 'refused');
    check(ref && ref.status === 'refused' && ref.sends[0].state === 'refused' && ref.stopReason && !ref.nextAt, 'and a refused address shows ✕ refused, why it stopped, and no next email');
    check((await ft.people(env, { q: 'ANN@EXAMPLE' })).every((x) => /ann@example/.test(x.email)) && (await ft.people(env, { status: 'duplicate' })).every((x) => x.status === 'duplicate')
        && (await ft.people(env, { status: 'duplicate' })).length === 1, 'it can be searched by email and filtered by where people are');
}

// what an email looks like
const m1 = outbox.find((m) => m.To === 'ann@example.com');
const unsubHeader = (m) => (m.Headers.find((h) => h.Name === 'List-Unsubscribe') || {}).Value.slice(1, -1);
check(m1.From === 'hello@example.com' && m1.MessageStream === 'broadcast' && /^Ana, /.test(m1.Subject) && m1.TextBody.startsWith('Hi Ana,'), 'it comes from the site, on the marketing stream, and greets by first name');
check(m1.HtmlBody.includes(`href="${BASE}/programs.html"`) && (m1.HtmlBody.match(/<a /g) || []).length === 2 && m1.TextBody.includes(`${BASE}/programs.html`), 'one button, to the course menu (the other link is the unsubscribe)');
check(unsubHeader(m1).startsWith(`${BASE}/api/unsubscribe?f=${row('ann').id}&t=`) && m1.HtmlBody.includes(unsubHeader(m1).replace(/&/g, '&amp;')) && m1.TextBody.includes(unsubHeader(m1))
    && m1.Headers.some((h) => h.Name === 'List-Unsubscribe-Post'), 'its own signed unsubscribe link: in the header (one click), the text and the HTML');
const odd = outbox.find((m) => m.To === 'odd@example.com');
check(odd.TextBody.startsWith('Hi there,') && !/evil/.test(odd.TextBody + odd.HtmlBody + odd.Subject), 'a first name that does not look like a name is not repeated in the email');
const copies = [1, 2, 3, 4].map((s) => ft.emailParts(s, 'Ana', BASE + '/programs.html', BASE + '/u'));
check(new Set(copies.map((c) => c.subject)).size === 4 && new Set(copies.map((c) => c.text)).size === 4, 'the four emails are four different notes');
check(copies.every((c) => !/[\u2014\u2013]/.test(c.subject + c.text + c.html)), 'no long dashes in the wording');

/* ---- 3. timing, and everything that stops it */
// (the day after: the other twin, and the sign-up that is now two days old)
r = await run(at(1, 10));
check(sentTo('fresh@example.com', 'followup-1') === 1 && sentTo('shared@example.com') === 1 && r.sent === 1, 'the next day: the sign-up that is now 2 days old gets email 1; the second account on the shared address gets nothing');
r = await run(at(2, 50));
check(r.sent === 2 && sentTo('late@example.com', 'followup-1') === 1 && sentTo('latepw@example.com', 'followup-1') === 1, 'the two let in late get email 1 once their own 2 days are over');
check(outbox.filter((m) => m.Tag !== 'followup-1').length === 0, 'nothing more 2 days after email 1 (email 2 comes 3 days after it)');
acc.prepare(`UPDATE users SET status = 'Suspended' WHERE username IN ('late', 'latepw')`).run();

// ann opens the free lesson through the site's own gate; nulltype sends in an activity; bk01 is suspended; bk02 is revoked;
// bk03 unsubscribes with the link; bk04 with the mail app's one-click button
const FREE = tracks.DECK_FREE[0];
const session = async (who) => 'tvc_session=' + await u.createSessionToken({ username: who.username, userType: who.userType, batchId: 'B1', fullName: who.username }, env.SESSION_SECRET);
const beat = (who) => u.upsertSessionHeartbeat(env.DB, { username: who.username, fullName: who.username, batchId: 'B1', userType: who.userType });
const t7 = { username: 'bk07', userType: 'Trainee' }, t8 = { username: 'bk08', userType: 'Trainee' }, askerS = { username: 'asker', userType: 'Trainee' }, twin2S = { username: 'twin2', userType: 'Trainee' };
for (const s of [t7, t8, askerS, twin2S]) await beat(s);
const annS = { username: 'ann', userType: 'Trainee' }, holderS = { username: 'holder', userType: 'Trainee' }, bossS = { username: 'boss', userType: 'Admin' }, masterS = { username: 'MASTERLEI', userType: 'Admin' }, subS = { username: 'p_submit', userType: 'Trainee' };
for (const s of [annS, holderS, bossS, masterS, subS]) await beat(s);
const call = async (who, method, url, body) => {
    const h = { Origin: BASE, 'Content-Type': 'application/json' };
    if (who) h.Cookie = await session(who);
    const res = await (method === 'GET' ? api.onRequestGet : api.onRequestPost)({ request: new Request(BASE + url, { method, headers: h, body: body ? JSON.stringify(body) : undefined }), env });
    return { status: res.status, body: await res.json().catch(() => null) };
};
let nudge = await call(annS, 'GET', '/api/follow-through');
check(nudge.status === 200 && nudge.body.show === true && nudge.body.track === ft.FREE_TRACK && nudge.body.slugs.includes(FREE), 'the course menu strip: shown to a trainee with no progress, pointing at the free lesson');
check(!!row('ann').returned_at, 'opening the course menu after an email counts as "came back"');
check((await call(subS, 'GET', '/api/follow-through')).body.show === false, 'not shown to a trainee who has started');
check((await call(holderS, 'GET', '/api/follow-through')).body.show === false, 'not shown to a subscriber (the strip is about the free lesson)');
check((await call(twin2S, 'GET', '/api/follow-through')).body.show === true, 'shown to the second account on an address too: the strip is for the person who is signed in');
// the course menu asks on every load, so the answer must be cheap for someone who has started
const count = async (fn) => { let n = 0, w = 0; const wrap = (db) => ({ prepare: (q) => { n++; if (/^\s*(UPDATE|INSERT|DELETE)/i.test(q)) w++; return db.prepare(q); } }); await fn({ ...env, DB: wrap(env.DB), TRAINING_DB: wrap(env.TRAINING_DB) }); return { n, w }; };
let cost = await count((e) => ft.nudgeFor(e, { username: 'p_submit', userType: 'Trainee' }));
check(cost.n === 1 && cost.w === 0, `someone the sequence knows has started costs one read and no write (${cost.n} statements, ${cost.w} writes)`);
cost = await count((e) => ft.nudgeFor(e, { username: 'boss', userType: 'Admin' }));
check(cost.n === 0, 'an admin costs nothing');
cost = await count((e) => ft.nudgeFor(e, { username: 'ann', userType: 'Trainee' }));
check(cost.w === 0, 'a second look at the same person writes nothing ("came back" is written once)');
// a database that does not answer is never read as "no progress"
dbFail = /FROM submissions/;
nudge = await call(askerS, 'GET', '/api/follow-through');
check(nudge.status === 200 && nudge.body.show === false && nudge.body.unsure === true, 'the database did not answer a progress look-up: no strip, and the page is told to ask again');
dbFail = null;
check((await call(askerS, 'GET', '/api/follow-through')).body.show === true, 'and it shows once the database answers');
check((await call(bossS, 'GET', '/api/follow-through')).body.show === false && (await call(masterS, 'GET', '/api/follow-through')).body.show === false, 'not shown to an admin or the Master Account');
check((await call(null, 'GET', '/api/follow-through')).status === 401, 'and a visitor is told to sign in');

const pending = [];
await u.hardenSessionSecret(env);   // (as the middleware does on every request)
// (the middleware also starts the Auto Marketer's tick in the background: every job is off here, so this part checks the lesson only)
for (const j of g.JOBS) trn.prepare(`INSERT INTO growth_jobs (job, enabled) VALUES (?, 0) ON CONFLICT(job) DO UPDATE SET enabled = 0`).run(j);
const serve = async (who, p) => mw.onRequest({ request: new Request(BASE + p, { headers: { Cookie: await session(who) } }), env, next: async () => new Response('{}', { status: 200 }), waitUntil: (x) => pending.push(x) });
let res = await serve(annS, `/decks/data/${FREE}.json`); await Promise.all(pending);
check(res.status === 200 && !!one(`SELECT 1 AS x FROM lesson_opens WHERE username = 'ann' AND slug = ?`, FREE), 'a trainee who is served a lesson has it recorded as opened');
check(row('ann').status === 'progress' && row('ann').next_at === null, 'and the follow-through stops for them at once, without waiting for the next run');
check((await call(annS, 'GET', '/api/follow-through')).body.show === false, 'the strip is gone for them too');
pending.length = 0; await serve(bossS, `/decks/data/${FREE}.json`); await Promise.all(pending);
check(!one(`SELECT 1 AS x FROM lesson_opens WHERE username = 'boss'`), 'an admin reading a lesson is not recorded');
check(await lo.recordLessonOpen(env, 'ann', FREE) === false && one(`SELECT COUNT(*) AS n FROM lesson_opens WHERE username = 'ann'`).n === 1, 'a lesson opened again is kept once');
cost = await count((e) => ft.nudgeFor(e, { username: 'ann', userType: 'Trainee' }));
check(cost.n === 1 && cost.w === 0, 'and from then on the course menu costs one read for them');
// the practice tools and the flash cards count as starting too
pending.length = 0; res = await serve(t7, '/flashcards.html'); await Promise.all(pending);
check(res.status === 200 && !!one(`SELECT 1 AS x FROM lesson_opens WHERE username = 'bk07' AND slug = 'tool:flashcards'`) && row('bk07').status === 'progress', 'a trainee who opens the flash cards has started: the sequence stops at once');
pending.length = 0;
acc.prepare(`UPDATE users SET first_name = 'Bee', last_name = 'Kay' WHERE username = 'bk08'`).run();
res = await launchApi.onRequestGet({ request: new Request(BASE + '/api/launch?tool=kb', { headers: { Cookie: await session(t8) } }), env, waitUntil: (x) => pending.push(x) }); await Promise.all(pending);
check(res.status === 302 && /^https:\/\/tvc-vault\.course\.example\/\?ticket=/.test(res.headers.get('Location')) && !!one(`SELECT 1 AS x FROM lesson_opens WHERE username = 'bk08' AND slug = 'tool:kb'`)
    && row('bk08').status === 'progress' && row('bk08').stop_reason === 'Opened a practice tool' && !!row('bk08').returned_at, 'a trainee who opens a practice tool (the VAult) has started: recorded once, and the sequence stops at once');
pending.length = 0; res = await launchApi.onRequestGet({ request: new Request(BASE + '/api/launch?tool=kb', { headers: { Cookie: await session(bossS) } }), env, waitUntil: (x) => pending.push(x) }); await Promise.all(pending);
check(res.status === 302 && !one(`SELECT 1 AS x FROM lesson_opens WHERE username = 'boss'`), 'an admin opening a tool is not recorded');
res = await launchApi.onRequestGet({ request: new Request(BASE + '/api/launch?tool=kb', { headers: { Cookie: await session(t8) } }), env });
check(res.status === 302, 'and the tool still opens where nothing can run in the background');
const mwSrc = fs.readFileSync('functions/_middleware.js', 'utf8');
check(/import\('\.\/_lesson-opens\.js'\)/.test(mwSrc) && !/^import .*_(lesson-opens|follow-through|growth)/m.test(mwSrc), 'the middleware loads the recorder only when a lesson is served');

trn.prepare(`INSERT INTO submissions (trainee_username) VALUES ('nulltype')`).run();
acc.prepare(`UPDATE users SET status = 'Suspended' WHERE username = 'bk01'`).run();
acc.prepare(`DELETE FROM users WHERE username = 'bk02'`).run();
const link3 = unsubHeader(outbox.find((m) => m.To === 'bk03@example.com')), link4 = unsubHeader(outbox.find((m) => m.To === 'bk04@example.com'));
res = await unsubApi.onRequestGet({ request: new Request(link3.replace(/t=.*/, 't=' + 'x'.repeat(32))), env });
check(res.status === 400 && row('bk03').status === 'active', 'an unsubscribe link with a wrong signature does nothing');
res = await unsubApi.onRequestGet({ request: new Request(link3.replace(/f=\d+/, 'f=' + row('bk05').id)), env });
check(res.status === 400 && row('bk05').status === 'active', "one person's link cannot unsubscribe another");
res = await unsubApi.onRequestGet({ request: new Request(link3), env });
check(res.status === 200 && /You are unsubscribed/.test(await res.text()) && row('bk03').status === 'unsubscribed', 'the unsubscribe link works and shows a confirmation');
// (bk09 now uses bk10's address, and bk11 the address the mail service refuses: an address is one person, whatever the accounts)
acc.prepare(`UPDATE users SET email = ' BK10@Example.com' WHERE username = 'bk09'`).run();
acc.prepare(`UPDATE users SET email = 'refuse@example.com' WHERE username = 'bk11'`).run();
res = await unsubApi.onRequestPost({ request: new Request(link4, { method: 'POST' }), env });
check(res.status === 200 && row('bk04').status === 'unsubscribed', "and so does the mail app's one-click button");
res = await unsubApi.onRequestGet({ request: new Request(unsubHeader(outbox.find((m) => m.To === 'bk10@example.com'))), env });
check(res.status === 200 && row('bk10').status === 'unsubscribed' && row('bk09').status === 'unsubscribed' && /another account/.test(row('bk09').stop_reason),
    'unsubscribing stops every account that uses that email address, at once');
// bk12 pays (the payment is confirmed)
trn.prepare(`INSERT INTO payments (username, item, amount, method, status) VALUES ('bk12', 'suite', 150000, 'GCash', 'Verified')`).run();

// email 2 is due 3 days after email 1. First the database does not answer one look-up: the run ends, nobody is emailed.
const n2 = outbox.length, tries2 = attempts;
for (const [what, pat] of [['a progress look-up', /FROM gcal_reviews/], ['the look-up of earlier unsubscribes', /FROM community_members/], ['the look-up of subscribers', /FROM payments/]]) {
    dbFail = pat; let threw = '';
    try { await run(at(3, 17)); } catch (e) { threw = e.message; }
    check(/Network connection lost/.test(threw) && attempts === tries2, `the database did not answer ${what}: the run ends with an error and nothing is sent`);
}
dbFail = null;
// a run that has used up its time claims nothing more
r = await run(at(3, 18), { budgetMs: -1 });
check(r.sent === 0 && attempts === tries2 && /time limit/.test(r.note) && one(`SELECT COUNT(*) AS n FROM signup_followup_sends WHERE step = 2`).n === 0, 'a run that is out of time sends nothing more and leaves no claim behind');
check(row('bk11').status === 'refused' && /another account/.test(row('bk11').stop_reason) && (tried['refuse@example.com'] || 0) === 1, 'an address the mail service refused is not tried again from a second account');
check(row('bk12').status === 'subscribed', 'someone who subscribes leaves the sequence');
// the mail service takes the email and never answers: the send may have gone out, so it is never sent again, and never counted as sent
mail = 'hang';
r = await run(at(3, 19), { sendTimeoutMs: 40 });
const hung = one(`SELECT username, email, done FROM signup_followup_sends WHERE step = 2`);
check(r.status === 'error' && /did not answer in time/.test(r.note) && attempts === tries2 + 1 && hung && hung.done === 0 && row(hung.username).step === 1, 'the mail service does not answer in time: the run stops, the claim stays, unconfirmed');
const HUNG = hung.username;
// then the mail service is down: nothing moves and it is tried again.
mail = 'down';
r = await run(at(3, 20));
check(r.status === 'error' && r.sent === 0 && outbox.length === n2 && /try again/.test(r.note), 'the mail service is down: the run stops and says it will try again');
check(one(`SELECT COUNT(*) AS n FROM signup_followup_sends WHERE step = 2`).n === 1 && row('bk05').step === 1 && row('bk05').status === 'active', 'nobody is marked as sent');
mail = 'ok';
for (let i = 0; i < 4; i++) await run(at(3, 30 + i));
r = await run(at(3, 90));   // (the two the outage met wait an hour; the unanswered one is now taken as sent)
const OUT = ['ann', 'nulltype', 'bk01', 'bk02', 'bk03', 'bk04', 'bk07', 'bk08', 'bk09', 'bk10', 'bk11', 'bk12'];
const STILL = PLAIN.filter((n) => !OUT.includes(n));
check(STILL.filter((n) => n !== HUNG).every((n) => sentTo(`${n}@example.com`, 'followup-2') === 1) && sentTo('shared@example.com', 'followup-2') === 1, 'once it is back, everyone still in the sequence gets email 2, once');
check(sentTo(hung.email, 'followup-2') === 0 && tried[hung.email] === 2 && row(HUNG).step === 2 && /could not be confirmed/.test(r.note), 'the unanswered email is not sent again: the person moves on to the next one');
sum = await ft.summary(env);
check(sum.unconfirmed === 1 && sum.sentByStep[1] === outbox.filter((m) => m.Tag === 'followup-2').length, 'the admin summary shows it as unconfirmed, not as sent');
check(OUT.every((n) => sentTo(`${n}@example.com`) === 1), 'no email 2 for: opened a lesson, sent in an activity, suspended, revoked, unsubscribed (link, one click, another account on the address), opened the flash cards or a tool, a refused address, subscribed');
check(row('nulltype').status === 'progress' && !!row('nulltype').returned_at && row('bk01').status === 'gone' && /Suspended/.test(row('bk01').stop_reason) && row('bk02').status === 'gone',
    'each is stopped for good with its reason');
acc.prepare(`UPDATE users SET status = 'Approved' WHERE username = 'bk01'`).run();
check(sentTo('fresh@example.com', 'followup-2') === 0, 'the newer sign-up is not due for email 2 yet (it had email 1 a day later)');
r = await run(at(4, 30));
check(sentTo('fresh@example.com', 'followup-2') === 1 && sentTo('bk01@example.com') === 1, 'it gets email 2 a day later; an account stopped as suspended is not started again');

// email 3: 5 days after email 2. Two runs at the very same moment must not send anything twice.
const n3 = outbox.length;
r = await run(at(8, 15));
check(r.sent === 0 && outbox.length === n3, 'no email 3 before 5 days have passed since email 2');
const both = await Promise.all([run(at(8, 40)), run(at(8, 40)), run(at(8, 40, 1))]);
const third = outbox.filter((m) => m.Tag === 'followup-3');
check(third.length > 0 && new Set(third.map((m) => m.To)).size === third.length && both.reduce((a, b) => a + b.sent, 0) === third.length, `three runs at once: ${third.length} emails, each person once`);
check(one(`SELECT COUNT(*) AS n FROM (SELECT username, step FROM signup_followup_sends GROUP BY username, step HAVING COUNT(*) > 1)`).n === 0
    && one(`SELECT COUNT(*) AS n FROM (SELECT email, day FROM signup_followup_sends GROUP BY email, day HAVING COUNT(*) > 1)`).n === 0, 'the database holds one row a person and step, and one a day an address');
for (let i = 0; i < 4; i++) await run(at(8, 50 + i));
await run(at(9, 50));
check([...STILL, 'fresh'].every((n) => sentTo(`${n}@example.com`, 'followup-3') === 1), 'everyone still in gets email 3 once');
check(one(`SELECT COUNT(*) AS n FROM signup_followup_sends WHERE step = 3 AND done <> 1`).n === 0, 'each claim is marked done once the mail service said yes');

// a run that was cut off after claiming an email: the person is not sent it twice, and moves on
trn.prepare(`UPDATE signup_followup SET step = 2, next_at = ? WHERE username = 'bk06'`).run(at(9).toISOString());
trn.prepare(`UPDATE signup_followup_sends SET done = 0 WHERE username = 'bk06' AND step = 3`).run();
const cut = outbox.length; r = await run(at(10));
check(outbox.length === cut && row('bk06').step === 3 && /could not be confirmed/.test(r.note), 'an email whose run was cut off after the claim is taken as sent, never sent again');
check((await ft.summary(env)).unconfirmed === 2, 'and it is counted as unconfirmed');

// the daily limit
trn.prepare(`UPDATE signup_followup SET next_at = ? WHERE status = 'active'`).run(at(12).toISOString());
const day12 = at(12, 5).toISOString().slice(0, 10);
for (let i = 0; i < ft.DAILY_CAP; i++) trn.prepare(`INSERT INTO signup_followup_sends (username, step, email, day, sent_at, done) VALUES (?, 1, ?, ?, ?, 1)`).run('filler' + i, `filler${i}@example.com`, day12, at(12).toISOString());
r = await run(at(12, 5));
check(r.sent === 0 && /limit of 100/.test(r.note) && outbox.length === cut, `never more than ${ft.DAILY_CAP} a day: the rest wait for tomorrow`);
trn.prepare(`DELETE FROM signup_followup_sends WHERE username LIKE 'filler%'`).run();

/* ---- 4. email 4 on the site's own clock (the Auto Marketer's job 'followup'), and its switch */
check(g.JOBS.includes('followup') && g.JOB_DEFAULT_ON.followup === 1, 'it is one of the Auto Marketer jobs, switched on unless the admin switches it off');
await g.putSetting(env.TRAINING_DB, 'canonical_url', BASE);
const n4 = outbox.length;
let ran = await jobs.runScheduled(env);
check(ran.length === 0 && outbox.length === n4, 'switched off: the schedule runs nothing and no email goes out, though emails are due');
sum = await ft.summary(env);
check(sum.on === false, 'and the admin summary says it is off');
trn.prepare(`UPDATE growth_jobs SET enabled = 1 WHERE job IN ('followup', 'promo')`).run();
// (a database error inside the job is an error in the log, and nothing is sent)
dbFail = /FROM community_members/;
let bad = await jobs.runJob(env, 'followup', { manual: true });
check(bad.status === 'error' && /Network connection lost/.test(bad.note) && outbox.length === n4, 'the job reports a database error as an error and sends nothing');
dbFail = null;
ran = await jobs.runScheduled(env);
const fourth = () => outbox.filter((m) => m.Tag === 'followup-4');
check(ran.length === 2 && ran[0].job === 'followup' && ran[0].sent === ft.PER_RUN && fourth().length === ft.PER_RUN, 'switched on: the schedule sends by itself, with no admin action, and before the other jobs');
trn.prepare(`UPDATE growth_jobs SET enabled = 0 WHERE job = 'promo'`).run();
check(!!one(`SELECT 1 AS x FROM growth_log WHERE job = 'followup' AND status = 'ok'`), 'and the run is in the Auto Marketer log');
ran = await jobs.runScheduled(env);
check(ran[0].sent === undefined && fourth().length === ft.PER_RUN, `a second tick straight after does nothing (it checks at most every ${ft.MIN_GAP_MINUTES} minutes)`);
const logged = one(`SELECT COUNT(*) AS n FROM growth_log WHERE job = 'followup'`).n;
await jobs.runJob(env, 'followup');
check(one(`SELECT COUNT(*) AS n FROM growth_log WHERE job = 'followup'`).n === logged, 'and a run that did nothing is not written to the log');
for (let i = 0; i < 4; i++) await jobs.runJob(env, 'followup', { manual: true });
const ALL4 = [...STILL.filter((n) => n !== 'bk06' && n !== HUNG), 'fresh'];
check(ALL4.every((n) => sentTo(`${n}@example.com`, 'followup-4') === 1 && sentTo(`${n}@example.com`) === 4), 'everyone who never started has had the four emails, each once');
check(ALL4.every((n) => row(n).status === 'finished' && row(n).next_at === null), 'and the sequence is finished for them');
check(sentTo('shared@example.com') === 4 && row('twin1').status === 'finished' && row('twin2').status === 'duplicate', 'the address two accounts share had four emails in all, not four an account');
check(row(HUNG).status === 'finished' && sentTo(hung.email) === 3, 'the person whose email 2 went unanswered had the other three');
const end = outbox.length;
for (let d = 1; d <= 3; d++) await ft.runFollowThrough(env, BASE, { manual: true, now: new Date(Date.now() + d * 30 * DAY) });
check(outbox.length === end, 'nothing more is ever sent to them: four is the cap');
const perPerson = {}; for (const m of outbox) perPerson[m.To] = (perPerson[m.To] || 0) + 1;
check(Object.values(perPerson).every((n) => n <= 4), 'no address had more than four');

/* ---- 5. the admin: a read-only summary and a test email, Master Account only */
let s = await call(masterS, 'GET', '/api/follow-through?view=summary');
sum = s.body.summary;
check(s.status === 200 && sum.on === true && sum.email === true && sum.sentByStep.length === 4 && sum.sentByStep[0] >= sum.sentByStep[3] && sum.sentByStep[3] === fourth().length,
    'the summary counts the emails sent per step');
check(sum.stopped.progress === 4 && sum.startedAfter === 4 && sum.stopped.subscribed === 1 && sum.stopped.unsubscribed === 6 && sum.stopped.refused === 2 && sum.stopped.gone === 4 && sum.stopped.finished === ALL4.length + 3 && sum.cameBack >= 4,
    `and who stopped and why, and who came back after an email (${JSON.stringify(sum.stopped)}, started after ${sum.startedAfter}, came back ${sum.cameBack})`);
check(sum.never.already === SIGNALS.length && sum.never.subscribed === HOLDERS.length && sum.never.duplicate === 1 && sum.unconfirmed === 2
    && sum.sentByStep.reduce((a, b) => a + b, 0) === outbox.length - 1, 'people who were never in it are counted apart, and "sent" is exactly what the mail service accepted');
check(!/@example\.com|"ann"|bk0/.test(JSON.stringify(sum)), 'it holds numbers only: no names, no addresses');
check((await call(bossS, 'GET', '/api/follow-through?view=summary')).status === 403 && (await call(annS, 'GET', '/api/follow-through?view=summary')).status === 403, 'the summary is for the Master Account only');
const nT = outbox.length, rowsBefore = one(`SELECT COUNT(*) AS n FROM signup_followup_sends`).n;
s = await call(masterS, 'POST', '/api/follow-through', { action: 'TEST', to: 'Owner@Example.com', step: 2 });
const t = outbox[outbox.length - 1];
check(s.status === 200 && outbox.length === nT + 1 && t.To === 'owner@example.com' && t.Subject.startsWith('[Test] ') && !t.Headers && t.Tag === 'followup-test', 'the test email goes to the address the admin typed, and only there');
check(one(`SELECT COUNT(*) AS n FROM signup_followup_sends`).n === rowsBefore && !row('owner'), 'and it changes nothing in the sequence');
check((await call(masterS, 'POST', '/api/follow-through', { action: 'TEST', to: 'nope' })).status === 400 && (await call(bossS, 'POST', '/api/follow-through', { action: 'TEST', to: 'x@example.com' })).status === 403
    && (await call(annS, 'POST', '/api/follow-through', { action: 'TEST', to: 'x@example.com' })).status === 403 && outbox.length === nT + 1, 'a bad address is refused, and nobody but the Master Account can send one');

/* ---- 5a. one person by hand */
{
    const hand = (who, action, username, step) => call(who, 'POST', '/api/follow-through', { action, username, step });
    add('handy', { email: 'handy@example.com' }); add('handy2', { email: 'handy2@example.com' }); add('handy3', { email: 'handy3@example.com' });
    await ft.runFollowThrough(env, BASE, { manual: true });
    const n0 = outbox.length;
    let h = await hand(masterS, 'COMPOSE', 'handy');
    check(h.status === 200 && h.body.to === 'handy@example.com' && h.body.step === 1 && /Unsubscribe: http/.test(h.body.text) && outbox.length === n0 && row('handy').step === 0, 'Open in Gmail gives the written email, and sends and records nothing');
    check((await hand(bossS, 'SEND_ONE', 'handy')).status === 403 && (await hand(annS, 'COMPOSE', 'handy')).status === 403 && outbox.length === n0, 'only the Master Account can send by hand');
    h = await hand(masterS, 'SEND_ONE', 'handy', 1);
    check(h.status === 200 && outbox.length === n0 + 1 && outbox[n0].To === 'handy@example.com' && row('handy').step === 1 && row('handy').next_at, 'Send now sends that one email before its date and moves the person on');
    h = await hand(masterS, 'SEND_ONE', 'handy', 1);
    const h2 = await hand(masterS, 'SEND_ONE', 'handy', 2);
    check(h.status === 400 && h2.status === 400 && outbox.length === n0 + 1, 'a second press, and a second email the same day, send nothing');
    check((await hand(masterS, 'COMPOSE', 'handy', 2)).status === 400, 'Open in Gmail is refused too on a day the address already had one (it could not be recorded)');
    trn.prepare(`INSERT INTO signup_followup_sends (username, step, email, day, sent_at, done) VALUES ('handy2', 1, 'handy2@example.com', '2020-01-01', '2020-01-01T00:00:00.000Z', 0)`).run();
    h = await hand(masterS, 'COMPOSE', 'handy2', 1);
    check(h.status === 400 && /may have gone out/.test(h.body.error), 'an email that may already have gone out is not handed over to be sent again');
    trn.prepare(`DELETE FROM signup_followup_sends WHERE username = 'handy2'`).run();
    h = await hand(masterS, 'MARK_SENT', 'handy2', 1);
    check(h.status === 200 && outbox.length === n0 + 1 && row('handy2').step === 1 && one(`SELECT done FROM signup_followup_sends WHERE username = 'handy2'`).done === 1, 'I sent it records the email without sending it');
    trn.prepare(`INSERT INTO submissions (trainee_username, activity_id) VALUES ('handy3', 1)`).run();
    check((await hand(masterS, 'SEND_ONE', 'handy3')).status === 400 && (await hand(masterS, 'SEND_ONE', 'nobody')).status === 400 && outbox.length === n0 + 1, 'someone who has started, or is unknown, gets nothing');
    for (const n of ['handy', 'handy2', 'handy3']) { acc.prepare(`DELETE FROM users WHERE username = ?`).run(n); trn.prepare(`DELETE FROM signup_followup WHERE username = ?`).run(n); }
}

/* ---- 5b. by address, and one bad address (times well after everything above; 06:00 UTC so nothing straddles midnight) */
const F = Math.floor((Date.now() + 100 * DAY) / DAY) * DAY + 6 * 3600000, later = (days, minutes = 0) => new Date(F + days * DAY + minutes * 60000);
const runAt = (when, opts = {}) => ft.runFollowThrough(env, BASE, { manual: true, now: when, ...opts });
const emailsTo = (to) => outbox.filter((m) => m.To === to).length;
// an address that already had four emails from other accounts gets no more; one that was emailed under another account less than 20 hours ago waits
add('capper', { email: 'capped@example.com' }); add('near', { email: 'near@example.com' });
for (let i = 1; i <= 4; i++) trn.prepare(`INSERT INTO signup_followup_sends (username, step, email, day, sent_at, done) VALUES (?, 1, 'capped@example.com', ?, ?, 1)`).run('gone' + i, '2020-01-0' + i, `2020-01-0${i}T06:00:00.000Z`);
r = await runAt(later(0));
check(r.enrolled === 2 && row('capper').next_at === later(2).toISOString(), 'a new account found after the first backlog waits its 2 days from the day it is found');
// (near is due at 00:30 UTC on the third day; another account on its address was emailed at 23:30, an hour before, on the day before)
trn.prepare(`UPDATE signup_followup SET next_at = ? WHERE username = 'near'`).run(later(2, 18 * 60 + 30).toISOString());
trn.prepare(`INSERT INTO signup_followup_sends (username, step, email, day, sent_at, done) VALUES ('other', 1, 'near@example.com', ?, ?, 1)`).run(later(2).toISOString().slice(0, 10), later(2, 17 * 60 + 30).toISOString());
r = await runAt(later(2, 5));
check(emailsTo('capped@example.com') === 0 && row('capper').status === 'finished' && /had 4 emails already/.test(row('capper').stop_reason), 'an address that has had four emails gets no more, whichever account asks');
r = await runAt(later(2, 18 * 60 + 30));
check(later(2, 18 * 60 + 30).toISOString().slice(0, 10) !== later(2, 17 * 60 + 30).toISOString().slice(0, 10) && emailsTo('near@example.com') === 0 && row('near').status === 'active' && row('near').next_at === later(2, 17 * 60 + 30 + 20 * 60).toISOString(),
    'an address emailed an hour ago under another account is not emailed again across midnight: it waits 20 hours');
r = await runAt(later(3, 14 * 60));
check(emailsTo('near@example.com') === 1, 'and gets its email after that');
acc.prepare(`UPDATE users SET status = 'Suspended' WHERE username = 'near'`).run();

// one address the mail service keeps failing on (not refused: an error) must not hold up the people behind it
for (const n of ['good1', 'good2', 'good3', 'flaky']) add(n);
flaky.add('flaky@example.com');
await runAt(later(10));
trn.prepare(`UPDATE signup_followup SET next_at = ? WHERE username = 'flaky'`).run(later(11).toISOString());   // (first in the queue)
const goods = (tag) => ['good1', 'good2', 'good3'].every((n) => sentTo(`${n}@example.com`, tag) === 1);
r = await runAt(later(12, 1));
check(r.status === 'ok' && r.sent === 3 && goods('followup-1') && /could not be sent and will be tried again/.test(r.note) && row('flaky').fail_count === 1 && row('flaky').status === 'active' && row('flaky').next_at === later(12, 61).toISOString(),
    'a send that fails for one address does not stop the run: the people behind it get their email, and it goes to the back for an hour');
check(one(`SELECT COUNT(*) AS n FROM signup_followup_sends WHERE username = 'flaky'`).n === 0, 'its claim is given back, so it is tried again');
r = await runAt(later(15, 2));
check(goods('followup-2') && row('flaky').fail_count === 2 && row('flaky').status === 'active', 'the second time the same');
r = await runAt(later(20, 3));
check(goods('followup-3') && row('flaky').status === 'refused' && /after 3 tries/.test(row('flaky').stop_reason) && tried['flaky@example.com'] === 3 && emailsTo('flaky@example.com') === 0, `after ${ft.MAX_FAILS} failed tries while others went through, that address is stopped for good`);
const triedF = tried['flaky@example.com']; await runAt(later(40));
check(tried['flaky@example.com'] === triedF && goods('followup-4'), 'and it is not tried again');

// the mail service stays down: the same error is written to the Auto Marketer log once a day, not on every run
for (const n of ['down1', 'down2']) add(n);
await ft.runFollowThrough(env, BASE, { manual: true });
trn.prepare(`UPDATE signup_followup SET next_at = '2020-01-01T00:00:00.000Z' WHERE username IN ('down1', 'down2')`).run();
const errors = () => one(`SELECT COUNT(*) AS n FROM growth_log WHERE job = 'followup' AND status = 'error'`).n;
// (again: the half hour between two runs is over; the job's last run is stamped by this script's own clock, as the job reads it)
const again = () => { trn.prepare(`UPDATE growth_settings SET value = '{"backlogDone":true}' WHERE key = 'followup:state'`).run();
    trn.prepare(`UPDATE growth_jobs SET last_run = ? WHERE job = 'followup'`).run(new Date().toISOString().slice(0, 19).replace('T', ' ')); trn.prepare(`UPDATE signup_followup SET next_at = '2020-01-01T00:00:00.000Z' WHERE username IN ('down1', 'down2')`).run(); };
mail = 'down'; const e0 = errors();
again(); bad = await jobs.runJob(env, 'followup');
check(bad.status === 'error' && errors() === e0 + 1, 'the mail service is down on a scheduled run: one error line in the log');
again(); bad = await jobs.runJob(env, 'followup');
check(bad.status === 'error' && errors() === e0 + 1 && row('down1').status === 'active' && row('down1').fail_count === 0, 'the same error on the next run is not written again that day, and an outage is not held against anyone');
mail = 'ok'; again(); bad = await jobs.runJob(env, 'followup');
check(bad.status === 'ok' && sentTo('down1@example.com', 'followup-1') === 1 && sentTo('down2@example.com', 'followup-1') === 1, 'once it is back they get their email');

/* ---- 6. the files around it */
const read = (f) => fs.readFileSync(f, 'utf8');
const schema = read('schema.sql');
check(['lesson_opens', 'signup_followup', 'signup_followup_sends'].every((tb) => new RegExp(`CREATE TABLE IF NOT EXISTS ${tb} \\(`).test(schema)), 'schema.sql makes the three tables, safe to repeat');
const fresh2 = new DatabaseSync(':memory:'); fresh2.exec(schema); fresh2.exec(schema);
check(fresh2.prepare(`SELECT COUNT(*) AS n FROM sqlite_master WHERE name IN ('lesson_opens', 'signup_followup', 'signup_followup_sends')`).get().n === 3, 'and it runs twice on an empty database');
const cols = (dbx, tb) => dbx.prepare(`SELECT name FROM pragma_table_info('${tb}')`).all().map((c) => c.name).sort().join();
check(cols(fresh2, 'signup_followup') === cols(trn, 'signup_followup') && cols(fresh2, 'signup_followup_sends') === cols(trn, 'signup_followup_sends'), 'schema.sql and the code make the same columns');
// tables made by an earlier version of the code (no fail_count, no done) are brought up to date by themselves, and again safely
const old = new DatabaseSync(':memory:');
old.exec(`CREATE TABLE signup_followup (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT NOT NULL UNIQUE, email TEXT NOT NULL, step INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'active', enrolled_at TEXT, next_at TEXT, last_sent_at TEXT, checked_at TEXT, stopped_at TEXT, stop_reason TEXT, returned_at TEXT);
CREATE TABLE signup_followup_sends (username TEXT NOT NULL, step INTEGER NOT NULL, email TEXT NOT NULL, day TEXT NOT NULL, sent_at TEXT NOT NULL, PRIMARY KEY (username, step), UNIQUE (email, day));
INSERT INTO signup_followup (username, email) VALUES ('x', 'x@example.com');`);
const ft2 = await import(pathToFileURL(path.join(tmp, 'functions', '_follow-through.js')).href + '?again=1');
await ft2.ensureFollowUpTables(d1(old));
const ft3 = await import(pathToFileURL(path.join(tmp, 'functions', '_follow-through.js')).href + '?again=2');
await ft3.ensureFollowUpTables(d1(old));
check(cols(old, 'signup_followup') === cols(trn, 'signup_followup') && cols(old, 'signup_followup_sends') === cols(trn, 'signup_followup_sends') && old.prepare(`SELECT fail_count FROM signup_followup`).get().fail_count === 0, 'older tables get the new columns by themselves, safe to repeat');
const src = read('functions/_follow-through.js'), launchSrc = read('functions/api/launch.js'), client = read('follow-through.js');
check(/no such table/.test(src) && !/catch \(e\) \{ return \[\]; \}/.test(src), 'only a table that is not made yet reads as empty: any other database error is thrown');
check(/recordLessonOpen\(env, auth\.session\.username, isTool \? 'tool:' \+ tool/.test(launchSrc) && /tool:flashcards/.test(mwSrc), 'a tool, a program and the flash cards are recorded where they are opened');
check(/userType !== 'Trainee'/.test(client) && /tvc_nudge_none:/.test(client), 'the course menu asks only for a trainee, and remembers "started" for the sign-in');
const purge = read('functions/_purge.js');
check(['lesson_opens', 'signup_followup', 'signup_followup_sends'].every((tb) => purge.split(`'${tb}'`).length >= 3), "a revoked account's rows in them are purged with the rest");
check(/followup:\s*\[/.test(read('growth-admin.js')) && read('growth.html').includes('id="ft-card"') && read('growth-admin.js').includes('/api/follow-through'), 'the Growth page names the job and shows the summary card');
check(read('programs.html').includes('<script src="/follow-through.js" defer></script>') && read('follow-through.js').includes("getElementById('idx-welcome')"), 'the course menu loads the strip, placed under the welcome banner');
check(!/[\u2014]/.test(read('follow-through.js') + read('functions/_follow-through.js')), 'no long dashes in the new wording');
check(/Approved/.test(read('functions/api/login.js')) && ft.allowedIn({ username: 'x', status: 'Approved', user_type: 'Trainee', email: 'x@example.com' }) && !ft.allowedIn({ username: 'x', status: 'Pending', user_type: 'Trainee', email: 'x@example.com' }),
    '"allowed in" is the same test the sign-in uses: status Approved');

globalThis.fetch = realFetch;
fs.rmSync(tmp, { recursive: true, force: true });
console.log(failed ? `\n${failed} check(s) FAILED` : '\nAll sign-up follow-through checks passed.');
process.exit(failed ? 1 : 0);
