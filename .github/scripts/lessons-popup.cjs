// The lessons pop-up (lessons.js + lessons.css), in a real browser, on a phone and on a computer.
// On a phone, a track with many lessons used to squash every lesson card to a thin strip: titles were cut in half,
// the number circles hung off the card, "Open slides" was hidden, and a tapped lesson opened INSIDE the squashed
// card, so nothing seemed to happen. This checks, for the biggest track:
// 1. every card is as tall as what is in it (nothing clipped), its whole title shows, and its number circle is inside;
// 2. each card shows its open button (on a phone too), and the list scrolls instead of shrinking the cards;
// 3. tapping a card opens the lesson as its own page, whose "Back to Training Hub" link goes back to the Training Hub;
// 4. in the Training Hub's lesson list, a lesson's title is a button that opens THAT lesson (it used to be plain text),
//    while a locked lesson's title, and every title for a visitor, stays plain text.
// Usage: node .github/scripts/lessons-popup.cjs   (from the repository root; needs `npm i playwright`)
const { chromium } = require('playwright');
const http = require('http'); const fs = require('fs'); const path = require('path');
const ROOT = process.cwd();
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x');
    let f = path.join(ROOT, decodeURIComponent(u.pathname)); if (f.endsWith('/')) f += 'index.html';
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f));
});
const index = JSON.parse(fs.readFileSync(path.join(ROOT, 'decks/data/index.json'), 'utf8'));
const counts = {}; index.forEach((d) => { counts[d.track] = (counts[d.track] || 0) + 1; });
const TRACK = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];

