// Admin Control Portal (core.html), signed in as an administrator, with the API answered by a small made-up school.
// It presses what an admin presses and fails when a control does nothing or the page asks the server for too much:
//   1. every Control Directory "Open →" goes somewhere, every ⓘ opens its guide, every tab and menu entry shows its panel
//   2. no section heading is white on the pale page
//   3. the floating Back button never sits on the last row's buttons
//   4. a click does not download everything again, and timers do not pile up
//   5. the clock does not rebuild its text every second, and hidden tables are not drawn
//   6. Program Access draws a page of trainees, shows no Grant list, and waits while you type
// Usage: node .github/scripts/admin-portal.cjs   (from the repository root; needs `npm i playwright`)
const { chromium } = require('playwright');
const http = require('http'); const fs = require('fs'); const path = require('path');
const ROOT = process.cwd();
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };

// ----- the made-up school -----
const TRAINEES = 60;
const users = [{ id: 1, username: 'ADMIN1', fullName: 'System Administrator', email: 'admin@example.com', userType: 'Admin', status: 'Approved' }];
const topics = ['STANDARD TRAINING', 'CM TRAINING', 'PROPERTY DAMAGE', 'MEDSUM AND DEMAND', 'LIEN NEGOTIATION'].map(k => ({ key: k, name: k }));
const access = [];
for (let i = 0; i < TRAINEES; i++) {
    const n = String(i).padStart(2, '0');
    users.push({ id: 100 + i, username: 'T' + n, fullName: 'Trainee ' + n, email: 't' + n + '@example.com', userType: 'Trainee', status: 'Approved' });
    access.push({ trainee_username: 'T' + n, topic_key: 'STANDARD TRAINING', status: 'Approved', requested_at: '2026-11-03 08:00:00' },
        { trainee_username: 'T' + n, topic_key: 'CM TRAINING', status: 'Approved', requested_at: '2026-11-03 08:00:00' });
}
const submissions = [1, 2, 3].map(i => ({ id: i, trainee_name: 'Trainee 0' + i, activity_title: 'Activity', submitted_at: '2026-12-01 08:00:00', answers: [], status: 'Graded', score: 90, auto_score: null }));
const NONE = { PHP: 0, USD: 0, count: 0 };
function api(method, p) {
    if (method !== 'GET') return { success: true };
    if (p === '/api/users') return users;   // nobody waiting for a log-in approval
    if (p === '/api/topics') return { success: true, topics, access };   // nobody waiting for a program
    if (p === '/api/heartbeat') return [{ username: 'ADMIN1', full_name: 'System Administrator', user_type: 'Admin', last_seen: new Date().toISOString() }];
    if (p === '/api/activities') return { success: true, activities: [] };
    if (p === '/api/submissions') return { success: true, submissions };
    if (p === '/api/progress') return { success: true, scope: 'admin', totalActivities: 0, summary: { activeTrainees: TRAINEES, totalSubmissions: 3, avgBatchScore: null, pendingGrades: 0 }, trainees: [] };
    if (p === '/api/leaderboard') return { success: true, leaderboard: [] };
    if (p === '/api/activity-logs' || p === '/api/server-logs') return { success: true, logs: [] };
    if (p === '/api/site-state') return { success: true, locked: false, paused: false };
    if (p === '/api/live') return { success: true, siteState: { success: true, locked: false, paused: false }, alert: null, pings: [], pending: [] };
    if (p === '/api/chat') return { success: true, waiting: 2, unread: 0 };
    if (p === '/api/alert') return { success: true, alert: null };
    if (p === '/api/announcement') return { success: true, text: '' };
    if (p === '/api/program-progress') return { success: true, programs: [], trainees: [] };
    if (p === '/api/revoke-user') return { success: true, jobs: [] };
    if (p === '/api/unlocks') return { success: true, unlocks: [], requests: [] };
    if (p === '/api/payments') return { success: true, payments: [], ledger: [], summary: { pending: 0, byMonth: {}, byMethod: {}, byKind: { suite: NONE, topic: NONE }, all: NONE, month: NONE, today: NONE, refunded: NONE, pendingAmount: NONE }, settings: {}, prices: {} };
    return { success: false, error: 'offline test' };
}
const server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x');
    if (u.pathname.startsWith('/api/')) { res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify(api(req.method, u.pathname))); }
    let f = path.join(ROOT, decodeURIComponent(u.pathname)); if (f.endsWith('/')) f += 'index.html';
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f));
});

