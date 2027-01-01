// 📈 The Growth suite (growth.html, functions/api/growth*.js, /go/<slug>, /api/lead, /api/unsubscribe, robots.txt, sitemap.xml,
// llms.txt, /about, the Auto Marketer's tick). Checks: every admin endpoint is the Master Account's only; settings are cleaned
// (canonical URL https root only, verification codes stripped to the token); a funnel saves, publishes and renders on the server
// with everything escaped, its step and source tagged, and a draft is a 404; /api/lead refuses another site, an oversized body,
// no consent, a bad email and keeps nothing for the trap field, and the leads table has no IP column; the unsubscribe link is
// signed; robots / sitemap / llms list the public pages only; the nurture email goes out through Postmark (mocked) with the
// unsubscribe header, keeps to the daily cap, skips when email isn't set up and stops for someone who registered; a promo window
// switches the launch promo on; the tick runs once at a time; the outside-cron endpoint needs its key; no old brand names.
// Run: node --no-warnings .github/scripts/growth.mjs   (from the repository root)
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

// the functions folder, copied as ES modules (their relative imports keep working)
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'growth-'));
fs.cpSync('functions', path.join(tmp, 'functions'), { recursive: true });
fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
const load = (p) => import(pathToFileURL(path.join(tmp, 'functions', p)).href);
const u = await load('_utils.js');
const g = await load('_growth.js');
const jobs = await load('_growth-jobs.js');
const tick = await load('_growth-tick.js');
const apiGrowth = await load('api/growth.js');
const apiFunnels = await load('api/growth-funnels.js');
const apiLeads = await load('api/growth-leads.js');
const apiContent = await load('api/growth-content.js');
const apiLead = await load('api/lead.js');
const apiUnsub = await load('api/unsubscribe.js');
const apiTick = await load('api/growth/tick.js');
const goPage = await load('go/[slug].js');
const robots = await load('robots.txt.js');
const sitemap = await load('sitemap.xml.js');
const llms = await load('llms.txt.js');
const llmsFull = await load('llms-full.txt.js');
const about = await load('about.js');
const suitesIndex = await load('suites/index.js'), suiteOne = await load('suites/[slug].js'), feed = await load('feed.xml.js');

const sql = new DatabaseSync(':memory:');
sql.exec(`CREATE TABLE users (id TEXT, username TEXT, email TEXT, status TEXT, user_type TEXT);
CREATE TABLE heartbeats (username TEXT PRIMARY KEY, full_name TEXT, batch_id TEXT, user_type TEXT, current_case TEXT, last_seen TEXT);
CREATE TABLE activity_log (id INTEGER PRIMARY KEY AUTOINCREMENT, actor_username TEXT, actor_batch TEXT, action TEXT, details TEXT, created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE site_state (id INTEGER PRIMARY KEY, locked INTEGER, locked_by_batch TEXT, paused INTEGER);
CREATE TABLE topics (key TEXT PRIMARY KEY, name TEXT, sort_order INTEGER, payment_url TEXT);
CREATE TABLE prices (item TEXT PRIMARY KEY, php INTEGER, usd INTEGER, php_was INTEGER, usd_was INTEGER, updated_by TEXT, updated_at TEXT);
CREATE TABLE payments (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT NOT NULL, item TEXT NOT NULL, item_label TEXT, currency TEXT NOT NULL, amount INTEGER NOT NULL, method TEXT, reference TEXT, payer_name TEXT, status TEXT NOT NULL DEFAULT 'Submitted', note TEXT, submitted_at TEXT DEFAULT (datetime('now')), decided_at TEXT, decided_by TEXT, promo TEXT);
INSERT INTO topics VALUES ('VA FOUNDATIONS','VA Foundational Suite',0,NULL), ('CM TRAINING','Case Management Suite',4,NULL), ('FLASH CARDS','Flash Cards',0,NULL);
INSERT INTO prices (item, php, php_was) VALUES ('topic:CM TRAINING', 29900, 49900), ('suite', 299900, 499900);
INSERT INTO users VALUES ('1','ann','ann@example.com','Approved','Trainee'), ('2','boss','boss@example.com','Approved','Admin');`);
const stmt = (q) => { let a = []; const o = { bind: (...x) => { a = x.map((v) => v === undefined ? null : typeof v === 'boolean' ? Number(v) : v); return o; }, run: async () => { const r = sql.prepare(q).run(...a); return { meta: { changes: r.changes, last_row_id: Number(r.lastInsertRowid) } }; }, first: async (col) => { const r = sql.prepare(q).get(...a) || null; return col && r ? r[col] : r; }, all: async () => ({ results: sql.prepare(q).all(...a) }) }; return o; };
const env = { DB: { prepare: stmt }, TRAINING_DB: { prepare: stmt }, SESSION_SECRET: 'test-secret' };