(async () => {
    await new Promise(r => server.listen(0, r));
    const base = `http://localhost:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    const failures = []; const fail = (m) => failures.push(m);

    for (const [label, opts] of [
        ['phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }],
        ['small phone', { viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true }],
        ['computer', { viewport: { width: 1280, height: 800 } }]
    ]) {
        const page = await browser.newPage(opts);
        page.on('pageerror', e => fail(`${label}: page error: ${e.message}`));
        await page.route('**/api/**', r => r.fulfill({ status: 200, contentType: 'application/json', body: '{"success":false,"error":"offline test"}' }));
        await page.route(/cdn\.tailwindcss\.com|fonts\.(googleapis|gstatic)\.com/, r => r.fulfill({ contentType: 'text/css', body: '' }));
        await page.goto(base + '/programs.html', { waitUntil: 'load' });
        await page.waitForFunction(() => window.VCLessons);
        await page.evaluate(async (t) => { window.__lessonsForTest = await window.VCLessons.lessonsFor(t); }, TRACK);
        await page.evaluate((t) => window.VCLessons.open(t, 'VA Foundational Suite'), TRACK);
        await page.waitForSelector('#vl-sheet .vl-card');

        const cards = await page.$$eval('#vl-sheet .vl-card', (cs) => cs.map((c) => {
            const r = c.getBoundingClientRect(), head = c.querySelector('.vl-card-head').getBoundingClientRect();
            const num = c.querySelector('.vl-num').getBoundingClientRect(), b = c.querySelector('.vl-card-title b');
            const open = c.querySelector('.vl-open'), o = open.getBoundingClientRect();
            return { title: b.textContent, h: r.height, headH: head.height, clientH: c.clientHeight, scrollH: c.scrollHeight,
                numIn: num.top >= r.top - 0.5 && num.bottom <= r.bottom + 0.5,
                titleIn: b.getBoundingClientRect().bottom <= r.bottom + 0.5 && b.scrollWidth <= b.clientWidth + 1,
                openShown: getComputedStyle(open).display !== 'none' && o.height > 0 && o.bottom <= r.bottom + 0.5 && o.right <= r.right + 0.5 };
        }));
        if (cards.length < counts[TRACK]) fail(`${label}: ${cards.length} cards for ${counts[TRACK]} lessons`);
        cards.forEach((c) => {
            if (c.scrollH > c.clientH + 1 || c.h < c.headH) fail(`${label}: "${c.title}" is clipped (${Math.round(c.h)}px card, ${c.scrollH}px of content)`);
            if (!c.numIn) fail(`${label}: "${c.title}": its number circle hangs off the card`);
            if (!c.titleIn) fail(`${label}: "${c.title}": its title is cut off`);
            if (!c.openShown) fail(`${label}: "${c.title}": no open button shows`);
        });
        const scrolls = await page.$eval('#vl-sheet .vl-list-wrap', (w) => w.scrollHeight > w.clientHeight);
        if (!scrolls) fail(`${label}: the ${counts[TRACK]}-lesson list does not scroll (the cards are being shrunk to fit)`);

        // open the second lesson by tapping it: it opens as its own page, with "Back to Training Hub" at the top
        const second = page.locator('#vl-sheet .vl-card').nth(1);
        const wantSecond = await second.getAttribute('data-slug');
        await second.locator('.vl-card-head')[opts.hasTouch ? 'tap' : 'click']();
        await page.waitForURL((u) => u.pathname === '/decks/deck.html' && u.searchParams.get('d') === wantSecond && u.searchParams.get('from') === 'hub', { timeout: 8000 })
            .catch(() => fail(`${label}: tapping a lesson did not open its page`));
        const back = await page.waitForSelector('.dk-back', { timeout: 5000 }).then(() => page.$eval('.dk-back', (a) => ({ text: a.textContent.trim(), href: a.getAttribute('href'), shown: a.getBoundingClientRect().height > 0 }))).catch(() => null);
        if (!back || !/Back to Training Hub/.test(back.text) || back.href !== '/programs.html' || !back.shown) fail(`${label}: the lesson page has no "Back to Training Hub" link (${JSON.stringify(back)})`);
        await page.waitForSelector('#dk-stage *', { timeout: 8000 }).catch(() => fail(`${label}: the lesson page shows no slides`));
        await page.click('.dk-back');
        await page.waitForURL((u) => u.pathname === '/programs.html', { timeout: 8000 }).catch(() => fail(`${label}: "Back to Training Hub" did not go back to the Training Hub`));
        await page.waitForFunction(() => window.VCLessons);
        await page.evaluate(async (t) => { window.__lessonsForTest = await window.VCLessons.lessonsFor(t); }, TRACK);
        // 4. the Training Hub's list of lessons: a title opens its own lesson
        if (label !== 'small phone') {
            await page.evaluate(() => window.VCLessons.close());
            const res = await page.evaluate((track) => {
                __topicsCache = [{ key: track, name: 'VA Foundational Suite' }]; __pick = track;
                const decks = window.__lessonsForTest;
                const box = document.createElement('div'); box.className = 'tp-lessons'; box.id = 'lp-test'; box.style.cssText = 'position:relative;z-index:9;background:#fff';   // (over the page, not under its banners)
                box.innerHTML = '<ol class="tp-ll">' + decks.map((d) => lessonRow(d, { isAdmin: true, unlocked: true })).join('') + '</ol>'
                    + '<ol id="lp-public">' + lessonRow(decks[0], { isPublic: true }) + '</ol>';
                document.body.appendChild(box);
                return { buttons: box.querySelectorAll('.tp-ll button.tp-lo').length, publicButtons: box.querySelectorAll('#lp-public button').length };
            }, TRACK).catch((e) => ({ error: e.message }));
            if (res.error) fail(`${label}: the Training Hub's lesson list could not be drawn: ${res.error}`);
            else {
                if (res.buttons !== counts[TRACK]) fail(`${label}: ${res.buttons} of ${counts[TRACK]} lesson titles are buttons for someone who has unlocked the Suite`);
                if (res.publicButtons) fail(`${label}: a visitor's lesson title is a button`);
                if (res.buttons >= 3) {
                const third = page.locator('#lp-test .tp-ll button.tp-lo').nth(2);
                const want = await third.getAttribute('data-slug');
                await third.click();
                await page.waitForURL((u) => u.pathname === '/decks/deck.html' && u.searchParams.get('d') === want, { timeout: 8000 })
                    .catch(() => fail(`${label}: pressing a lesson's title in the Training Hub did not open that lesson's page`));
                }
            }
        }
        await page.close();
    }
    await browser.close(); server.close();
    if (failures.length) { console.error(failures.map((f) => '✗ ' + f).join('\n')); process.exit(1); }
    console.log(`✓ the lessons pop-up: ${counts[TRACK]} lesson cards show whole and open on a phone, a small phone and a computer`);
})().catch((e) => { console.error(e); process.exit(1); });
