// 🌐 The Circle, the free community (functions/_community.js, functions/api/community.js, community.html, join-circle.html,
// jobs.html, red-flags.html, hire.html, community-admin.html). Checks: the public forms refuse another site, an oversized
// body, no consent and a bad email, keep nothing for the trap field, and no table has an IP column; joining gives an invite
// code, the first 50 are Founding Pioneers, an email that is already in gets no code back, and three invites make a Circle
// Insider (a declined sign-up doesn't count); a member lookup never shows an email; a role brief or a job under $5 an hour is
// refused and can never be published; the board lists only published jobs; the Radar shows only what an admin wrote, never the
// report or who sent it; the desk and every admin action are for signed-in admins only; the pages are registered.
// Run: node --no-warnings .github/scripts/community.mjs   (from the repository root)
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'community-'));
fs.cpSync('functions', path.join(tmp, 'functions'), { recursive: true });
fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
const load = (p) => import(pathToFileURL(path.join(tmp, 'functions', p)).href);
const u = await load('_utils.js');
const c = await load('_community.js');
const api = await load('api/community.js');
const mw = fs.readFileSync('functions/_middleware.js', 'utf8');

const sql = new DatabaseSync(':memory:');
sql.exec(`CREATE TABLE users (id TEXT, username TEXT, email TEXT, status TEXT, user_type TEXT);
CREATE TABLE heartbeats (username TEXT PRIMARY KEY, full_name TEXT, batch_id TEXT, user_type TEXT, current_case TEXT, last_seen TEXT);
CREATE TABLE activity_log (id INTEGER PRIMARY KEY AUTOINCREMENT, actor_username TEXT, actor_batch TEXT, action TEXT, details TEXT, created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE site_state (id INTEGER PRIMARY KEY, locked INTEGER, locked_by_batch TEXT, paused INTEGER);
INSERT INTO users VALUES ('1','ann','ann@example.com','Approved','Trainee'), ('2','boss','boss@example.com','Approved','Admin');`);
const stmt = (q) => { let a = []; const o = { bind: (...x) => { a = x.map((v) => v === undefined ? null : typeof v === 'boolean' ? Number(v) : v); return o; }, run: async () => { const r = sql.prepare(q).run(...a); return { meta: { changes: r.changes, last_row_id: Number(r.lastInsertRowid) } }; }, first: async (col) => { const r = sql.prepare(q).get(...a) || null; return col && r ? r[col] : r; }, all: async () => ({ results: sql.prepare(q).all(...a) }) }; return o; };
const env = { DB: { prepare: stmt }, TRAINING_DB: { prepare: stmt }, SESSION_SECRET: 'test-secret' };

let failed = 0;
const check = (ok, what) => { console.log((ok ? 'PASS ' : 'FAIL ') + what); if (!ok) failed++; };
const ann = { username: 'ann', userType: 'Trainee', batchId: 'B1' }, boss = { username: 'boss', userType: 'Admin', batchId: 'B1' };
for (const s of [ann, boss]) await u.upsertSessionHeartbeat(env.DB, { username: s.username, fullName: s.username, batchId: 'B1', userType: s.userType });
const ORIGIN = 'https://portal.example';
const call = async (who, method, url, body, headers = {}) => {
    const h = { Origin: ORIGIN, 'Content-Type': 'application/json', ...headers };
    if (who) h.Cookie = 'tvc_session=' + await u.createSessionToken({ ...who, fullName: who.username }, env.SESSION_SECRET);
    const request = new Request(ORIGIN + url, { method, headers: h, body: body == null ? undefined : typeof body === 'string' ? body : JSON.stringify(body) });
    const res = await (method === 'GET' ? api.onRequestGet : api.onRequestPost)({ request, env });
    const t = await res.text();
    let j = null; try { j = JSON.parse(t); } catch (e) { /* not json */ }
    return { status: res.status, body: j, text: t };
};
const post = (body, who = null, headers) => call(who, 'POST', '/api/community', body, headers);
const get = (q, who = null) => call(who, 'GET', '/api/community?' + q);
const one = (q, ...a) => sql.prepare(q).get(...a);
const member = (n, extra = {}) => ({ action: 'JOIN', firstName: 'VA ' + n, email: `va${n}@example.com`, niche: 'Legal support', island: 'Asia-Pacific', experience: 'Under 1 year', consent: true, ...extra });
let r;

// ---------- the public forms: the guards ----------
r = await post(member(0), null, { Origin: 'https://evil.example' });
check(r.status === 403, 'a post from another site is refused');
r = await post(JSON.stringify({ ...member(0), frustration: 'x'.repeat(9000) }));
check(r.status === 413, 'an oversized body is refused');
r = await post('not json');
check(r.status === 400, 'a body that is not JSON is refused');
r = await post({ action: 'NOPE' });
check(r.status === 400, 'an unknown action is refused');
r = await post(member(0, { website: 'http://spam.example' }));
check(r.status === 200 && r.body.success && !r.body.code && !one(`SELECT 1 AS x FROM sqlite_master WHERE name = 'community_members'`), 'the trap field: answered yes, nothing kept, no code given');
r = await post(member(0, { consent: false }));
check(r.status === 400 && /agree/.test(r.body.error), 'joining without the consent box is refused');
r = await post(member(0, { email: 'nope@' }));
check(r.status === 400, 'a bad email is refused');
r = await post(member(0, { island: 'Atlantis' }));
check(r.status === 400, 'a place that is not on the list is refused');
r = await post(member(0, { firstName: '<> ' }));
check(r.status === 400, 'a first name that is only markup is refused');

// ---------- joining ----------
api._resetLimits();
r = await post(member(1, { firstName: ' <i>Lei</i> ', email: ' VA1@Example.com ', frustration: 'Clients who ghost' }));
const lei = r.body.code;
check(r.status === 200 && /^[A-Z2-9]{8}$/.test(lei) && r.body.pioneer === true && r.body.goal === 3, 'joining answers an 8-character invite code and the Founding Pioneer badge');
let row = one(`SELECT * FROM community_members WHERE code = ?`, lei);
check(row.email === 'va1@example.com' && row.first_name === 'i Lei /i' && row.status === 'Pending' && !!row.consent_at && row.referred_by === null, 'the member is stored cleaned (email lowercased, markup out), Pending, with the time of consent');
for (const t of ['community_members', 'community_briefs', 'community_jobs', 'community_reports']) {
    const cols = sql.prepare(`PRAGMA table_info(${t})`).all().map((x) => x.name);
    check(cols.length > 5 && !cols.some((n) => /(^|_)ip($|_)|address|user_agent/i.test(n)), `${t} has no IP address or device column`);
}
r = await post(member(1));
check(r.status === 200 && r.body.already === true && !r.body.code && one(`SELECT COUNT(*) AS n FROM community_members`).n === 1, 'an email that is already in: success, no code, no second row');

// invites: three joined with Lei's code → Circle Insider
api._resetLimits();
r = await post(member(2, { ref: lei.toLowerCase() }));
const second = r.body.code;
check(one(`SELECT referred_by FROM community_members WHERE code = ?`, second).referred_by === lei, 'an invite code is kept with the new member (any letter case)');
r = await post(member(3, { ref: 'ZZZZZZZZ' }));
check(r.body.success && one(`SELECT referred_by FROM community_members WHERE email = 'va3@example.com'`).referred_by === null, 'an invite code nobody has is dropped, and the person still joins');
await post(member(4, { ref: lei }));
check(one(`SELECT insider FROM community_members WHERE code = ?`, lei).insider === 0, 'two invites: not a Circle Insider yet');
api._resetLimits();
await post(member(5, { ref: lei }));
check(one(`SELECT insider FROM community_members WHERE code = ?`, lei).insider === 1, 'three invites: Circle Insider');
r = await get('view=member&code=' + lei);
check(r.status === 200 && r.body.member.invites === 3 && r.body.member.insider === true && r.body.member.pioneer === true && !/@|example\.com/.test(r.text), 'the member lookup shows the invites and badges, and no email');
r = await get('view=member&code=NOPE');
check(r.status === 404, 'a code nobody has: not found');