let failed = 0;
const check = (ok, what) => { console.log((ok ? 'PASS ' : 'FAIL ') + what); if (!ok) failed++; };
const master = { username: u.MASTER_USERNAME, userType: 'Admin', batchId: 'B1' }, ann = { username: 'ann', userType: 'Trainee', batchId: 'B1' }, boss = { username: 'boss', userType: 'Admin', batchId: 'B1' };
for (const s of [master, ann, boss]) await u.upsertSessionHeartbeat(env.DB, { username: s.username, fullName: s.username, batchId: 'B1', userType: s.userType });
const ORIGIN = 'https://portal.example';
const req = async (who, method, url, body, headers = {}) => {
    const h = { Origin: ORIGIN, 'Content-Type': 'application/json', ...headers };
    if (who) h.Cookie = 'tvc_session=' + await u.createSessionToken({ ...who, fullName: who.username }, env.SESSION_SECRET);
    return new Request(ORIGIN + url, { method, headers: h, body: body == null ? undefined : typeof body === 'string' ? body : JSON.stringify(body) });
};
const call = async (mod, who, method, url, body, headers, extra = {}) => {
    const request = await req(who, method, url, body, headers);
    const res = await (method === 'GET' ? mod.onRequestGet : mod.onRequestPost)({ request, env, ...extra });
    const t = await res.text();
    let j = null; try { j = JSON.parse(t); } catch (e) { /* html or text */ }
    return { status: res.status, body: j, text: t, headers: res.headers };
};

// ---------- the admin endpoints: the Master Account only ----------
for (const [name, mod, url] of [['/api/growth', apiGrowth, '/api/growth'], ['/api/growth-funnels', apiFunnels, '/api/growth-funnels'], ['/api/growth-leads', apiLeads, '/api/growth-leads'], ['/api/growth-content', apiContent, '/api/growth-content?view=posts']]) {
    const a = await call(mod, null, 'GET', url), b = await call(mod, ann, 'GET', url), c = await call(mod, boss, 'GET', url), d = await call(mod, boss, 'POST', url, { action: 'DELETE', id: 1 });
    check(a.status === 401 && b.status === 403 && c.status === 403 && d.status === 403, `${name}: signed out 401, a trainee and another admin 403 (GET and POST)`);
}
let r = await call(apiGrowth, master, 'GET', '/api/growth');
check(r.status === 200 && r.body.success && r.body.status.email === false && r.body.status.base === ORIGIN && r.body.status.tick.url === ORIGIN + '/api/growth/tick',
    'the Master Account sees the overview: email not set up, the site address from the request (no host written in the code)');
check(r.body.jobs.map((j) => j.job).join() === 'social,nurture,blog,promo,followup,learner_mail,outreach,visitor_digest' && r.body.jobs.every((j) => j.enabled), 'eight jobs (the fifth: the sign-up follow-through; the sixth: the learner emails; the seventh: law firm emails; the eighth: the daily visitor summary), each switched on by default');

// ---------- settings ----------
r = await call(apiGrowth, master, 'POST', '/api/growth', { action: 'SAVE_SETTINGS', settings: { canonical_url: 'http://insecure.example' } });
check(r.status === 400, 'a canonical URL that is not https is refused');
r = await call(apiGrowth, master, 'POST', '/api/growth', { action: 'SAVE_SETTINGS', settings: { canonical_url: 'https://www.example.com/path' } });
check(r.status === 400, 'a canonical URL with a path is refused');
r = await call(apiGrowth, master, 'POST', '/api/growth', { action: 'SAVE_SETTINGS', settings: { google_verification: '<meta name="google-site-verification" content="abc123_XY-z" />', site_name: 'Site <b>', evil: 'x', blog_every_days: 99 } });
check(r.status === 400, 'a number out of range is refused');
r = await call(apiGrowth, master, 'POST', '/api/growth', { action: 'SAVE_SETTINGS', settings: { google_verification: '<meta name="google-site-verification" content="abc123_XY-z" />', evil: 'x' } });
check(r.status === 200 && r.body.settings.google_verification === 'abc123_XY-z' && !('evil' in r.body.settings), 'a pasted verification <meta> keeps only its token; unknown keys are dropped');
check(g.cleanSettings({ canonical_url: 'https://www.example.com/' }).clean.canonical_url === 'https://www.example.com', 'the canonical URL is kept as the origin');
check(g.baseUrl({ canonical_url: 'https://x.example' }, new Request('https://y.example/a')) === 'https://x.example' && g.baseUrl({}, new Request('https://y.example/a')) === 'https://y.example', 'the base URL: the setting, else the request origin');