(async () => {
    await new Promise(r => server.listen(0, r));
    const base = `http://localhost:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    const failures = []; let passed = 0;
    const check = (ok, m) => { if (ok) passed++; else { failures.push(m); console.log('FAIL ' + m); } };

    async function open(vp, hash, who) {
        const ctx = await browser.newContext({ viewport: vp, serviceWorkers: 'block' });
        await ctx.addInitScript((s) => {
            sessionStorage.setItem('TVC_SESSION_V1', JSON.stringify(s));
            // every repeating timer the page starts, and whether it was stopped
            const live = new Set(), si = window.setInterval, ci = window.clearInterval;
            window.setInterval = function () { const id = si.apply(this, arguments); live.add(id); return id; };
            window.clearInterval = function (id) { live.delete(id); return ci.apply(this, arguments); };
            window.__timers = () => live.size;
        }, { username: who || 'ADMIN1', fullName: 'System Administrator', userType: 'Admin' });
        const page = await ctx.newPage(); page.api = [];
        page.on('request', r => { const u = new URL(r.url()); if (u.pathname.startsWith('/api/')) page.api.push(r.method() + ' ' + u.pathname); });
        page.on('pageerror', e => check(false, `page error at ${page.url().replace(base, '')}: ${e.message}`));
        page.on('dialog', d => d.dismiss().catch(() => {}));
        await page.goto(base + '/core.html' + (hash === undefined ? '#master' : hash), { waitUntil: 'load' });
        await page.waitForFunction(() => { const mc = document.getElementById('master-control-page'); return mc && mc.classList.contains('open') && document.querySelector('.mc-pane.active') && !document.documentElement.classList.contains('mc-opening'); }, null, { timeout: 15000 });
        await page.waitForSelector('#ov-directory .ov-tool', { timeout: 15000 });
        await page.waitForTimeout(1500);
        return { ctx, page };
    }
    const pane = (page) => page.evaluate(() => { const mc = document.getElementById('master-control-page'); const a = document.querySelector('.mc-pane.active');
        return (mc && mc.classList.contains('open') ? 'mc:' + (a ? a.id : '') : 'view:' + ([...document.querySelectorAll('[id^="view-"]')].filter(v => v.offsetParent).map(v => v.id)[0] || '')); });
    const count = (page, what) => page.api.filter(a => a === what).length;

    // ---------- 1. Open →, ⓘ, tabs, the menu ----------
    {
        let { ctx, page } = await open({ width: 1885, height: 945 });
        const rows = await page.evaluate(() => [...document.querySelectorAll('#ov-directory .ov-tool')].map(b => b.dataset.open));
        check(rows.length >= 6, `the Control Directory lists its features (found ${rows.length})`);
        for (const id of rows) {
            if (new URL(page.url()).pathname !== '/core.html' || await pane(page) !== 'mc:admin-dash-overview') { await ctx.close(); ({ ctx, page } = await open({ width: 1885, height: 945 })); }
            const before = await pane(page), url = page.url();
            await page.locator(`#ov-directory .ov-tool[data-open="${id}"]`).click();
            await page.waitForTimeout(700);
            const after = new URL(page.url()).pathname === '/core.html' ? await pane(page) : 'page:' + new URL(page.url()).pathname;
            check(after !== before, `Control Directory: "Open →" on "${id}" goes somewhere (stayed on ${before})`);
        }
        await ctx.close(); ({ ctx, page } = await open({ width: 1885, height: 945 }));
        for (const id of rows) {
            const b = page.locator(`#ov-directory .ov-info[data-guide="${id}"]`);
            await b.scrollIntoViewIfNeeded(); await b.click(); await page.waitForTimeout(250);
            const g = await page.evaluate(() => { const p = document.getElementById('mc-guide-pop'); if (!p || !p.classList.contains('open')) return null; const r = p.getBoundingClientRect(); return { on: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, steps: p.querySelectorAll('ol li').length }; });
            check(!!g && g.on && g.steps > 0, `Control Directory: ⓘ on "${id}" opens its guide on screen (${JSON.stringify(g)})`);
            await page.keyboard.press('Escape'); await page.waitForTimeout(100);
        }
        // Members' two tabs across the top, from each other
        await page.evaluate(() => mcGo('registrations')); await page.waitForTimeout(300);
        for (const tab of ['program-access', 'registrations', 'program-access']) {
            await page.locator(`.mc-pane.active [data-pa-tab="${tab}"]`).click(); await page.waitForTimeout(400);
            check(await pane(page) === 'mc:admin-dash-' + tab, `the "${tab}" tab shows its panel (showing ${await pane(page)})`);
            check(await page.locator(`.mc-pane.active [data-pa-tab="${tab}"].on`).count() === 1, `the "${tab}" tab is marked as the open one`);
        }
        // the menu on the left, starting from the Dashboard each time
        for (const [mc, want] of [['registrations', 'mc:admin-dash-registrations'], ['program-access', 'mc:admin-dash-program-access'], ['access', 'mc:admin-dash-access'], ['activity-logs', 'mc:admin-dash-activity-logs'], ['announce', 'mc:admin-dash-announce']]) {
            await page.evaluate(() => mcGo('overview')); await page.waitForTimeout(200);
            await page.locator(`#sidebar-admin [data-mc="${mc}"]`).click(); await page.waitForTimeout(400);
            check(await pane(page) === want, `menu "${mc}" from the Dashboard shows ${want} (showing ${await pane(page)})`);
        }
        // an ordinary admin sees three groups, the Master Account four; one job, one entry: tabs of a tool are found by searching only
        const heads = (p) => p.evaluate(() => [[...document.querySelectorAll('#admin-nav .admin-nav-group')], [...document.querySelectorAll('#ov-directory h3')]].map(l => l.map(h => h.textContent).join(' | ')));
        let h2 = await heads(page);
        check(h2[0] === 'Members | Messages & Support | System' && h2[1] === h2[0], `an ordinary admin sees Members, Messages & Support and System only (${h2.join(' / ')})`);
        {
            const m = await open({ width: 1366, height: 768 }, '', 'MASTERLEI'); h2 = await heads(m.page);
            check(h2[0] === 'Members | Messages & Support | Payments & Growth | System' && h2[1] === h2[0], `the Master Account sees the four groups (${h2.join(' / ')})`);
            const list = () => m.page.evaluate(() => [[...document.querySelectorAll('#ov-directory .ov-tool')].map(b => b.dataset.open), [...document.querySelectorAll('#admin-nav [data-open]')].map(b => b.dataset.open).filter(x => x !== 'overview')]);
            const [names, menu] = await list();
            check(new Set(names).size === names.length && names.join() === menu.join() && names.length <= 17, `each tool is listed once, the same in the menu and on the dashboard (${names.length}: ${names.join(', ')})`);
            check(!names.some(n => /^fin-|^funnels$|^users$|^monitoring$|^online-activity$/.test(n)), 'no tab of a tool has a line of its own');
            check(await m.page.evaluate(() => document.getElementById('admin-stat-chats').textContent + '/' + document.getElementById('chat-wait-badge-side').textContent) === '2/2', 'the chats waiting for a person are counted on the dashboard and in the menu');
            for (const [q, id, want] of [['payment & email', 'fin-monitor', 'mc:admin-dash-finance'], ['accounts', 'users', 'mc:admin-dash-program-access']]) {
                await m.page.evaluate(() => mcGo('overview')); await m.page.fill('#ov-dir-find', q);
                await m.page.locator(`#ov-directory .ov-tool[data-open="${id}"]`).click(); await m.page.waitForTimeout(500);
                check(await pane(m.page) === want, `"Find a tool" still finds ${id} (${await pane(m.page)})`);
            }
            await m.page.locator('#admin-nav [data-open="finance"]').click(); await m.page.waitForTimeout(500);
            check(await pane(m.page) === 'mc:admin-dash-finance', `Finance opens its own panel (${await pane(m.page)})`);
            await m.page.locator('#admin-nav [data-open="growth"]').click(); await m.page.waitForURL(/growth/, { timeout: 8000 }).catch(() => {});
            check(new URL(m.page.url()).pathname === '/growth.html', `Growth Tools opens from the menu (${m.page.url()})`);
            await m.page.goto(base + '/core.html#monitoring'); await m.page.waitForURL(/live\.html/, { timeout: 8000 }).catch(() => {});
            check(new URL(m.page.url()).pathname === '/live.html', `an old link to Who's Online opens Member Monitoring (${m.page.url()})`);
            await m.ctx.close();
        }
        await page.locator('#nav-admin-grades').click(); await page.waitForTimeout(700);
        check((await pane(page)).startsWith('view:view-admin-grades'), `menu "Grades & Progress" shows the grades view (showing ${await pane(page)})`);

        // ---------- 2. headings can be read ----------
        await page.evaluate(() => mcGo('overview')); await page.waitForTimeout(300);
        const pale = await page.evaluate(() => [...document.querySelectorAll('#master-control-page .mc-section-title')].map(h => {
            const c = getComputedStyle(h), m = c.color.match(/[\d.]+/g).map(Number), bg = c.backgroundImage === 'none' && /rgba?\(0, 0, 0, 0\)|transparent/.test(c.backgroundColor);
            const lum = [0, 1, 2].map(i => { const v = m[i] / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
            return { text: h.textContent.trim().slice(0, 30), lum, bg }; }).filter(h => h.bg && h.lum > 0.3));
        check(pale.length === 0, `section headings are dark enough to read on the page (too pale: ${pale.map(h => h.text).join(', ')})`);
        check(await page.locator('#master-control-page .mc-section-title').count() >= 5, 'the section headings were found');

        // ---------- 4. requests and timers ----------
        await page.evaluate(() => mcGo('overview')); await page.waitForTimeout(5000);
        const timers = await page.evaluate(() => window.__timers());
        page.api.length = 0;
        await page.evaluate(() => mcGo('registrations')); await page.waitForTimeout(4500); page.api.length = 0;
        await page.locator('.mc-pane.active [data-pa-tab="registrations"]').click(); await page.waitForTimeout(500);
        check(page.api.filter(a => !/\/api\/(live|heartbeat)$/.test(a)).length === 0, `pressing the tab already open asks the server for nothing (asked: ${page.api.join(', ')})`);
        page.api.length = 0;
        await page.locator('#admin-nav [data-mc="access"]').click(); await page.waitForTimeout(800);
        check(!page.api.some(a => /GET \/api\/(users|submissions|activities|topics)$/.test(a)), `opening Site Lock does not download the users, submissions, activities or topics again (asked: ${page.api.join(', ')})`);
        page.api.length = 0;
        await page.locator('#admin-nav [data-mc="program-access"]').click(); await page.waitForTimeout(1200);
        check(count(page, 'GET /api/users') <= 1 && count(page, 'GET /api/submissions') === 0, `opening Program Access asks for the users once and never for every submission (asked: ${page.api.join(', ')})`);
        for (let i = 0; i < 4; i++) for (const tab of ['overview', 'registrations', 'program-access', 'activity-logs', 'announce', 'access']) { await page.evaluate((t) => mcGo(t), tab); await page.waitForTimeout(60); }
        await page.evaluate(() => { openAccessRequests(); mcGo('overview'); }); await page.waitForTimeout(1500);
        const timersAfter = await page.evaluate(() => window.__timers());
        check(timersAfter <= timers, `moving between panels 30 times leaves no extra repeating timers (${timers} before, ${timersAfter} after)`);

        // ---------- 5. the clock, and tables nobody can see ----------
        const clock = await page.evaluate(async () => { const el = document.getElementById('live-clock'); if (!el) return null; const node = el.firstChild, was = el.textContent; let rebuilt = 0;
            const mo = new MutationObserver(l => l.forEach(m => { if (m.type === 'childList') rebuilt++; })); mo.observe(el, { childList: true });
            await new Promise(r => setTimeout(r, 2300)); mo.disconnect(); return { same: el.firstChild === node, moved: el.textContent !== was, rebuilt }; });
        check(clock && clock.moved, `the clock ticks (${JSON.stringify(clock)})`);
        check(clock && clock.same && clock.rebuilt === 0, `the clock changes its text in place, not by rebuilding it every second (${JSON.stringify(clock)})`);
        await ctx.close();
    }
    {   // the page as it loads: the old grading table is hidden, so it is neither downloaded nor drawn
        const { ctx, page } = await open({ width: 1885, height: 945 });
        const t = await page.evaluate(() => { const b = document.getElementById('admin-submissions-body'); return b ? { hidden: !!b.closest('[hidden]'), rows: b.querySelectorAll('tr').length } : null; });
        if (t && t.hidden) {
            check(t.rows === 0, `the hidden grading table is not drawn (${t.rows} rows)`);
            check(count(page, 'GET /api/submissions') === 0, `the page does not download every submission for a table nobody can see (${count(page, 'GET /api/submissions')} times)`);
        }
        check(await page.evaluate(() => document.getElementById('admin-stat-submissions').textContent.trim()) === '3', 'the Submissions tile still shows the count');
        check(count(page, 'GET /api/users') <= 2 && count(page, 'GET /api/activities') <= 2 && count(page, 'GET /api/topics') <= 3, `opening the portal asks for each list once or twice, not over and over (${JSON.stringify(page.api.reduce((m, a) => (m[a] = (m[a] || 0) + 1, m), {}))})`);

        // ---------- 6. Program Access ----------
        await page.locator('#admin-nav [data-mc="program-access"]').click();
        await page.waitForSelector('#program-access-list .pa-first', { timeout: 10000 });
        const drawn = await page.locator('#program-access-list .pa-first').count();
        check(drawn > 0 && drawn <= 50, `Program Access draws a page of trainees first (${drawn} of ${TRAINEES})`);
        // (no Grant list beside a trainee any more: a paid Suite unlocks by itself; the row shows their use of the platform instead)
        check(await page.locator('#program-access-list .pa-grant, #program-access-list select[data-pa-fill]').count() === 0, 'no Grant list is drawn beside the trainees')
        if (await page.locator('#pa-show-all').count()) { await page.locator('#pa-show-all').click(); await page.waitForTimeout(300); }
        check(await page.locator('#program-access-list .pa-first').count() === TRAINEES, 'Show all draws every trainee');
        await page.evaluate(() => { window.__draws = 0; new MutationObserver(() => window.__draws++).observe(document.getElementById('program-access-list'), { childList: true }); });
        await page.locator('#pa-search').pressSequentially('trainee 07', { delay: 30 }); await page.waitForTimeout(700);
        const found = await page.locator('#program-access-list .pa-name').allTextContents();
        check(found.length === 1 && found[0] === 'Trainee 07', `the search finds a trainee (${found.join(', ')})`);
        check(await page.evaluate(() => window.__draws) <= 2, `typing ten letters redraws the list once, not ten times (${await page.evaluate(() => window.__draws)} redraws)`);
        await ctx.close();
    }

    // ---------- 3. the floating Back button ----------
    for (const vp of [{ width: 1366, height: 768 }, { width: 1536, height: 730 }, { width: 1885, height: 760 }, { width: 1885, height: 945 }, { width: 390, height: 844 }]) {
        const { ctx, page } = await open(vp);
        await page.waitForTimeout(1600);   // (the Back button appears about 1.5 s after load)
        const r = await page.evaluate(() => { const body = document.querySelector('.mc-pane.active').closest('.mc-body') || document.querySelector('.mc-body'); if (body) body.scrollTop = body.scrollHeight; window.scrollTo(0, document.body.scrollHeight);
            const rows = [...document.querySelectorAll('#ov-directory .ov-row:not([hidden])')], last = rows[rows.length - 1]; if (!last) return { none: true };
            const top = (el) => { const b = el.getBoundingClientRect(); const t = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return !!t && (t === el || el.contains(t)) ? '' : (t ? t.tagName + '.' + t.className : 'off screen'); };
            return { open: top(last.querySelector('.ov-tool')), info: top(last.querySelector('.ov-info')), back: !!document.querySelector('.pn-back.pn-float') }; });
        check(!r.none && !r.open && !r.info, `${vp.width}x${vp.height}: nothing sits on the last row's Open → and ⓘ once the page is scrolled to its end (${JSON.stringify(r)})`);
        if (!r.none && !r.info) {
            await page.locator('#ov-directory .ov-row:not([hidden]) .ov-info').last().click({ timeout: 5000 }).catch(e => check(false, `${vp.width}x${vp.height}: the last row's ⓘ cannot be pressed`));
            await page.waitForTimeout(250);
            check(new URL(page.url()).pathname === '/core.html' && await page.evaluate(() => { const p = document.getElementById('mc-guide-pop'); return !!p && p.classList.contains('open'); }), `${vp.width}x${vp.height}: the last row's ⓘ opens its guide and the page stays put`);
        }
        await ctx.close();
    }

    await browser.close(); server.close();
    if (failures.length) { console.log(`\n${passed} passed, ${failures.length} failure(s):`); failures.forEach((f, i) => console.log(`${i + 1}. ${f}`)); process.exit(1); }
    console.log(`Admin portal test passed (${passed} checks: every Open →, ⓘ, tab and menu entry works; headings can be read; nothing covers the last row; no repeated downloads or stacked timers).`);
})().catch(e => { console.error(e); process.exit(1); });
