// The shell (casepeer-shell.js / casepeer-shell.css): the top bar, the sidebar's menu, the Dashboard, the Cases page,
// the case band, the sections menu and the actions row. Static files, API calls answered by the test.
//   - the shell adds no <select> and no editable box (a case is saved by the position of its fields), no duplicate ids,
//     and everything it adds is .no-print
//   - a fresh sign-in lands on the Dashboard; a reload returns to the page you were on; a case left in the editor is
//     said on the Dashboard, with the way back; Log out returns to the sign-in screen
//   - the Dashboard: four tiles with real numbers (TODAY'S EVENTS stays right while another month is shown), the month
//     calendar (today marked, no empty week, the keyboard stays on the month arrows), tiles and days click through
//   - the Cases page: counts, search, a markup-looking name shown as text, SOL in red when near, a row opens its case
//   - the case: the band follows the name and the date of loss, the status menu changes the case's own status dropdown
//     (arrow keys work in it), the sidebar's sections mirror the tabs both ways, the tabs are one row, the actions row
//     lifts a section's own buttons only (never a row's), and the open section keeps its room on a laptop screen
//   - the top bar: every icon has a name and does something, stays in reach beside the Call Simulator, its popovers open
//     over the strip under it on a tablet and a phone, and nothing runs wider than the screen at 360 to 1366 px
//   - the menu on a phone is a drawer that takes and keeps the keyboard; the sidebar's rows show where the keyboard is
//   - The Virtual Circle's mark is in the top bar beside CASE CIRCLE's (1876, 1366 and 390 px); a case's labels, values,
//     tabs and card headings, and the sidebar's headings and rows, are at least the sizes and weights the owner asked for
// Fails on any page error.
// Usage: node .github/scripts/shell.cjs   (from the app's folder; needs `npm i playwright`)
const { chromium } = require('playwright');
const http = require('http'); const fs = require('fs'); const path = require('path');
const ROOT = process.cwd();
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
const server = http.createServer((req, res) => {
    let f = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname)); if (f.endsWith('/')) f += 'index.html';
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f));
});
const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
const us = (d) => `${pad(d.getUTCMonth() + 1)}/${pad(d.getUTCDate())}/${d.getUTCFullYear()}`;
// "today" is the firm's day (America/New_York), as the server would say it
const TODAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const plus = (n) => { const d = new Date(TODAY + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d; };
// this person's cases: two saved (one with a statute date 10 days away, one far off; one name that looks like markup),
// one draft; and someone else's case (an Admin's "Everyone")
const CASES = [
    { id: 11, caseId: 'CV-2026-MVA-000011', clientName: 'Alma Reyes', phase: 'Treating', isDraft: false, ownerUsername: 'ci', submittedBy: 'CI Person', dateOfLoss: '02/02/2026', solBar: us(plus(10)), canEdit: true, updatedAt: '2026-09-20 10:00:00' },
    { id: 12, caseId: 'CV-2026-MVA-000012', clientName: 'Bo <b id="xss">Chan</b>', phase: 'Intake', isDraft: false, ownerUsername: 'ci', submittedBy: 'CI Person', dateOfLoss: '03/03/2025', solBar: us(plus(400)), canEdit: true, updatedAt: '2026-09-21 10:00:00' },
    { id: 13, caseId: null, clientName: 'Zed Practice', phase: 'Intake', isDraft: true, ownerUsername: 'ci', submittedBy: 'CI Person', dateOfLoss: '03/03/2026', canEdit: true, updatedAt: '2026-09-22 10:00:00' },
    { id: 14, caseId: 'CV-2026-MVA-000014', clientName: 'Other Person', phase: 'Intake', isDraft: false, ownerUsername: 'someone', submittedBy: 'Other Trainee', dateOfLoss: '04/04/2026', solBar: us(plus(700)), canEdit: false, updatedAt: '2026-09-01 10:00:00' }
];
const EVENTS = [
    { id: 1, date: TODAY, start: '09:00', title: 'Client call: Alma Reyes', type: 'Call', source: 'user', mine: true },
    { id: 2, date: TODAY, start: '14:30', title: 'Deposition <i>prep</i>', type: 'Meeting', source: 'user', mine: true }
];
const failures = []; const fail = (m) => failures.push(m);
const SESSION = (userType) => ({ username: 'ci', fullName: 'CI Person', batchId: 'B1', userType });

(async () => {
    await new Promise(r => server.listen(0, r));
    const base = `http://localhost:${server.address().port}/`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    const calls = [];   // the /api/calendar ranges asked for
    // opts: role (null: signed out), w, h, q (query string), noShell (the shell's two files answered empty)
    async function open(opts) {
        const ctx = await browser.newContext({ viewport: { width: opts.w || 1366, height: opts.h || 768 } });
        const page = await ctx.newPage();
        page.on('pageerror', e => fail(`page error (${opts.role || 'signed out'} ${opts.w || 1366}px): ${e.message}`));
        page.on('dialog', d => d.accept());
        await page.route('**/api/**', route => {
            const u = new URL(route.request().url()), j = (o) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(o) });
            if (u.pathname === '/api/state') return j({ paused: false, locked: false, announcement: { text: 'Office closes early on Friday.' }, alert: { active: false }, ping: null });
            if (u.pathname === '/api/calendar') { const from = u.searchParams.get('from'), to = u.searchParams.get('to'); calls.push(from + '..' + to); return j({ success: true, today: TODAY, events: EVENTS.filter(e => e.date >= from && e.date <= to), deadlines: [] }); }
            if (u.pathname === '/api/case-repository' && route.request().method() === 'GET') return j({ success: true, cases: CASES });
            return j({ success: true, cases: [], results: [] });
        });
        if (opts.noShell) await page.route(/casepeer-shell\.(css|js)/, r => r.fulfill({ status: 200, contentType: /css/.test(r.request().url()) ? 'text/css' : 'text/javascript', body: '' }));
        if (opts.role) await page.addInitScript((s) => { if (!sessionStorage.getItem('TVC_SESSION_V1') && !sessionStorage.getItem('CI_SIGNED_OUT')) sessionStorage.setItem('TVC_SESSION_V1', JSON.stringify(s)); }, SESSION(opts.role));
        await page.goto(base + (opts.q || '')); await page.waitForTimeout(1800);
        return page;
    }
    const view = (page) => page.evaluate(() => window.cpShell.view());
    const go = async (page, v) => { await page.evaluate((v) => window.cpShell.go(v), v); await page.waitForTimeout(350); };
    const overflow = (page) => page.evaluate(() => ({ wide: document.documentElement.scrollWidth - innerWidth, frame: (() => { const s = document.getElementById('app-shell'); return s.scrollHeight - s.clientHeight; })(),
        out: (() => { const o = document.getElementById('cp-i-out'), r = o.getBoundingClientRect(); return !o.offsetParent || r.right > innerWidth + 0.5 || r.left < 0; })() }));
    // is the element what a click at its middle would land on?
    const onTop = (page, sel) => page.evaluate((sel) => { const e = document.querySelector(sel); if (!e || !e.offsetParent) return false; const r = e.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + Math.min(r.height / 2, 12)); return !!hit && (e === hit || e.contains(hit)); }, sel);

    /* ---------- 1. the shell adds nothing a saved case counts ---------- */
    {
        const count = (page) => page.evaluate(() => ({ sels: document.querySelectorAll('select').length, edits: document.querySelectorAll('[contenteditable="true"]').length,
            inShell: document.querySelectorAll('[id^="cp-"] select, [id^="cp-"] [contenteditable]').length,
            dup: (() => { const seen = {}, d = []; document.querySelectorAll('[id]').forEach(e => { if (seen[e.id]) d.push(e.id); seen[e.id] = 1; }); return d; })(),
            print: ['cp-topbar', 'cp-band', 'cp-actionrow', 'cp-openbar', 'cp-home', 'cp-cases'].filter(id => { const e = document.getElementById(id); return !e || !e.classList.contains('no-print'); }) }));
        for (const role of ['Trainee', 'Admin']) {
            const plain = await open({ role, noShell: true }), a = await count(plain); await plain.context().close();
            const page = await open({ role }), b = await count(page);
            if (a.sels !== b.sels || a.edits !== b.edits || b.inShell) fail(`${role}: the shell changed what a case is saved from: ${a.sels} dropdowns and ${a.edits} editable boxes without it, ${b.sels} and ${b.edits} with it (${b.inShell} inside the shell)`);
            if (b.dup.length) fail(`${role}: ids used twice with the shell: ${b.dup.join(', ')}`);
            if (b.print.length) fail(`${role}: these parts of the shell would print: ${b.print.join(', ')}`);
            // every icon button of the top bar has a name and a tooltip
            const bare = await page.evaluate(() => [...document.querySelectorAll('#cp-topbar button')].filter(x => !(x.getAttribute('aria-label') || '').trim() || !(x.title || '').trim()).map(x => x.id || x.className));
            if (bare.length) fail(`${role}: top bar buttons without an aria-label and a title: ${bare.join(', ')}`);
            const mark = await page.evaluate(() => ({ text: document.getElementById('cp-brand').textContent, svg: !!document.querySelector('#cp-brand svg.cp-mark') }));
            if (!/CASE CIRCLE/.test(mark.text) || /casepeer/i.test(mark.text) || !mark.svg) fail(`the top bar's brand should be CASE CIRCLE's own mark and name: ${JSON.stringify(mark)}`);
            await page.context().close();
        }
    }

    /* ---------- 2. signing in, the Dashboard, reloading, signing out ---------- */
    {
        const page = await open({ role: null });
        const out = await page.evaluate(() => ({ view: window.cpShell.view(), gate: document.getElementById('auth-gate').classList.contains('open') }));
        if (out.view !== 'case' || !out.gate) fail(`signed out, the sign-in screen should be up over the (blank) editor: ${JSON.stringify(out)}`);
        await page.evaluate((s) => { sessionStorage.setItem('TVC_SESSION_V1', JSON.stringify(s)); applySessionUI(); }, SESSION('Trainee'));
        await page.waitForTimeout(1500);
        if (await view(page) !== 'home') fail(`a fresh sign-in should land on the Dashboard, not "${await view(page)}"`);
        // the tiles: real numbers
        const tiles = await page.evaluate(() => [...document.querySelectorAll('#cp-tiles .cp-tile')].map(t => t.querySelector('.cp-tile-l').textContent + '=' + t.querySelector('.cp-tile-n').textContent));
        if (tiles.join('|') !== 'Saved cases=2|Drafts=1|Assigned tasks=0|Today\'s events=2') fail(`the Dashboard's tiles should count this person's saved cases, drafts, waiting tasks and today's events: ${tiles.join('|')}`);
        const tile = await page.evaluate(() => { const t = document.querySelector('.cp-tile'), cs = getComputedStyle(t), l = getComputedStyle(t.querySelector('.cp-tile-l')); const r = t.getBoundingClientRect();
            return { border: parseFloat(cs.borderTopWidth) * (r.width / t.offsetWidth), label: parseFloat(l.fontSize) * (r.width / t.offsetWidth) }; });
        if (tile.border < 1.9 || tile.label < 12.9) fail(`the Dashboard should be drawn at full size (a 2px tile border, a 13px label), not shrunk with the case editor: ${JSON.stringify(tile)}`);
        // the calendar: today is marked and carries a mark for its events; the events are listed, a title as text
        const calNow = await page.evaluate((today) => { const t = document.querySelector('#cp-cal .cp-day.today'); return { today: t && t.dataset.cpArg, marks: t ? t.querySelectorAll('.cp-marks i').length : 0, events: [...document.querySelectorAll('#cp-events .cp-evlist .n')].map(e => e.textContent), injected: !!document.querySelector('#cp-events .n i') }; }, TODAY);
        if (calNow.today !== TODAY || !calNow.marks || calNow.events.join('|') !== 'Client call: Alma Reyes|Deposition <i>prep</i>' || calNow.injected) fail(`the Dashboard's calendar should mark today (${TODAY}) with its events and list them as text: ${JSON.stringify(calNow)}`);
        // paging the months: TODAY'S EVENTS stays today's, and the keyboard stays on the arrow
        await page.focus('#cp-cal [data-cp-month="1"]');
        for (let i = 0; i < 2; i++) { await page.keyboard.press('Enter'); await page.waitForTimeout(350); }
        const paged = await page.evaluate(() => ({ focus: (document.activeElement.dataset || {}).cpMonth || document.activeElement.tagName, tile: document.querySelectorAll('#cp-tiles .cp-tile-n')[3].textContent, today: !!document.querySelector('#cp-cal .cp-day.today') }));
        if (paged.focus !== '1' || paged.tile !== '2' || paged.today) fail(`two months on: the keyboard should still be on "next month" and TODAY'S EVENTS still 2: ${JSON.stringify(paged)}`);
        // a month that fits in four weeks (February 2026 starts on a Sunday) has four rows, no empty one
        const target = 'February 2026';
        for (let i = 0; i < 240 && (await page.textContent('#cp-cal h2')) !== target; i++) {
            const now = await page.textContent('#cp-cal h2'), [mn, yr] = now.split(' '), at = Number(yr) * 12 + ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].indexOf(mn);
            await page.click(`#cp-cal [data-cp-month="${at > 2026 * 12 + 1 ? -1 : 1}"]`);
        }
        const feb = await page.evaluate(() => ({ title: document.querySelector('#cp-cal h2').textContent, cells: document.querySelectorAll('#cp-cal .cp-cal-grid > *').length, out: document.querySelectorAll('#cp-cal .cp-day.out').length }));
        if (feb.title !== target || feb.cells !== 28 || feb.out) fail(`February 2026 should be four rows of days with no empty row: ${JSON.stringify(feb)}`);
        // a reload returns to the Dashboard
        await page.reload(); await page.waitForTimeout(1800);
        if (await view(page) !== 'home') fail(`a reload on the Dashboard should return to it, not "${await view(page)}"`);
        if (await page.isVisible('#cp-openbar')) fail('with nothing in the editor the Dashboard should not say a case is open');
        // a tile goes to the Cases page on its tab; a day goes to the calendar on that day
        await page.click('#cp-tiles .cp-tile >> nth=0'); await page.waitForTimeout(300);
        if (await view(page) !== 'cases' || (await page.textContent('#cp-cases-title')) !== 'Cases | Saved') fail(`the SAVED CASES tile should open the Cases page on Saved: ${await view(page)} "${await page.textContent('#cp-cases-title')}"`);
        await page.reload(); await page.waitForTimeout(1800);
        if (await view(page) !== 'cases') fail(`a reload on the Cases page should return to it, not "${await view(page)}"`);
        await go(page, 'home');
        await page.click('#cp-cal .cp-day.today'); await page.waitForTimeout(900);
        const cal = await page.evaluate(() => ({ view: window.cpShell.view(), open: !!(document.getElementById('fc-root') && document.getElementById('fc-root').offsetParent) }));
        if (cal.view !== 'case' || !cal.open) fail(`a day of the Dashboard's calendar should open the app's calendar: ${JSON.stringify(cal)}`);

        // work typed and not saved, then the Dashboard, then a reload: the Dashboard again, saying a case is in the editor
        await page.reload(); await page.waitForTimeout(1800);
        await go(page, 'case');
        await page.click('#client-name-field'); await page.keyboard.type('Probe Person'); await page.waitForTimeout(1600);
        await page.click('#cp-brand'); await page.waitForTimeout(400);
        const covered = await page.evaluate(() => ({ view: window.cpShell.view(), bar: document.getElementById('cp-openbar').offsetParent ? document.getElementById('cp-openbar-tx').textContent : '' }));
        if (covered.view !== 'home' || !/Probe Person/i.test(covered.bar)) fail(`on the Dashboard with a case in the editor, a bar should say so: ${JSON.stringify(covered)}`);
        await page.reload(); await page.waitForTimeout(2200);
        const back = await page.evaluate(() => ({ view: window.cpShell.view(), name: document.getElementById('client-name-field').innerText.trim(), bar: document.getElementById('cp-openbar').offsetParent ? document.getElementById('cp-openbar-tx').textContent : '' }));
        if (!/Probe Person/i.test(back.name)) fail(`the typed work should come back after a reload: ${JSON.stringify(back)}`);
        if (back.view === 'home' && !/Probe Person/i.test(back.bar)) fail(`after a reload on the Dashboard, work brought back into the editor must be said there: ${JSON.stringify(back)}`);
        if (back.view === 'home') { await page.click('#cp-openbar button'); await page.waitForTimeout(400); }
        const shown = await page.evaluate(() => ({ view: window.cpShell.view(), band: document.getElementById('cp-band-title').textContent, save: !!document.querySelector('#case-actions-bar .cab-btn').offsetParent }));
        if (shown.view !== 'case' || !/Probe Person/i.test(shown.band) || !shown.save) fail(`"Return to the case" should show the case, its band and its keys: ${JSON.stringify(shown)}`);
        await page.evaluate(() => { document.getElementById('client-name-field').innerText = ''; });
        // Log out: the sign-in screen, the editor under it
        await page.evaluate(() => sessionStorage.setItem('CI_SIGNED_OUT', '1'));
        await page.click('#cp-i-out'); await page.waitForTimeout(1500);
        const gone = await page.evaluate(() => ({ view: window.cpShell.view(), gate: document.getElementById('auth-gate').classList.contains('open'), name: document.getElementById('cp-user-name').textContent }));
        if (gone.view !== 'case' || !gone.gate || gone.name) fail(`Log out (the top bar's icon) should return to the sign-in screen: ${JSON.stringify(gone)}`);
        await page.context().close();
    }

    /* ---------- 3. the Cases page ---------- */
    for (const role of ['Trainee', 'Admin']) {
        const page = await open({ role });
        await go(page, 'cases');
        const tabs = await page.evaluate(() => [...document.querySelectorAll('#cp-cases-tabs .cp-sumtab')].map(t => t.querySelector('span').textContent + '=' + t.querySelector('b').textContent).join('|'));
        const want = 'All=3|Saved=2|Drafts=1' + (role === 'Admin' ? '|Everyone=4' : '');
        if (tabs !== want || (await page.textContent('#cp-cases-title')) !== 'Cases | My cases') fail(`${role}: the Cases page's tabs should be ${want}: ${tabs} "${await page.textContent('#cp-cases-title')}"`);
        const rows = await page.evaluate(() => ({ links: [...document.querySelectorAll('#cp-cases-table .cp-link')].map(l => l.textContent), due: [...document.querySelectorAll('#cp-cases-table tbody tr')].map(r => !!r.querySelector('.cp-due')), injected: !!document.getElementById('xss') }));
        if (rows.links.join('|') !== 'Alma Reyes - 02/02/2026|Bo <b id="xss">Chan</b> - 03/03/2025|Zed Practice - 03/03/2026' || rows.injected) fail(`${role}: the Cases table should list this person's cases as "Client - DOL", a name shown as text: ${JSON.stringify(rows)}`);
        if (rows.due.join() !== 'true,false,false') fail(`${role}: only the statute date within 30 days should be red: ${rows.due.join()}`);
        await page.fill('#cp-cases-q', 'alma'); await page.waitForTimeout(250);
        const found = await page.evaluate(() => ({ n: document.querySelectorAll('#cp-cases-table tbody tr').length, count: document.getElementById('cp-cases-count').textContent, focus: document.activeElement.id }));
        if (found.n !== 1 || found.count !== '1 case' || found.focus !== 'cp-cases-q') fail(`${role}: the Cases page's search should filter the list as you type and keep the keyboard: ${JSON.stringify(found)}`);
        await page.fill('#cp-cases-q', ''); await page.waitForTimeout(200);
        if (role === 'Admin') { await page.click('#cp-cases-tabs [data-cp-tab="everyone"]'); await page.waitForTimeout(250);
            const all = await page.evaluate(() => ({ n: document.querySelectorAll('#cp-cases-table tbody tr').length, by: [...document.querySelectorAll('#cp-cases-table thead th')].map(t => t.textContent).includes('Saved by') }));
            if (all.n !== 4 || !all.by) fail(`an Admin's Everyone tab should list every case the server returned, with who saved it: ${JSON.stringify(all)}`); }
        else if (await page.locator('#cp-cases-tabs [data-cp-tab="everyone"]').count()) fail('a trainee\'s Cases page offers everyone\'s cases');
        // a row opens its case with the app's own open-case function; so does a RECENT CASES row
        await page.evaluate(() => { window.__opened = []; const real = window.caseLibraryOpen; window.caseLibraryOpen = function (kind, id) { window.__opened.push(kind + ':' + id); }; window.__realOpen = real; });
        await page.click('#cp-cases-tabs [data-cp-tab="all"]'); await page.waitForTimeout(200);
        await page.click('#cp-cases-table .cp-link >> nth=0');
        if (role === 'Admin') await page.click('#cp-recent .cp-recent-row >> nth=1');
        const opened = await page.evaluate(() => { const o = window.__opened; window.caseLibraryOpen = window.__realOpen; return o; });
        if (opened.join() !== (role === 'Admin' ? 'saved:11,saved:12' : 'saved:11')) fail(`${role}: a Cases row (and a RECENT CASES row) should open that case with the app's own function: ${opened.join()}`);
        if (role === 'Trainee' && (await page.locator('#repo-list .cl-mine-row').count()) !== 3) fail('a trainee\'s RECENT CASES should be the sidebar\'s own list of their cases');
        await page.context().close();
    }

    /* ---------- 4. the case: band, status, sections, tabs, actions ---------- */
    {
        const page = await open({ role: 'Admin' });
        await go(page, 'case');
        const fresh = await page.evaluate(() => ({ title: document.getElementById('cp-band-title').textContent, status: document.getElementById('cp-status-tx').textContent, sel: document.getElementById('phase-selector').value }));
        if (fresh.title !== 'New case' || fresh.status !== fresh.sel) fail(`an empty editor's band should say "New case" with the case's status: ${JSON.stringify(fresh)}`);
        await page.click('#client-name-field'); await page.keyboard.type('Lance, Joel');
        await page.click('#date-of-loss-field'); await page.keyboard.type('08182022'); await page.keyboard.press('Tab'); await page.waitForTimeout(500);
        const band = await page.textContent('#cp-band-title');
        if (!/^Lance, Joel - DOL 08\/18\/2022$/i.test(band)) fail(`the band should read "Lance, Joel - DOL 08/18/2022": "${band}"`);
        // the status: a menu of the case's own dropdown; the arrows walk it; choosing changes the dropdown
        await page.focus('#cp-status-btn'); await page.keyboard.press('Enter'); await page.waitForTimeout(200);
        const menu = await page.evaluate(() => { const m = document.getElementById('cp-status-menu'), sel = document.getElementById('phase-selector'); return { open: !m.hidden, role: m.getAttribute('role'), n: m.querySelectorAll('[role="menuitemradio"]').length, opts: sel.options.length, checked: (m.querySelector('[aria-checked="true"]') || {}).textContent, focus: document.activeElement.textContent, expanded: document.getElementById('cp-status-btn').getAttribute('aria-expanded') }; });
        if (!menu.open || menu.role !== 'menu' || menu.n !== menu.opts || menu.checked !== 'Intake' || menu.focus !== 'Intake' || menu.expanded !== 'true') fail(`the status menu should list the case's statuses with the current one checked and focused: ${JSON.stringify(menu)}`);
        await page.keyboard.press('ArrowDown');
        const walked = await page.evaluate(() => document.activeElement.textContent);
        await page.keyboard.press('Enter'); await page.waitForTimeout(300);
        const picked = await page.evaluate(() => ({ sel: document.getElementById('phase-selector').value, tx: document.getElementById('cp-status-tx').textContent, closed: document.getElementById('cp-status-menu').hidden, focus: document.activeElement.id }));
        if (walked !== 'Treating' || picked.sel !== 'Treating' || picked.tx !== 'Treating' || !picked.closed || picked.focus !== 'cp-status-btn') fail(`Down then Enter in the status menu should set the case to Treating and hand the keyboard back: walked to "${walked}", ${JSON.stringify(picked)}`);
        await page.click('#cp-status-btn'); await page.keyboard.press('Escape');
        if (!(await page.evaluate(() => document.getElementById('cp-status-menu').hidden && document.activeElement.id === 'cp-status-btn'))) fail('Esc should close the status menu and return to its button');

        // the sections mirror the tabs: the same names, the same one open, hidden tabs stay hidden; each presses its tab
        const mirror = () => page.evaluate(() => { const vis = (t) => getComputedStyle(t).display !== 'none' && !t.hidden; const tabs = [...document.querySelectorAll('#capture-area .case-tabs .tab-btn')].filter(vis);
            return { tabs: tabs.map(t => t.textContent.replace(/\s+/g, ' ').trim()), secs: [...document.querySelectorAll('#cp-sections .cp-sec')].map(s => s.textContent.trim()), tabOn: (tabs.find(t => t.classList.contains('active-tab')) || {}).id, secOn: [...document.querySelectorAll('#cp-sections .cp-sec.on')].map(s => 'tab-' + s.dataset.tab).join(),
                tops: [...new Set(tabs.map(t => Math.round(t.getBoundingClientRect().top)))].length, onInView: (() => { const t = tabs.find(x => x.classList.contains('active-tab')), row = t.closest('.case-tabs').getBoundingClientRect(), r = t.getBoundingClientRect(); return r.left >= row.left - 1 && r.right <= row.right + 1; })() }; });
        let m = await mirror();
        if (m.tabs.length < 12 || m.tabs.join('|') !== m.secs.join('|') || m.tabOn !== m.secOn) fail(`the sidebar's sections should be the case's tabs, the open one marked: ${JSON.stringify(m)}`);
        if (m.tops !== 1) fail(`the case's tabs should be one row (${m.tops} rows)`);
        await page.click('#cp-sections [data-tab="pd"]'); await page.waitForTimeout(400); m = await mirror();
        if (m.tabOn !== 'tab-pd' || m.secOn !== 'tab-pd' || !(await page.isVisible('#pane-pd'))) fail(`the Property Damage section row should open that tab: ${JSON.stringify(m)}`);
        if (!m.onInView) fail('the open tab should be scrolled into view in the one-row strip');
        await page.click('#tab-notes'); await page.waitForTimeout(400); m = await mirror();
        if (m.tabOn !== 'tab-notes' || m.secOn !== 'tab-notes') fail(`pressing a tab should mark the same section in the sidebar: ${JSON.stringify(m)}`);
        // a program hides tabs: the sections follow
        await page.evaluate(() => { document.getElementById('tab-liens').style.display = 'none'; }); await page.waitForTimeout(400);
        if (await page.locator('#cp-sections [data-tab="liens"]').count()) fail('a tab hidden for this program still has a section row in the sidebar');
        await page.evaluate(() => { document.getElementById('tab-liens').style.display = ''; });
        // the CASE row folds the sections away and back
        await page.click('#cp-t-case');
        if (await page.isVisible('#cp-sections')) fail('the CASE row should fold the sections away');
        await page.click('#cp-t-case');
        if (!(await page.isVisible('#cp-sections'))) fail('the CASE row should bring the sections back');

        // the actions row: the section's own buttons, each once; never a table row's
        await page.click('#cp-sections [data-tab="medical"]'); await page.waitForTimeout(300);
        await page.evaluate(() => { addChronology(); addChronology(); addChronology(); }); await page.waitForTimeout(400);
        const acts = await page.evaluate(() => ({ row: [...document.querySelectorAll('#cp-tab-actions .cp-obtn')].map(b => b.textContent.trim()), inRows: document.querySelectorAll('#pane-medical tr button.add-btn').length,
            own: [...document.querySelectorAll('#pane-medical button.add-btn')].filter(b => b.offsetParent && !b.closest('tr')).map(b => b.textContent.replace(/\s+/g, ' ').trim()) }));
        if (acts.inRows < 3 || acts.row.join('|') !== acts.own.join('|') || new Set(acts.row).size !== acts.row.length || !acts.row.some(t => /Add Medical Facility/i.test(t)) || acts.row.some(t => /Add Date/i.test(t))) fail(`the actions row should lift the Treatment section's own buttons (not each row's + Add Date): ${JSON.stringify(acts)}`);
        const before = await page.locator('#pane-medical .facility-card, #pane-medical [id^="facility"]').count();
        const rowsBefore = await page.evaluate(() => document.querySelectorAll('#pane-medical tr').length);
        await page.click('#cp-tab-actions .cp-obtn:has-text("Add Chronology Entry")'); await page.waitForTimeout(300);
        if ((await page.evaluate(() => document.querySelectorAll('#pane-medical tr').length)) <= rowsBefore) fail(`an actions-row button should press the button it stands for (+ Add Chronology Entry added nothing; ${before})`);
        // Documents: real places only
        await page.click('#cp-docs-btn');
        const docs = await page.evaluate(() => [...document.querySelectorAll('#cp-docs-menu button')].map(b => b.dataset.cp).join());
        if (docs !== 'dochub,summary') fail(`Documents should offer the Doc Hub and the Case Summary: ${docs}`);
        await page.click('#cp-docs-menu [data-cp="dochub"]'); await page.waitForTimeout(300);
        if (!(await page.isVisible('#pane-docs'))) fail('Documents > Doc Hub should open the Doc Hub tab');
        await page.context().close();
    }

    /* ---------- 5. room for the open section on a laptop, and the sidebar in a case ---------- */
    {
        const page = await open({ role: 'Trainee', w: 1366, h: 768, q: '?mock=MC-01' });
        const room = await page.evaluate(() => { const cap = document.getElementById('capture-area').getBoundingClientRect(), pane = [...document.querySelectorAll('[id^="pane-"]')].find(p => p.offsetParent).getBoundingClientRect();
            const inView = (id) => { const e = document.getElementById(id), r = e && e.getBoundingClientRect(); if (!e || !e.offsetParent) return false; const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return r.top >= 0 && r.bottom <= innerHeight && !!hit && (e === hit || e.contains(hit) || hit.contains(e)); };
            return { view: window.cpShell.view(), pane: Math.round(Math.min(cap.bottom, innerHeight) - pane.top), program: inView('lib-program-select'), timer: inView('tt-widget'), profile: inView('cp-t-case'), band: document.getElementById('cp-band-title').textContent }; });
        if (room.view !== 'case' || !/MARIA SANTOS - DOL/i.test(room.band)) fail(`a link to a library case should open on the case, its band naming the client: ${JSON.stringify(room)}`);
        // (before the shell 202px of the Profile tab showed on this screen; with the first version of the shell, 39px)
        if (room.pane < 180) fail(`at 1366x768 only ${room.pane}px of the open section shows under the case header (it should be at least 180px)`);
        if (!room.program || !room.timer || !room.profile) fail(`with a case open, the Training Program picker, the timer and the top of the sections should be on screen without scrolling the menu: ${JSON.stringify(room)}`);
        // scrolled into the section, the band is one line and the actions row is away; back at the top they return
        const bandH = () => page.evaluate(() => Math.round(document.getElementById('cp-band').getBoundingClientRect().height));
        const tall = await bandH();
        await page.evaluate(() => { document.getElementById('capture-area').scrollTop = 600; }); await page.waitForTimeout(900);
        const small = await bandH(), compact = await page.evaluate(() => document.body.classList.contains('cp-compact'));
        if (!compact || small >= tall) fail(`scrolled into the section, the band should shrink to one line (${tall}px, then ${small}px; compact ${compact})`);
        await page.evaluate(() => { document.getElementById('capture-area').scrollTop = 0; }); await page.waitForTimeout(900);
        if (await page.evaluate(() => document.body.classList.contains('cp-compact'))) fail('back at the top of the case the band should be full again');
        // the sidebar's rows show where the keyboard is
        await page.keyboard.press('Tab');
        const rings = await page.evaluate(() => ['nm-open-btn', 'fdd-open-btn', 'ac-open-btn', 'cp-row-dash', 'cp-t-work'].map(id => { const e = document.getElementById(id); e.focus(); const cs = getComputedStyle(e); return id + ':' + (e.matches(':focus-visible') && cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2); }).filter(x => /false$/.test(x)));
        if (rings.length) fail(`these sidebar rows show no focus ring for the keyboard: ${rings.join(', ')}`);
        // the shell's own rows are in the page where they are read (Tab follows the screen): the program, CASE, a section, MAIN MENU's Dashboard, Practice and its rows
        const order = await page.evaluate(() => { const ids = ['lib-program-select', 'cp-t-case', 'cp-sections', 'cp-row-dash', 'cp-t-work', 'nm-open-btn'], els = ids.map(id => document.getElementById(id));
            const dom = els.every((e, i) => !i || (els[i - 1].compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING)); const box = document.getElementById('sidebar-actions'); box.scrollTop = 0;
            const tops = els.map(e => e.getBoundingClientRect().top + box.scrollTop); return { dom, screen: tops.every((t, i) => !i || t > tops[i - 1]) }; });
        if (!order.dom || !order.screen) fail(`the sidebar's rows should be in the page in the order they are on screen: ${JSON.stringify(order)}`);
        // ...and Tab walks the whole menu top to bottom (the app's own groups are placed with CSS order, so the shell
        // steps the keyboard through them as they are on screen), on the Dashboard and with a case open; the timer,
        // kept at the menu's foot, comes last, and Tab then leaves to the account keys
        for (const v of ['home', 'case']) {
            await page.evaluate((v) => { window.cpShell.go(v); document.getElementById('sidebar-actions').scrollTop = 0; }, v); await page.waitForTimeout(300);
            await page.focus('#lib-program-select');
            const walk = [];
            for (let i = 0; i < 70; i++) {
                const at = await page.evaluate(() => { const a = document.activeElement, box = document.getElementById('sidebar-actions'); if (!box.contains(a)) return null;
                    return { id: a.id || a.className.toString().split(' ')[0] || a.tagName, y: Math.round(a.getBoundingClientRect().top + box.scrollTop), timer: !!a.closest('#tt-widget') }; });
                if (!at) break; walk.push(at); await page.keyboard.press('Tab');
            }
            const rows = walk.filter(w => !w.timer), up = rows.filter((w, i) => i && w.y < rows[i - 1].y - 2).map(w => w.id);
            if (walk.length < 6 || up.length) fail(`Tab in the sidebar (${v}) should go down the menu as it is on screen; it went back up at: ${up.join(', ') || '(only ' + walk.length + ' stops)'}`);
            const ti = walk.findIndex(w => w.timer); if (ti >= 0 && walk.slice(ti).some(w => !w.timer)) fail(`Tab in the sidebar (${v}): the timer at the menu's foot should come after the menu's rows`);
            const after = await page.evaluate(() => { const a = document.activeElement; return !!a.closest('#session-footer'); });
            if (!after) fail(`Tab in the sidebar (${v}): after the menu the keyboard should reach the account keys under it`);
            // and back up the same way
            await page.keyboard.press('Shift+Tab');
            const back = await page.evaluate(() => document.getElementById('sidebar-actions').contains(document.activeElement));
            if (!back) fail(`Shift+Tab from the account keys (${v}) should go back into the menu`);
        }
        await page.context().close();
    }

    /* ---------- 6. the top bar ---------- */
    {
        const page = await open({ role: 'Trainee', w: 1366, h: 860 });
        // each icon does what the app already did
        await go(page, 'case');
        await page.click('#cp-i-tasks'); await page.waitForTimeout(300);
        if (!(await page.isVisible('#pane-tasks'))) fail('the tasks icon should open the case\'s Tasks');
        await page.click('#cp-i-notes'); await page.waitForTimeout(300);
        if (!(await page.isVisible('#pane-notes'))) fail('the notes icon should open the case\'s Notes');
        await page.click('#cp-i-bell'); await page.waitForTimeout(200);
        const bell = await page.textContent('#cp-bell-pop');
        if (!/Office closes early on Friday/.test(bell) || !/Assigned tasks waiting \(0\)/i.test(bell)) fail(`the bell should show the announcement and the waiting tasks: ${bell.replace(/\s+/g, ' ').slice(0, 160)}`);
        await page.keyboard.press('Escape');
        await page.click('#cp-i-intake'); await page.waitForTimeout(500);
        if (!(await page.isVisible('#nm-modal'))) fail('the + icon should open New Intake');
        await page.evaluate(() => { const x = document.querySelector('#nm-modal .nm-x'); if (x) x.click(); }); await page.waitForTimeout(300);
        // the search box: matches as you type, the arrows walk them, a match opens its case
        await go(page, 'home');
        await page.fill('#cp-search-input', 'maria'); await page.waitForTimeout(400);
        const hits = await page.locator('#cp-search-results .cp-hit[data-kind]').count();
        await page.keyboard.press('ArrowDown');
        const onHit = await page.evaluate(() => document.activeElement.classList.contains('cp-hit') && document.activeElement === document.querySelector('#cp-search-results .cp-hit'));
        await page.keyboard.press('ArrowUp');
        const backInBox = await page.evaluate(() => document.activeElement.id === 'cp-search-input');
        if (!hits || !onHit || !backInBox) fail(`the search box should list matching cases and let Down / Up move between them and the box: ${JSON.stringify({ hits, onHit, backInBox })}`);
        await page.click('#cp-search-results .cp-hit[data-kind="mock"] >> nth=0'); await page.waitForTimeout(900);
        const got = await page.evaluate(() => ({ view: window.cpShell.view(), band: document.getElementById('cp-band-title').textContent }));
        if (got.view !== 'case' || !/MARIA SANTOS/i.test(got.band)) fail(`a search match should open its case: ${JSON.stringify(got)}`);
        // the Call Simulator beside the top bar: every icon still in reach
        await page.click('#cp-i-drill'); await page.waitForTimeout(700);
        const covered = [];
        for (const id of await page.evaluate(() => [...document.querySelectorAll('#cp-icons .cp-tb-btn')].filter(b => b.offsetParent).map(b => b.id))) if (!(await onTop(page, '#' + id))) covered.push(id);
        if (!(await page.evaluate(() => document.getElementById('fdd-panel').classList.contains('open'))) || covered.length) fail(`the phone icon should open the Call Simulator, the top bar's icons still in reach beside it (covered: ${covered.join(', ') || 'none'})`);
        await page.evaluate(() => fddClose());
        await page.context().close();
    }

    /* ---------- 7. no page wider than its screen; the popovers open over what is under the bar ---------- */
    for (const role of ['Trainee', 'Admin']) for (const w of [360, 390, 768, 820, 1366]) {
        const page = await open({ role, w, h: 800 });
        for (const v of ['home', 'cases', 'case']) {
            await go(page, v);
            const o = await overflow(page);
            if (o.wide > 0 || o.out || o.frame > 0) fail(`${role} at ${w}px, ${v}: ${o.wide > 0 ? `the page is ${o.wide}px wider than the screen; ` : ''}${o.out ? 'Log out is off the top bar; ' : ''}${o.frame > 0 ? `the frame under the top bar can scroll by ${o.frame}px` : ''}`);
        }
        if (role === 'Trainee' && (w === 360 || w === 820)) {
            await go(page, 'home');
            await page.click('#cp-i-bell'); await page.waitForTimeout(200);
            if (!(await onTop(page, '#cp-bell-pop .cp-pop-head'))) fail(`at ${w}px the bell's popover is under the strip below the top bar`);
            await page.keyboard.press('Escape');
            if (w <= 760) await page.click('#cp-i-search');
            await page.fill('#cp-search-input', 'maria'); await page.waitForTimeout(400);
            if (!(await onTop(page, '#cp-search-results .cp-hit'))) fail(`at ${w}px the first search match is under the strip below the top bar`);
            await page.keyboard.press('Escape');
        }
        if (role === 'Trainee' && w === 390) {
            // the Cases table: the case, its status and both dates on screen without scrolling sideways
            await go(page, 'cases');
            const t = await page.evaluate(() => { const box = document.getElementById('cp-cases-table'); return { scroll: box.scrollWidth - box.clientWidth, heads: [...box.querySelectorAll('thead th')].filter(h => h.offsetParent).map(h => h.textContent).join() }; });
            if (t.scroll > 1 || t.heads !== 'Case,Status,DOL,SOL') fail(`on a phone the Cases table should show Case, Status, DOL and SOL without scrolling sideways: ${JSON.stringify(t)}`);
            // the menu is a drawer: a dialog that takes the keyboard and keeps it, Esc closes it and hands the keyboard back
            await go(page, 'home');
            await page.click('#cp-burger'); await page.waitForTimeout(300);
            const d = await page.evaluate(() => { const sb = document.getElementById('sidebar'); return { open: document.body.classList.contains('sb-drawer-open'), role: sb.getAttribute('role'), modal: sb.getAttribute('aria-modal'), focusIn: sb.contains(document.activeElement) }; });
            if (!d.open || d.role !== 'dialog' || d.modal !== 'true' || !d.focusIn) fail(`on a phone ☰ should open the menu as a dialog and move the keyboard into it: ${JSON.stringify(d)}`);
            let left = '';
            for (let i = 0; i < 45 && !left; i++) { await page.keyboard.press('Tab'); left = await page.evaluate(() => document.getElementById('sidebar').contains(document.activeElement) ? '' : (document.activeElement.id || document.activeElement.tagName)); }
            for (let i = 0; i < 3 && !left; i++) { await page.keyboard.press('Shift+Tab'); left = await page.evaluate(() => document.getElementById('sidebar').contains(document.activeElement) ? '' : (document.activeElement.id || document.activeElement.tagName)); }
            if (left) fail(`Tab walked out of the open menu to ${left}`);
            await page.keyboard.press('Escape'); await page.waitForTimeout(250);
            const c = await page.evaluate(() => ({ open: document.body.classList.contains('sb-drawer-open'), role: document.getElementById('sidebar').getAttribute('role'), focus: document.activeElement.id }));
            if (c.open || c.role || c.focus !== 'cp-burger') fail(`Esc should close the menu and return the keyboard to ☰: ${JSON.stringify(c)}`);
        }
        if (w === 1366) {
            // ☰ hides and shows the sidebar on a wide screen
            await page.click('#cp-burger');
            if (await page.isVisible('#sidebar')) fail(`${role}: ☰ should hide the sidebar on a wide screen`);
            await page.click('#cp-burger');
            if (!(await page.isVisible('#sidebar'))) fail(`${role}: ☰ should bring the sidebar back`);
            // MAIN MENU: a group's row opens and closes it; Management holds real ways only
            await go(page, 'home');
            const menu = await page.evaluate(() => ({ rows: [...document.querySelectorAll('#sidebar-actions > .cp-row')].filter(r => r.offsetParent).map(r => r.textContent.trim()), caps: [...document.querySelectorAll('#sidebar .cp-cap')].filter(c => c.offsetParent).map(c => c.textContent) }));
            const wantRows = role === 'Admin' ? 'Dashboard|Cases|Practice|Trainer tools|Management' : 'Dashboard|Cases|Practice|Management';
            if (menu.rows.join('|') !== wantRows || menu.caps.join('|') !== 'Main menu|Recent cases') fail(`${role}: on the Dashboard the sidebar should be MAIN MENU (${wantRows}) and RECENT CASES: ${JSON.stringify(menu)}`);
            await page.click('#cp-t-manage');
            const man = await page.evaluate(() => ({ open: document.getElementById('cp-t-manage').getAttribute('aria-expanded'), rows: [...document.querySelectorAll('#cp-manage .cp-subrow')].filter(r => r.offsetParent).map(r => r.textContent.trim()) }));
            if (man.open !== 'true' || man.rows.join('|') !== 'My Dashboard|Time & billing') fail(`${role}: Management should open to My Dashboard and Time & billing: ${JSON.stringify(man)}`);
            await page.click('#cp-t-work');
            if (await page.isVisible('#nm-open-btn') || !(await page.isVisible('#tt-widget'))) fail(`${role}: the Practice row should fold its rows away (the timer stays at the foot of the menu)`);
            await page.click('#cp-t-work');
            if (!(await page.isVisible('#nm-open-btn'))) fail(`${role}: the Practice row should bring its rows back`);
        }
        await page.context().close();
    }

    /* ---------- 8. The Virtual Circle's mark in the top bar; a case read at a glance (big, bold labels and values) ---------- */
    for (const [w, h, role] of [[1876, 883, 'Admin'], [1366, 768, 'Trainee'], [390, 844, 'Admin']]) {
        const page = await open({ role, w, h, q: '?mock=MC-01' });
        await go(page, 'case');
        const tvc = await page.evaluate(() => { const bar = document.getElementById('cp-topbar'), img = bar && bar.querySelector('img[alt="The Virtual Circle"]'); if (!img) return { img: false };
            const r = img.getBoundingClientRect(), b = bar.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
            return { img: true, loaded: img.complete && img.naturalWidth > 0, w: Math.round(r.width), inBar: r.top >= b.top && r.bottom <= b.bottom && r.left >= 0 && r.right <= innerWidth, onTop: !!hit && (hit === img || img.contains(hit) || hit.closest('#cp-tvc') === img.closest('#cp-tvc')),
                afterBrand: !!(document.getElementById('cp-brand').compareDocumentPosition(img) & Node.DOCUMENT_POSITION_FOLLOWING) && r.left >= document.getElementById('cp-brand').getBoundingClientRect().right - 1 }; });
        if (!tvc.img || !tvc.loaded || tvc.w < 20 || !tvc.inBar || !tvc.onTop || !tvc.afterBrand) fail(`${w}px: The Virtual Circle's mark should show in the top bar beside CASE CIRCLE's: ${JSON.stringify(tvc)}`);
        // what is seen: the font size times every zoom on the way up (main is drawn at --main-scale, the case perhaps smaller)
        const look = await page.evaluate(() => {
            const seen = (e) => { if (!e) return null; let z = 1; for (let n = e; n && n.nodeType === 1; n = n.parentElement) z *= parseFloat(getComputedStyle(n).zoom) || 1; const cs = getComputedStyle(e);
                const lum = (c) => { const v = c.match(/[\d.]+/g).slice(0, 3).map(x => { x = x / 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
                return { text: (e.innerText || '').trim().slice(0, 24), px: Math.round(parseFloat(cs.fontSize) * z * 10) / 10, weight: Number(cs.fontWeight), contrast: Math.round((1.05) / (lum(cs.color) + 0.05) * 10) / 10 }; };
            const email = document.getElementById('client-email-field'), phone = document.querySelector('#capture-area .header-card .hdr-client .hdr-f > label + [contenteditable="true"]');
            return { label: seen(email && email.previousElementSibling), value: seen(email), hdrLabel: seen(phone && phone.previousElementSibling), hdrValue: seen(phone),
                tab: seen(document.getElementById('tab-parties')), head: seen(document.querySelector('#pane-profile .section-head')), zoom: document.body.style.getPropertyValue('--case-zoom') || '1' }; });
        const zoom = Number(look.zoom);   // (when the window is too narrow for the case, case-fit.js draws all of it smaller: the sizes asked for are before that)
        const want = [['label', look.label, 12, 700], ['value', look.value, 14.5, 600], ['hdrLabel', look.hdrLabel, 12, 700], ['hdrValue', look.hdrValue, 14.5, 600], ['tab', look.tab, 13.5, 700], ['head', look.head, 15.5, 800]];
        const small = want.filter(([, s, px, wt]) => !s || s.px < px * zoom - 0.05 || s.weight < wt).map(([k, s]) => `${k} ${JSON.stringify(s)}`);
        if (small.length) fail(`${w}px: a case's labels should be at least 12px and bold (700+), its values 14.5px and 600, the tabs 13.5px 700, a card's heading 15.5px 800: ${small.join('; ')}`);
        const faint = [['label', look.label], ['hdrLabel', look.hdrLabel]].filter(([, s]) => s && s.contrast < 4.5).map(([k, s]) => `${k} ${s.contrast}:1`);
        if (faint.length) fail(`${w}px: a case's labels should be dark enough to read (4.5:1 on white at least): ${faint.join(', ')}`);
        if (w > 760) {
            const side = await page.evaluate(() => { const f = (e) => e && { px: parseFloat(getComputedStyle(e).fontSize), weight: Number(getComputedStyle(e).fontWeight) }; return { cap: f(document.querySelector('#sidebar .lib-prog-label')), sec: f(document.querySelector('#cp-sections .cp-sec:not(.on)')) }; });
            if (!side.cap || side.cap.px < 12 || side.cap.weight < 800 || !side.sec || side.sec.px < 14 || side.sec.weight < 600) fail(`${w}px: the sidebar's headings should be 12px 800 and its rows 14px 600 at least: ${JSON.stringify(side)}`);
        }
        await page.context().close();
    }

    await browser.close(); server.close();
    if (calls.length === 0) failures.push('the Dashboard never asked the calendar for its events');
    if (failures.length) { console.error(`\n${failures.length} failure(s):`); failures.forEach((f, i) => console.error(`${i + 1}. ${f}`)); process.exit(1); }
    console.log('Shell test passed (nothing added to what a case is saved from; sign-in lands on the Dashboard and a reload returns where you were; tiles, days, Cases rows and search matches click through; the status menu, the sections, the one-row tabs and the actions row follow the case; the open section keeps its room at 1366x768; the top bar, its popovers and the phone\'s menu work by mouse and keyboard; nothing is wider than the screen from 360 to 1366px; The Virtual Circle\'s mark is in the top bar; a case\'s labels and values are big and bold).');
})().catch(e => { console.error(e); process.exit(1); });