// ---------- funnels ----------
const blocks = [{ type: 'hero', headline: 'Learn <script>alert(1)</script> today', sub: 'x', cta: 'Go', href: 'javascript:alert(1)', cta2: 'Two', href2: '//evil.example' },
    { type: 'programs', title: 'Suites', showPrices: 'yes', keys: [] }, { type: 'faq', title: 'FAQ', items: [{ a: 'Q "1"?', b: 'A <i>1</i>' }] },
    { type: 'lead', title: 'Join', sub: '', button: 'Send', thanks: 'Thanks' }, { type: 'cta', headline: 'Go', button: 'Register', href: '/registration.html' }];
r = await call(apiFunnels, master, 'POST', '/api/growth-funnels', { action: 'SAVE', title: 'Case Management', slug: 'case-management', blocks: [{ type: 'iframe' }] });
check(r.status === 400, 'an unknown block type is refused');
r = await call(apiFunnels, master, 'POST', '/api/growth-funnels', { action: 'SAVE', title: 'API', slug: 'api', blocks });
check(r.status === 400, 'a reserved address is refused');
r = await call(apiFunnels, master, 'POST', '/api/growth-funnels', JSON.stringify({ action: 'SAVE', title: 'x', blocks: [], pad: 'a'.repeat(70000) }));
check(r.status === 413, 'an oversized funnel is refused');
r = await call(apiFunnels, master, 'POST', '/api/growth-funnels', { action: 'SAVE', title: 'Case Management', slug: 'case-management', blocks });
const fid = r.body && r.body.funnel && r.body.funnel.id;
check(r.status === 200 && fid && r.body.funnel.status === 'draft', 'a funnel saves as a draft');
const saved = r.body.funnel.blocks;
check(saved[0].href === '' && saved[0].href2 === '', 'javascript: and protocol-relative links are dropped');
r = await call(goPage, null, 'GET', '/go/case-management', null, {}, { params: { slug: 'case-management' } });
check(r.status === 404, 'a draft funnel is not public (404)');
r = await call(apiFunnels, master, 'POST', '/api/growth-funnels', { action: 'PUBLISH', id: fid });
check(r.status === 200 && r.body.success, 'the funnel publishes (IndexNow skipped off https / without a key is fine)');
r = await call(goPage, null, 'GET', '/go/case-management', null, {}, { params: { slug: 'case-management' } });
check(r.status === 200 && r.text.includes('Learn &lt;script&gt;alert(1)&lt;/script&gt; today') && !r.text.includes('<script>alert(1)'), '/go/<slug> renders on the server with the text escaped');
check(r.text.includes('data-step="funnel_view"') && r.text.includes('data-src="funnel-case-management"') && r.text.includes('src="/funnel.js"'), 'the page counts funnel_view with src funnel-<slug> (VCFunnel)');
check(r.text.includes('"@type":"FAQPage"') && r.text.includes('Case Management Suite') && r.text.includes(`<link rel="canonical" href="${ORIGIN}/go/case-management">`), 'FAQPage JSON-LD, the real Suites, and a canonical link on the request origin');
check(!/<\/script>\s*<\/script>|"A <i>1<\/i>"/.test(r.text) && r.text.includes('data-carry'), 'JSON-LD cannot break out of its script tag; CTAs carry ref / utm');
r = await call(goPage, null, 'GET', '/go/..%2Fetc', null, {}, { params: { slug: '../etc' } });
check(r.status === 404, 'an odd slug is a 404');
r = await call(apiFunnels, master, 'GET', '/api/growth-funnels');
check(r.status === 200 && r.body.funnels && r.body.funnels.length === 1, 'the funnel list (with its stats)');

