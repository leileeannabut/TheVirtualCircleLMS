// 🔔 The "start here" strip on the course menu (follow-through.js on programs.html). For a trainee the server says has not
// started yet it shows directly under the welcome banner, once, with one button that opens the free lesson; ✕ puts it away for
// this sign-in; a trainee who has started, and a page the server does not answer, get no strip. The page asks the server
// sparingly: never for an admin, and once a sign-in for a trainee who has started.
// Usage: node .github/scripts/follow-through-banner.cjs   (from the repository root; needs `npm i playwright`)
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
const FREE = 'career-upskill-01-articulation-training';
(async () => {
    await new Promise(r => server.listen(0, r));
    const base = `http://localhost:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    const failures = []; const fail = (m) => failures.push(m);
    // one signed-in trainee; answer: what /api/follow-through says for them (null: the server gives an error)
    const open = async (answer, userType = 'Trainee') => {
        const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
        const page = await ctx.newPage();
        let asked = 0;
        page.on('pageerror', e => fail(`page error: ${e.message}`));
        page.on('dialog', d => d.dismiss());
        await page.route('**/api/**', route => {
            const u = new URL(route.request().url());
            if (u.pathname === '/api/follow-through') { asked++; return answer ? route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(answer) }) : route.fulfill({ status: 500, contentType: 'application/json', body: '{"success":false}' }); }
            return route.fulfill({ status: 200, contentType: 'application/json', body: '{"success":false,"error":"offline test"}' });
        });
        await page.route(/cdn\.tailwindcss\.com|fonts\.g/, r => r.fulfill({ contentType: 'text/javascript', body: '' }));
        await page.addInitScript((type) => { if (!sessionStorage.getItem('TVC_SESSION_V1')) sessionStorage.setItem('TVC_SESSION_V1', JSON.stringify({ username: 'ann', fullName: 'Ann Cruz', batchId: 'B1', userType: type })); }, userType);
        await page.goto(base + '/programs.html', { waitUntil: 'load' }); await page.waitForTimeout(1200);
        return { ctx, page, asked: () => asked };
    };
    const yes = { success: true, show: true, track: 'FREE UPSKILL PROGRAMS', lesson: 'Articulation Training', slugs: [FREE], key: 'ann' };

    // 1. a trainee who has not started
    let t = await open(yes);
    const state = () => t.page.evaluate(() => {
        const n = document.getElementById('idx-nudge'), w = document.getElementById('idx-welcome');
        return { there: !!n, count: document.querySelectorAll('.idx-nudge').length, shown: !!n && !n.hidden && n.getBoundingClientRect().height > 0, afterWelcome: !!n && !!w && w.nextElementSibling === n,
            welcomeShown: !!w && !w.hidden, text: n ? n.textContent : '', buttons: n ? n.querySelectorAll('button').length : 0 };
    });
    let s = await state();
    if (!s.shown) fail('a trainee with no progress does not see the strip');
    if (s.count !== 1) fail(`the strip is on the page ${s.count} times (expected once)`);
    if (!s.afterWelcome || !s.welcomeShown) fail('the strip is not directly under the welcome banner');
    if (/welcome/i.test(s.text)) fail('the strip repeats the welcome');
    if (!/Articulation Training/.test(s.text) || s.buttons !== 2) fail(`the strip should name the free lesson and have one button and a close: "${s.text}"`);
    if (/[\u2014]/.test(s.text)) fail('a long dash in the strip');
    await t.page.click('#idx-nudge-go'); await t.page.waitForTimeout(900);
    const sheet = await t.page.evaluate((slug) => {
        const el = document.querySelector('.vl-sheet.open, #vl-sheet.open') || [...document.querySelectorAll('.open')].find((e) => e.querySelector('#vl-title'));
        return { open: !!el, cards: el ? el.querySelectorAll('.vl-card').length : 0, html: el ? el.innerHTML.includes(slug) || /Articulation/i.test(el.textContent) : false };
    }, FREE);
    if (!sheet.open || sheet.cards !== 1 || !sheet.html) fail(`the button does not open the free lesson (${JSON.stringify(sheet)})`);
    await t.page.keyboard.press('Escape');
    await t.page.click('#idx-nudge-x');
    if ((await state()).shown) fail('✕ does not close the strip');
    if (!(await state()).welcomeShown) fail('closing the strip also closed the welcome');
    await t.page.reload({ waitUntil: 'load' }); await t.page.waitForTimeout(1200);
    if ((await state()).there) fail('a closed strip comes back on the next page of the same sign-in');
    await t.ctx.close();

    // 2. a trainee who has started; 3. the server does not answer
    t = await open({ success: true, show: false });
    if (t.asked() !== 1) fail(`the page asked /api/follow-through ${t.asked()} times (expected once)`);
    if ((await state()).there) fail('a trainee who has started sees the strip');
    await t.page.reload({ waitUntil: 'load' }); await t.page.waitForTimeout(1200);
    if (t.asked() !== 1) fail(`a trainee who has started is asked about again on the next page of the same sign-in (${t.asked()} requests, expected 1)`);
    await t.ctx.close();
    t = await open(null);
    if ((await state()).there) fail('the strip shows though the server gave an error');
    await t.ctx.close();
    // 4. the server could not tell (a database error): no strip, and it asks again on the next page
    t = await open({ success: true, show: false, unsure: true });
    if ((await state()).there) fail('the strip shows though the server could not tell');
    await t.page.reload({ waitUntil: 'load' }); await t.page.waitForTimeout(1200);
    if (t.asked() !== 2) fail(`an unsure answer was remembered (${t.asked()} requests, expected 2)`);
    await t.ctx.close();
    // 5. an admin: the page does not ask at all
    t = await open(yes, 'Admin');
    if (t.asked() !== 0) fail(`the page asked /api/follow-through ${t.asked()} times for an admin (expected 0)`);
    if ((await state()).there) fail('an admin sees the strip');
    await t.ctx.close();

    await browser.close(); server.close();
    if (failures.length) { console.error('FAIL\n- ' + failures.join('\n- ')); process.exit(1); }
    console.log('OK: the course menu strip shows only for a trainee with no progress, opens the free lesson, closes, and asks the server sparingly');
})().catch((e) => { console.error(e); process.exit(1); });