// the limit per address (memory only), and the Founding 50
api._resetLimits();
let last = null;
for (let i = 0; i < 7; i++) last = await post(member(100 + i), null, { 'CF-Connecting-IP': '203.0.113.9' });
check(last.status === 429 && !one(`SELECT 1 AS x FROM community_members WHERE email = 'va106@example.com'`), 'the seventh sign-up from one address in ten minutes is refused');
api._resetLimits();
for (let i = 200; one(`SELECT COUNT(*) AS n FROM community_members`).n < 50; i++) { await post(member(i)); if (i % 5 === 0) api._resetLimits(); }
api._resetLimits();
r = await post(member(999));
check(one(`SELECT COUNT(*) AS n FROM community_members WHERE pioneer = 1`).n === 50 && r.body.pioneer === false, 'the first 50 members are Founding Pioneers; the 51st is not');
r = await get('view=stats');
check(r.body.members === 51 && r.body.pioneersLeft === 0 && r.body.jobs === 0 && r.body.alerts === 0, 'the public numbers: members, Pioneer spots left, jobs, alerts');

// ---------- the desk: admins only ----------
for (const [who, name, status] of [[null, 'a visitor', 401], [ann, 'a trainee', 403]]) {
    r = await get('view=admin', who);
    check(r.status === status && !/va1@example\.com/.test(r.text), `${name} cannot open the desk (${status})`);
    r = await post({ action: 'MEMBER_DELETE', id: 1 }, who);
    check(r.status === status && !!one(`SELECT 1 AS x FROM community_members WHERE id = 1`), `${name} cannot run an admin action (${status})`);
}
r = await get('view=admin', boss);
check(r.status === 200 && r.body.members.length === 51 && r.body.members.find((m) => m.code === lei).invites === 3 && r.body.rules.minRateCents === 500, 'an admin sees the members with their invite counts');

// a declined invite no longer counts; the badge, once earned, stays
r = await post({ action: 'MEMBER_SET', id: one(`SELECT id FROM community_members WHERE code = ?`, second).id, status: 'Declined', note: 'duplicate' }, boss);
check(r.body.success && (await get('view=member&code=' + lei)).body.member.invites === 2 && one(`SELECT insider FROM community_members WHERE code = ?`, lei).insider === 1, 'declining a sign-up takes it out of the invite count; an earned badge stays');
r = await post({ action: 'MEMBER_SET', id: 1, status: 'Banned' }, boss);
check(r.status === 400, 'a status that is not on the list is refused');
r = await post({ action: 'MEMBER_SET', id: 1, status: 'Approved' }, boss);
check(one(`SELECT status, updated_by FROM community_members WHERE id = 1`).updated_by === 'boss' && !!one(`SELECT 1 AS x FROM activity_log WHERE action = 'COMMUNITY_MEMBER_SET'`), 'approving a member is saved with who did it, and logged');

// ---------- founders' role briefs ----------
api._resetLimits();
const briefBody = (extra = {}) => ({ action: 'BRIEF', name: 'Sam Founder', email: 'sam@startup.example', company: 'Startup', companyUrl: 'startup.example', roleTitle: 'Executive assistant', responsibilities: 'Inbox and calendar', hoursPerWeek: '20', tools: 'Google Workspace', rateMin: '8', rateMax: '10', timezone: 'US Eastern', consent: true, ...extra });
r = await post(briefBody({ rateMin: '3' }));
check(r.status === 400 && /\$5/.test(r.body.error), 'a role brief under $5 an hour is refused');
r = await post(briefBody({ rateMax: '6' }));
check(r.status === 400, 'a rate range that ends below where it starts is refused');
r = await post(briefBody({ consent: false }));
check(r.status === 400, 'a role brief without the consent box is refused');
r = await post(briefBody({ companyUrl: 'javascript:alert(1)' }));
row = one(`SELECT * FROM community_briefs ORDER BY id DESC`);
check(r.body.success && row.website === null && row.rate_min_cents === 800 && row.rate_max_cents === 1000 && row.hours_per_week === 20 && row.status === 'New', 'a role brief is saved in cents, New, and a link that is not a web address is dropped');
// a law firm asking for training
const firmBody = (x = {}) => ({ action: 'FIRM', name: 'Ada Counsel', email: 'ada@firm.example', company: 'Counsel Law', vas: '2', area: 'Immigration', details: 'Forms', consent: true, ...x });
for (const [x, w] of [[{ consent: false }, 'consent'], [{ email: 'no' }, 'a real email'], [{ company: '' }, 'the firm'], [{ area: 'Magic' }, 'a listed practice area'], [{ vas: '0' }, 'at least one VA']]) { api._resetLimits(); r = await post(firmBody(x)); check(r.status === 400, `a law firm request needs ${w}`); }
api._resetLimits(); r = await post(firmBody()); const fr = one(`SELECT * FROM community_briefs ORDER BY id DESC`);
check(r.body.success && fr.role_title === 'Training: 2 VAs, Immigration' && fr.company === 'Counsel Law' && fr.rate_min_cents === null && fr.status === 'New', 'a law firm request is saved with the role briefs');
r = await post({ action: 'BRIEF_TO_JOB', id: fr.id }, boss); check(r.status === 400, 'a law firm request cannot become a job');
await post({ action: 'BRIEF_DELETE', id: fr.id }, boss);
r = await post({ action: 'BRIEF_TO_JOB', id: row.id }, boss);
const jobId = r.body.jobId;
let job = one(`SELECT * FROM community_jobs WHERE id = ?`, jobId);
check(job.status === 'Draft' && job.direct === 1 && job.brief_id === row.id && job.rate_min_cents === 800 && one(`SELECT status FROM community_briefs WHERE id = ?`, row.id).status === 'Posted', 'an admin turns a brief into a draft, direct-hire job; the brief becomes Posted');
check(!/sam@startup\.example/.test(JSON.stringify(job)), 'the founder\'s email is not copied into the job');

// ---------- the job board ----------
r = await get('view=jobs');
check(r.status === 200 && r.body.jobs.length === 0, 'a draft job is not on the board');
r = await post({ action: 'JOB_SET', id: jobId, status: 'Published' }, boss);
job = one(`SELECT * FROM community_jobs WHERE id = ?`, jobId);
check(r.body.success && job.verified_by === 'boss' && !!job.published_at, 'publishing a job records who verified it and when');
r = await get('view=jobs');
check(r.body.jobs.length === 1 && r.body.jobs[0].rate === '$8 to $10 an hour' && r.body.jobs[0].direct === true && !('source' in r.body.jobs[0]) && !('verified_by' in r.body.jobs[0]), 'the board lists the published job with its rate, and none of the admin fields');
r = await post({ action: 'JOB_SAVE', title: 'Cheap VA', rateMin: '4.99' }, boss);
check(r.status === 400 && /\$5/.test(r.body.error), 'a job under $5 an hour cannot be saved');
r = await post({ action: 'JOB_SAVE', title: 'Intake VA', rateMin: '6.5', applyUrl: 'javascript:alert(1)' }, boss);
check(r.status === 400, 'an apply link that is not a web address is refused');
r = await post({ action: 'JOB_SAVE', title: 'Intake <VA>', company: 'Law Co', roleType: 'Legal support', rateMin: '6.5', applyUrl: 'https://lawco.example/apply', description: 'Answer intake calls.' }, boss);
const job2 = r.body.id;
check(r.body.success && one(`SELECT * FROM community_jobs WHERE id = ?`, job2).status === 'Draft', 'an admin adds a job: it starts as a draft');
sql.prepare(`UPDATE community_jobs SET rate_min_cents = 300 WHERE id = ?`).run(job2);
r = await post({ action: 'JOB_SET', id: job2, status: 'Published' }, boss);
check(r.status === 400 && one(`SELECT status FROM community_jobs WHERE id = ?`, job2).status === 'Draft', 'a job stored under $5 an hour cannot be published');
sql.prepare(`UPDATE community_jobs SET rate_min_cents = 300, status = 'Published' WHERE id = ?`).run(job2);
check((await get('view=jobs')).body.jobs.length === 1, 'and even if one were marked Published, the board leaves it out');
r = await post({ action: 'JOB_SET', id: jobId, status: 'Closed' }, boss);
check((await get('view=jobs')).body.jobs.length === 0, 'a closed job leaves the board');