// ---------- /api/lead ----------
const lead = (body, headers = {}) => call(apiLead, null, 'POST', '/api/lead', body, headers);
const leads = () => sql.prepare(`SELECT * FROM growth_leads`).all();
r = await lead({ email: 'a@b.example', firstName: 'A', consent: true, funnel: 'case-management' }, { Origin: 'https://evil.example' });
check(r.status === 403, 'another site cannot post a lead');
r = await lead(JSON.stringify({ email: 'a@b.example', firstName: 'A', consent: true, pad: 'x'.repeat(3000) }));
check(r.status === 413, 'an oversized lead is refused');
r = await lead({ email: 'a@b.example', firstName: 'A', funnel: 'case-management' });
check(r.status === 400 && leads().length === 0, 'no consent, no lead');
r = await lead({ email: 'not-an-email', firstName: 'A', consent: true });
check(r.status === 400, 'a bad email is refused');
r = await lead({ email: 'bot@b.example', firstName: 'A', consent: true, website: 'http://spam' });
check(r.status === 200 && leads().length === 0, 'the trap field: answered yes, nothing kept');
r = await lead({ email: 'Mia@Example.com', firstName: 'Mia<b>', consent: true, funnel: 'case-management', src: 'facebook', ref: 'abc123' }, { 'CF-Connecting-IP': '203.0.113.9' });
const l1 = leads()[0];
check(r.status === 200 && l1 && l1.email === 'mia@example.com' && l1.first_name === 'Miab' && l1.source === 'case-management' && l1.src === 'facebook' && l1.ref === 'ABC123' && l1.consent_at, 'a lead with consent is kept (email lowercased, name cleaned, funnel, source, ref, consent time)');
const lcols = sql.prepare(`PRAGMA table_info(growth_leads)`).all().map((c) => c.name);
check(!lcols.some((c) => /ip|agent|addr/i.test(c)) && !JSON.stringify(leads()).includes('203.0.113.9'), 'no IP address is stored: ' + lcols.join(', '));
r = await lead({ email: 'mia@example.com', firstName: 'Mia', consent: true });
check(r.status === 200 && leads().length === 1, 'the same email again: yes, and still one lead (no way to test who signed up)');
r = await call(apiLead, null, 'POST', '/api/lead', 'email=form%40example.com&firstName=Fo&consent=on&funnel=case-management', { 'Content-Type': 'application/x-www-form-urlencoded' });
check(r.status === 303 && r.headers.get('Location') === '/go/case-management?thanks=1', 'a plain form post (no JavaScript) goes back to the funnel with ?thanks=1');
apiLead._resetLimits();
for (let i = 0; i < 5; i++) await lead({ email: `r${i}@example.com`, firstName: 'R', consent: true }, { 'CF-Connecting-IP': '198.51.100.7' });
r = await lead({ email: 'r9@example.com', firstName: 'R', consent: true }, { 'CF-Connecting-IP': '198.51.100.7' });
check(r.status === 429, 'too many sign-ups from one address in a few minutes: 429 (kept in memory only)');
r = await call(apiLeads, master, 'GET', '/api/growth-leads?format=csv');
check(r.status === 200 && /^.*email/i.test(r.text.split('\n')[0]) && r.text.includes('mia@example.com'), 'the leads CSV');

// ---------- unsubscribe ----------
const mia = leads().find((x) => x.email === 'mia@example.com');
const link = await g.unsubUrl(env, ORIGIN, mia), t = new URL(link).searchParams.get('t');
r = await call(apiUnsub, null, 'GET', `/api/unsubscribe?l=${mia.id}&t=${t.slice(0, -1)}${t.endsWith('x') ? 'y' : 'x'}`);
check(r.status === 400 && leads().find((x) => x.id === mia.id).status === 'active', 'a changed unsubscribe link does nothing');
const other = leads().find((x) => x.email === 'form@example.com');
r = await call(apiUnsub, null, 'GET', `/api/unsubscribe?l=${other.id}&t=${t}`);
check(r.status === 400, "one lead's token cannot unsubscribe another");

// ---------- the crawl files ----------
r = await call(robots, null, 'GET', '/robots.txt');
check(r.status === 200 && r.text.includes('Disallow: /api/') && r.text.includes('Disallow: /growth') && r.text.includes('User-agent: GPTBot') && r.text.includes(`Sitemap: ${ORIGIN}/sitemap.xml`), 'robots.txt: private paths disallowed, AI crawlers allowed, the sitemap on this origin');
await call(apiGrowth, master, 'POST', '/api/growth', { action: 'SAVE_SETTINGS', settings: { ai_crawlers: false } });
r = await call(robots, null, 'GET', '/robots.txt');
check(/User-agent: GPTBot[\s\S]*Disallow: \/\n/.test(r.text), 'AI crawlers off: they are disallowed');
await call(apiGrowth, master, 'POST', '/api/growth', { action: 'SAVE_SETTINGS', settings: { ai_crawlers: true } });
r = await call(sitemap, null, 'GET', '/sitemap.xml');
check(r.status === 200 && r.text.includes(`<loc>${ORIGIN}/go/case-management</loc>`) && r.text.includes(`<loc>${ORIGIN}/about</loc>`) && !/\/(core|system|progress|growth)(\.html)?</.test(r.text), 'sitemap.xml: public pages and published funnels, no member or admin page');
r = await call(llms, null, 'GET', '/llms.txt');
const rf = await call(llmsFull, null, 'GET', '/llms-full.txt');
check(r.status === 200 && r.text.startsWith('# ') && r.text.includes('Case Management Suite') && rf.status === 200 && rf.text.length > r.text.length, 'llms.txt and llms-full.txt describe the programs');
r = await call(about, null, 'GET', '/about');
check(r.status === 200 && r.text.includes('"EducationalOrganization"') && r.text.includes('"FAQPage"'), '/about: the knowledge page with EducationalOrganization and FAQPage JSON-LD');

