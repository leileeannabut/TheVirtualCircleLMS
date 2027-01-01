// 👀 Page visitors and leads (functions/_visitors.js, api/visits.js, api/lead.js, api/growth-leads.js, visit.js, /visitors.html).
// Checks: one browser counts once a page a day however often it reloads; bots, administrators, unknown addresses and other sites
// are not counted; nothing personal is stored; only the Master Account reads the numbers; a VA lead and a client lead are kept
// with their page, a client gets no VA emails and the owner hears at once; the daily summary is right and goes out once.
// Run: node --no-warnings .github/scripts/visitors.mjs   (from the repository root)
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'visitors-'));
fs.cpSync('functions', path.join(tmp, 'functions'), { recursive: true });
fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
const load = (p) => import(pathToFileURL(path.join(tmp, 'functions', p)).href);
const u = await load('_utils.js'), v = await load('_visitors.js'), g = await load('_growth.js'), jobs = await load('_growth-jobs.js');
const visits = await load('api/visits.js'), lead = await load('api/lead.js'), leads = await load('api/growth-leads.js'), funnel = await load('api/funnel.js');

const sql = new DatabaseSync(':memory:');
sql.exec(`CREATE TABLE users (id TEXT, username TEXT, email TEXT, status TEXT, user_type TEXT);
CREATE TABLE heartbeats (username TEXT PRIMARY KEY, full_name TEXT, batch_id TEXT, user_type TEXT, current_case TEXT, last_seen TEXT);
CREATE TABLE activity_log (id INTEGER PRIMARY KEY AUTOINCREMENT, actor_username TEXT, actor_batch TEXT, action TEXT, details TEXT, created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE site_state (id INTEGER PRIMARY KEY, locked INTEGER, locked_by_batch TEXT, paused INTEGER);
CREATE TABLE growth_leads (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL UNIQUE, first_name TEXT, source TEXT NOT NULL DEFAULT 'site', src TEXT, ref TEXT,
  status TEXT NOT NULL DEFAULT 'active', consent_at TEXT NOT NULL, consent_text TEXT, seq_step INTEGER NOT NULL DEFAULT 0, next_send_at TEXT, last_sent_at TEXT, created_at TEXT DEFAULT (datetime('now')), updated_at TEXT);
INSERT INTO growth_leads (email, first_name, source, consent_at, created_at) VALUES ('old@x.example', 'Old', 'fb-ads', 'then', '2026-01-01 00:00:00');
INSERT INTO users VALUES ('1','ann','ann@x.example','Approved','Trainee'), ('2','boss','boss@x.example','Approved','Admin');`);   // (the leads table as it was live, before kind / page / note)
const stmt = (q) => { let a = []; const o = { bind: (...x) => { a = x.map((y) => y === undefined ? null : typeof y === 'boolean' ? Number(y) : y); return o; },
    run: async () => { const r = sql.prepare(q).run(...a); return { meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } }; },
    first: async () => sql.prepare(q).get(...a) || null, all: async () => ({ results: sql.prepare(q).all(...a) }) }; return o; };
const env = { DB: { prepare: stmt }, TRAINING_DB: { prepare: stmt, batch: async (l) => { const out = []; for (const q of l) out.push(await q.run()); return out; } }, SESSION_SECRET: 'test-secret' };
const mailed = [];
globalThis.fetch = async (url, init) => { mailed.push(JSON.parse(init.body)); return new Response('{"ErrorCode":0,"MessageID":"m"}', { status: 200 }); };

