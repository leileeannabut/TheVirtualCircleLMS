// Training Hub (programs.html): the things that look like links are links.
//   1. every "Contact us" button opens an email to the bootcamp (a real link, with a subject, reachable by keyboard),
//      and the address is written nowhere except in those links
//   2. "Open slides" in the lessons pop-up shows the slides (they were clipped out of sight), and a lesson's title in
//      the Hub's list opens that lesson
//   3. the "online" dot pulses without redrawing the page (transform and opacity only)
// Usage: node .github/scripts/hub-links.cjs   (from the repository root; needs `npm i playwright`)
const { chromium } = require('playwright');
const http = require('http'); const fs = require('fs'); const path = require('path');
const ROOT = process.cwd();
const ADDRESS = 'thevirtualcirclevabootcamp@gmail.com';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };
const failures = []; let passed = 0;
const check = (ok, m) => { if (ok) passed++; else { failures.push(m); console.log('FAIL ' + m); } };

// ---------- the source: no dead "contact us" label, and the address only inside mailto links ----------
const files = [];
(function walk(dir) { for (const n of fs.readdirSync(dir)) { if (dir === ROOT && ['apps', 'node_modules', '.git', '.github', 'img', 'downloads'].includes(n)) continue; const p = path.join(dir, n);
    if (fs.statSync(p).isDirectory()) walk(p); else if (/\.(html|js|css|md|json|toml|sql|gs|txt)$/.test(n)) files.push(p); } })(ROOT);