// ---------- the Red-Flag Radar ----------
api._resetLimits();
r = await post({ action: 'REPORT', kind: 'Agency', details: 'too short' });
check(r.status === 400, 'a report with almost nothing in it is refused');
r = await post({ action: 'REPORT', kind: 'Agency', subject: 'Shady Staffing Inc', platform: 'Facebook group', details: 'They asked Maria Santos for a 2,000 peso training fee before any contract.', evidenceUrl: 'https://example.com/post/1', email: 'reporter@example.com' });
const rep = one(`SELECT * FROM community_reports ORDER BY id DESC`);
check(r.body.success && rep.status === 'New' && rep.reporter_email === 'reporter@example.com', 'a report is saved as New (no consent box: it may be anonymous)');
r = await post({ action: 'REPORT', details: 'An anonymous report with no email and no kind at all.' });
check(r.body.success && one(`SELECT kind, reporter_email FROM community_reports ORDER BY id DESC`).reporter_email === null, 'an anonymous report is accepted');
check((await get('view=radar')).body.alerts.length === 0, 'a new report is not on the Radar');
r = await post({ action: 'REPORT_SET', id: rep.id, status: 'Published' }, boss);
check(r.status === 400 && /summary/.test(r.body.error) && one(`SELECT status FROM community_reports WHERE id = ?`, rep.id).status === 'New', 'a report cannot be published without the admin\'s title and summary');
r = await post({ action: 'REPORT_SET', id: rep.id, status: 'Published', publicTitle: 'Pay a training fee to start', publicSummary: 'An agency asked for a training fee before any contract. A real client never charges you to start.' }, boss);
r = await get('view=radar');
check(r.body.alerts.length === 1 && r.body.alerts[0].title === 'Pay a training fee to start' && !/Shady|Maria|reporter@|example\.com\/post|peso/.test(r.text), 'the Radar shows the admin\'s title and summary only: not the subject, the report, the link or who sent it');
check((await get('view=stats')).body.alerts === 1, 'the alert is counted in the public numbers');
r = await post({ action: 'REPORT_DELETE', id: rep.id }, boss);
check(r.body.success && (await get('view=radar')).body.alerts.length === 0, 'an admin deletes a report, and its alert goes');

// ---------- found in review ----------
api._resetLimits();
r = await post({ action: 'REPORT', kind: 'Client', platform: 'Upwork, client John Reyes of Acme Corp', details: 'He asked for my bank log-in before sending a contract.' });
const rep2 = one(`SELECT id FROM community_reports ORDER BY id DESC`).id;
await post({ action: 'REPORT_SET', id: rep2, status: 'Published', publicTitle: 'Asked for a bank log-in', publicSummary: 'A client asked for a bank log-in before any contract. Never share it.' }, boss);
r = await get('view=radar');
check(r.body.alerts.length === 1 && !('platform' in r.body.alerts[0]) && !/Upwork|John Reyes|Acme/.test(r.text) && r.body.alerts[0].kind === 'Client', 'the Radar shows nothing the reporter typed, not even where they saw it');
r = await post({ action: 'REPORT_SET', id: rep2, publicSummary: '' }, boss);
check(r.status === 400 && !!one(`SELECT public_summary FROM community_reports WHERE id = ?`, rep2).public_summary, 'the text of a live alert cannot be blanked');
r = await post({ action: 'REPORT_SET', id: rep2, publicSummary: 'Never share a bank log-in with a client.' }, boss);
check(r.body.success && (await get('view=radar')).body.alerts[0].summary === 'Never share a bank log-in with a client.', 'the text of a live alert can be edited');
await post(briefBody({ email: 'two@startup.example' }));
const brief2 = one(`SELECT id FROM community_briefs ORDER BY id DESC`).id;
r = await post({ action: 'BRIEF_TO_JOB', id: brief2 }, boss);
const again = await post({ action: 'BRIEF_TO_JOB', id: brief2 }, boss);
check(r.body.success && again.status === 409 && one(`SELECT COUNT(*) AS n FROM community_jobs WHERE brief_id = ?`, brief2).n === 1, 'a brief becomes a job once: a second press is refused');
await post({ action: 'BRIEF_SET', id: brief2, status: 'Matched' }, boss);
sql.prepare(`DELETE FROM community_jobs WHERE brief_id = ?`).run(brief2);
await post({ action: 'BRIEF_TO_JOB', id: brief2 }, boss);
check(one(`SELECT status FROM community_briefs WHERE id = ?`, brief2).status === 'Matched', 'making a job from a Matched brief leaves its status alone');
r = await post({ action: 'MEMBER_SET', id: 1 }, boss);
const r2 = await post({ action: 'BRIEF_SET', id: brief2 }, boss);
check(r.status === 400 && r2.status === 400, 'an admin change with nothing in it is refused, not logged as done');
check((await get('view=member&code=' + second)).status === 404, 'a declined sign-up has no member panel');
// the Founding 50 go by join order: no extra badges from sign-ups at the same moment, none handed out after a removal
sql.exec(`DELETE FROM community_members; DELETE FROM sqlite_sequence WHERE name = 'community_members';`);
for (let i = 0; i < 49; i++) { if (i % 5 === 0) api._resetLimits(); await post(member(3000 + i)); }
api._resetLimits();
await Promise.all([0, 1, 2, 3, 4].map((i) => post(member(4000 + i))));
check(one(`SELECT COUNT(*) AS n FROM community_members`).n === 54 && one(`SELECT COUNT(*) AS n FROM community_members WHERE pioneer = 1`).n === 50, 'five people joining at once at 49 members: one more Pioneer, not five');
await post({ action: 'MEMBER_DELETE', id: 3 }, boss);
api._resetLimits();
r = await post(member(5000));
check(r.body.pioneer === false && (await get('view=stats')).body.pioneersLeft === 0, 'removing a Pioneer does not hand the badge to someone who joins later');

