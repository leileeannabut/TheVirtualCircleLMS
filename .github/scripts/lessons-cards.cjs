// 📖 The Training Hub's Suites and lessons as cards (programs.html, lessons.js, lessons.css), on a phone, a small phone and a computer:
//   1. every Suite is a card on the page, closed to begin with; none is clipped, and the page never scrolls sideways
//   2. pressing a card drops its lessons open right under its row; pressing it again closes it; only one is open at a time
//   3. pressing a lesson drops it open in place, with what it covers, Start, the video, the text and its practice; it opens nothing else
//   4. a locked lesson, and every lesson for a visitor, is plain text with a lock, never a button
//   5. the search finds a Suite by its name or by a lesson's title
//   0. while it loads only one line shows; then everything comes in at once, titles capitalised and bold
//   6. a page drawn again (unlocks arriving) keeps the keyboard where it was and what was dropped open
// Usage: node .github/scripts/lessons-cards.cjs   (from the repository root; needs `npm i playwright`)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), ROOT = process.cwd();
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
const src = fs.readFileSync(path.join(ROOT, 'programs.html'), 'utf8'), index = JSON.parse(fs.readFileSync(path.join(ROOT, 'decks/data/index.json'), 'utf8'));
const KEYS = [...new Set([...src.slice(src.indexOf('const TOPIC_GROUPS')).split('];')[0].matchAll(/'([A-Z][A-Z \-]+)'/g)].map((m) => m[1]))].filter((k) => index.some((d) => d.track === k));
const BIG = 'STANDARD TRAINING', LOCKED = 'LITIGATION', n = (k) => index.filter((d) => d.track === k).length;
const me = { username: 't1', userType: 'Trainee', fullName: 'Liza Reyes' };
const api = (p) => p === '/api/me' ? { success: true, user: me }
    : p === '/api/topics' ? { success: true, topics: KEYS.map((k, i) => ({ id: i + 1, key: k, name: k, sort_order: i, payment_url: '' })), access: [{ trainee_username: 't1', topic_key: BIG, status: 'Approved' }], programs: [] }
    : p === '/api/unlocks' ? { success: true, suite: {}, lessons: {}, prices: {} } : p === '/api/certificates' ? { success: true, certificates: [] } : p === '/api/heartbeat' ? []
    : p === '/api/site-state' ? { success: true, locked: false, paused: false } : { success: false, error: 'offline test' };
