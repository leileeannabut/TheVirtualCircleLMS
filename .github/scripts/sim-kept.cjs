// 💾 The practice simulators never lose, mix up or double a trainee's work (simulators/email.js, email-replies.html, records.js,
// records-data.js, gcal.js, sim.js packetAccess): a reply survives a redraw, a refresh and a closed box; each person's
// Records Chase and drafts are their own; the case file's dates stay put; doing nothing scores nothing for "no mistakes";
// one press saves one result; on a phone the calendar scrolls under a finger and forms fit.
// Usage: node .github/scripts/sim-kept.cjs   (from the repository root; needs `npm i playwright`)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.cwd(), T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };
let me = { username: 'ana1', userType: 'Trainee', fullName: 'Ana Cruz', batchId: 'B1' }, suite = 'Approved', access = [], ai = false, results = [];
let fails = 0, n = 0; const ok = (what, good, more) => { n++; if (!good) { fails++; console.log('✗ ' + what + (more === undefined ? '' : ' ' + JSON.stringify(more))); } };
const api = (p, body) => {
    if (p === '/api/me') return { success: true, user: me };
    if (p === '/api/topics') return { success: true, topics: [], access };
    if (p === '/api/unlocks') return { success: true, suite: { status: suite }, lessons: {} };
    if (p === '/api/sim-results') { if (body) results.push(body); return { success: true, results: [] }; }
    if (p === '/api/gcal-reviews') return { success: true, data: null, updatedAt: null, submissions: [], list: [] };
    if (p === '/api/heartbeat') return [];
    return { success: false, error: 'off' };
};
const server = http.createServer(async (req, res) => {
    const u = new URL(req.url, 'http://x');
    if (u.pathname.startsWith('/api/')) { let b = ''; try { for await (const c of req) b += c; } catch (e) { return; /* the page was closed while it was still sending */ } let j = null; try { j = JSON.parse(b); } catch (e) { /* none */ } res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify(api(u.pathname, j))); }
    const f = path.join(ROOT, decodeURIComponent(u.pathname));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f));
});
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
    await new Promise((r) => server.listen(0, r)); const base = `http://localhost:${server.address().port}`, browser = await chromium.launch();
    const ctxOf = async (o) => { const c = await browser.newContext(Object.assign({ serviceWorkers: 'block', timezoneId: 'Asia/Manila' }, o)); await c.route((u) => !u.href.startsWith(base), (r) => r.abort()); return c; };
    const errs = [], open = async (c, url, at) => { const p = await c.newPage(); p.on('pageerror', (e) => errs.push(url + ': ' + e.message)); p.on('dialog', (d) => d.accept()); if (at) await p.clock.setFixedTime(new Date(at)); await p.goto(base + url); return p; };
    const other = () => { me = { username: 'quin2', userType: 'Trainee', fullName: 'Quinn Lee', batchId: 'B1' }; }, first = () => { me = { username: 'ana1', userType: 'Trainee', fullName: 'Ana Cruz', batchId: 'B1' }; };
    const laptop = { viewport: { width: 1366, height: 800 } }, phone = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };

    await Promise.all([(async () => {
        // ---------- Mail Sorting Room ----------
        const c = await ctxOf(laptop); let p = await open(c, '/simulators/email.html?inbox=ea'); await p.waitForFunction(() => typeof wsStart === 'function');
        await p.evaluate(() => { if (W.phase !== 'ws') wsStart(EMAIL_PACKS[Object.keys(EMAIL_PACKS)[0]]); wsAct([W.emails[0].id], 'archive'); W.open = W.emails[1].id; wsCompose(W.emails[1].id, 'reply'); });
        await wait(100); await p.click('#wsNote'); await p.keyboard.type('Dear Ms. Lee, thank you for writing.'); await p.evaluate(() => { snack('A message', false, 50); draw(); }); await wait(250);
        await p.keyboard.type(' I will call you.');
        ok('a reply survives a redraw, with the caret in place', await p.inputValue('#wsNote') === 'Dear Ms. Lee, thank you for writing. I will call you.', await p.inputValue('#wsNote'));
        await p.click('.gm-cw-h button'); await p.evaluate(() => wsCompose(W.emails[1].id, 'reply')); ok('closing the box keeps it', /I will call you/.test(await p.inputValue('#wsNote')));
        await wait(400); await p.reload(); await p.waitForFunction(() => typeof wsLoad === 'function'); await wait(300);
        await p.evaluate(() => { if (W.phase !== 'ws') wsResume(); wsCompose(W.emails[1].id, 'reply'); }); ok('a refresh keeps it', /I will call you/.test(await p.inputValue('#wsNote')));
        await p.evaluate(() => wsCompose(W.emails[2].id, 'reply')); ok('another email starts empty', await p.inputValue('#wsNote') === '');
        await p.evaluate(() => wsCompose(W.emails[1].id, 'reply')); await p.click('.gm-send'); ok('a sent reply is graded, its draft gone', await p.evaluate(() => /I will call you/.test(W.notes[W.emails[1].id]) && !(W.drafts || {})['reply:' + W.emails[1].id])); await p.close();
        // ---------- Email Replies ----------
        p = await open(c, '/simulators/email-replies.html'); await p.click('.inbox .row'); await p.fill('#draft', 'Hi there, your documents arrived today and I will review them.'); await p.reload(); await p.click('.inbox .row');
        ok('Email Replies: a refresh keeps the reply', /documents arrived/.test(await p.inputValue('#draft')));
        await p.click('.actions .orange'); await p.waitForSelector('.sim-error', { timeout: 20000 }); await p.click('text=Try this email again'); ok('and so does a scoring error', /documents arrived/.test(await p.inputValue('#draft'))); await c.close();
    })(), (async () => {
        // ---------- Calendar Sim ----------
        const c = await ctxOf(laptop); let p = await open(c, '/simulators/gcal.html?track=cm'); await p.waitForSelector('[data-a="check"]'); await wait(500);
        const calls = () => results.filter((r) => /Calendar/.test(JSON.stringify(r))).length, was = calls();
        await p.locator('.gc-side .gc-scores [data-a="check"], .gc-side [data-a="check"]').first().click(); await wait(700); ok('one press of Check saves one result', calls() - was === 1, calls() - was); await c.close();
        const m = await ctxOf(phone); p = await open(m, '/simulators/gcal.html?track=cm'); await p.waitForSelector('.wk-col'); await wait(500);
        if (await p.$('.gc-side:not(.off) [data-a="panel"]')) { /* as it opens */ }
        await p.evaluate(() => { const q = document.querySelector('#gc-panel [data-a="req-go"]'); if (!q) document.querySelector('[data-a="panel"][data-p="reqs"], [data-a="panel"]').click(); }); await p.waitForSelector('#gc-panel [data-a="req-go"]');
        await p.locator('#gc-panel [data-a="req-go"]').first().click(); await wait(400);
        const col = await p.evaluate(() => { const x = document.querySelector('.wk-col').getBoundingClientRect(), e = document.elementFromPoint(innerWidth / 2, 420); return { w: x.width, on: !!(e && e.closest('.wk-col')) }; }); ok('Show on calendar shows the calendar on a phone', col.on && col.w > 100, col);
        const cdp = await m.newCDPSession(p), touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }), at = () => p.evaluate(() => { let e = document.querySelector('.wk-col'), t = 0; while (e) { t += e.scrollTop || 0; e = e.parentElement; } return t; });
        const t0 = await at(); await touch('touchStart', 200, 360); for (let y = 375; y < 640; y += 20) { await touch('touchMove', 200, y); await wait(16); } await touch('touchEnd'); await wait(500);
        ok('a finger scrolls the day', Math.abs(await at() - t0) > 60, [t0, await at()]); ok('and opens nothing', !(await p.$('.gc-pop')));
        await p.close(); await m.close();
    })()]);

    // ---------- Records Chase (its case file moves with the date, so the clock is set) ----------
    await (async () => {
        const c = await ctxOf(laptop), D1 = '2026-12-29T10:00:00+08:00', D2 = '2027-01-12T10:00:00+08:00', key = 'TVC_RECORDS_V1:ana1';
        let p = await open(c, '/simulators/records.html', D1); await p.waitForSelector('#mr-pane'); const dol = await p.evaluate(() => MR_SCENARIO.client.dol);
        await p.evaluate(() => MR.finish()); await wait(200); const rec = () => results.filter((r) => /Medical Records Requests/.test(JSON.stringify(r))).slice(-1)[0], sc = () => { const r = rec(); return r && (r.score != null ? r.score : r.result && r.result.score); };
        ok('an untouched collection scores 0', sc() === 0, sc());
        await p.evaluate((k) => { const s = JSON.parse(localStorage.getItem(k)); s.log.push({ date: s.today, text: 'ANA WAS HERE' }); localStorage.setItem(k, JSON.stringify(s)); }, key);
        await p.close(); p = await open(c, '/simulators/records.html', D2); await p.waitForSelector('#mr-pane'); await wait(300);
        ok('two weeks later the case file has the same dates', await p.evaluate(() => MR_SCENARIO.client.dol) === dol, [dol, await p.evaluate(() => MR_SCENARIO.client.dol)]); await p.close();
        other(); p = await open(c, '/simulators/records.html', D2); await p.waitForSelector('#mr-pane'); await wait(400);
        const q = await p.evaluate(() => ({ mine: localStorage.getItem('TVC_RECORDS_V1:quin2') || '', ana: localStorage.getItem('TVC_RECORDS_V1:ana1') || '', dol: MR_SCENARIO.client.dol }));
        ok('the next person starts their own collection, with today\'s dates', q.mine && !/ANA WAS HERE/.test(q.mine) && /ANA WAS HERE/.test(q.ana) && q.dol !== dol, [!!q.mine, q.dol]); await p.close();
        first(); p = await open(c, '/simulators/records.html', D2); await p.waitForSelector('#mr-pane'); await wait(500);
        ok('and the first person comes back to theirs', await p.evaluate((k) => MR_SCENARIO.client.dol + '|' + /ANA WAS HERE/.test(localStorage.getItem(k)), key) === dol + '|true');
        await Promise.all([p.waitForNavigation(), p.evaluate(() => MR.restart())]); await p.waitForSelector('#mr-pane'); await wait(300); ok('starting over opens the case on today\'s dates', await p.evaluate(() => MR_SCENARIO.client.dol) !== dol); await c.close();
        const m = await ctxOf(phone); p = await open(m, '/simulators/records.html', D1); await p.waitForSelector('#mr-pane'); await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /New request/i.test(x.textContent)); b.click(); }); await wait(300);
        for (const s of await p.$$('.lx-form select')) await s.selectOption({ index: 1 }).catch(() => {}); await wait(300);
        const w = await p.evaluate(() => [document.querySelectorAll('.lx-form select').length, document.documentElement.scrollWidth]); ok('the New Request form fits a phone', w[0] > 0 && w[1] <= 391, w);
        // ---------- who may build packets ----------
        const may = () => p.evaluate(() => Sim.packetAccess()); access = []; ok('the Full Suite opens Packet Assembly', await may() === true); access = [{ topic_key: 'CM TRAINING', status: 'Suspended' }]; ok('not a Suite an administrator suspended', await may() === false);
        access = []; suite = ''; ok('nor a trainee with neither', await may() === false); await m.close();
    })();
    ok('no page errors', !errs.length, errs.slice(0, 4)); await browser.close(); server.close();
    console.log(fails ? `${fails} of ${n} failed` : `✓ practice work is kept, each person's own, and saved once (${n} checks)`); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