// ---------- ✉️ the emails ----------
const mailMod = await load('_community-mail.js'), unsubApi = await load('api/unsubscribe.js');
const realFetch = globalThis.fetch, outbox = [];
let refuse = null;   // (message) => true: Postmark will not send to it; 'down': Postmark answers 500
globalThis.fetch = async (url, init) => {
    if (!String(url).startsWith('https://api.postmarkapp.com/')) throw new Error('unexpected request to ' + url);
    if (refuse === 'down') return new Response(JSON.stringify({ Message: 'Server error' }), { status: 500 });
    const body = JSON.parse(init.body), list = Array.isArray(body) ? body : [body];
    const res = list.map((m) => (typeof refuse === 'function' && refuse(m) ? { ErrorCode: 406, Message: 'Inactive recipient' } : (outbox.push(m), { ErrorCode: 0, Message: 'OK' })));
    return new Response(JSON.stringify(Array.isArray(body) ? res : res[0]), { status: Array.isArray(body) && res[0].ErrorCode ? 200 : res[0].ErrorCode ? 422 : 200 });
};
// presses the link in the newest confirmation email sent to an address → the Location it sends the browser on to
const confirmLink = (to) => { const m = [...outbox].reverse().find((x) => x.To === to && x.Tag === 'circle-confirm'); return m ? m.TextBody.match(/https:\/\/\S+\?confirm=\S+/)[0] : ''; };
// the button on the join page, reached from that link
const press = (link) => post({ action: 'CONFIRM', key: (String(link).split('confirm=')[1] || '') });
const joinConfirmed = async (n, extra) => { const j = await post(member(n, extra)); await press(confirmLink(`va${n}@example.com`)); return j; };
sql.exec(`DELETE FROM community_members; DELETE FROM sqlite_sequence WHERE name = 'community_members';`);
api._resetLimits();
// not set up: joining still works and nothing is sent
r = await post(member(6000));
check(r.body.success && r.body.confirm === false && outbox.length === 0 && one(`SELECT confirm_sent_at FROM community_members WHERE email = 'va6000@example.com'`).confirm_sent_at === null, 'email not set up: joining works, nothing is sent, the confirmation stays owed');
r = await post({ action: 'MAIL_SEND', kind: 'jobs' }, boss);
check(r.status === 400 && /not set up/.test(r.body.error), 'email not set up: a send is refused with the reason');
env.POSTMARK_SERVER_TOKEN = 'pm-test'; env.EMAIL_FROM = 'The Virtual Circle <circle@example.com>';
check((await get('view=admin', boss)).body.mail.configured === true && (await get('view=stats')).text.indexOf('mail') === -1, 'the desk sees that email is set up; the public numbers say nothing about mail');
// the confirmation: the only email an address gets until its owner presses the link
r = await post(member(6001, { firstName: 'Lei https://evil.example/x' }));
sql.exec(`UPDATE community_members SET first_name = 'Lei' WHERE email = 'va6001@example.com'`);
let m1 = one(`SELECT * FROM community_members WHERE email = 'va6001@example.com'`);
let w = outbox[outbox.length - 1];
check(r.body.confirm === true && outbox.length === 1 && w.To === 'va6001@example.com' && w.Subject === 'Confirm your email for The Circle' && w.Tag === 'circle-confirm' && w.MessageStream === 'broadcast'
    && !/Lei|evil|join-circle\.html\?ref=/.test(w.TextBody + w.HtmlBody) && !m1.confirmed_at && !!m1.confirm_sent_at,
    'joining sends one email: a link to confirm the address, with nothing from the form in it (no name, no invite link)');
const cLink = confirmLink('va6001@example.com');
check(/^https:\/\/portal\.example\/join-circle\.html\?confirm=\d+\.[\w-]{32}$/.test(cLink) && w.HtmlBody.includes(`<a href="${cLink}">`), 'the confirmation link is signed, clickable, and opens the join page');
r = await get('view=admin', boss);
check(r.body.mail.audience === 0 && r.body.mail.unconfirmed === 2 && r.body.mail.owed === 1, 'until it is confirmed the address is not in the audience of the Job Drop and Radar emails');
// opening the link is not enough (a mail scanner opens links): nothing in the API confirms on a GET
const opened = await api.onRequestGet({ request: new Request('https://portal.example/api/community?view=confirm&m=' + m1.id + '&t=' + cLink.split('.').pop()), env });
check(opened.status === 200 && one(`SELECT COUNT(*) AS n FROM community_members WHERE confirmed_at IS NOT NULL`).n === 0 && outbox.length === 1, 'a GET confirms nothing: only the button on the join page (a POST) does');
const unsubOf = (msg) => (msg.Headers.find((h) => h.Name === 'List-Unsubscribe').Value.match(/<(.+)>/) || [])[1];
const keyOf = (link) => link.split('confirm=')[1];
let p1 = await press('x?confirm=' + keyOf(cLink).replace(/\..{4}/, '.AAAA')), p2 = await press('x?confirm=' + (m1.id - 1) + '.' + keyOf(cLink).split('.')[1]);
let p3 = await press('x?confirm=' + m1.id + '.' + unsubOf(w).split('t=')[1]), p4 = await press('x?confirm=nonsense'), p5 = await post({ action: 'CONFIRM', key: keyOf(cLink) }, null, { Origin: 'https://evil.example' });
check([p1, p2, p3, p4].every((x) => x.status === 400 && !x.body.member) && p5.status === 403 && outbox.length === 1 && one(`SELECT COUNT(*) AS n FROM community_members WHERE confirmed_at IS NOT NULL`).n === 0,
    'a changed link, one member\'s link on another, an unsubscribe token, or another site\'s form confirms nothing');
p1 = await press(cLink);
m1 = one(`SELECT * FROM community_members WHERE email = 'va6001@example.com'`);
w = outbox[outbox.length - 1];
check(p1.body.success && p1.body.first === true && p1.body.welcome === true && p1.body.member.code === m1.code && p1.body.member.firstName === 'Lei' && !('email' in p1.body.member) && !!m1.confirmed_at && outbox.length === 2 && w.To === 'va6001@example.com' && w.Subject === 'Welcome to The Circle' && w.TextBody.startsWith('Hi Lei,') && w.HtmlBody.includes(`<a href="https://portal.example/join-circle.html?ref=${m1.code}">`) && !/[\u0001\u0002]/.test(w.TextBody + w.HtmlBody) && w.TextBody.includes('https://thevirtualcircle.pages.dev') && w.MessageStream === 'broadcast' && !!m1.welcome_sent_at,
    'pressing the button confirms the address, sends the welcome (invite link, VA community) and gives the page the member\'s own panel');
p1 = await press(cLink);
check(p1.body.success && p1.body.first === false && p1.body.welcome === false && outbox.length === 2 && one(`SELECT confirmed_at FROM community_members WHERE id = ?`, m1.id).confirmed_at === m1.confirmed_at, 'pressing again changes nothing and sends nothing');
const unsubLink = unsubOf(w);
check(/\/api\/unsubscribe\?m=\d+&t=[\w-]{32}$/.test(unsubLink) && w.TextBody.includes(unsubLink) && w.Headers.some((h) => h.Name === 'List-Unsubscribe-Post'), 'the welcome carries a signed one-click unsubscribe link');
r = await post(member(6001));
check(r.body.already === true && outbox.length === 2, 'joining again with the same address straight away sends nothing more');
sql.prepare(`UPDATE community_members SET welcome_sent_at = '2020-01-01T00:00:00.000Z' WHERE id = ?`).run(m1.id);
r = await post(member(6001));
check(r.body.already === true && !r.body.code && outbox.length === 3 && outbox[2].To === 'va6001@example.com' && outbox[2].Tag === 'circle-welcome', 'a day or more later: the owner of a confirmed address is emailed the invite link again (the form still gives no code)');
// someone who has not confirmed: the confirmation again, a day apart at most, from the form (three in all) or from the desk
r = await post(member(6003)); let o1 = outbox.length;
r = await post(member(6003));
const m3 = one(`SELECT id FROM community_members WHERE email = 'va6003@example.com'`).id;
let d1 = await post({ action: 'MEMBER_CONFIRM_SEND', id: m3 }, boss);
check(outbox.length === o1 && d1.status === 400 && /last day/.test(d1.body.error), 'not confirmed, asked again the same day (the form, the desk): no second email');
const dayOld = () => sql.prepare(`UPDATE community_members SET confirm_sent_at = '2020-01-01T00:00:00.000Z' WHERE id = ?`).run(m3);
dayOld(); r = await post(member(6003));
check(outbox.length === o1 + 1 && outbox[o1].Tag === 'circle-confirm' && confirmLink('va6003@example.com') !== '', 'a day or more later, joining again sends the confirmation again (never the welcome)');
dayOld(); await post(member(6003)); dayOld(); await post(member(6003)); dayOld(); await post(member(6003));
check(outbox.length === o1 + 2 && one(`SELECT confirm_sends FROM community_members WHERE id = ?`, m3).confirm_sends === 3, 'the form sends the confirmation to one address three times in all, however often it is typed in');
dayOld(); d1 = await post({ action: 'MEMBER_CONFIRM_SEND', id: m3 }, boss);
const d2 = await post({ action: 'MEMBER_CONFIRM_SEND', id: m1.id }, boss), d3 = await post({ action: 'MEMBER_CONFIRM_SEND', id: m3 }, ann), d4 = await post({ action: 'MEMBER_CONFIRM_SEND', id: m3 });
check(d1.body.success && outbox.length === o1 + 3 && d2.status === 400 && /already confirmed/.test(d2.body.error) && d3.status === 403 && d4.status === 401, 'an admin can send the confirmation again to a member who has not confirmed; nobody else can');
// the welcome could not be sent at the moment of confirming: the next press of the button sends it
refuse = 'down'; p1 = await press(confirmLink('va6003@example.com')); o1 = outbox.length;
refuse = null; p2 = await press(confirmLink('va6003@example.com'));
check(p1.body.success && p1.body.first === true && p2.body.first === false && outbox.length === o1 + 1 && outbox[o1].Tag === 'circle-welcome' && outbox[o1].To === 'va6003@example.com', 'the welcome that could not be sent when confirming goes out on the next press');
// unsubscribed before confirming (the link is in the confirmation email): confirming works, and no email follows
await post(member(6004)); const u4 = unsubOf(outbox[outbox.length - 1]);
await unsubApi.onRequestPost({ request: new Request(u4, { method: 'POST' }), env }); o1 = outbox.length;
p1 = await press(confirmLink('va6004@example.com'));
check(p1.body.success && p1.body.emailsOn === false && p1.body.welcome === false && outbox.length === o1, 'someone who unsubscribed and then confirms is told so, and is sent nothing');
sql.exec(`DELETE FROM community_members WHERE email IN ('va6003@example.com', 'va6004@example.com')`);
// the member who joined before email was set up is still owed the confirmation: the desk sends those
r = await get('view=admin', boss);
const owedBefore = r.body.mail.owed; o1 = outbox.length;
const od = await post({ action: 'MAIL_CONFIRM_OWED' }, boss), od2 = await post({ action: 'MAIL_CONFIRM_OWED' }, ann);
check(owedBefore === 1 && od.body.sent === 1 && od.body.left === 0 && od.body.done === true && outbox.length === o1 + 1 && outbox[o1].To === 'va6000@example.com' && outbox[o1].Tag === 'circle-confirm' && od2.status === 403 && (await post({ action: 'MAIL_CONFIRM_OWED' }, boss)).body.sent === 0,
    'the desk sends the confirmation to members it was never sent to, once; only an admin can');
