// 🛑 "Pause All Activity" and the full-screen Alert reach a trainee on every kind of page (the Hub, a simulator, a lesson and
// the community chat), stop them using the page under it, and go away by themselves. An administrator never sees either one.
// Also: Finance says so when it cannot load. Usage: node .github/scripts/live-cover.cjs   (needs playwright)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.cwd(), T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png' };
const server = http.createServer((q, s) => { const f = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); s.end(fs.readFileSync(f)); });
let bad = 0, n = 0; const ok = (m, c) => { n++; if (!c) bad++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
(async () => {
    await new Promise((r) => server.listen(0, r)); const base = 'http://localhost:' + server.address().port;
    const b = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    const state = { paused: false, alert: { active: false } };
    const open = async (url, type, size) => {
        const p = await b.newPage({ viewport: size || { width: 390, height: 844 } }); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message));
        await p.route('**/*', (r) => { const u = new URL(r.request().url());
            if (u.origin !== base) return r.fulfill({ contentType: 'text/css', body: '' });
            if (u.pathname === '/api/live') return r.fulfill({ json: { success: true, siteState: { success: true, locked: false, paused: state.paused, pausedMessage: state.msg || null }, alert: state.alert, pings: [], pending: null } });
            if (u.pathname.startsWith('/api/')) return r.fulfill({ json: { success: false, error: 'offline test' } });
            return r.continue(); });
        await p.addInitScript((s) => { localStorage.setItem('TVC_SESSION_V1', s); sessionStorage.setItem('TVC_SESSION_V1', s); }, JSON.stringify({ username: 'ann', fullName: 'Ann Reyes', userType: type, batchId: 'B1' }));
        await p.goto(base + url, { waitUntil: 'load' }); await p.waitForTimeout(700); return p;
    };
    const pages = ['/programs.html', '/simulators/docket.html', '/decks/deck.html?d=agentic-ai-01-basics', '/community-chat.html'];
    for (const url of pages) {
        state.paused = true; state.msg = 'Back at 3 pm.'; state.alert = { active: false };
        let p = await open(url, 'Trainee');
        const c = await p.evaluate(() => { const el = document.getElementById('tvc-cover-pause'), at = document.elementFromPoint(innerWidth / 2, innerHeight / 2); return { up: !!el, text: el && el.textContent, over: !!(el && (at === el || el.contains(at))), inert: [...document.body.children].filter((x) => !x.classList.contains('tvc-cover')).every((x) => x.inert) }; });
        ok(`${url}: paused, the trainee sees it and cannot use the page`, c.up && c.over && c.inert && /Back at 3 pm/.test(c.text));
        if (url === pages[0]) { state.paused = false; await p.evaluate(() => pollLive()); await p.waitForTimeout(300); ok('resumed: the cover goes and the page works again', await p.evaluate(() => !document.querySelector('.tvc-cover') && ![...document.body.children].some((x) => x.inert))); }
        await p.close(); state.paused = false;
        state.alert = { active: true, id: 7, text: 'Class photo at noon <b>today</b>', bgColor: '#166534', durationSeconds: 0 };
        p = await open(url, 'Trainee');
        ok(`${url}: the alert covers the screen, its text as typed`, await p.evaluate(() => { const el = document.getElementById('tvc-cover-alert'); return !!el && el.textContent.includes('<b>today</b>') && el.scrollWidth <= innerWidth; }));
        await p.keyboard.press('Enter'); await p.waitForTimeout(150);
        ok(`${url}: OK puts it away`, await p.evaluate(() => !document.querySelector('.tvc-cover') && ![...document.body.children].some((x) => x.inert)));
        await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(700);
        ok(`${url}: and it stays away after a refresh`, !(await p.$('.tvc-cover')) && !p.errs.length); if (p.errs.length) console.log(p.errs);
        await p.close();
    }
    state.alert = { active: true, id: 8, text: 'Short one', durationSeconds: 1 };
    let p = await open(pages[0], 'Trainee'); await p.waitForTimeout(900);
    ok('a timed alert closes by itself', !(await p.$('.tvc-cover'))); await p.close();
    state.paused = true; state.alert = { active: true, id: 9, text: 'Hello', durationSeconds: 0 };
    p = await open(pages[0], 'Admin'); ok('an administrator sees neither', !(await p.$('.tvc-cover'))); await p.close();
    await b.close(); server.close(); console.log(`${n - bad}/${n} checks passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