let links = 0;
for (const f of files) {
    const rel = path.relative(ROOT, f), text = fs.readFileSync(f, 'utf8');
    let i = -1;
    // (only what a visitor sees: the server's own code, which emails the address or uses it as a setting's default, and the setup notes are not pages)
    const shown = !/^functions[\\/]/.test(rel) && !/\.md$/.test(rel);
    while (shown && (i = text.indexOf(ADDRESS, i + 1)) !== -1) { links++; check(text.slice(i - 7, i) === 'mailto:', `${rel}: the contact address appears outside a mailto link`); }
    // a button-shaped label that says "contact us" must be a link (<a ... href>), never a <span>, <button> or <div>
    const dead = text.match(/<(span|button|div)\b[^>]*class="[^"]*\b(tp-btn|topic-action-btn|btn-[a-z]+)\b[^"]*"[^>]*>[^<]*contact us[^<]*<\/\1>/gi) || [];
    // a pop-up message that only says "contact us" gives no way to do it
    const alerts = text.match(/alert\([^)]*contact us[^)]*\)/gi) || [];
    check(alerts.length === 0, `${rel}: a message that says "contact us" with no link (${alerts.join(' | ').slice(0, 120)})`);
    check(dead.length === 0, `${rel}: a "contact us" button that is not a link (${dead.map(d => d.slice(0, 60)).join(' | ')})`);
    (text.match(/<a\b[^>]*class="[^"]*\btvc-contact\b[^"]*"[^>]*>/g) || []).forEach(a => check(a.includes('mailto:' + ADDRESS + '?subject=') || a.includes('href="${contactHref('), `${rel}: a contact link without the bootcamp's address and a subject (${a.slice(0, 80)})`));
}
check(links >= 4, `the contact links are there (${links} found)`);
const pulse = (fs.readFileSync(path.join(ROOT, 'online-now.js'), 'utf8').match(/@keyframes onPulse \{[^`]*?\} \}/) || [''])[0];
check(pulse && !/box-shadow|width|height|top|left/.test(pulse) && /transform/.test(pulse), `the online dot's pulse animates transform and opacity only (${pulse})`);

// ---------- the page ----------
const src = fs.readFileSync(path.join(ROOT, 'programs.html'), 'utf8');
const KEYS = [...new Set([...src.slice(src.indexOf('const TOPIC_GROUPS')).split('];')[0].matchAll(/'([A-Z][A-Z \-]+)'/g)].map(m => m[1]))];
const topics = KEYS.map((k, i) => ({ id: i + 1, key: k, name: k, description: '', sort_order: i, payment_url: '' }));
const deckIndex = JSON.parse(fs.readFileSync(path.join(ROOT, 'decks/data/index.json'), 'utf8'));
const withLessons = KEYS.filter(k => deckIndex.some(d => d.track === k));
const PAUSED = KEYS.find(k => k !== 'STANDARD TRAINING' && k !== withLessons[0]) || KEYS[1];
let session = null;
function api(method, p) {
    if (method !== 'GET') return { success: true };
    const admin = session && session.userType === 'Admin';
    if (p === '/api/me') return session ? { success: true, user: session } : { success: false };
    if (p === '/api/topics') return { success: true, topics, access: admin ? [] : [{ trainee_username: session.username, topic_key: PAUSED, status: 'Suspended' }], programs: ['STANDARD TRAINING', 'CM TRAINING'] };
    if (p === '/api/unlocks') return { success: true, unlocks: [], rows: [], prices: {}, lessons: {} };
    if (p === '/api/heartbeat') return [];
    if (p === '/api/live') return { success: true, siteState: { success: true, locked: false, paused: false }, alert: null, pings: [], pending: [] };
    if (p === '/api/site-state') return { success: true, locked: false, paused: false };
    if (p === '/api/certificates') return { success: true, certificates: [] };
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
    async function open(who, vp) {
        session = who;
        const ctx = await browser.newContext({ viewport: vp, serviceWorkers: 'block' });
        await ctx.addInitScript((s) => { sessionStorage.setItem('TVC_SESSION_V1', JSON.stringify(s)); try { localStorage.removeItem('tvc_pick'); } catch (e) {} }, who);
        const page = await ctx.newPage();
        page.on('pageerror', e => check(false, `page error on programs.html: ${e.message}`));
        page.on('dialog', d => d.dismiss().catch(() => {}));
        await page.goto(base + '/programs.html', { waitUntil: 'load' });
        await page.waitForSelector('#tp-detail', { timeout: 15000 }); await page.waitForTimeout(1200);
        return { ctx, page };
    }

    // 1. the Contact us buttons, as a trainee with nothing paid, no payment links set, and one Suite paused
    {
        const { ctx, page } = await open({ username: 'trainee1', userType: 'Trainee', fullName: 'Liza Reyes', batchId: 'B1' }, { width: 1440, height: 900 });
        const seen = new Set();
        for (const key of ['STANDARD TRAINING', PAUSED]) {
            await page.evaluate((k) => pickTraining(k), key); await page.waitForTimeout(400);
            const found = await page.evaluate((address) => [...document.querySelectorAll('a, button, span, div')].filter(el => /contact us/i.test(el.textContent) && ![...el.children].some(c => /contact us/i.test(c.textContent)) && /\b(tp-btn|topic-action-btn)\b/.test(el.className)).map(el => {
                el.focus(); const href = el.getAttribute('href') || ''; let subject = ''; try { subject = new URL(href).searchParams.get('subject') || ''; } catch (e) {}
                return { text: el.textContent.trim(), tag: el.tagName, to: href.startsWith('mailto:' + address + '?'), subject, focus: document.activeElement === el, tab: el.tabIndex, shown: !!el.offsetParent, pointer: getComputedStyle(el).cursor }; }), ADDRESS);
            for (const b of found) {
                seen.add(b.text);
                check(b.tag === 'A' && b.to, `"${b.text}" is a link that opens an email to the bootcamp (${JSON.stringify(b)})`);
                check(b.subject.length > 5, `"${b.text}" fills in a subject ("${b.subject}")`);
                check(b.focus && b.tab === 0 && b.shown && b.pointer === 'pointer', `"${b.text}" can be reached by keyboard and shows a hand (${JSON.stringify(b)})`);
            }
        }
        for (const want of ['Contact us', 'Contact us to subscribe', 'Paused: contact us']) check(seen.has(want), `the Hub shows "${want}" (shown: ${[...seen].join(', ')})`);
        await ctx.close();
    }

    // a link to one Suite (?suite=, from a locked lesson or practice) brings that Suite into view
    for (const vp of [{ width: 390, height: 844 }, { width: 844, height: 390 }, { width: 1440, height: 900 }]) {
        const { ctx, page } = await open({ username: 'trainee1', userType: 'Trainee', fullName: 'Liza Reyes', batchId: 'B1' }, vp);
        await page.goto(base + '/programs.html?suite=' + encodeURIComponent(withLessons[1])); await page.waitForSelector('#tp-detail *'); await page.waitForTimeout(1500);
        const y = await page.evaluate(() => { const r = document.getElementById('tp-detail').getBoundingClientRect(); return { top: r.top, h: innerHeight }; });
        check(y.top > -20 && y.top < y.h * 0.5, `${vp.width}px: a link to one Suite shows that Suite (${JSON.stringify(y)})`);
        await ctx.close();
    }

    // 2. lessons, as an administrator
    for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
        const { ctx, page } = await open({ username: 'ADMIN1', userType: 'Admin', fullName: 'System Administrator', batchId: 'MASTER-ADMIN' }, vp);
        const key = withLessons.includes('STANDARD TRAINING') ? 'STANDARD TRAINING' : withLessons[0];
        const want = deckIndex.filter(d => d.track === key).length;
        await page.evaluate((k) => pickTraining(k), key); await page.waitForTimeout(500);
        const rows = page.locator('#tp-detail .tp-lessons button.tp-lo');
        check(await rows.count() === want, `${vp.width}px: each of the ${want} lessons in the Hub's list is a button (${await rows.count()} are)`);
        // a lesson opens as its own page, with "Back to Training Hub" at the top, which goes back to the Hub
        const lessonPage = async (slug) => {
            const ok = await page.waitForURL((u) => u.pathname === '/decks/deck.html' && (!slug || u.searchParams.get('d') === slug) && u.searchParams.get('from') === 'hub', { timeout: 8000 }).then(() => true, () => false);
            if (!ok) return { page: false, url: page.url() };
            await page.waitForSelector('#dk-stage *', { timeout: 8000 }).catch(() => {});
            const r = await page.evaluate(() => { const a = document.querySelector('.dk-back'); return { page: true, slides: !!document.querySelector('#dk-stage *'), back: a && a.textContent.trim(), href: a && a.getAttribute('href') }; });
            await page.click('.dk-back'); await page.waitForURL((u) => u.pathname === '/programs.html', { timeout: 8000 }).catch(() => {});
            r.backHome = new URL(page.url()).pathname === '/programs.html';
            return r;
        };
        const good = (d) => d.page && d.slides && /Back to Training Hub/.test(d.back || '') && d.href === '/programs.html' && d.backHome;
        if (await rows.count() > 1) {
            const slug = await rows.nth(1).getAttribute('data-slug');
            await rows.nth(1).click();
            const d = await lessonPage(slug);
            check(good(d), `${vp.width}px: pressing a lesson's title opens that lesson's page, with Back to Training Hub (${JSON.stringify(d)})`);
            await page.waitForFunction(() => window.VCLessons && typeof pickTraining === 'function');
            await page.evaluate((k) => pickTraining(k), key); await page.waitForTimeout(500);
        }
        await page.locator('#tp-detail .tp-actions .tp-btn.gold').first().click();   // Read the lessons
        await page.waitForSelector('#vl-sheet .vl-card', { timeout: 8000 });
        const closed = await page.evaluate(() => [...document.querySelectorAll('#vl-sheet .vl-card')].map(c => Math.round(c.getBoundingClientRect().height)));
        check(Math.min(...closed) >= 50, `${vp.width}px: the lesson rows keep their height in a long list (${closed.slice(0, 6).join(', ')})`);
        await page.locator('#vl-sheet .vl-card-head').first().click();
        const d = await lessonPage();
        check(good(d), `${vp.width}px: "Open slides" opens the lesson's page, with Back to Training Hub (${JSON.stringify(d)})`);
        await ctx.close();
    }

    await browser.close(); server.close();
    if (failures.length) { console.log(`\n${passed} passed, ${failures.length} failure(s):`); failures.forEach((f, i) => console.log(`${i + 1}. ${f}`)); process.exit(1); }
    console.log(`Hub links test passed (${passed} checks: Contact us opens an email, lessons open and show their slides).`);
})().catch(e => { console.error(e); process.exit(1); });