await press(confirmLink('va6000@example.com'));
// one address the mail service refuses does not hold up the others that are owed
sql.exec(`INSERT INTO community_members (code, email, first_name) VALUES ('OWEDBAD1', 'owedbad@example.com', 'Bad'), ('OWEDGOOD', 'owedgood@example.com', 'Good')`);
refuse = (m) => m.To === 'owedbad@example.com'; o1 = outbox.length;
const ow = await post({ action: 'MAIL_CONFIRM_OWED' }, boss), ow2 = await post({ action: 'MAIL_CONFIRM_OWED' }, boss);
refuse = 'down';
sql.exec(`INSERT INTO community_members (code, email, first_name) VALUES ('OWEDDOWN', 'oweddown@example.com', 'Down')`);
const ow3 = await post({ action: 'MAIL_CONFIRM_OWED' }, boss);
refuse = null;
check(ow.body.sent === 1 && ow.body.skipped === 1 && ow.body.left === 0 && outbox.length === o1 + 1 && outbox[o1].To === 'owedgood@example.com' && ow2.body.sent === 0 && ow2.body.done === true
    && ow3.status === 400 && one(`SELECT confirm_sent_at FROM community_members WHERE code = 'OWEDDOWN'`).confirm_sent_at === null && !!one(`SELECT confirm_sent_at FROM community_members WHERE code = 'OWEDBAD1'`).confirm_sent_at,
    'an address the mail service refuses is passed over and the rest that are owed still get the confirmation; an outage stops the run and leaves them owed');
sql.exec(`DELETE FROM community_members WHERE code IN ('OWEDBAD1', 'OWEDGOOD', 'OWEDDOWN')`);
refuse = 'down';
r = await post(member(6002));
check(r.body.success && !!r.body.code && one(`SELECT confirm_sent_at FROM community_members WHERE email = 'va6002@example.com'`).confirm_sent_at === null, 'the mail service being down does not stop anyone joining; the confirmation stays owed');
refuse = null;
sql.exec(`UPDATE community_members SET confirmed_at = '2026-01-01T00:00:00.000Z' WHERE email = 'va6002@example.com'`);
// unsubscribe
const unsub = async (method, link) => { const res = await (method === 'GET' ? unsubApi.onRequestGet : unsubApi.onRequestPost)({ request: new Request(link, { method }), env }); return res.status; };
check(await unsub('GET', unsubLink.replace(/t=.{4}/, 't=AAAA')) === 400 && await unsub('GET', unsubLink.replace(/m=\d+/, 'm=' + (m1.id - 1))) === 400 && one(`SELECT SUM(emails_off) AS n FROM community_members`).n === 0, 'a changed unsubscribe link, or one member\'s link on another member, does nothing');
check(await unsub('POST', unsubLink) === 200 && one(`SELECT emails_off FROM community_members WHERE id = ?`, m1.id).emails_off === 1, 'the one-click unsubscribe turns that member\'s emails off');
// the Job Drop
sql.exec(`DELETE FROM community_jobs; DELETE FROM community_reports; DELETE FROM community_sends;`);
r = await post({ action: 'MAIL_SEND', kind: 'jobs' }, boss);
check(r.status === 400 && /No jobs/.test(r.body.error), 'no published job: there is no Job Drop to send');
const addJob = async (title, extra = {}) => { const j = await post({ action: 'JOB_SAVE', title, company: 'Law Co', rateMin: '7', hours: '20 hours a week', ...extra }, boss); await post({ action: 'JOB_SET', id: j.body.id, status: 'Published' }, boss); return j.body.id; };
await addJob('Intake VA', { applyUrl: 'https://lawco.example/apply' });
const draftOnly = (await post({ action: 'JOB_SAVE', title: 'Secret draft role', rateMin: '9' }, boss)).body.id;
const quiet = outbox.length;
for (const [who, name, status] of [[null, 'a visitor', 401], [ann, 'a trainee', 403]]) {
    r = await post({ action: 'MAIL_SEND', kind: 'jobs' }, who);
    check(r.status === status && outbox.length === quiet, `${name} cannot send an email to members (${status})`);
}
r = await post({ action: 'MAIL_TEST', kind: 'jobs', to: 'boss@example.com', subject: 'Look at this', intro: 'A big week.' }, boss);
w = outbox[outbox.length - 1];
check(r.body.success && w.To === 'boss@example.com' && w.Subject === '[Test] Look at this' && w.TextBody.includes('A big week.') && w.TextBody.includes('Intake VA, Law Co') && !w.TextBody.includes('Secret draft role') && one(`SELECT COUNT(*) AS n FROM community_sends`).n === 0,
    'a test copy goes to one address, lists the published jobs only, and is not counted as a send');
r = await post({ action: 'MAIL_TEST', kind: 'jobs', to: 'not-an-address' }, boss);
check(r.status === 400, 'a test needs a real address');
sql.exec(`UPDATE community_members SET first_name = 'Vee' WHERE email = 'va6000@example.com'`);
const before = outbox.length;
r = await post({ action: 'MAIL_SEND', kind: 'jobs', intro: 'A big week.' }, boss);
const drop = outbox.slice(before);
check(r.body.done === true && r.body.sent === 2 && drop.length === 2 && !drop.some((x) => x.To === 'va6001@example.com') && drop.every((x) => x.Tag === 'circle-jobs' && x.Headers.some((h) => h.Name === 'List-Unsubscribe')),
    'the Job Drop goes to every member but the one who unsubscribed, each with an unsubscribe link');