// ---------- nurture emails ----------
const sent = [];
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, init) => { if (String(url).startsWith('https://api.postmarkapp.com/')) { sent.push(JSON.parse(init.body)); return new Response('{"ErrorCode":0}', { status: 200 }); } return new Response('', { status: 404 }); };
sql.exec(`UPDATE growth_leads SET next_send_at = '2000-01-01T00:00:00.000Z' WHERE status = 'active'`);
let out = await jobs.runJob(env, 'nurture', { manual: true });
check(out.status === 'skipped' && /not configured/.test(out.note) && sent.length === 0, 'email not set up: nothing is sent, the run says why');
env.POSTMARK_SERVER_TOKEN = 'test-token'; env.EMAIL_FROM = 'hello@example.com';
await call(apiGrowth, master, 'POST', '/api/growth', { action: 'SAVE_SETTINGS', settings: { canonical_url: 'https://www.example.com', nurture: { days: [0, 2], cap: 3, templates: [{ subject: 'Hi {{first_name}}', body: 'Start here: {{link}}' }, { subject: 'Two', body: 'Again {{link}}' }] } } });
sql.prepare(`INSERT INTO users VALUES ('9', 'formie', 'form@example.com', 'Approved', 'Trainee')`).run();   // this lead registered since
out = await jobs.runJob(env, 'nurture', { manual: true });
const first = sent[0];
check(out.status === 'ok' && sent.length >= 1 && sent.length <= 3, `emails go out (${out.note})`);
check(first && first.MessageStream === 'broadcast' && first.Headers.some((h) => h.Name === 'List-Unsubscribe' && h.Value.startsWith('<https://www.example.com/api/unsubscribe?')) && first.Headers.some((h) => h.Name === 'List-Unsubscribe-Post'),
    'through the broadcast stream, with the one-click List-Unsubscribe header on the canonical URL');
check(first && /utm_source=email/.test(first.TextBody) && /Unsubscribe: https:\/\/www\.example\.com\/api\/unsubscribe/.test(first.TextBody), 'the email links back with utm tags and says how to unsubscribe');
for (let i = 0; i < 5 && !/cap/.test(out.note); i++) out = await jobs.runJob(env, 'nurture', { manual: true });
check(sent.length === 3 && /cap/.test(out.note) && leads().filter((x) => x.status === 'active' && x.seq_step === 0).length > 0, `the daily cap (3) holds: the rest wait for tomorrow (${sent.length} sent)`);
check(sent.every((m) => m.To !== 'form@example.com') && leads().find((x) => x.email === 'form@example.com').status === 'registered', 'a lead who registered since gets no more emails');
const mia2 = leads().find((x) => x.email === 'mia@example.com');
r = await call(apiUnsub, null, 'GET', new URL(await g.unsubUrl(env, 'https://www.example.com', mia2)).pathname + new URL(await g.unsubUrl(env, 'https://www.example.com', mia2)).search);
check(r.status === 200 && leads().find((x) => x.id === mia2.id).status === 'unsubscribed' && leads().find((x) => x.id === mia2.id).next_send_at === null, 'the signed unsubscribe link works');
// one refused address is stopped and the rest still get theirs; two runs at once send each lead one email; a late lead's
// next email waits its full gap
{
    sql.exec(`DELETE FROM growth_sends; DELETE FROM growth_leads`);
    const add = (e) => sql.prepare(`INSERT INTO growth_leads (email, first_name, status, seq_step, consent_at, next_send_at, created_at) VALUES (?, 'Lee', 'active', 0, '2026-01-01', ?, ?)`).run(e, '2000-01-0' + (1 + leads().length) + 'T00:00:00.000Z', new Date(Date.now() - 20 * 86400000).toISOString());
    ['bad@example.com', 'two@example.com', 'three@example.com'].forEach(add);
    const got = [];
    globalThis.fetch = async (url, init) => { const m = JSON.parse(init.body); await new Promise((r) => setTimeout(r, 5)); if (m.To === 'bad@example.com') return new Response('{"ErrorCode":300,"Message":"Invalid email"}', { status: 422 }); got.push(m.To); return new Response('{"ErrorCode":0}', { status: 200 }); };
    const both = await Promise.all([jobs.runJob(env, 'nurture', { manual: true }), jobs.runJob(env, 'nurture', { manual: true })]);
    const by = Object.fromEntries(leads().map((x) => [x.email, x]));
    check(got.sort().join() === 'three@example.com,two@example.com', `each lead gets one email, though two runs came together and one address is refused (${got.join()}; ${both.map((b) => b.note).join(' | ')})`);
    check(by['bad@example.com'].status === 'refused' && !by['bad@example.com'].next_send_at, 'the refused address is stopped');
    check(Date.parse(by['two@example.com'].next_send_at) > Date.now() + 86400000, 'a late lead waits the full gap before the next email');
    sql.exec(`DELETE FROM growth_sends; UPDATE growth_leads SET next_send_at = '2000-01-01T00:00:00.000Z', seq_step = 0, status = 'active'`);
    globalThis.fetch = async () => { throw new Error('down'); };
    out = await jobs.runJob(env, 'nurture', { manual: true });
    check(out.status === 'error' && leads().every((x) => x.status === 'active' && x.seq_step === 0 && x.next_send_at), 'with the mail service down nobody loses their email: it is tried again later');
}
globalThis.fetch = realFetch;
delete env.POSTMARK_SERVER_TOKEN; delete env.EMAIL_FROM;

