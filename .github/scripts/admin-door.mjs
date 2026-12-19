// 🚪 The administrators' private door (functions/_utils.js: THE ADMINISTRATORS' PRIVATE DOOR, the setting ADMIN_DOOR).
// Checks:
//   A. the public sign-up makes trainee accounts only (an "Admin" sign-up is refused and nothing is written), and the
//      page offers no such choice;
//   B. no public page, script, style sheet or crawler file links to or names the administrator sign-in;
//   C. ADMIN_DOOR not set (the state right after a deploy): the administrator sign-in works at its usual address, is
//      marked noindex, a value that cannot be used never locks anyone out, and System Management reminds the owner;
//   D. ADMIN_DOOR set: the sign-in page and every way of starting an administrator session (password sign-in, the
//      trainee form, the Google step, first password, forgot password, a trainer's ticket, Unlock) answer like a missing
//      page or a wrong password without the door cookie; the right door address gives the cookie and everything works;
//      a wrong word gives nothing, looks the same as a site with no door, and is limited per connection; someone already
//      signed in as an administrator is not affected and can sign out; a changed door word, a changed cookie and an old
//      cookie stop working;
//   E. tries at administrator passwords are limited per connection and counted before they are checked (so tries sent
//      all at once cannot slip past), there is no refusal per account (with or without a door, wrong tries from other
//      connections never block the owner's right password, on the sign-in or on Unlock), only an alert, the trainee form
//      does not show which usernames are administrators, and with the door set a stranger's wrong passwords never use up
//      the tries of a browser that came through the door.
// No real door value is in this file: the words below are test placeholders.
// Run: node --no-warnings .github/scripts/admin-door.mjs   (from the repository root; Node 22.13+)
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = new URL('../../', import.meta.url);
const mod = (p) => import(new URL(p, ROOT).href);
const u = await mod('functions/_utils.js');
const mw = await mod('functions/_middleware.js');
const login = await mod('functions/api/login.js');
const logout = await mod('functions/api/logout.js');
const register = await mod('functions/api/register.js');
const setPassword = await mod('functions/api/set-password.js');
const ticketLogin = await mod('functions/api/ticket-login.js');
const siteState = await mod('functions/api/site-state.js');
const doorApi = await mod('functions/api/admin-door.js');
const createUser = await mod('functions/api/create-user.js');
const seo = await mod('functions/_growth-seo.js');

const failures = [];
const check = (ok, m) => { console.log((ok ? 'PASS ' : 'FAIL ') + m); if (!ok) failures.push(m); };

function d1(db) {
    return { prepare(sql) {
        const make = (args) => ({ bind: (...a) => make(a),
            async run() { const r = db.prepare(sql).run(...args); return { success: true, meta: { changes: r.changes } }; },
            async first() { const r = db.prepare(sql).get(...args); return r === undefined ? null : { ...r }; },
            async all() { return { results: db.prepare(sql).all(...args).map(r => ({ ...r })) }; } });
        return make([]);
    } };
}
const sql = new DatabaseSync(':memory:');
sql.exec(`CREATE TABLE users (id INTEGER PRIMARY KEY AUTOINCREMENT, first_name TEXT, mi TEXT, last_name TEXT, suffix TEXT, email TEXT, user_type TEXT, batch_id TEXT, username TEXT UNIQUE, password TEXT, status TEXT, training_start_date TEXT, created_at TEXT DEFAULT (datetime('now')));
    CREATE TABLE heartbeats (username TEXT PRIMARY KEY, full_name TEXT, batch_id TEXT, user_type TEXT, current_case TEXT, last_seen TEXT);
    CREATE TABLE activity_log (id INTEGER PRIMARY KEY AUTOINCREMENT, actor_username TEXT, actor_batch TEXT, action TEXT, details TEXT, created_at TEXT DEFAULT (datetime('now')));
    CREATE TABLE deleted_users (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT NOT NULL, user_type TEXT, batch_id TEXT, email TEXT, full_name TEXT, deleted_by TEXT, deleted_at TEXT NOT NULL);
    CREATE TABLE site_state (id INTEGER PRIMARY KEY, locked INTEGER, locked_by_batch TEXT, paused INTEGER, updated_at TEXT);
    INSERT INTO site_state VALUES (1, 0, NULL, 0, NULL);`);
const TESS_PW = 'Trainer-pass-2026', ANN_PW = 'Trainee-pass-2026', MASTER_PW = 'ci-master-pass';
const addUser = sql.prepare(`INSERT INTO users (first_name, last_name, email, user_type, batch_id, username, password, status) VALUES (?, ?, ?, ?, ?, ?, ?, 'Approved')`);
addUser.run('Tess', 'Trainer', 'tess@example.com', 'Admin', null, 'tess', await u.hashPassword(TESS_PW));
addUser.run('Matt', 'Newtrainer', null, 'Admin', null, 'matt', u.SET_PASSWORD_MARK + 'x');
addUser.run('Ann', 'Lee', 'ann@example.com', 'Trainee', 'B100526', 'ann', await u.hashPassword(ANN_PW));
const rowOf = (username) => sql.prepare('SELECT * FROM users WHERE username = ?').get(username);
const resetCounters = () => { try { sql.exec('DELETE FROM login_failures'); } catch (e) { /* not made yet */ } };