const toM0 = drop.find((x) => x.To === 'va6000@example.com'), m0 = one(`SELECT * FROM community_members WHERE email = 'va6000@example.com'`);
check(toM0.TextBody.includes('Hi Vee,') && toM0.TextBody.includes('?ref=' + m0.code) && toM0.TextBody.includes('How to apply: https://lawco.example/apply') && toM0.TextBody.includes('$7 an hour') && !/va6002|Secret draft/.test(toM0.TextBody),
    'each copy is that member\'s own (their name, their invite link) and lists the job with its rate and how to apply');
check(toM0.HtmlBody.includes('<a href="https://lawco.example/apply">') && !/<script|onerror/i.test(toM0.HtmlBody), 'the HTML copy links the apply address and carries no script');
let srow = one(`SELECT * FROM community_sends ORDER BY id DESC`);
check(srow.status === 'Sent' && srow.recipients === 2 && srow.created_by === 'boss' && !!srow.finished_at && !!one(`SELECT 1 AS x FROM activity_log WHERE action = 'COMMUNITY_MAIL_SEND'`), 'the send is recorded (who, how many, finished) and logged');
r = await post({ action: 'MAIL_SEND', kind: 'jobs' }, boss);
check(r.status === 400 && outbox.length === before + 2, 'pressing Send again sends nothing: no job is new since the last Job Drop');
await new Promise((res) => setTimeout(res, 1100));
await addJob('Calendar VA');
r = await post({ action: 'MAIL_SEND', kind: 'jobs' }, boss);
w = outbox[outbox.length - 1];
check(r.body.sent === 2 && w.TextBody.includes('Calendar VA') && !w.TextBody.includes('Intake VA') && /1 new role /.test(w.Subject), 'the next Job Drop lists only what was published since the last one');
// the Radar email: only what an admin wrote
await post({ action: 'REPORT', kind: 'Agency', subject: 'Shady Staffing Inc', platform: 'Facebook group of Maria', details: 'They asked Maria Santos for a training fee before any contract.', email: 'reporter@example.com' });
const rid3 = one(`SELECT id FROM community_reports ORDER BY id DESC`).id;
await post({ action: 'REPORT_SET', id: rid3, status: 'Published', publicTitle: 'Pay a training fee to start', publicSummary: 'An agency asked for a training fee before any contract.' }, boss);
r = await post({ action: 'MAIL_SEND', kind: 'radar' }, boss);
w = outbox[outbox.length - 1];
check(r.body.done && w.Tag === 'circle-radar' && w.TextBody.includes('Pay a training fee to start (Agency)') && !/Shady|Maria|reporter@|Facebook/.test(w.TextBody + w.HtmlBody), 'the Radar email carries the admin\'s title and summary only: nothing the reporter typed');
// a long list goes out in steps, an address the mail service refuses is skipped, a failure can be carried on
sql.exec(`DELETE FROM community_sends;`);
const ins = sql.prepare(`INSERT INTO community_members (code, email, first_name, status, confirmed_at) VALUES (?, ?, 'Bulk', 'Approved', '2026-01-01T00:00:00.000Z')`);
for (let i = 0; i < 1100; i++) ins.run('B' + String(i).padStart(7, '0'), `bulk${i}@example.com`);
await addJob('Bulk role');
refuse = (msg) => msg.To === 'bulk7@example.com';
const b0 = outbox.length;
r = await post({ action: 'MAIL_SEND', kind: 'jobs' }, boss);
check(r.body.done === false && r.body.sent === 499 && r.body.skipped === 1 && r.body.left === 602 && outbox.length === b0 + 499, 'a long list: the first request sends 500 (one refused address is skipped, the rest still go)');
refuse = 'down';
r = await post({ action: 'MAIL_SEND', kind: 'jobs' }, boss);
srow = one(`SELECT * FROM community_sends ORDER BY id DESC`);
check(r.status === 400 && srow.status === 'Sending' && srow.recipients === 499 && /Postmark/.test(srow.error) && outbox.length === b0 + 499, 'the mail service fails mid-way: the send stops where it was, nothing is lost or repeated');
refuse = null;
const [x1, x2] = await Promise.all([post({ action: 'MAIL_SEND', kind: 'jobs' }, boss), post({ action: 'MAIL_SEND', kind: 'jobs' }, boss)]);
check([x1.status, x2.status].sort().join() === '200,409' && outbox.length === b0 + 999, 'two presses at once: one sends the next 500, the other is told it is busy');
r = await post({ action: 'MAIL_SEND', kind: 'jobs' }, boss);
srow = one(`SELECT * FROM community_sends ORDER BY id DESC`);
const tos = outbox.slice(b0).map((x) => x.To);
check(r.body.done === true && srow.status === 'Sent' && srow.recipients === 1101 && srow.skipped === 1 && new Set(tos).size === tos.length && tos.length === 1101 && one(`SELECT COUNT(*) AS n FROM community_sends`).n === 1,
    'carried on to the end: every member got exactly one copy, in one recorded send');
r = await get('view=admin', boss);
check(r.body.mail.audience === 1102 && r.body.mail.unsubscribed === 1 && r.body.mail.sends.length === 1 && r.body.mail.kinds.jobs.items.length === 0, 'the desk shows who gets the emails, who unsubscribed, and what went out');
// what the review found
sql.exec(`DELETE FROM community_sends; DELETE FROM community_members; DELETE FROM community_jobs; DELETE FROM community_reports;`);
api._resetLimits();
// a "name" that is really a pitch is not repeated in our email, and nothing a person typed becomes a link
await joinConfirmed(7000, { firstName: 'Claim your prize at https://evil.example/x' });
w = outbox[outbox.length - 1];
check(w.To === 'va7000@example.com' && w.Subject === 'Welcome to The Circle' && w.TextBody.startsWith('Hi there,') && !/evil\.example/.test(w.TextBody + w.HtmlBody), 'a first name that is an address or a pitch is not repeated in the welcome (subject and greeting are ours)');
await joinConfirmed(7001); await joinConfirmed(7002);
await post(member(7003));   // joined, never confirmed: gets none of the emails below
await post({ action: 'REPORT', kind: 'Job post', details: 'A fake payroll page.' });
const rid4 = one(`SELECT id FROM community_reports ORDER BY id DESC`).id;
await post({ action: 'REPORT_SET', id: rid4, status: 'Published', publicTitle: 'Fake payroll page', publicSummary: 'The post sends applicants to http://paypa1-verify.example/login and www.paypa1.example to "set up payroll".' }, boss);
r = await post({ action: 'MAIL_SEND', kind: 'radar', intro: 'See https://typed.example/a for more.' }, boss);
w = outbox[outbox.length - 1];
check(r.body.done && w.TextBody.includes('hxxp[://]paypa1-verify[.]example/login') && w.TextBody.includes('www[.]paypa1[.]example') && !/href="[^"]*(paypa1|typed\.example)/.test(w.HtmlBody) && w.HtmlBody.includes('<a href="https://portal.example/red-flags.html">'),
    'an address quoted in a scam alert is never clickable in the email (hxxp://), nor is one in the admin\'s line; our own pages are');