// ---------- social posts and the blog (no AI keys: the templates) ----------
out = await jobs.runJob(env, 'social', { manual: true });
const posts = sql.prepare(`SELECT * FROM growth_posts`).all();
check(out.status === 'ok' && posts.length >= 5 && posts.every((p) => p.status === 'draft') && posts.filter((p) => p.network === 'x').every((p) => p.text.replace(/https?:\/\/\S+/g, 'x'.repeat(23)).length <= 280), 'social: template posts for each network (X within 280, a link counting 23), as drafts, with no AI key');
// 📣 a connected network is posted to by itself; one that fails stays a draft, and no secret reaches the log
{ const real = globalThis.fetch, calls = []; globalThis.fetch = async (url, o) => { calls.push([String(url), JSON.parse(o.body), o.headers]); return new Response(JSON.stringify(/graph/.test(url) ? { id: '9' } : {}), { status: /hook/.test(url) && JSON.parse(o.body).network === 'x' ? 500 : 200 }); };
  const e2 = { ...env, FACEBOOK_PAGE_ID: '77', FACEBOOK_PAGE_TOKEN: 'tok-secret', SOCIAL_WEBHOOK_URL: 'https://hook.example/abc-secret' }, last = sql.prepare(`SELECT MAX(id) AS n FROM growth_posts`).get().n;
  const o2 = await jobs.runJob(e2, 'social', { manual: true }); globalThis.fetch = real;
  const st = Object.fromEntries(sql.prepare(`SELECT network, status FROM growth_posts WHERE id > ?`).all(last).map((p) => [p.network, p.status]));
  check(calls.length === 5 && calls.some((c) => c[0] === 'https://graph.facebook.com/v23.0/77/feed' && /utm_source=facebook/.test(c[1].link)) && st.facebook === 'posted' && st.linkedin === 'posted' && st.x === 'draft' && /Not posted: x/.test(o2.note) && !/secret/.test(JSON.stringify(sql.prepare(`SELECT note FROM growth_log`).all())), 'social: connected networks are posted to by themselves, a failed one stays a draft, no secret in the log');
  sql.prepare(`DELETE FROM growth_posts WHERE id > ?`).run(last); }
await call(apiGrowth, master, 'POST', '/api/growth', { action: 'SAVE_SETTINGS', settings: { blog_mode: 'draft' } });
out = await jobs.runJob(env, 'blog', { manual: true });
const art = sql.prepare(`SELECT * FROM growth_blog`).all();
check(out.status === 'ok' && art.length === 1 && art[0].status === 'draft', 'the blog: a template article, a draft waiting for approval (draft mode)');

// ---------- automatic publishing, the Suite pages and the feed ----------
await call(apiGrowth, master, 'POST', '/api/growth', { action: 'SAVE_SETTINGS', settings: { blog_mode: 'publish' } });
out = await jobs.runJob(env, 'blog'); check(sql.prepare(`SELECT status FROM growth_blog WHERE id = ?`).get(art[0].id).status === 'published' && /was waiting/.test(out.note), 'publish mode: the article that waited goes out first');
await call(apiContent, master, 'POST', '/api/growth-content', { action: 'BLOG_UNPUBLISH', id: art[0].id });
out = await jobs.runJob(env, 'blog'); check(sql.prepare(`SELECT status FROM growth_blog WHERE id = ?`).get(art[0].id).status === 'draft' && /^Published/.test(out.note), 'an article the admin took down stays down; the next one is written and published');
r = await call(suitesIndex, null, 'GET', '/suites'); const hrefs = [...new Set([...r.text.matchAll(/href="(\/suites\/[a-z0-9-]+)"/g)].map((m) => m[1]))];
check(r.status === 200 && hrefs.includes('/suites/case-management-va-training') && hrefs.length === 2, '/suites lists every Suite, each with its own page (' + hrefs.join(', ') + ')');
env.ASSETS = { fetch: async () => new Response(fs.readFileSync(path.join(process.cwd(), 'decks/data/index.json'))) };
r = await call(suiteOne, null, 'GET', '/suites/case-management-va-training', null, {}, { params: { slug: 'case-management-va-training' } }); delete env.ASSETS;
check(r.status === 200 && r.text.includes(`/suites/case-management-va-training">`) && /The Lessons/.test(r.text) && (/₱\d/.test(r.text)) && r.text.includes('"Course"') && r.text.includes('"FAQPage"') && /index, follow/.test(r.text) && /href="\/registration\.html"/.test(r.text), 'a Suite\'s page: its lessons, its price, sign-up, and what search engines need');
r = await call(suiteOne, null, 'GET', '/suites/nope', null, {}, { params: { slug: 'nope' } }); check(r.status === 302 && r.headers.get('Location') === '/suites', 'an unknown Suite address goes to the list');
r = await call(sitemap, null, 'GET', '/sitemap.xml'); check(hrefs.every((h) => r.text.includes(`${h}</loc>`)), 'the sitemap has every Suite page');
r = await call(feed, null, 'GET', '/feed.xml'); check(r.status === 200 && (r.text.match(/<item>/g) || []).length === 1 && /<pubDate>\w{3}, /.test(r.text) && !/Invalid/.test(r.text), '/feed.xml: the published articles, as RSS');