// What this site answers for an address that does not exist: the home page's file, status 200 (wrangler.toml
// not_found_handling = "single-page-application"). The stand-in below marks it so the checks can tell it apart.
const MISSING_BODY = '<!-- the page for an address that does not exist -->';
const assets = { fetch: async (req) => new Response(req.method === 'HEAD' ? null : MISSING_BODY, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8', 'X-Test-Asset': new URL(req.url).pathname, 'X-Test-Method': req.method } }) };
const DOOR = 'ci-placeholder-door-0001', DOOR2 = 'ci-placeholder-door-0002';   // (test placeholders, not real door words)
const OFF = { DB: d1(sql), TRAINING_DB: d1(sql), SESSION_SECRET: 'ci-secret', MASTER_ADMIN_PASSWORD: MASTER_PW, PORTAL_SSO_SECRET: 'ci-sso', ASSETS: assets, __sessionSecretHardened: true };
const ON = { ...OFF, ADMIN_DOOR: DOOR };

let ipN = 0; const freshIp = () => `203.0.113.${(++ipN % 250) + 1}`;
const read = async (res) => { const text = await res.text(); let data = null; try { data = JSON.parse(text); } catch (e) { data = null; } return { status: res.status, text, data: data || {}, cookie: res.headers.get('set-cookie') || '', loc: res.headers.get('location'), headers: res.headers }; };
const post = async (m, body, env, { cookie = '', ip = freshIp() } = {}) =>
    read(await m.onRequestPost({ request: new Request('https://hub.test/api/x', { method: 'POST', headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': ip, ...(cookie ? { cookie } : {}) }, body: JSON.stringify(body) }), env }));
const page = async (pathname, env, { cookie = '', ip = freshIp(), method = 'GET' } = {}) => {
    let passed = false;
    const res = await mw.onRequest({ request: new Request('https://hub.test' + pathname, { method, headers: { 'CF-Connecting-IP': ip, ...(cookie ? { cookie } : {}) } }), env, next: async () => { passed = true; return new Response('THE REAL FILE'); } });
    return { ...(await read(res)), passed };
};
const isMissing = (r) => !r.passed && r.status === 200 && r.text === MISSING_BODY && !r.cookie && !r.loc && r.headers.get('x-test-asset') === '/no-such-page';
const signIn = (username, password, env, opt = {}, portalMode = 'Admin') => post(login, { portalMode, username, password }, env, opt);
const sessionFor = async (username, userType, env) => {
    await u.upsertSessionHeartbeat(env.DB, { username, fullName: username, batchId: null, userType });
    return 'tvc_session=' + await u.createSessionToken({ username, userType, fullName: username, batchId: null }, env.SESSION_SECRET);
};
const doorCookieFrom = (r) => (/(tvc_door=[^;]+)/.exec(r.cookie) || [])[1] || '';
const WRONG = JSON.stringify({ success: false, error: 'Incorrect username or password.' });

/* ---------- A. the public sign-up makes trainee accounts only ---------- */
{
    const base = { firstName: 'Sly', lastName: 'Stranger', email: 'sly@example.com', username: 'sly', password: 'Str@nger2026!' };
    let r = await post(register, { ...base, userType: 'Admin' }, OFF);
    check(r.status === 400 && !rowOf('sly'), `an "Admin" sign-up from the public form is refused and nothing is written: ${r.status} ${JSON.stringify(rowOf('sly') || null)}`);
    check(/trainee accounts only/i.test(r.data.error || ''), `and it says why: ${r.data.error}`);
    for (const t of ['admin', 'ADMIN', 'Trainer', 'Master', 'Administrator']) {
        r = await post(register, { ...base, userType: t }, ON);
        check(r.status === 400 && !rowOf('sly'), `nor any other type (${t})`);
    }
    r = await post(register, { ...base, userType: 'Trainee' }, OFF);
    check(r.status === 200 && rowOf('sly') && rowOf('sly').user_type === 'Trainee' && rowOf('sly').status === 'Approved', `a trainee sign-up still works and is let in: ${r.status} ${JSON.stringify(r.data)}`);
    const reg = fs.readFileSync(new URL('registration.html', ROOT), 'utf8'), portal = fs.readFileSync(new URL('portal.js', ROOT), 'utf8');
    check(!/reg-usertype/.test(reg) && !/value="Admin"/i.test(reg) && !/register as <b>Admin/i.test(reg), 'registration.html has no "Type of User" choice and does not invite an Admin sign-up');
    check(/userType: 'Trainee'/.test(portal) && !/reg-usertype'\)\.value/.test(portal), 'the registration page always sends a trainee sign-up');
    // administrators are still made by an administrator who is signed in
    const boss = await sessionFor('tess', 'Admin', OFF);
    r = await post(createUser, { firstName: 'Nora', lastName: 'Newadmin', email: 'nora@example.com', userType: 'Admin', username: 'nora', password: 'Made-by-an-admin-1' }, OFF, { cookie: boss });
    check(r.status === 200 && rowOf('nora') && rowOf('nora').user_type === 'Admin' && rowOf('nora').status === 'Approved', `a signed-in administrator can still create an administrator account: ${r.status} ${JSON.stringify(r.data)}`);
    r = await post(createUser, { firstName: 'Nat', lastName: 'Nobody', email: 'nat@example.com', userType: 'Admin', username: 'nat', password: 'Made-by-an-admin-1' }, OFF);
    check(r.status === 401 && !rowOf('nat'), 'and nobody else can');
}

/* ---------- B. nothing public links to or names the administrator sign-in, except the home page's one "Admin" link at the bottom (the owner's choice) ---------- */
{
    const root = new URL('.', ROOT).pathname;
    // served only to a signed-in administrator (functions/_middleware.js ADMIN_PAGES), and the sign-in page itself
    const ADMIN_ONLY = new Set(['admin-login.html', 'core.html', 'attendance.html', 'progress.html', 'referrals.html', 'feedback-admin.html', 'system.html', 'growth.html', 'community-admin.html', 'handover.html']);
    const SKIP_DIRS = new Set(['.git', '.github', '.claude', '.wrangler', 'functions', 'apps', 'scripts', 'programs', 'node_modules', 'crawl-report']);   // not served (.assetsignore)
    const TEXT = /\.(html?|js|mjs|css|json|webmanifest|txt|xml|svg)$/i;
    const hits = [];
    const walk = (dir) => {
        for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
            const full = path.join(dir, e.name), rel = path.relative(root, full);
            if (e.isDirectory()) { if (!SKIP_DIRS.has(rel) && !/^simulators\/drafting\/trainers$/.test(rel) && rel !== 'decks/pptx') walk(full); continue; }
            if (!TEXT.test(e.name) || ADMIN_ONLY.has(rel) || e.name === '_redirects') continue;
            let text = fs.readFileSync(full, 'utf8');
            // the one link the owner asked for: a small "Admin" link at the bottom of the home page (behind ADMIN_DOOR when that is set)
            if (rel === 'index.html') text = text.replace('<a class="lp-admin" href="/admin-login.html" rel="nofollow">Admin</a>', '');
            // and the owner's second one: an "Admin login" button under "Need help?" on the trainee sign-in page
            if (rel === 'trainee-login.html') text = text.replace('<a class="a-admin" href="/admin-login.html" rel="nofollow">🔒 Admin login</a>', '');
            if (/\/admin-login|admin-login\.html/i.test(text)) hits.push(rel);
        }
    };
    walk(root);
    check(hits.length === 0, `no public page, script or style sheet names the administrator sign-in address${hits.length ? ': ' + hits.join(', ') : ''}`);
    check(!/admin-login/i.test(fs.readFileSync(new URL('_redirects', ROOT), 'utf8')), '_redirects does not name it');
    for (const f of ['index.html', 'programs.html', 'registration.html', 'trainee-login.html', 'start.html', 'bootcamp.html', 'employers.html', 'community.html']) {
        const h = fs.readFileSync(new URL(f, ROOT), 'utf8');
        const own = f === 'index.html' ? h.replace('<a class="lp-admin" href="/admin-login.html" rel="nofollow">Admin</a>', '')
            : f === 'trainee-login.html' ? h.replace('<a class="a-admin" href="/admin-login.html" rel="nofollow">🔒 Admin login</a>', '') : h;
        check(!/>\s*Admin(?: log in| sign-in)?\s*<\/a>/i.test(own) && !/Use the Admin sign-in/i.test(own), `${f} has no "Admin" button or link (besides the two the owner asked for: the home page's at the bottom, the trainee sign-in's under Need help?)`);
    }
    check(/href="\/trainee-login\.html"/.test(fs.readFileSync(new URL('index.html', ROOT), 'utf8')) || /trainee-login/.test(fs.readFileSync(new URL('index.html', ROOT), 'utf8')), 'the trainee sign-in is still linked from the home page');
    const man = JSON.parse(fs.readFileSync(new URL('manifest.webmanifest', ROOT), 'utf8'));
    check(!(man.shortcuts || []).some(s => /admin/i.test(JSON.stringify(s))), 'the installable app has no administrator shortcut');
    // the files the site writes for crawlers
    const ctx = { settings: { ai_crawlers: true, site_name: 'Test' }, base: 'https://hub.test', programs: { suites: [], full: null } };
    for (const [name, text] of [['robots.txt', seo.robotsTxt(ctx)], ['robots.txt (AI crawlers off)', seo.robotsTxt({ ...ctx, settings: { ai_crawlers: false } })],
        ['sitemap.xml', seo.sitemapXml(ctx, [], [])], ['llms.txt', seo.llmsTxt(ctx, [], [])], ['llms-full.txt', seo.llmsFullTxt(ctx, [], [])]]) {
        check(typeof text === 'string' && text.length > 20 && !/admin-login/i.test(text), `${name} does not name the administrator sign-in`);
    }
    // the server code that writes public pages
    const fnHits = [];
    const walkFn = (dir) => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const full = path.join(dir, e.name);
        if (e.isDirectory()) walkFn(full);
        else if (!['_middleware.js', '_utils.js'].includes(e.name) && /\/admin-login/i.test(fs.readFileSync(full, 'utf8'))) fnHits.push(path.relative(root, full)); } };
    walkFn(path.join(root, 'functions'));
    check(fnHits.length === 0, `no page the server writes links to it${fnHits.length ? ': ' + fnHits.join(', ') : ''}`);
    const ignore = fs.readFileSync(new URL('.assetsignore', ROOT), 'utf8').split(/\r?\n/);
    check(ignore.includes('crawl-report') && ignore.includes('*.patch') && ignore.includes('*.md'), 'the working files that name it (crawl report, patch file, the .md guides) are not served');
    check(/<meta name="robots" content="[^"]*noindex/.test(fs.readFileSync(new URL('admin-login.html', ROOT), 'utf8')), 'the administrator sign-in page is marked noindex');
    check(!/admin-login/i.test(fs.readFileSync(new URL('portal.js', ROOT), 'utf8')), 'portal.js (loaded by public pages) does not even hint at the sign-in page\'s file name');
}

/* ---------- C. ADMIN_DOOR not set: nobody is locked out ---------- */
{
    resetCounters();
    for (const p of ['/admin-login.html', '/admin-login']) {
        const r = await page(p, OFF);
        check(r.passed && r.status === 200 && /noindex/.test(r.headers.get('x-robots-tag') || ''), `with no door set the administrator sign-in is served at ${p}, marked noindex`);
    }
    let r = await signIn('MASTERLEI', MASTER_PW, OFF);
    check(r.status === 200 && /tvc_session=/.test(r.cookie), `with no door set the Master Account signs in as before: ${r.status}`);
    r = await signIn('tess', TESS_PW, OFF);
    check(r.status === 200 && /tvc_session=/.test(r.cookie), 'and so does a trainer');
    // Forgot password for an administrator account (username + email, both easy to find out) needs the door: while
    // none is set it is answered like a username that matches nothing, and the password is not changed
    r = await post(setPassword, { mode: 'forgot', username: 'tess', email: 'tess@example.com', newPassword: 'Reset-by-a-stranger-0' }, OFF);
    let noneOff = await post(setPassword, { mode: 'forgot', username: 'nobody-here', email: 'tess@example.com', newPassword: 'Reset-by-a-stranger-0' }, OFF);
    check(r.status === 401 && r.text === noneOff.text && await u.verifyPassword(TESS_PW, rowOf('tess').password), `with no door set nobody can reset an administrator's password with their username and email: ${r.status}`);
    r = await post(setPassword, { mode: 'forgot', username: 'ann', email: 'ann@example.com', newPassword: 'Trainee-pass-2027' }, OFF);
    check(r.status === 200, 'a trainee can still use Forgot password');
    sql.prepare('UPDATE users SET password = ? WHERE username = ?').run(await u.hashPassword(ANN_PW), 'ann');
    resetCounters();
    r = await page('/core.html', OFF);
    check(!r.passed && r.status === 302 && r.loc === '/admin-login.html', 'a signed-out visitor on an admin page is sent to the sign-in, as before');
    r = await page('/handover.html', OFF);
    check(!r.passed && r.status === 302, 'the internal handover notes are not served to a signed-out visitor');
    // a value that cannot be used never arms the door (so it can never lock the owner out)
    for (const bad of ['', '   ', 'short', 'only-nineteen-chars', 'aaaaaaaaaaaaaaaaaaaaaaaa', 'abab-abab-abab-abab-abab', 'has a space in it', 'with/slash-and-long', 'question?mark-long', 'percent%20-encoded', 'hash#mark-is-long']) {
        const env = { ...OFF, ADMIN_DOOR: bad };
        const want = bad.trim() ? 'invalid' : 'unset';
        check(u.doorState(env) === want, `ADMIN_DOOR ${JSON.stringify(bad)} is ${want}, so nothing is locked`);
        r = await page('/admin-login.html', env);
        const s = await signIn('MASTERLEI', MASTER_PW, env);
        check(r.passed && s.status === 200, `and the sign-in still works with ADMIN_DOOR ${JSON.stringify(bad)}`);
    }
    check(u.doorState({ ADMIN_DOOR: '  ' + DOOR + '  ' }) === 'set', 'spaces around a good value are ignored');
    // the reminder: the server tells an administrator (only) whether the door is set, never the word
    const boss = await sessionFor('tess', 'Admin', OFF), trainee = await sessionFor('ann', 'Trainee', OFF);
    const ask = async (env, cookie) => read(await doorApi.onRequestGet({ request: new Request('https://hub.test/api/admin-door', { headers: cookie ? { cookie } : {} }), env }));
    r = await ask(OFF, boss);
    check(r.status === 200 && r.data.state === 'unset', `System Management is told the door is not set: ${r.text}`);
    r = await ask({ ...OFF, ADMIN_DOOR: 'short' }, boss);
    check(r.data.state === 'invalid', 'or that its value cannot be used');
    r = await ask(ON, boss);
    check(r.data.state === 'set' && !r.text.includes(DOOR), 'or that it is set, without the word');
    check((await ask(OFF, trainee)).status === 403 && (await ask(OFF, '')).status === 401, 'a trainee and a signed-out browser are told nothing');
    const sys = fs.readFileSync(new URL('system.html', ROOT), 'utf8');
    check(/Your administrator sign-in is hidden but not locked\. Set ADMIN_DOOR to lock it/.test(sys) && /\/api\/admin-door/.test(sys) && /id="sy-door-close"/.test(sys) && /Variables and Secrets/.test(sys) && /Redeploy/i.test(sys) && /\/door\/&lt;your-private-word&gt;/.test(sys),
        'System Management has the reminder, the exact steps and a way to dismiss it');
    const guide = fs.readFileSync(new URL('HANDOVER-SETUP.md', ROOT), 'utf8');
    check(/ADMIN_DOOR/.test(guide) && /\/door\/<your-private-word>/.test(guide) && /forg[eo]t/i.test(guide), 'HANDOVER-SETUP.md says how to set the door, what to bookmark and what to do if it is forgotten');
    // the door address answers like any missing page while no door is set
    r = await page('/door/' + DOOR, OFF);
    check(isMissing(r), 'with no door set, a door address is just a page that does not exist');
}

/* ---------- D. ADMIN_DOOR set ---------- */
let doorC = '';
{
    resetCounters();
    // the sign-in page: every spelling, every method
    for (const p of ['/admin-login.html', '/admin-login', '/admin-login/', '/ADMIN-LOGIN.HTML', '/Admin-Login', '/%61dmin-login.html', '/admin-login%2Ehtml', '//admin-login.html', '/admin-login.html?stay=1', '/admin-login.html?next=/core.html']) {
        const r = await page(p, ON);
        check(isMissing(r), `without the door, ${p} answers like a page that does not exist`);
    }
    for (const method of ['HEAD', 'POST']) {
        const r = await page('/admin-login.html', ON, { method });
        check(!r.passed && !r.cookie && r.headers.get('x-test-asset') === '/no-such-page' && r.headers.get('x-test-method') === method, `and for ${method} too, asked with the same method as any unknown address: ${r.headers.get('x-test-method')}`);
    }
    let r = await page('/core.html', ON);
    check(isMissing(r), 'a signed-out visitor on an admin page gets the missing page, not a pointer to the sign-in');
    r = await page('/core.html', ON, { cookie: await sessionFor('ann', 'Trainee', ON) });
    check(isMissing(r), 'and so does a signed-in trainee');

    // the sign-in API: right passwords are answered exactly like wrong ones
    r = await signIn('MASTERLEI', MASTER_PW, ON);
    check(r.status === 401 && r.text === WRONG && !r.cookie, `without the door the Master Account's right password is answered like a wrong one: ${r.status} ${r.text}`);
    r = await signIn('tess', TESS_PW, ON);
    check(r.status === 401 && r.text === WRONG && !r.cookie, 'and a trainer\'s');
    r = await signIn('matt', '', ON);
    check(r.status === 401 && r.text === WRONG, `an account waiting for its first password is not given away either: ${r.status} ${r.text}`);
    r = await signIn('nobody-here', 'whatever-pass', ON);
    check(r.status === 401 && r.text === WRONG, 'the same answer for a username that does not exist');
    // the trainee form must not sign an administrator in, or say their password was right
    r = await signIn('MASTERLEI', MASTER_PW, ON, {}, 'Trainee');
    check(r.status === 401 && r.text === WRONG && !r.cookie, `the trainee form does not confirm the Master password: ${r.status} ${r.text}`);
    r = await signIn('tess', TESS_PW, ON, {}, 'Trainee');
    check(r.status === 401 && r.text === WRONG && !r.cookie, `nor a trainer's: ${r.status} ${r.text}`);
    r = await signIn('ann', ANN_PW, ON, {}, 'Trainee');
    check(r.status === 200 && /tvc_session=/.test(r.cookie) && r.data.user.userType === 'Trainee', 'a trainee still signs in on the trainee form');
    r = await signIn('ann', ANN_PW, ON);
    check(r.status === 401 && r.text === WRONG, 'a trainee typed on the administrator sign-in without the door gets the same wrong-password answer');
    // the Google step is not reached without the door (its answer would say the sign-in exists)
    r = await signIn('tess', TESS_PW, { ...ON, GOOGLE_CLIENT_ID: 'test-client-id.apps.googleusercontent.com' });
    check(r.status === 401 && r.text === WRONG, `with the Google rule on, the administrator sign-in still answers "wrong password" without the door: ${r.status} ${r.text}`);
    // first password and forgot password for an administrator account
    r = await post(setPassword, { mode: 'first', username: 'matt', portalMode: 'Admin', newPassword: 'Chosen-by-a-stranger-1' }, ON);
    const none = await post(setPassword, { mode: 'first', username: 'nobody-here', portalMode: 'Admin', newPassword: 'Chosen-by-a-stranger-1' }, ON);
    check(r.status === 409 && r.text === none.text && u.needsNewPassword(rowOf('matt').password), `without the door nobody can choose a password-less administrator account's password: ${r.status}`);
    r = await post(setPassword, { mode: 'forgot', username: 'tess', email: 'tess@example.com', newPassword: 'Reset-by-a-stranger-1' }, ON);
    const none2 = await post(setPassword, { mode: 'forgot', username: 'nobody-here', email: 'tess@example.com', newPassword: 'Reset-by-a-stranger-1' }, ON);
    check(r.status === 401 && r.text === none2.text && await u.verifyPassword(TESS_PW, rowOf('tess').password), `nor reset an administrator's password with their username and email: ${r.status}`);
    r = await post(setPassword, { mode: 'forgot', username: 'ann', email: 'ann@example.com', newPassword: 'Trainee-pass-2027' }, ON);
    check(r.status === 200 && await u.verifyPassword('Trainee-pass-2027', rowOf('ann').password), 'a trainee can still use Forgot password');
    sql.prepare('UPDATE users SET password = ? WHERE username = ?').run(await u.hashPassword(ANN_PW), 'ann');
    // a trainer's ticket (single sign-on back from a course)
    const ticketFor = async (body) => {
        const enc = new TextEncoder(), payload = u.b64url(enc.encode(JSON.stringify(body)));
        const key = await crypto.subtle.importKey('raw', enc.encode('portal-sso:' + ON.PORTAL_SSO_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
        return payload + '.' + u.b64url(await crypto.subtle.sign('HMAC', key, enc.encode(payload)));
    };
    const soon = () => Date.now() + 5 * 60 * 1000;
    r = await post(ticketLogin, { ticket: await ticketFor({ r: 'a', n: 'Tess Trainer', exp: soon() }) }, ON);
    check(r.status === 403 && !r.cookie, `without the door a trainer's ticket signs no one in: ${r.status}`);
    r = await page('/simulators/gcal.html?ticket=' + encodeURIComponent(await ticketFor({ r: 'a', n: 'Tess Trainer', exp: soon() })), ON);
    check(!/tvc_session=/.test(r.cookie) && /^\/trainee-login\.html/.test(r.loc || ''), 'nor on a simulator address');
    r = await post(ticketLogin, { ticket: await ticketFor({ r: 'a', n: 'Tess Trainer', exp: soon() }) }, OFF);
    check(r.status === 200 && /tvc_session=/.test(r.cookie), '(with no door set a trainer\'s ticket works as before)');
    // Unlock
    sql.exec('UPDATE site_state SET locked = 1 WHERE id = 1');
    r = await post(siteState, { action: 'UNLOCK', username: 'MASTERLEI', password: MASTER_PW }, ON);
    const badUnlock = await post(siteState, { action: 'UNLOCK', username: 'MASTERLEI', password: 'not-the-password' }, ON);
    check(r.status === 401 && r.text === badUnlock.text && sql.prepare('SELECT locked FROM site_state').get().locked === 1, `without the door, Unlock answers a right password like a wrong one: ${r.status}`);
    sql.exec('UPDATE site_state SET locked = 0 WHERE id = 1');

    // the door address
    resetCounters();
    const offAnswer = await page('/door/not-the-word-at-all', OFF, { ip: '198.51.100.7' });
    resetCounters();
    r = await page('/door/not-the-word-at-all', ON, { ip: '198.51.100.7' });
    const same = (a, b) => a.status === b.status && a.text === b.text && JSON.stringify([...a.headers]) === JSON.stringify([...b.headers]);
    check(isMissing(r) && same(r, offAnswer), 'a wrong door word gets the missing page, exactly as on a site with no door set');
    for (const p of ['/door', '/door/', '/door/' + DOOR + '/extra', '/door/' + DOOR.toUpperCase(), '/door/' + DOOR.slice(0, -1), '/door/' + DOOR + 'x', '/door/%00']) {
        r = await page(p, ON);
        check(isMissing(r), `${p.replace(DOOR, '<word>')} is not the door`);
    }
    r = await page('/door/' + DOOR, ON);
    doorC = doorCookieFrom(r);
    check(r.status === 302 && r.loc === '/admin-login.html' && !!doorC, `the right door address sends the browser on to the sign-in with a door cookie: ${r.status} ${r.loc}`);
    check(/;\s*HttpOnly/i.test(r.cookie) && /;\s*Secure/i.test(r.cookie) && /;\s*SameSite=Lax/i.test(r.cookie) && /;\s*Path=\//i.test(r.cookie), `the cookie is HttpOnly, Secure and SameSite=Lax: ${r.cookie.replace(/=[^;]+/, '=…')}`);
    const maxAge = Number((/Max-Age=(\d+)/i.exec(r.cookie) || [])[1]);
    check(maxAge > 0 && maxAge <= 3600 && maxAge === u.DOOR_COOKIE_SECONDS, `and short-lived: ${maxAge} seconds`);
    check(!r.cookie.includes(DOOR) && !decodeURIComponent(r.cookie).includes(DOOR), 'the door word is not in the cookie');
    check(r.headers.get('referrer-policy') === 'no-referrer' && /no-store/.test(r.headers.get('cache-control') || ''), 'the door answer is not cached and sends no referrer');
    check(!sql.prepare(`SELECT COUNT(*) AS n FROM activity_log WHERE details LIKE ? OR action LIKE ?`).get('%' + DOOR + '%', '%' + DOOR + '%').n, 'the door word is never written to the activity log');
    r = await page('/door/' + DOOR + '/', ON, { method: 'HEAD' });
    check(r.status === 302 && !!doorCookieFrom(r), 'a trailing slash and a HEAD request work too');

    // through the door: everything works
    r = await page('/admin-login.html', ON, { cookie: doorC });
    check(r.passed && r.status === 200 && r.text === 'THE REAL FILE' && /noindex/.test(r.headers.get('x-robots-tag') || ''), 'through the door, the administrator sign-in page is served (noindex)');
    r = await page('/core.html', ON, { cookie: doorC });
    check(!r.passed && r.status === 302 && r.loc === '/admin-login.html', 'the door cookie alone opens no admin page: a signed-out visitor is sent to the sign-in');
    r = await signIn('MASTERLEI', 'not-the-password', ON, { cookie: doorC });
    check(r.status === 401 && r.text === WRONG, 'through the door a wrong password is still wrong');
    r = await signIn('MASTERLEI', MASTER_PW, ON, { cookie: doorC });
    check(r.status === 200 && /tvc_session=/.test(r.cookie) && r.data.user.userType === 'Admin', `through the door the Master Account signs in: ${r.status} ${r.text}`);
    r = await signIn('tess', TESS_PW, ON, { cookie: doorC });
    check(r.status === 200 && /tvc_session=/.test(r.cookie), 'and a trainer');
    r = await signIn('tess', TESS_PW, ON, { cookie: doorC }, 'Trainee');
    check(r.status === 403 && r.data.code === 'WRONG_PORTAL' && !r.cookie, 'the trainee form never signs an administrator in, door or not');
    r = await signIn('matt', '', ON, { cookie: doorC });
    check(r.status === 409 && r.data.code === 'SET_PASSWORD', 'through the door a new trainer is asked to choose a password');
    r = await post(setPassword, { mode: 'first', username: 'matt', portalMode: 'Admin', newPassword: 'Matt-chose-this-1' }, ON, { cookie: doorC });
    check(r.status === 200 && await u.verifyPassword('Matt-chose-this-1', rowOf('matt').password), `and chooses it: ${r.status} ${r.text}`);
    r = await post(setPassword, { mode: 'forgot', username: 'tess', email: 'tess@example.com', newPassword: 'Tess-new-pass-2027' }, ON, { cookie: doorC });
    check(r.status === 200 && await u.verifyPassword('Tess-new-pass-2027', rowOf('tess').password), 'through the door an administrator can use Forgot password');
    sql.prepare('UPDATE users SET password = ? WHERE username = ?').run(await u.hashPassword(TESS_PW), 'tess');
    r = await post(ticketLogin, { ticket: await ticketFor({ r: 'a', n: 'Tess Trainer', exp: soon() }) }, ON, { cookie: doorC });
    check(r.status === 200 && /tvc_session=/.test(r.cookie), 'through the door a trainer\'s ticket signs them in');
    sql.exec('UPDATE site_state SET locked = 1 WHERE id = 1');
    r = await page('/admin-login.html', ON, { cookie: doorC });
    check(r.passed, 'while the site is locked the owner still reaches the sign-in page (and its unlock form) through the door');
    r = await post(siteState, { action: 'UNLOCK', username: 'MASTERLEI', password: MASTER_PW }, ON, { cookie: doorC });
    check(r.status === 200 && sql.prepare('SELECT locked FROM site_state').get().locked === 0, `and unlocks the site: ${r.status} ${r.text}`);

    // someone already signed in as an administrator is not affected, and signing out needs no door
    const boss = await sessionFor('tess', 'Admin', ON);
    r = await page('/core.html', ON, { cookie: boss });
    check(r.passed && r.status === 200, 'a signed-in administrator without the door cookie keeps working');
    r = await page('/admin-login.html', ON, { cookie: boss });
    check(r.status === 302 && r.loc === '/programs.html', 'and is sent on from the sign-in address as before');
    r = await read(await doorApi.onRequestGet({ request: new Request('https://hub.test/api/admin-door', { headers: { cookie: boss } }), env: ON }));
    check(r.status === 200 && r.data.state === 'set', 'their admin API calls work');
    r = await post(logout, {}, ON, { cookie: boss });
    check(r.status === 200 && /tvc_session=;/.test(r.cookie), 'signing out works without the door');

    // a cookie that was changed, belongs to another door word, or is old, is worth nothing
    const [exp, sig] = doorC.replace('tvc_door=', '').split('.');
    for (const [what, c] of [['a changed signature', `tvc_door=${exp}.${sig.slice(0, -1)}${sig.endsWith('0') ? '1' : '0'}`], ['a later expiry', `tvc_door=${Number(exp) + 86400}.${sig}`],
        ['the word itself', 'tvc_door=' + DOOR], ['an empty value', 'tvc_door='], ['junk', 'tvc_door=%E0%A4%A']]) {
        r = await page('/admin-login.html', ON, { cookie: c });
        const s = await signIn('MASTERLEI', MASTER_PW, ON, { cookie: c });
        check(isMissing(r) && s.status === 401, `a door cookie with ${what} is refused`);
    }
    const CHANGED = { ...ON, ADMIN_DOOR: DOOR2 };
    r = await page('/admin-login.html', CHANGED, { cookie: doorC });
    let s = await signIn('MASTERLEI', MASTER_PW, CHANGED, { cookie: doorC });
    check(isMissing(r) && s.status === 401 && s.text === WRONG, 'changing ADMIN_DOOR makes every old door cookie stop working');
    check(isMissing(await page('/door/' + DOOR, CHANGED)) && (await page('/door/' + DOOR2, CHANGED)).status === 302, 'and the old door address too, while the new one works');
    r = await page('/admin-login.html', { ...ON, SESSION_SECRET: 'another-secret' }, { cookie: doorC });
    check(isMissing(r), 'a door cookie from a site with another signing secret is refused');
    const realNow = Date.now;
    try {
        Date.now = () => realNow() + (u.DOOR_COOKIE_SECONDS + 60) * 1000;
        r = await page('/admin-login.html', ON, { cookie: doorC });
        check(isMissing(r), 'the door cookie stops working after its hour');
    } finally { Date.now = realNow; }

    // wrong door words are limited per connection, and say nothing
    resetCounters();
    const noisy = '198.51.100.50';
    let leaked = false;
    for (let i = 0; i < u.DOOR_TRY_LIMIT; i++) { r = await page('/door/guess-number-' + i, ON, { ip: noisy }); leaked = leaked || !isMissing(r); }
    check(!leaked, `${u.DOOR_TRY_LIMIT} wrong door words each get the missing page`);
    r = await page('/door/' + DOOR, ON, { ip: noisy });
    check(isMissing(r) && same(r, offAnswer), 'after that, even the right word is refused from that connection, with the very same answer');
    r = await page('/door/' + DOOR, ON, { ip: '198.51.100.51' });
    check(r.status === 302 && !!doorCookieFrom(r), 'the owner on another connection is not held up by a stranger\'s wrong words');
    // (an IPv6 home or phone is one connection: its /64)
    resetCounters();
    for (let i = 0; i < u.DOOR_TRY_LIMIT; i++) await page('/door/guess-number-' + i, ON, { ip: '2001:db8:1:2::' + (i + 1).toString(16) });
    check(isMissing(await page('/door/' + DOOR, ON, { ip: '2001:db8:1:2:aaaa::9' })) && (await page('/door/' + DOOR, ON, { ip: '2001:db8:1:3::9' })).status === 302, 'an IPv6 connection is counted by its /64');
}

/* ---------- E. wrong passwords on the administrator sign-in are limited ---------- */
{
    // per connection, whatever usernames are tried
    resetCounters();
    const ip = '198.51.100.90';
    let r;
    for (let i = 0; i < u.ADMIN_CONNECTION_LIMIT; i++) r = await signIn('guess' + i, 'wrong-password-' + i, OFF, { ip });
    check(r.status === 401, `${u.ADMIN_CONNECTION_LIMIT} wrong administrator sign-ins from one connection are each refused`);
    r = await signIn('tess', TESS_PW, OFF, { ip });
    check(r.status === 429 && r.data.code === 'TOO_MANY_TRIES' && !r.cookie, `then that connection waits, whatever username and password it sends: ${r.status}`);
    r = await signIn('ann', ANN_PW, OFF, { ip }, 'Trainee');
    check(r.status === 200, 'a trainee on the same connection (a class shares one) still signs in');
    r = await signIn('tess', TESS_PW, OFF, { ip: '198.51.100.91' });
    check(r.status === 200, 'and another connection is not held up');
    // NO refusal per account: wrong tries from other connections never block the owner (no door set, the state right
    // after a deploy, where every browser counts as inside)
    resetCounters();
    sql.exec('DELETE FROM activity_log');
    for (let i = 0; i < 45; i++) r = await signIn(i % 2 ? 'MASTERLEI' : ' masterlei ', 'stranger-guess-' + i, OFF, { ip: `192.0.2.${(i % 3) + 1}` });
    for (let i = 0; i < 15; i++) r = await post(siteState, { action: 'UNLOCK', username: 'MASTERLEI', password: 'stranger-' + i }, OFF, { ip: '192.0.2.4' });
    for (let i = 0; i < 12; i++) await signIn('MASTERLEI', 'stranger-trainee-form-' + i, OFF, { ip: '192.0.2.5' }, 'Trainee');
    r = await signIn('MASTERLEI', MASTER_PW, OFF, { ip: '192.0.2.150' });
    check(r.status === 200 && /tvc_session=/.test(r.cookie), `no door set: 70+ wrong tries for MASTERLEI from other connections do not block the owner's right password from a fresh connection: ${r.status}`);
    sql.exec('UPDATE site_state SET locked = 1 WHERE id = 1');
    r = await post(siteState, { action: 'UNLOCK', username: 'MASTERLEI', password: MASTER_PW }, OFF, { ip: '192.0.2.151' });
    check(r.status === 200 && sql.prepare('SELECT locked FROM site_state').get().locked === 0, `nor Unlock with the right Master password: ${r.status}`);
    for (let i = 0; i < 35; i++) await signIn('tess', 'stranger-guess-' + i, OFF, { ip: `192.0.2.${(i % 3) + 10}` });
    r = await signIn('tess', TESS_PW, OFF, { ip: '192.0.2.152' });
    check(r.status === 200, `nor a trainer's: ${r.status}`);
    const alerts = sql.prepare(`SELECT details FROM activity_log WHERE action = 'admin-sign-in-alert'`).all().map(a => JSON.parse(a.details).username);
    check(alerts.includes('masterlei') && alerts.includes('tess') && alerts.filter(a => a === 'masterlei').length === 1, `instead, many wrong passwords for one account write one alert to the activity log: ${JSON.stringify(alerts)}`);
    // with the door set, a trainer who has the door word cannot keep the owner out either
    resetCounters();
    for (let i = 0; i < 45; i++) await signIn('MASTERLEI', 'insider-guess-' + i, ON, { cookie: doorC, ip: `192.0.2.${(i % 3) + 20}` });
    r = await signIn('MASTERLEI', MASTER_PW, ON, { cookie: doorC, ip: '192.0.2.153' });
    check(r.status === 200, `door set: wrong tries through the door from other connections do not block the owner either: ${r.status}`);
    // the trainee form does not show which usernames are administrators, even after a connection used up its tries
    resetCounters();
    const enumIp = '192.0.2.160';
    for (let i = 0; i < u.ADMIN_CONNECTION_LIMIT + 2; i++) await signIn('tess', 'wrong-' + i, ON, { ip: enumIp }, 'Trainee');
    const asAdmin = await signIn('matt-not', 'x', ON, { ip: enumIp }, 'Trainee');
    const tessAgain = await signIn('MASTERLEI', 'wrong-again', ON, { ip: enumIp }, 'Trainee');
    const annWrong = await signIn('ann', 'wrong-again', ON, { ip: enumIp }, 'Trainee');
    const tessWrong = await post(login, { portalMode: 'Trainee', username: 'TESS', password: 'wrong-again' }, ON, { ip: enumIp });
    check([asAdmin, tessAgain, annWrong, tessWrong].every(x => x.status === 401 && x.text === WRONG), `door set: on the trainee form an administrator username answers the same as a trainee or unknown one: ${[asAdmin, tessAgain, annWrong, tessWrong].map(x => x.status).join(' ')}`);
    resetCounters();
    for (let i = 0; i < u.ADMIN_CONNECTION_LIMIT + 2; i++) await signIn('tess', 'wrong-' + i, OFF, { ip: enumIp }, 'Trainee');
    const offA = await signIn('MASTERLEI', 'wrong-again', OFF, { ip: enumIp }, 'Trainee'), offB = await signIn('nobody-here', 'wrong-again', OFF, { ip: enumIp }, 'Trainee');
    check(offA.status === 401 && offA.text === offB.text, `and the same with no door set: ${offA.status} ${offB.status}`);
    // tries sent all at once cannot slip past the limits (each try is counted before it is checked)
    resetCounters();
    const burst = await Promise.all(Array.from({ length: 40 }, (_, i) => signIn('MASTERLEI', i < 30 ? 'burst-guess-' + i : MASTER_PW, OFF, { ip: '192.0.2.170' })));
    check(burst.slice(30).every(x => x.status === 429) && burst.filter(x => x.status === 401).length === u.ADMIN_CONNECTION_LIMIT, `40 administrator sign-ins sent at once from one connection: only ${u.ADMIN_CONNECTION_LIMIT} are checked: ${burst.map(x => x.status).join(',')}`);
    resetCounters();
    const knocks = await Promise.all(Array.from({ length: 40 }, (_, i) => page('/door/' + (i < 30 ? 'burst-guess-number-' + i : DOOR), ON, { ip: '192.0.2.171' })));
    check(knocks.every(isMissing), `40 door addresses sent at once from one connection: the right word at the end is refused like the rest`);
    r = await page('/door/' + DOOR, ON, { ip: '192.0.2.172' });
    check(r.status === 302, 'while another connection still gets in');
    // many wrong door words across the site: one alert, never a refusal
    resetCounters();
    sql.exec('DELETE FROM activity_log');
    for (let i = 0; i < u.DOOR_SITE_ALERT + 5; i++) await page('/door/site-wide-guess-' + i, ON, { ip: `10.${Math.floor(i / 250)}.${i % 250}.1` });
    check(sql.prepare(`SELECT COUNT(*) AS n FROM activity_log WHERE action = 'door-guessing-alert'`).get().n === 1, `${u.DOOR_SITE_ALERT} wrong door words across the site write one alert`);
    r = await page('/door/' + DOOR, ON, { ip: '10.9.9.9' });
    check(r.status === 302 && !!doorCookieFrom(r), 'and the owner\'s door still opens');
    // the older limit (10 per username and connection) still holds
    resetCounters();
    for (let i = 0; i < 10; i++) await signIn('tess', 'wrong-password-' + i, OFF, { ip: '192.0.2.210' });
    r = await signIn('tess', TESS_PW, OFF, { ip: '192.0.2.210' });
    check(r.status === 429, 'ten wrong passwords for one username from one connection: wait (as before)');
    // Unlock checks the same Master password, so it has the same limits (it had none)
    resetCounters();
    sql.exec('UPDATE site_state SET locked = 1 WHERE id = 1');
    for (let i = 0; i < u.ADMIN_CONNECTION_LIMIT; i++) r = await post(siteState, { action: 'UNLOCK', username: 'MASTERLEI', password: 'wrong-' + i }, OFF, { ip: '192.0.2.220' });
    check(r.status === 401, 'wrong Unlock passwords are refused');
    r = await post(siteState, { action: 'UNLOCK', username: 'MASTERLEI', password: MASTER_PW }, OFF, { ip: '192.0.2.220' });
    check(r.status === 429 && sql.prepare('SELECT locked FROM site_state').get().locked === 1, `and limited per connection: ${r.status}`);
    r = await post(siteState, { action: 'UNLOCK', username: 'MASTERLEI', password: MASTER_PW }, OFF, { ip: '192.0.2.221' });
    check(r.status === 200 && sql.prepare('SELECT locked FROM site_state').get().locked === 0, 'the owner on another connection unlocks');

    // with the door set: a stranger outside the door cannot use up the owner's tries
    resetCounters();
    let everyRefused = true;
    for (let i = 0; i < 45; i++) { r = await signIn('MASTERLEI', 'stranger-guess-' + i, ON, { ip: `192.0.2.${(i % 200) + 1}` }); everyRefused = everyRefused && r.status === 401 && !r.cookie; }
    check(everyRefused, 'a stranger outside the door is refused every time');
    const outsideFresh = await signIn('MASTERLEI', MASTER_PW, ON, { ip: '192.0.2.250' });
    check(outsideFresh.status === 401 && outsideFresh.text === WRONG, `and, like a site with no door, nothing per account: a fresh connection gets the plain wrong-password answer: ${outsideFresh.status}`);
    for (let i = 0; i < u.ADMIN_CONNECTION_LIMIT; i++) r = await signIn('anyone' + i, 'x', ON, { ip: '192.0.2.251' });
    r = await signIn('MASTERLEI', MASTER_PW, ON, { ip: '192.0.2.251' });
    check(r.status === 429, `and per connection, as with no door: ${r.status}`);
    r = await signIn('MASTERLEI', MASTER_PW, ON, { cookie: doorC, ip: '192.0.2.1' });
    check(r.status === 200 && /tvc_session=/.test(r.cookie), `the owner, through the door, still signs in at once (even from a connection the stranger used): ${r.status} ${r.text}`);
    for (let i = 0; i < 12; i++) await signIn('MASTERLEI', MASTER_PW, ON, { ip: '192.0.2.77' }, 'Trainee');
    r = await signIn('MASTERLEI', MASTER_PW, ON, { cookie: doorC, ip: '192.0.2.78' });
    check(r.status === 200, 'nor do wrong tries on the trainee form from elsewhere');
}

if (failures.length) { console.log(`\n${failures.length} failure(s):`); failures.forEach((f, i) => console.log(`${i + 1}. ${f}`)); process.exit(1); }
console.log('\nAdmin door check passed.');