const server = http.createServer((q, s) => {
    const p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
    if (p.startsWith('/api/')) { s.writeHead(200, { 'Content-Type': 'application/json' }); return s.end(JSON.stringify(api(p))); }
    const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end(); }
    s.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); s.end(fs.readFileSync(f));
});
(async () => {
    await new Promise((r) => server.listen(0, r));
    const B = 'http://localhost:' + server.address().port, browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    let passed = 0; const failures = [], ok = (what, yes, got) => { if (yes) passed++; else failures.push(what + (got === undefined ? '' : ' (' + JSON.stringify(got) + ')')); };
    await Promise.all([['phone', 390, 844], ['small phone', 320, 640], ['computer', 1280, 800]].map(async ([who, width, height]) => {
        const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: width < 700, serviceWorkers: 'block' });
        await ctx.route(/^https:/, (r) => r.fulfill({ contentType: 'text/css', body: '' }));
        await ctx.addInitScript((s) => sessionStorage.setItem('TVC_SESSION_V1', s), JSON.stringify(me));
        const p = await ctx.newPage(); p.on('pageerror', (e) => ok(who + ': page error ' + e.message, false));
        // while the Suites are on their way, one line shows and nothing else (the tools' title used to be drawn over it); then the page comes in whole
        let go; const wait = new Promise((r) => { go = r; }); await p.route('**/api/topics', async (r) => { await wait; await r.continue(); });
        await p.goto(B + '/programs.html'); await p.waitForTimeout(500);
        const shown = () => p.evaluate(() => [...document.getElementById('idx-wrap').children].filter((e) => e.getClientRects().length).map((e) => e.id || e.className));
        ok(who + ': while it loads, only the loading line shows', String(await shown()) === 'idx-topics' && /^Loading/.test((await p.innerText('#idx-topics')).trim()), await shown()); go();
        await p.waitForSelector('.sc'); ok(who + ': then the welcome, the Suites and the tools, together', (await shown()).includes('idx-hi') && (await shown()).includes('idx-topics'), await shown());
        ok(who + ': the video is apart from the welcome, with shortcut cards under it', await p.locator('#idx-film .fd-film').count() === 1 && await p.locator('#idx-welcome .fd-film').count() === 0 && await p.locator('#idx-quick .iq').count() >= 3);
        ok(who + ': a trainee is invited to the VA community, in a new tab, with nothing cut off', await p.$eval('#idx-circle', (a) => a.href === 'https://thevirtualcircle.pages.dev/join' && a.target === '_blank' && /noopener/.test(a.rel) && !!a.offsetParent && a.scrollWidth <= a.clientWidth + 1).catch(() => false));
        ok(who + ': titles have a capital on each word, and are extra bold', await p.$$eval('#idx-wrap h2, #idx-wrap h3, .sc-t b', (l) => l.every((e) => { const c = getComputedStyle(e); return c.textTransform === 'capitalize' && +c.fontWeight >= 800; })));
        await p.waitForTimeout(1200);
        const cards = await p.$$eval('.sc', (l) => l.map((c) => ({ open: c.getAttribute('aria-expanded'), cut: c.scrollWidth > c.clientWidth + 1 || c.scrollHeight > c.clientHeight + 1, h: c.offsetHeight, name: c.querySelector('b').textContent })));
        ok(who + ': every Suite is a card, closed to begin with', cards.length === KEYS.length && cards.every((c) => c.open === 'false') && !await p.$('#tp-detail'), cards.length + ' of ' + KEYS.length);
        ok(who + ': no card is clipped', cards.every((c) => !c.cut && c.h >= 48), cards.filter((c) => c.cut || c.h < 48));
        const wide = () => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        ok(who + ': no sideways scrolling', await wide() <= 0, await wide());

        const card = (k) => p.locator(`.sc[data-key="${k}"]`);
        await card(BIG).click();
        const at = await p.evaluate((k) => { const c = document.querySelector(`.sc[data-key="${k}"]`), d = document.getElementById('tp-detail'), a = c.getBoundingClientRect(), b = d.getBoundingClientRect(), g = c.parentElement.getBoundingClientRect(); return { open: c.getAttribute('aria-expanded'), gap: b.top - a.bottom, full: Math.abs(b.width - g.width) < 2 }; }, BIG);
        ok(who + ': its lessons drop open under its own row, the full width', at.open === 'true' && at.gap >= 0 && at.gap < 60 && at.full, at);
        ok(who + ': every lesson is a button', await p.locator('#tp-detail button.tp-lo').count() === n(BIG));
        const les = p.locator('#tp-detail button.tp-lo').nth(1), slug = await les.getAttribute('data-slug');
        await les.click(); await p.waitForSelector('.lc.on .lc-in');
        ok(who + ': a lesson drops open on this page', new URL(p.url()).pathname === '/programs.html' && await les.getAttribute('aria-expanded') === 'true');
        ok(who + ': with what it covers, Start, the video and its practice', await p.locator('.lc.on .lc-in li').count() > 1
            && (await p.getAttribute('.lc.on .tp-btn.gold', 'href')).startsWith('/decks/deck.html?d=' + slug) && await p.locator('.lc.on a[href*="play=1"]').count() === 1 && await p.locator('.lc.on .lc-pr a').count() > 0);
        await p.click('.lc.on [data-lc-text]'); ok(who + ': and the lesson as text', (await p.textContent('.lc.on .vl-text')).length > 500);
        ok(who + ': lessons stay in order', await p.$$eval('#tp-detail .lc-h', (l) => l.map((x) => [x.getBoundingClientRect().top, x.getBoundingClientRect().left]).every((x, i, a) => !i || x[0] > a[i - 1][0] + 1 || x[1] > a[i - 1][1])));
        ok(who + ': no sideways scrolling with it open', await wide() <= 0, await wide());

        await les.focus(); await p.evaluate(() => redrawPicker());
        ok(who + ': drawn again, the keyboard and the open lesson stay', await p.evaluate((s) => document.activeElement.dataset.slug === s && !!document.querySelector('.lc.on .lc-in'), slug));
        await p.keyboard.press('Enter'); ok(who + ': pressed again, the lesson closes', await p.locator('.lc.on').count() === 0);

        await card(LOCKED).click();
        ok(who + ': opening another Suite closes the first', await p.locator('.sc[aria-expanded="true"]').count() === 1 && await p.locator('#tp-detail').count() === 1);
        const free = index.filter((d) => d.track === LOCKED && d.free).length;
        ok(who + ': its locked lessons are not buttons', await p.locator('#tp-detail button.tp-lo').count() === free && await p.locator('#tp-detail .lc.lk').count() === n(LOCKED) - free);
        ok(who + ': nor is any lesson for a visitor', await p.evaluate((k) => !/<button|<a /.test(lessonRow(TRACK_DECKS[k][0], { isPublic: true })), BIG));
        await card(LOCKED).click(); ok(who + ': pressed again, the Suite closes', !await p.$('#tp-detail') && await p.evaluate(() => localStorage.getItem('tvc_pick')) === null);

        const word = index.find((d) => d.track === 'LEMON LAW').title; await p.fill('#tp-find', word);
        ok(who + ': a lesson\'s title finds its Suite', await p.locator('.sc:visible').count() >= 1 && await card('LEMON LAW').isVisible() && !await card(BIG).isVisible());
        await p.fill('#tp-find', 'zzzz'); ok(who + ': and no match says so', await p.isVisible('#tp-none'));
        await ctx.close();
    }));
    await browser.close(); server.close();
    if (failures.length) { console.error(failures.map((f) => '✗ ' + f).join('\n')); process.exit(1); }
    console.log(`Lesson cards test passed (${passed} checks: ${KEYS.length} Suites and their lessons drop open in place on a phone, a small phone and a computer).`);
})().catch((e) => { console.error(e); process.exit(1); });