// ---------- promo windows ----------
const start = new Date(Date.now() - 60000).toISOString(), end = new Date(Date.now() + 3 * 86400000).toISOString();
r = await call(apiGrowth, master, 'POST', '/api/growth', { action: 'WINDOW_ADD', kind: 'launch', item: 'topic:CM TRAINING', startsAt: start, endsAt: end, slots: 20, label: 'Test launch' });
const ps = Object.fromEntries(sql.prepare(`SELECT key, value FROM payment_settings`).all().map((x) => [x.key, x.value]));
check(r.status === 200 && ps.promo_start && ps.promo_slots === '20' && sql.prepare(`SELECT state FROM growth_windows`).get().state === 'active', 'a launch window starting now switches the launch promo on (setLaunch)');
check(ps.promo_ends === end && ps.promo_item === 'topic:CM TRAINING', 'it ends at the window\'s own minute and gives away the Suite picked');
r = await call(apiGrowth, master, 'POST', '/api/growth', { action: 'WINDOW_ADD', kind: 'launch', item: 'topic:VA FOUNDATIONS', startsAt: new Date(Date.now() + 9 * 86400000).toISOString(), endsAt: new Date(Date.now() + 10 * 86400000).toISOString() });
check(r.status === 400, 'a window cannot give away a Suite that is already free');
r = await call(apiGrowth, master, 'POST', '/api/growth', { action: 'WINDOW_ADD', kind: 'launch', item: 'topic:CM TRAINING', startsAt: start, endsAt: end });
check(r.status === 409, 'an overlapping launch window is refused');
r = await call(apiGrowth, master, 'POST', '/api/growth', { action: 'WINDOW_ADD', kind: 'referral', code: 'ZZZZZZ', startsAt: start, endsAt: end });
check(r.status === 400, "a referral window needs a paying member's code");
sql.exec(`UPDATE growth_windows SET ends_at = '2000-01-01T00:00:00.000Z'`);
await jobs.runJob(env, 'promo');
check(sql.prepare(`SELECT value FROM payment_settings WHERE key = 'promo_start'`).get().value === '' && sql.prepare(`SELECT state FROM growth_windows`).get().state === 'done', 'when the window ends the launch promo is switched off');