let failed = 0;
const check = (ok, what) => { console.log((ok ? 'PASS ' : 'FAIL ') + what); if (!ok) failed++; };
const O = 'https://portal.example', waits = [];
const master = { username: u.MASTER_USERNAME, userType: 'Admin', batchId: 'B1' }, ann = { username: 'ann', userType: 'Trainee', batchId: 'B1' }, boss = { username: 'boss', userType: 'Admin', batchId: 'B1' };
for (const s of [master, ann, boss]) await u.upsertSessionHeartbeat(env.DB, { username: s.username, fullName: s.username, batchId: 'B1', userType: s.userType });
let ip = 0;
async function call(api, who, method, url, body, headers = {}) {
    const h = { Origin: O, 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0 Chrome/140', 'CF-IPCountry': 'US', 'CF-Connecting-IP': '10.0.0.' + (++ip % 250), ...headers };
    if (who) h.Cookie = 'tvc_session=' + await u.createSessionToken({ ...who, fullName: who.username }, env.SESSION_SECRET);
    const res = await api[method === 'GET' ? 'onRequestGet' : 'onRequestPost']({ request: new Request(O + url, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) }), env, waitUntil: (p) => waits.push(p) });
    const t = await res.text(); let d = {}; try { d = JSON.parse(t); } catch (e) { d = { text: t }; }
    return { status: res.status, body: d };
}
const sid = (n) => 'browser-' + String(n).padStart(8, '0'), visit = (n, p, h, who) => call(visits, who, 'POST', '/api/visits', { path: p, sid: sid(n), src: 'facebook.com' }, h);
const rows = () => sql.prepare(`SELECT * FROM page_visits`).all();

// ---- counting
check(v.cleanPath('/index.html') === '/' && v.cleanPath('/employers.html') === '/employers' && v.cleanPath('/start/') === '/start' && v.cleanPath('/decks/deck.html?d=x') === '/decks' && v.cleanPath('/go/fb-ads') === '/go/fb-ads', 'a page has one name, with or without .html, a slash or a query');
check(['/core.html', '/visitors.html', '/nonsense', '/go/../core', 'javascript:x', '', null].every((p) => v.cleanPath(p) === ''), 'admin pages and made-up addresses have none');
await visit(1, '/'); await visit(1, '/index.html'); await visit(1, '/employers.html'); await visit(2, '/');
check(rows().length === 3 && rows().find((r) => r.sid === sid(1) && r.path === '/').views === 2, 'a browser counts once on a page, with its reloads as views');
await visit(3, '/', { 'User-Agent': 'Googlebot/2.1' }); await visit(4, '/', {}, boss); await visit(5, '/core.html');
check(rows().length === 3, 'a bot, an administrator and an admin page are not counted');
check((await visit(6, '/', { Origin: 'https://evil.example' })).status === 403 && (await call(visits, null, 'POST', '/api/visits', { path: '/', sid: 'x' })).status === 400, 'another site and a bad id are refused');
await visit(7, '/start', {}, ann);
check(rows().length === 4 && !JSON.stringify(rows()).match(/ann|10\.0\.0/) && Object.keys(rows()[0]).join() === 'day,path,sid,views,src,country', 'no username or IP address is kept with a visit');
check((await call(visits, null, 'GET', '/api/visits')).status === 401 && (await call(visits, boss, 'GET', '/api/visits')).status === 403 && (await call(visits, ann, 'GET', '/api/visits')).status === 403, 'only the Master Account reads the numbers');

