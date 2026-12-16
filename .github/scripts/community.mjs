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
const member = (n, extra = {}) => ({ action: 'JOIN', firstName: 'VA ' + n, email: `va${n}@example.com`, niche: 'Legal support', island: 'Visayas', experience: 'Under 1 year', consent: true, ...extra });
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

// ---------- the pieces ----------
check(c.cents('$8.50') === 850 && c.cents('abc') === null && c.cents(-1) === null && c.rateLabel(500, null) === '$5 an hour' && c.rateLabel(650, 900) === '$6.50 to $9 an hour', 'rates: dollars to cents and back');
check(c.cleanUrl('example.com/x') === 'https://example.com/x' && c.cleanUrl('javascript:alert(1)') === '' && c.cleanUrl('https://user:pw@example.com') === '' && c.cleanUrl('http://localhost') === '', 'links: web addresses only');

// ---------- the pages ----------
const has = (f, s) => fs.readFileSync(f, 'utf8').includes(s);
for (const p of ['community', 'join-circle', 'jobs', 'red-flags', 'hire']) {
    const html = fs.readFileSync(p + '.html', 'utf8');
    check(html.includes('/community.css') && html.includes('/community.js') && html.includes('/theme.css') && html.includes('class="back-link"') && !/\son[a-z]+="/.test(html), `/${p}.html loads the shared look and script, has a Back link and no inline handlers`);
    check(has('functions/_growth-seo.js', `'/${p}.html'`), `/${p}.html is in the sitemap`);
}
for (const [f, id] of [['join-circle.html', 'c-join'], ['red-flags.html', 'c-report'], ['hire.html', 'c-brief']]) check(has(f, `id="${id}"`) && has(f, 'name="website"'), `${f} has its form and the trap field`);
check(has('join-circle.html', 'name="consent"') && has('hire.html', 'name="consent"'), 'the join form and the role brief ask for consent');
check(!/innerHTML\s*=[^;]*\+\s*(j|m|a)\.[a-zA-Z]+\s*[+;]/.test(fs.readFileSync('community.js', 'utf8').replace(/esc\([^)]*\)/g, 'E')), 'community.js writes server values through esc()');
check(/\|community-admin\)\(\\\.html\)\?/.test(mw), '/community-admin.html is an admin page in the middleware');
check(has('functions/_growth-seo.js', "'/community-admin'") && has('community-admin.html', "PortalNav.adminHtml('community'") && has('portal-nav.js', "/community-admin.html") && has('system.html', '/community-admin.html') && has('mc-directory.js', '/community-admin.html'),
    'the desk is kept from crawlers and linked from the admin bar, System Management and the Directory');

console.log(failed ? `\n${failed} check(s) failed.` : '\nAll community checks passed.');
process.exit(failed ? 1 : 0);