// ---------- the tick ----------
// (the emails need the site's address: without one, the first visit's is kept; one already known is never replaced)
sql.exec(`DELETE FROM growth_settings WHERE key IN ('canonical_url', 'seen_origin')`);
await tick.maybeTick(env, { by: 'cron', minMinutes: 0 });
check(!(await g.getSettings(env.TRAINING_DB)).seen_origin, 'a scheduled tick has no address to keep');
sql.exec(`UPDATE growth_tick SET last_run = NULL`); await tick.maybeTick(env, { by: 'site', origin: ORIGIN });
check((await g.getSettings(env.TRAINING_DB)).seen_origin === ORIGIN, 'the first visit gives the emails the site address, with no admin opening the Growth page');
sql.exec(`UPDATE growth_tick SET last_run = NULL`); await tick.maybeTick(env, { by: 'site', origin: 'https://other.example' });
check((await g.getSettings(env.TRAINING_DB)).seen_origin === ORIGIN, 'a later visit on another address does not replace it');
sql.exec(`UPDATE growth_tick SET last_run = NULL`);
const wt = fs.readFileSync('wrangler.toml', 'utf8'), entry = fs.readFileSync('scripts/worker-entry.js', 'utf8');
check(/^main = "scripts\/worker-entry\.js"/m.test(wt) && /^crons = \["\*\/15 \* \* \* \*"\]/m.test(wt) && /scheduled\(/.test(entry) && /maybeTick\(/.test(entry) && /hardenSessionSecret\(env\)/.test(entry), 'the Worker has a 15-minute schedule that runs the tick');
const t1 = await tick.maybeTick(env, { by: 'site' });
check(t1.ran === true && Array.isArray(t1.jobs), 'a tick runs when due');
const t2 = await tick.maybeTick(env, { by: 'site' });
check(t2.ran === false, 'a second tick within the interval does not run');
sql.exec(`UPDATE growth_tick SET last_run = '2000-01-01T00:00:00.000Z', lock_until = '2999-01-01T00:00:00.000Z'`);
check(await tick.claimTick(env.TRAINING_DB, 15, 'x') === false, 'while another run holds the lock, no tick starts');
sql.exec(`UPDATE growth_tick SET lock_until = '2000-01-01T00:00:00.000Z'`);
check(await tick.claimTick(env.TRAINING_DB, 15, 'x') === true && await tick.claimTick(env.TRAINING_DB, 15, 'y') === false, 'a stale lock is taken over, by one caller only');
await tick.releaseTick(env.TRAINING_DB);
check(tick.tickMinutes({}) === 15 && tick.tickMinutes({ GROWTH_TICK_MINUTES: '5' }) === 5 && tick.tickMinutes({ GROWTH_TICK_MINUTES: 'x' }) === 15, 'GROWTH_TICK_MINUTES (default 15)');
r = await call(apiTick, null, 'POST', '/api/growth/tick', '', {});
check(r.status === 501, 'the outside-cron endpoint: no key made yet → 501');
r = await call(apiGrowth, boss, 'POST', '/api/growth', { action: 'TICK_KEY' });
check(r.status === 403, 'only the Master Account can make the key');
r = await call(apiGrowth, master, 'POST', '/api/growth', { action: 'TICK_KEY' });
const key = r.body && r.body.key;
check(/^gt_[0-9a-f]{48}$/.test(key || '') && !JSON.stringify(sql.prepare(`SELECT * FROM growth_settings`).all()).includes(key), 'the key is shown once and only its hash is kept');
r = await call(apiTick, null, 'POST', '/api/growth/tick', '', { 'X-Growth-Key': 'gt_' + '0'.repeat(48) });
check(r.status === 401, 'a wrong key → 401');
sql.exec(`UPDATE growth_tick SET last_run = '2000-01-01T00:00:00.000Z', lock_until = NULL`);
r = await call(apiTick, null, 'POST', '/api/growth/tick', '', { 'X-Growth-Key': key });
check(r.status === 200 && r.body.ran === true, 'the right key runs a tick');
r = await call(apiGrowth, master, 'GET', '/api/growth');
check(r.body.status.tick.keySet === true && !JSON.stringify(r.body).includes(key), 'the overview says a key is set, never the key');

// ---------- the middleware: the tick is started lazily, never imported up front ----------
const mw = fs.readFileSync('functions/_middleware.js', 'utf8');
check(!/^import .*_growth/m.test(mw) && /import\('\.\/_growth-tick\.js'\)/.test(mw) && /context\.waitUntil/.test(mw), '_middleware.js starts the tick in the background (lazy import, waitUntil)');

// ---------- no old names, no fixed host ----------
const mine = ['growth.html', 'growth-admin.js', ...fs.readdirSync('functions').filter((f) => /^_growth/.test(f)).map((f) => 'functions/' + f),
    'functions/api/growth.js', 'functions/api/growth-funnels.js', 'functions/api/growth-leads.js', 'functions/api/growth-content.js', 'functions/api/growth/tick.js',
    'functions/api/lead.js', 'functions/api/unsubscribe.js', 'functions/go/[slug].js', 'functions/blog/index.js', 'functions/blog/[slug].js', 'functions/about.js',
    'functions/index.js', 'functions/start.js', 'functions/robots.txt.js', 'functions/sitemap.xml.js', 'functions/llms.txt.js', 'functions/llms-full.txt.js', 'functions/indexnow-key.txt.js'];
// (the old names are spelled in pieces, so this file doesn't name them either)
const OLD = new RegExp(['\\bL' + 'SH\\b', 'Legal ' + 'Support ' + 'Help', 'Nex' + 'us', 'legal' + 'support' + 'help', '\\.pages\\.dev', 'workers\\.dev'].join('|'), 'i');
const bad = mine.filter((f) => OLD.test(fs.readFileSync(f, 'utf8')));
check(bad.length === 0, 'no old brand names or fixed hosts in the Growth files' + (bad.length ? ': ' + bad.join(', ') : ''));

fs.rmSync(tmp, { recursive: true, force: true });
if (failed) { console.error(`\n${failed} Growth check(s) failed.`); process.exit(1); }
console.log('\nAll Growth checks passed.');