// two presses at once on a new email: one send, one copy each
for (let i = 0; i < 3; i++) await addJob('Role ' + i);
let o0 = outbox.length;
const [y1, y2] = await Promise.all([post({ action: 'MAIL_SEND', kind: 'jobs' }, boss), post({ action: 'MAIL_SEND', kind: 'jobs' }, boss)]);
check([y1.status, y2.status].sort().join() === '200,409' && outbox.length === o0 + 3 && one(`SELECT COUNT(*) AS n FROM community_sends WHERE kind = 'jobs'`).n === 1, 'two presses at once on a new email start one send: every member gets one copy');
// more than an email holds: the oldest go first, the rest in the next one, none lost
sql.exec(`DELETE FROM community_jobs;`);
for (let i = 1; i <= 25; i++) sql.prepare(`INSERT INTO community_jobs (title, rate_min_cents, status, published_at) VALUES (?, 700, 'Published', ?)`).run('Job number ' + String(i).padStart(2, '0'), `2026-01-${String(i).padStart(2, '0')}T00:00:00.000Z`);
r = await get('view=admin', boss);
check(r.body.mail.kinds.jobs.items.length === 20 && r.body.mail.kinds.jobs.later === 5, 'the desk says when more is waiting than one email lists');
await post({ action: 'MAIL_SEND', kind: 'jobs' }, boss); w = outbox[outbox.length - 1];
const first20 = w.TextBody.includes('Job number 01') && w.TextBody.includes('Job number 20') && !w.TextBody.includes('Job number 21');
await post({ action: 'MAIL_SEND', kind: 'jobs' }, boss); w = outbox[outbox.length - 1];
check(first20 && w.TextBody.includes('Job number 21') && w.TextBody.includes('Job number 25') && !w.TextBody.includes('Job number 20') && /5 new roles/.test(w.Subject) && (await post({ action: 'MAIL_SEND', kind: 'jobs' }, boss)).status === 400,
    '25 jobs waiting: the oldest 20 go in one email, the other 5 in the next, then nothing is left');
// closed and published again: already emailed, so not sent a second time; a job closed over a send and published later still goes
const jid = one(`SELECT id FROM community_jobs WHERE title = 'Job number 03'`).id;
await post({ action: 'JOB_SET', id: jid, status: 'Closed' }, boss); await post({ action: 'JOB_SET', id: jid, status: 'Published' }, boss);
const late = (await post({ action: 'JOB_SAVE', title: 'Late bloomer', rateMin: '8' }, boss)).body.id;
await post({ action: 'JOB_SET', id: late, status: 'Published' }, boss); await post({ action: 'JOB_SET', id: late, status: 'Closed' }, boss);
await addJob('Filler'); await post({ action: 'MAIL_SEND', kind: 'jobs' }, boss);
await post({ action: 'JOB_SET', id: late, status: 'Published' }, boss);
r = await post({ action: 'MAIL_SEND', kind: 'jobs' }, boss); w = outbox[outbox.length - 1];
check(r.body.done && w.TextBody.includes('Late bloomer') && !w.TextBody.includes('Job number 03') && !w.TextBody.includes('Filler'), 'a job that already went out is not emailed again when re-published; one that was closed during a send goes in the next');
// the mail service refuses the very first step: closed as failed, and its jobs are still to send
await addJob('After the failure'); refuse = 'down';
r = await post({ action: 'MAIL_SEND', kind: 'jobs' }, boss);
srow = one(`SELECT * FROM community_sends ORDER BY id DESC`);
refuse = null;
const retried = await post({ action: 'MAIL_SEND', kind: 'jobs' }, boss);
check(r.status === 400 && srow.status === 'Failed' && retried.body.done && outbox[outbox.length - 1].TextBody.includes('After the failure'), 'a send that never started is closed as failed and its jobs go out with the next press');
// every address of a step refused as a recipient (bounced before): skipped, the send still finishes; a set-up refusal stops it
await addJob('For the bounced'); refuse = () => true; o0 = outbox.length;
globalThis.fetch = ((f) => async (url, init) => { if (refuse && refuse.setup) return new Response(JSON.stringify(JSON.parse(init.body).map(() => ({ ErrorCode: 1235, Message: 'The stream does not exist' })))); return f(url, init); })(globalThis.fetch);
r = await post({ action: 'MAIL_SEND', kind: 'jobs' }, boss);
check(r.status === 400 && /accepted none/.test(r.body.error) && one(`SELECT status FROM community_sends ORDER BY id DESC`).status === 'Failed' && one(`SELECT emailed_at FROM community_jobs WHERE title = 'For the bounced'`).emailed_at === null,
    'every address refused as bounced: not stuck and not called sent; the job is still to send');
refuse = (msg) => msg.To !== 'va7001@example.com';
r = await post({ action: 'MAIL_SEND', kind: 'jobs' }, boss);
check(r.body.done === true && r.body.sent === 1 && r.body.skipped === 2 && outbox[outbox.length - 1].TextBody.includes('For the bounced'), 'some addresses refused: they are skipped and the rest get it');
refuse = () => true;
globalThis.fetch = ((f) => async (url, init) => { if (refuse && refuse.invalid) return new Response(JSON.stringify(JSON.parse(init.body).map(() => ({ ErrorCode: 300, Message: "Invalid 'From' address" })))); return f(url, init); })(globalThis.fetch);
await addJob('For the bad sender'); refuse = { invalid: true };
r = await post({ action: 'MAIL_SEND', kind: 'jobs' }, boss);
check(r.status === 400 && /Invalid 'From'/.test(r.body.error) && one(`SELECT emailed_at FROM community_jobs WHERE title = 'For the bad sender'`).emailed_at === null, 'a mistyped sender (every message refused as invalid) is a set-up failure, not a finished send');
refuse = null; await post({ action: 'MAIL_SEND', kind: 'jobs' }, boss);
// a start that was cut short (the send row made, its jobs not marked yet) is put right by the next press
await addJob('Cut short');
sql.prepare(`INSERT INTO community_sends (kind, subject, items) VALUES ('jobs', 'Cut short', ?)`).run(JSON.stringify([{ id: one(`SELECT id FROM community_jobs WHERE title = 'Cut short'`).id, title: 'Cut short', rate: '$7 an hour' }]));
r = await post({ action: 'MAIL_SEND', kind: 'jobs' }, boss);
check(r.body.done && !!one(`SELECT emailed_at FROM community_jobs WHERE title = 'Cut short'`).emailed_at && (await post({ action: 'MAIL_SEND', kind: 'jobs' }, boss)).status === 400, 'a start that was cut short is carried on and its jobs are not sent a second time');
// names and quoted addresses
const hi = (n) => mailMod.hello({ first_name: n });
check(['Ma.Theresa', 'Ma. Cristina', 'Jr.Mark', 'José', 'Mary-Ann', "D'Angelo", 'J.R.'].every((n) => hi(n) === n) && ['evil.com', 'пример.рф', 'evil。com', 'URGENT call 0917 123 4567', 'Ann/Joy', 'a@b.co', 'x'.repeat(41), ''].every((n) => hi(n) === 'there'),
    'the greeting uses a first name only when it looks like one');