// ---- leads
const va = { kind: 'va', page: '/index.html', firstName: 'Vi', email: 'vi@x.example', consent: true, src: 'facebook.com' };
check((await call(lead, null, 'POST', '/api/lead', { ...va, consent: false })).status === 400, 'no consent, no lead');
check((await call(lead, null, 'POST', '/api/lead', va)).body.success, 'a VA lead is taken from a page');
const one = (e) => sql.prepare(`SELECT * FROM growth_leads WHERE email = ?`).get(e);
check(one('vi@x.example').kind === 'va' && one('vi@x.example').page === '/' && one('vi@x.example').next_send_at && one('old@x.example').kind === 'va', 'with its page, in the email sequence; the leads from before are kept');
check((await call(lead, null, 'POST', '/api/lead', { kind: 'client', page: '/employers', firstName: 'Cleo', email: 'cleo@firm.example', note: 'Intake, 20 hours a week', consent: true })).body.success && one('cleo@firm.example').note.startsWith('Intake') && one('cleo@firm.example').next_send_at === null, 'a client lead keeps its note and gets no VA emails');
await call(lead, null, 'POST', '/api/lead', { kind: 'client', page: '/hire', firstName: 'Vi', email: 'vi@x.example', consent: true });
check(one('vi@x.example').kind === 'client' && one('vi@x.example').next_send_at === null && sql.prepare(`SELECT COUNT(*) AS n FROM growth_leads`).get().n === 3, 'a VA lead who then asks to hire becomes a client, still one row, VA emails stopped');
env.POSTMARK_SERVER_TOKEN = 't'; env.EMAIL_FROM = 'a@b.example';
await call(lead, null, 'POST', '/api/lead', { kind: 'client', page: '/hire', firstName: 'Dee', email: 'dee@firm.example', note: 'Case manager', consent: true }); await Promise.all(waits);
check(mailed.length === 1 && /New client lead: Dee/.test(mailed[0].Subject) && /dee@firm\.example[\s\S]*Case manager/.test(mailed[0].TextBody), 'the owner is emailed a client\'s request at once');
let r = await call(leads, master, 'GET', '/api/growth-leads?kind=client');
check(r.body.leads.length === 3 && r.body.leads.every((l) => l.kind === 'client'), 'the list filters by kind');
await call(leads, master, 'POST', '/api/growth-leads', { action: 'CONTACTED', id: one('dee@firm.example').id, on: true });
check(!!one('dee@firm.example').contacted_at, 'a lead can be marked contacted');
await call(leads, master, 'POST', '/api/growth-leads', { action: 'CONTACTED', id: one('dee@firm.example').id, on: false });
check(!one('dee@firm.example').contacted_at && (await call(leads, boss, 'POST', '/api/growth-leads', { action: 'CONTACTED', id: 1, on: true })).status === 403, 'and not contacted again; only by the Master Account');

// ---- the numbers
await funnel.ensureFunnelTables(env.TRAINING_DB);
sql.prepare(`INSERT INTO funnel_events (sid, step, src, day) VALUES (?, 'registered', 'x', '2026-01-01')`).run(sid(2));
r = await call(visits, master, 'GET', '/api/visits?days=7');
const p = r.body.period, home = p.pages.find((x) => x.path === '/'), hire = p.pages.find((x) => x.path === '/hire');
check(p.visitors === 3 && p.views === 5 && r.body.today.visitors === 3 && r.body.previous.visitors === 0 && p.daily.length === 7 && p.daily[6].visitors === 3, 'the total counts a browser once over all pages; each day of the period is there');
check(home.visitors === 2 && home.views === 3 && home.registered === 1 && hire.leads === 2 && hire.visitors === 0 && hire.leadRate === null, 'each page has its visitors, views, sign-ups and leads');
check(p.leads === 3 && p.clientLeads === 3 && p.sources[0].src === 'facebook.com' && p.countries[0].country === 'US', 'leads by kind, sources and countries');

// ---- the daily summary
const y = v.dayBefore(v.manilaDay(), 1);
mailed.length = 0;
let d = await v.runVisitorDigest(env, O);
check(d.status === 'ok' && !mailed.length && /No visitors/.test(d.note), 'nothing yesterday: no email');
sql.prepare(`UPDATE page_visits SET day = ?`).run(y);
sql.prepare(`UPDATE growth_leads SET created_at = ? WHERE email = 'dee@firm.example'`).run(y + ' 03:00:00');
sql.prepare(`INSERT INTO page_visits (day, path, sid) VALUES ('2020-01-01', '/', 'long-ago-browser')`).run();
const ran = await jobs.runScheduled(env);
check(ran.some((x) => x.job === 'visitor_digest' && x.status === 'ok'), 'the scheduled run sends it');
const m = mailed.find((x) => x.Tag === 'visitor-digest');
check(m && m.Subject === `3 visitors, 1 new lead on ${y}` && /Main page: 2 visitors/.test(m.TextBody) && /Client: Dee, dee@firm\.example/.test(m.TextBody), 'with yesterday\'s visitors, top pages and the new lead');
check(!(await jobs.runScheduled(env)).some((x) => x.job === 'visitor_digest'), 'once a day');
check(!rows().some((x) => x.day === '2020-01-01'), 'visits older than 400 days are cleared');

// ---- the pages
const read = (f) => fs.readFileSync(f, 'utf8');
const ADMIN = ['admin-login', 'attendance', 'chat-inbox', 'community-admin', 'core', 'facilitated', 'feedback-admin', 'growth', 'handover', 'live', 'progress', 'referrals', 'system', 'visitors'];
const OTHER = ['offline', 'orientation'];   // (shown without a connection; sends straight on to the Blueprint)
const every = [...fs.readdirSync('.'), ...fs.readdirSync('decks').map((f) => 'decks/' + f), ...fs.readdirSync('simulators').map((f) => 'simulators/' + f)].filter((f) => f.endsWith('.html')).map((f) => f.slice(0, -5));
for (const f of every.filter((f) => !ADMIN.includes(f) && !OTHER.includes(f))) {   // (a new page without the counter fails here)
    const h = read(f + '.html'), n = h.split('src="/visit.js"').length - 1, quiet = /visit\.js" defer data-quiet/.test(h), fun = h.indexOf('src="/funnel.js"');
    if (n !== 1 || !v.cleanPath('/' + f) || (quiet ? false : !(fun > 0 && fun < h.indexOf('src="/visit.js"') && h.split('/funnel.js"').length === 2))) check(false, f + '.html is counted: visit.js once (after funnel.js, or quiet), and a name in PAGES');
}
check(['visitors.html', 'core.html', 'growth.html'].every((f) => !read(f).includes('visit.js"')), `every page counts its visitors (${every.length - ADMIN.length - OTHER.length} pages); the admin pages do not`);
check(/\|visitors\|/.test(read('functions/_middleware.js')) && read('functions/_growth-seo.js').includes("'/visitors'"), 'the dashboard is an admin page, kept out of search');
// ---- 🧭 journeys: where each visit stopped (functions/_journeys.js, api/journey.js)
const journey = await load('api/journey.js'), J = await load('_journeys.js');
const id = (n) => 'page-view-' + String(n).padStart(6, '0'), go = (n, pv, path, acts = [], more = {}, h, who) => call(journey, who || null, 'POST', '/api/journey', { pv: id(pv), visit: 'visit-' + sid(n), sid: 'j' + sid(n), path, src: 'facebook.com', phone: true, secs: 20, depth: 50, sections: 1, acts, ...more }, h);
const pv = () => sql.prepare(`SELECT COUNT(*) AS n FROM visitor_pages`).get().n;
await go(1, 1, '/', [[0, 2, 'section', 'Every niche'], [1, 5, 'press', 'Free Suites']]); await go(1, 2, '/trainee-login');                                        // sent to sign in, no account
await go(2, 3, '/registration', [[0, 3, 'field', 'Email'], [1, 9, 'field', 'Password']]);                                                                        // quit at the password
await go(3, 4, '/registration', [[0, 3, 'field', 'Username'], [1, 9, 'send', 'Create'], [2, 10, 'error', 'That username is already taken.']]);                    // refused
await go(4, 5, '/registration', [[0, 3, 'field', 'Email'], [1, 9, 'send', 'Create']]); sql.prepare(`INSERT INTO funnel_events (sid, step, src, day) VALUES (?, 'registered', 'x', date('now'))`).run('j' + sid(4));
await go(4, 6, '/programs', [], {}, {}, ann); await go(4, 7, '/decks/deck', [[0, 0, 'lesson', 'Lesson 1'], [1, 4, 'press', 'Next slide']], {}, {}, ann);                     // the whole way
await go(5, 8, '/', [], { secs: 3 }); await go(6, 9, '/programs', [], {}, {}, ann);                                                                              // gone in 3 seconds; a member from before
const n0 = pv(); await go(7, 20, '/', [], {}, { 'User-Agent': 'Googlebot/2.1' }); await go(7, 21, '/', [], {}, {}, boss); await go(7, 22, '/core.html');
check(n0 === 9 && pv() === 9, 'journeys: a bot, an administrator and an admin page are not kept');
check((await go(7, 23, '/', [], {}, { Origin: 'https://evil.example' })).status === 403 && (await go(7, 'x'.repeat(99), '/')).status === 400, 'journeys: another site and a bad id are refused');
await go(1, 1, '/', [[1, 5, 'press', 'Free Suites'], [2, 30, 'press', 'Mail me: someone@x.example or +63 917 123 4567']], { secs: 41, depth: 90 });
let row = sql.prepare(`SELECT * FROM visitor_pages WHERE pv = ?`).get(id(1));
check(pv() === 9 && row.secs === 41 && row.depth === 90 && sql.prepare(`SELECT COUNT(*) AS n FROM visitor_acts WHERE pv = ?`).get(id(1)).n === 3, 'journeys: a page sent again is updated, and nothing counts twice');
check(!/someone|917/.test(JSON.stringify(sql.prepare(`SELECT * FROM visitor_acts`).all())), 'journeys: an email address or a phone number is never kept');
await go(99, 1, '/', [], { secs: 7000 }); check(sql.prepare(`SELECT secs FROM visitor_pages WHERE pv = ?`).get(id(1)).secs === 41, 'journeys: another browser cannot write over a page');
check(!sql.prepare(`SELECT 1 FROM visitor_acts WHERE pv = ? AND kind = 'press'`).get(id(7)) && !/"ann"/.test(JSON.stringify(sql.prepare(`SELECT * FROM visitor_pages`).all())), 'journeys: once signed in, only the lesson opened is kept, never who it was or what they press');
check((await call(journey, null, 'GET', '/api/journey')).status === 401 && (await call(journey, boss, 'GET', '/api/journey')).status === 403, 'journeys: only the Master Account reads them');
let rep = (await call(journey, master, 'GET', '/api/journey?days=7')).body.report; const at = Object.fromEntries(rep.steps.map((s) => [s.step, s.count]));
check(JSON.stringify(at) === '{"visit":5,"opened":3,"began":3,"sent":2,"joined":1,"hub":1,"lesson":1}' && rep.members === 1, 'journeys: each step counts people once; someone who had an account before is left out ' + JSON.stringify(at));
check(rep.loginOnly === 1 && rep.bounced === 1 && rep.fields.length === 1 && rep.fields[0].what === 'Password' && rep.errors[0].what === 'That username is already taken.' && rep.errors[0].later === 0, 'journeys: the sign-in detour, the last box reached and the message that refused them');
check(rep.findings.some((f) => /sign-in page/.test(f.title)) && rep.findings.some((f) => /Password/.test(f.why)) && rep.findings.some((f) => /already taken/.test(f.why)), 'journeys: and it says so in words');
let list = (await call(journey, master, 'GET', '/api/journey?view=visits&filter=form')).body.visits;
check(list.length === 2 && !('sid' in list[0]) && (await call(journey, master, 'GET', '/api/journey?view=visits&filter=joined')).body.visits.length === 1 && (await call(journey, master, 'GET', '/api/journey?view=visits')).body.visits.length === 6, 'journeys: the visits, by where they stopped, without the browser\'s id');
const walk = (await call(journey, master, 'GET', '/api/journey?view=visit&id=visit-' + sid(4))).body.pages;
check(walk.map((x) => x.path).join() === '/registration,/programs,/decks' && walk[0].acts.map((x) => x.kind).join() === 'field,send', 'journeys: one visit, page by page, in order');
sql.prepare(`UPDATE visitor_pages SET day = '2026-01-01' WHERE pv = ?`).run(id(1)); await J.dropOldJourneys(env.TRAINING_DB);
check(pv() === 8 && !sql.prepare(`SELECT 1 FROM visitor_acts WHERE pv = ?`).get(id(1)), 'journeys: old ones are deleted');
check(J.findings({ steps: rep.steps.map((s) => ({ ...s, count: Math.min(s.count, 2) })), ends: [], fields: [], errors: [], devices: [] }).length === 0, 'journeys: two visitors are never called a pattern');

console.log(failed ? `\n${failed} check(s) FAILED` : '\nAll visitor and lead checks passed.');
process.exit(failed ? 1 : 0);