const dead = mailMod.defang('They use paypa1-support.com, bit.ly/abc, t.me/scamjobs, hr@scam.com, ftp://x.com and https://a.example/b. Do not pay. Ask e.g. the admins.');
check(dead === 'They use paypa1-support[.]com, bit[.]ly/abc, t[.]me/scamjobs, hr[at]scam[.]com, ftp[://]x[.]com and hxxp[://]a[.]example/b. Do not pay. Ask e.g. the admins.', 'addresses quoted in an alert (links, bare domains, emails) are broken so no mail app links them; sentences are left alone');
await addJob('For the wrong stream'); refuse = { setup: true };
r = await post({ action: 'MAIL_SEND', kind: 'jobs' }, boss);
check(r.status === 400 && /stream does not exist/.test(r.body.error) && one(`SELECT status FROM community_sends ORDER BY id DESC`).status === 'Failed' && one(`SELECT emailed_at FROM community_jobs WHERE title = 'For the wrong stream'`).emailed_at === null, 'a set-up refusal (a wrong stream) is reported as one, and nothing is marked as sent');
refuse = null;
const to7003 = outbox.filter((x) => x.To === 'va7003@example.com');
check(to7003.length === 1 && to7003[0].Tag === 'circle-confirm' && outbox.filter((x) => x.To === 'va7001@example.com' && x.Tag === 'circle-jobs').length > 3, 'through all of those sends, the member who never confirmed got the confirmation email and nothing else');
const pageJs = fs.readFileSync('community.js', 'utf8');
check(!/return;\s*\}\s*if \(mine\.length === 8\)/.test(pageJs) && pageJs.indexOf("wire('c-join', 'JOIN'") > pageJs.indexOf("action: 'CONFIRM'") && /three times in all/.test(pageJs), 'the join form still works under the confirm card (a link that fails sends people back to it), and the page says the confirmation goes out three times in all');
check(/q\.get\('confirm'\)/.test(pageJs) && /action: 'CONFIRM'/.test(pageJs) && /id="c-confirm"/.test(fs.readFileSync('join-circle.html', 'utf8')) && /j\.confirm \?/.test(pageJs) && /confirm this address/.test(fs.readFileSync('join-circle.html', 'utf8')), 'the join page says a confirmation link is coming, and greets the member who comes back from it');
globalThis.fetch = realFetch;
// an older table (made before the emails) gets its new columns
const old = new DatabaseSync(':memory:');
old.exec(`CREATE TABLE community_members (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT NOT NULL UNIQUE, email TEXT NOT NULL UNIQUE, first_name TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'Pending', pioneer INTEGER NOT NULL DEFAULT 0, insider INTEGER NOT NULL DEFAULT 0, referred_by TEXT, created_at TEXT DEFAULT (datetime('now')), updated_at TEXT);
INSERT INTO community_members (code, email, first_name) VALUES ('OLDCODE1', 'old@example.com', 'Old');
CREATE TABLE community_jobs (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, rate_min_cents INTEGER NOT NULL, status TEXT, published_at TEXT);
INSERT INTO community_jobs (title, rate_min_cents, status, published_at) VALUES ('Old job', 700, 'Published', '2026-01-01T00:00:00.000Z');`);
const oldStmt = (q) => { let a = []; const o = { bind: (...x) => { a = x; return o; }, run: async () => { const r2 = old.prepare(q).run(...a); return { meta: { changes: r2.changes } }; }, first: async () => old.prepare(q).get(...a) || null, all: async () => ({ results: old.prepare(q).all(...a) }) }; return o; };
c._resetReady(); await c.ensureCommunityTables({ prepare: oldStmt }); c._resetReady(); await c.ensureCommunityTables({ prepare: oldStmt });
const oldRow = old.prepare(`SELECT emails_off, welcome_sent_at, confirmed_at, confirm_sends FROM community_members`).get();
old.prepare(`INSERT INTO community_members (code, email, first_name) VALUES ('NEWCODE1', 'new@example.com', 'New')`).run();
c._resetReady(); await c.ensureCommunityTables({ prepare: oldStmt });
check(!!oldRow.confirmed_at && oldRow.confirm_sends === 0 && old.prepare(`SELECT confirmed_at FROM community_members WHERE code = 'NEWCODE1'`).get().confirmed_at === null, 'members from before the confirm step count as confirmed (once, when the column is added); someone who joins afterwards does not');
check(oldRow.emails_off === 0 && oldRow.welcome_sent_at === null && old.prepare(`SELECT emailed_at FROM community_jobs`).get().emailed_at === null && old.prepare(`SELECT COUNT(*) AS n FROM community_reports WHERE emailed_at IS NULL`).get().n === 0, 'a members table from before the emails gets its new columns, once, with its rows kept');
// a welcome without a confirmation (an old copy of the site answered a join while the new one went live) counts as confirmed too
old.prepare(`INSERT INTO community_members (code, email, first_name, welcome_sent_at) VALUES ('OLDFLOW1', 'oldflow@example.com', 'Flow', '2026-02-02T00:00:00.000Z')`).run();
c._resetReady(); await c.ensureCommunityTables({ prepare: oldStmt });
check(old.prepare(`SELECT confirmed_at FROM community_members WHERE code = 'OLDFLOW1'`).get().confirmed_at === '2026-02-02T00:00:00.000Z' && old.prepare(`SELECT confirmed_at FROM community_members WHERE code = 'NEWCODE1'`).get().confirmed_at === null, 'a member welcomed under the earlier rules counts as confirmed; one who was never written to does not');
// the step that marks earlier members as confirmed fails once: the next start does it
const old2 = new DatabaseSync(':memory:');
old2.exec(`CREATE TABLE community_members (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT NOT NULL UNIQUE, email TEXT NOT NULL UNIQUE, first_name TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'Pending', pioneer INTEGER NOT NULL DEFAULT 0, insider INTEGER NOT NULL DEFAULT 0, referred_by TEXT, created_at TEXT DEFAULT (datetime('now')), updated_at TEXT);
INSERT INTO community_members (code, email, first_name) VALUES ('OLDCODE2', 'old2@example.com', 'Old');`);
let failOnce = true;
const old2Stmt = (q) => { let a = []; const o = { bind: (...x) => { a = x; return o; }, run: async () => { if (failOnce && /^UPDATE community_members SET confirmed_at/.test(q)) { failOnce = false; throw new Error('D1 is busy'); } const r2 = old2.prepare(q).run(...a); return { meta: { changes: r2.changes } }; }, first: async () => old2.prepare(q).get(...a) || null, all: async () => ({ results: old2.prepare(q).all(...a) }) }; return o; };
c._resetReady(); const firstTry = await c.ensureCommunityTables({ prepare: old2Stmt }).then(() => 'ok', () => 'failed');
c._resetReady(); await c.ensureCommunityTables({ prepare: old2Stmt });
check(firstTry === 'failed' && !!old2.prepare(`SELECT confirmed_at FROM community_members WHERE code = 'OLDCODE2'`).get().confirmed_at, 'if marking the earlier members as confirmed fails, it is done at the next start (they are not left unconfirmed)');
c._resetReady();

// ---------- the pieces ----------
check(c.cents('$8.50') === 850 && c.cents('abc') === null && c.cents(-1) === null && c.rateLabel(500, null) === '$5 an hour' && c.rateLabel(650, 900) === '$6.50 to $9 an hour', 'rates: dollars to cents and back');
check(c.cleanUrl('example.com/x') === 'https://example.com/x' && c.cleanUrl('javascript:alert(1)') === '' && c.cleanUrl('https://user:pw@example.com') === '' && c.cleanUrl('http://localhost') === '', 'links: web addresses only');

// ---------- the pages ----------
const has = (f, s) => fs.readFileSync(f, 'utf8').includes(s);
for (const p of ['community', 'join-circle', 'jobs', 'red-flags', 'hire', 'law-firms']) {
    const html = fs.readFileSync(p + '.html', 'utf8');
    check(html.includes('/community.css') && html.includes('/community.js') && html.includes('/theme.css') && html.includes('class="back-link"') && !/\son[a-z]+="/.test(html), `/${p}.html loads the shared look and script, has a Back link and no inline handlers`);
    check(has('functions/_growth-seo.js', `'/${p}.html'`), `/${p}.html is in the sitemap`);
}
for (const [f, id] of [['join-circle.html', 'c-join'], ['red-flags.html', 'c-report'], ['hire.html', 'c-brief'], ['law-firms.html', 'c-firm']]) check(has(f, `id="${id}"`) && has(f, 'name="website"'), `${f} has its form and the trap field`);
check(has('join-circle.html', 'name="consent"') && has('hire.html', 'name="consent"'), 'the join form and the role brief ask for consent');
check(!/innerHTML\s*=[^;]*\+\s*(j|m|a)\.[a-zA-Z]+\s*[+;]/.test(fs.readFileSync('community.js', 'utf8').replace(/esc\([^)]*\)/g, 'E')), 'community.js writes server values through esc()');
check(/\|community-admin(\|[a-z-]+)*\)\(\\\.html\)\?/.test(mw), '/community-admin.html is an admin page in the middleware');
check(has('functions/_growth-seo.js', "'/community-admin'") && has('community-admin.html', "PortalNav.adminHtml('community'") && !has('portal-nav.js', "/community-admin.html") && !has('system.html', '/community-admin.html') && !has('mc-directory.js', '/community-admin.html'),
    'the desk is kept from crawlers and linked from the admin bar only');

console.log(failed ? `\n${failed} check(s) failed.` : '\nAll community checks passed.');
process.exit(failed ? 1 : 0);
