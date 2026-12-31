// Signing up without an approval step, in a real browser.
// 1. An admin page with registrations still waiting shows NO pop-up over the page (there used to be one that could
//    not be closed until every registration was approved or declined): only a small note in the corner with the
//    count. The page under it stays usable, ✕ puts the note away until the number goes up, and it goes by itself
//    when nothing is waiting. A trainee never sees it, and never asks for the list.
// 2. The registration page tells a new trainee the account is ready and sends them to the sign-in page; it tells
//    a sign-up the server held back that an administrator checks it first; it offers no Admin sign-up and no link
//    to the admin sign-in (it always sends a trainee sign-up); it sends the hidden trap field empty; and nothing on
//    it promises a wait for approval.
// Usage: node .github/scripts/pending-note.cjs   (from the repository root; needs `npm i playwright`)
const { chromium } = require('playwright');
const http = require('http'); const fs = require('fs'); const path = require('path');
const ROOT = process.cwd();
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png' };
const server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x');
    let f = path.join(ROOT, decodeURIComponent(u.pathname)); if (f.endsWith('/')) f += 'index.html';
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f));
});
const waiting = (n) => Array.from({ length: n }, (_, i) => ({ id: 100 + i, fullName: `Waiting Person ${i + 1}`, email: `w${i}@example.com`, userType: i ? 'Trainee' : 'Admin', trainingStartDate: null, createdAt: '2026-01-01 00:00:00' }));
(async () => {
    await new Promise(r => server.listen(0, r));
    const base = `http://localhost:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    const failures = []; const fail = (m) => failures.push(m);

    async function open(url, session, state, viewport = { width: 1360, height: 900 }) {
        const page = await browser.newPage({ viewport });
        page.on('pageerror', e => fail(`${url}: page error: ${e.message}`));
        page.on('dialog', d => d.dismiss());
        await page.route('**/api/**', route => {
            const u = new URL(route.request().url());
            state.log.push({ path: u.pathname, q: u.search, body: route.request().postData() });
            if (u.pathname === '/api/live') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, siteState: { success: true, locked: false, paused: false }, alert: { active: false }, pings: { success: true, pings: [] }, pending: /pending=1/.test(u.search) ? state.pending : null }) });
            if (u.pathname === '/api/register') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(state.register) });
            return route.fulfill({ status: 200, contentType: 'application/json', body: '{"success":false,"error":"offline test"}' });
        });
        await page.route(/cdn\.tailwindcss\.com|fonts\.(googleapis|gstatic)\.com/, r => r.fulfill({ contentType: 'text/css', body: '' }));
        if (session) await page.addInitScript((s) => sessionStorage.setItem('TVC_SESSION_V1', JSON.stringify(s)), session);
        await page.goto(base + url, { waitUntil: 'load' });
        await page.waitForTimeout(900);
        return page;
    }
    // What is over the page: any pop-up, and what a click in the middle and in each corner would land on.
    const look = (page) => page.evaluate(() => {
        const note = document.getElementById('tvcPendingNote');
        const box = note ? note.getBoundingClientRect() : null;
        const W = innerWidth, H = innerHeight;
        const covered = [[W / 2, H / 2], [W / 2, 60], [W - 40, 60], [W - 40, H - 40], [W / 2, H - 200], [40, 200]].filter(([x, y]) => { const el = document.elementFromPoint(x, y); return !!(el && note && note.contains(el)); }).length;
        return {
            popup: !!document.getElementById('tvcApprovalPopup') || !!document.querySelector('.lap-card, .lap-row'),
            modal: [...document.querySelectorAll('[aria-modal="true"], [role="alertdialog"]')].filter(el => /registration/i.test(el.textContent || '') && el.offsetParent !== null).length,
            note: !!note, text: note ? note.textContent : '', area: box ? (box.width * box.height) / (W * H) : 0, covered,
            link: note && note.querySelector('a') ? note.querySelector('a').getAttribute('href') : '',
            approveButtons: note ? note.querySelectorAll('button').length : 0
        };
    });
    const admin = { username: 'trainer-ann', fullName: 'Ann Trainer', batchId: 'B1', userType: 'Admin' };

    // 1. an admin, with three registrations waiting, on two different admin pages
    for (const url of ['/programs.html', '/referrals.html']) {
        const state = { log: [], pending: waiting(3) };
        const page = await open(url, admin, state);
        let s = await look(page);
        if (s.popup || s.modal) fail(`${url}: a pop-up about registrations opened over the page`);
        if (!s.note || !/3 registrations waiting/.test(s.text)) fail(`${url}: the note should count the 3 registrations waiting: ${JSON.stringify(s.text)}`);
        if (s.area > 0.03 || s.covered) fail(`${url}: the note is in the way (it covers ${(s.area * 100).toFixed(1)}% of the page, ${s.covered} of 6 checked points)`);
        if (s.link !== '/core.html#registrations') fail(`${url}: the note should link to Master Control → Registrations: ${s.link}`);
        if (!state.log.some(x => x.path === '/api/live' && /pending=1/.test(x.q))) fail(`${url}: an admin page should ask /api/live for the waiting list`);
        if (state.log.some(x => x.path === '/api/update-status')) fail(`${url}: the page decided a registration by itself`);
        // the page under it works: Esc does nothing odd, focus is free, and a click on the page is not swallowed
        await page.keyboard.press('Escape');
        const free = await page.evaluate(() => { let hit = 0; const h = (e) => { hit++; e.preventDefault(); }; document.body.addEventListener('click', h, true); document.elementFromPoint(innerWidth / 2, innerHeight / 2).dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); document.body.removeEventListener('click', h, true); return hit === 1 && !(document.getElementById('tvcPendingNote') || {}).contains?.(document.activeElement); });
        if (!free) fail(`${url}: the page under the note is not free to use`);
        // one waiting: said in the singular
        state.pending = waiting(1); await page.evaluate(() => pollLive()); await page.waitForTimeout(300);
        s = await look(page);
        if (!/1 registration waiting/.test(s.text)) fail(`${url}: one registration waiting should read in the singular: ${JSON.stringify(s.text)}`);
        // ✕ puts it away, and it stays away while no new registration arrives
        await page.click('#tvcPendingNote button'); await page.evaluate(() => pollLive()); await page.waitForTimeout(300);
        if ((await look(page)).note) fail(`${url}: the note came back after ✕ with nothing new waiting`);
        state.pending = waiting(2); await page.evaluate(() => pollLive()); await page.waitForTimeout(300);
        s = await look(page);
        if (!s.note || !/2 registrations waiting/.test(s.text) || s.popup) fail(`${url}: a new registration waiting should bring the note (not a pop-up) back: ${JSON.stringify(s)}`);
        // it goes by WHICH registrations were on it, not by how many: put away at 3, one is decided (2 left), then a
        // new person is held (3 again). The count is no higher than before, and the note must still come back.
        state.pending = waiting(3); await page.evaluate(() => pollLive()); await page.waitForTimeout(300);
        await page.click('#tvcPendingNote button');
        state.pending = waiting(3).slice(0, 2); await page.evaluate(() => pollLive()); await page.waitForTimeout(300);
        if ((await look(page)).note) fail(`${url}: with one decided and nothing new, the note should stay away`);
        state.pending = waiting(3).slice(0, 2).concat([{ id: 900, fullName: 'Brand New', email: 'new@example.com', userType: 'Trainee', trainingStartDate: null, createdAt: '2026-01-02 00:00:00' }]);
        await page.evaluate(() => pollLive()); await page.waitForTimeout(300);
        s = await look(page);
        if (!s.note || !/3 registrations waiting/.test(s.text)) fail(`${url}: a new registration should bring the note back even when the count is no higher than when it was put away: ${JSON.stringify(s)}`);
        // nothing waiting: nothing shown
        state.pending = []; await page.evaluate(() => pollLive()); await page.waitForTimeout(300);
        s = await look(page);
        if (s.note || s.popup) fail(`${url}: with nothing waiting there should be no note and no pop-up`);
        await page.close();
    }
    // on a phone, and in Master Control where a floating "← Back" button sits in a bottom corner: the note and the
    // button must not cover each other, and both controls on the note must be the thing a tap lands on
    for (const [url, viewport] of [['/core.html', { width: 390, height: 844 }], ['/core.html#registrations', { width: 390, height: 844 }], ['/core.html', { width: 1280, height: 800 }], ['/referrals.html', { width: 390, height: 844 }], ['/programs.html', { width: 390, height: 844 }]]) {
        const state = { log: [], pending: waiting(2) };
        const page = await open(url, admin, state, viewport);
        await page.waitForTimeout(1900);   // (portal-nav.js adds its floating Back button 1.5 s after load)
        await page.evaluate(() => pollLive()); await page.waitForTimeout(300);
        const at = await page.evaluate(() => {
            const note = document.getElementById('tvcPendingNote'); if (!note) return null;
            const hit = (el) => { const b = el.getBoundingClientRect(); const top = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return !!top && (top === el || el.contains(top)); };
            const back = document.querySelector('.pn-back.pn-float'), nb = note.getBoundingClientRect(), bb = back ? back.getBoundingClientRect() : null;
            const overlap = !!bb && !(nb.right <= bb.left || bb.right <= nb.left || nb.bottom <= bb.top || bb.bottom <= nb.top);
            return { review: hit(note.querySelector('a')), close: hit(note.querySelector('button')), back: !!back, backHit: back ? hit(back) : null, overlap, inside: nb.left >= 0 && nb.right <= innerWidth && nb.bottom <= innerHeight && nb.top >= 0 };
        });
        const where = `${url} at ${viewport.width}px`;
        if (!at) { fail(`${where}: the note did not show`); await page.close(); continue; }
        if (!at.review || !at.close) fail(`${where}: something covers the note's controls (Review reachable: ${at.review}, ✕ reachable: ${at.close})`);
        if (at.overlap || at.backHit === false) fail(`${where}: the note and the floating Back button cover each other`);
        if (!at.inside) fail(`${where}: the note runs off the screen`);
        if (url === '/core.html' && viewport.width === 390 && !at.back) fail(`${where}: this check expects Master Control's floating Back button to be there`);
        // ✕ really puts it away with a tap
        await page.click('#tvcPendingNote button', { timeout: 3000 }).catch(() => fail(`${where}: ✕ could not be pressed`));
        if (await page.evaluate(() => !!document.getElementById('tvcPendingNote'))) fail(`${where}: ✕ did not put the note away`);
        await page.close();
    }
    // ...and a trainee never sees it, or asks for the list
    {
        const state = { log: [], pending: waiting(3) };
        const page = await open('/programs.html', { username: 'tina', fullName: 'Tina Trainee', batchId: 'B100526', userType: 'Trainee' }, state);
        const s = await look(page);
        if (s.note || s.popup) fail('a trainee was shown the registrations waiting');
        if (state.log.some(x => x.path === '/api/live' && /pending=1/.test(x.q))) fail('a trainee page asked for the waiting list');
        await page.close();
    }

    // 2. the registration page
    for (const size of [{ width: 390, height: 844 }, { width: 1280, height: 800 }])
    for (const [type, answer, want, notWant, goes] of [
        ['Trainee', { success: true, status: 'Approved', canSignIn: true }, /Your account is ready/i, /administrator|approv/i, '/trainee-login.html'],
        // (a sign-up the server held back: the form makes trainee accounts only, so this is a trainee too)
        ['Held', { success: true, status: 'Pending', canSignIn: false }, /administrator needs to check it/i, /Your account is ready/i, null]]) {
        const state = { log: [], pending: [], register: answer };
        const page = await open('/registration.html', null, state, size);
        const words = await page.evaluate(() => document.querySelector('.auth-shell').innerText);
        if (/once (your account is|an administrator) approv|wait for approval|administrator approves it/i.test(words)) fail('registration.html still promises a wait for approval');
        if (!/sign in straight away/i.test(words)) fail('registration.html should say a trainee signs in straight away');
        const trap = await page.evaluate(() => { const el = document.getElementById('reg-website'); if (!el) return null; const b = el.getBoundingClientRect(); return { onScreen: b.right > 0 && b.bottom > 0 && b.left < innerWidth && b.top < innerHeight, tab: el.tabIndex }; });
        if (!trap || trap.onScreen || trap.tab !== -1) fail(`the trap field should be on the page, out of sight and out of the tab order: ${JSON.stringify(trap)}`);
        await page.fill('#reg-firstname', 'Nia'); await page.fill('#reg-lastname', 'Newbie'); await page.fill('#reg-email', 'nia@example.com');
        // the form makes trainee accounts only: no "Type of User" choice, no way in for administrators on the page
        const adminBits = await page.evaluate(() => ({ choice: !!document.getElementById('reg-usertype'), option: !!document.querySelector('option[value="Admin"]'), link: !!document.querySelector('a[href*="admin-login"]') }));
        if (adminBits.choice || adminBits.option || adminBits.link) fail(`registration.html should offer no Admin sign-up and no link to the admin sign-in: ${JSON.stringify(adminBits)}`);
        await page.fill('#reg-username', 'nia_newbie'); await page.fill('#reg-password', 'Tr@ining2026!'); await page.fill('#reg-password2', 'Tr@ining2026!');
        await page.click('.auth-submit'); await page.waitForTimeout(600);
        const sent = state.log.find(x => x.path === '/api/register' && x.body);   // (the page also asks GET /api/register whether the human check is on)
        const body = sent ? JSON.parse(sent.body || '{}') : null;
        if (!body || body.userType !== 'Trainee' || body.username !== 'nia_newbie') fail(`the ${type} sign-up was not sent: ${sent && sent.body}`);
        else if (body.website !== '') fail(`a person's sign-up should send the trap field empty: ${JSON.stringify(body.website)}`);
        const msg = await page.evaluate(() => document.getElementById('auth-register-msg').innerText);
        if (!want.test(msg) || notWant.test(msg)) fail(`after a ${type} sign-up the page said: ${JSON.stringify(msg)}`);
        if (goes) { try { await page.waitForURL('**' + goes, { timeout: 6000 }); } catch (e) { fail(`a new trainee should be taken to ${goes} to sign in: ${page.url()}`); } }
        else {
            // a held sign-up: the explanation is on screen (it sits above the form, the button below it), the page
            // stays where it is, and there is a link to the sign-in page instead of being sent there to be refused
            await page.waitForTimeout(1200);
            const seen = await page.evaluate(() => { const b = document.getElementById('auth-register-msg').getBoundingClientRect(); const a = document.querySelector('#auth-register-msg a'); return { onScreen: b.top >= 0 && b.bottom <= innerHeight && b.height > 0, link: a ? a.getAttribute('href') : null, button: document.querySelector('.auth-submit').disabled }; });
            if (!seen.onScreen) fail(`after a held ${type} sign-up the explanation is off the screen at ${JSON.stringify(size)}`);
            if (seen.link !== '/trainee-login.html') fail(`a held sign-up should be given a link to the sign-in page: ${seen.link}`);
            if (!seen.button) fail('after a held sign-up the button should not invite a second registration');
            await page.waitForTimeout(7500);
            if (!/registration\.html/.test(page.url())) fail(`a held sign-up should stay on the page with its explanation, not be sent on: ${page.url()}`);
        }
        await page.close();
    }
    // a refusal (this email already has an account) is on screen too, not only in a toast that fades
    for (const size of [{ width: 390, height: 844 }, { width: 1280, height: 800 }]) {
        const state = { log: [], pending: [], register: { success: false, error: 'An account with this email already exists. Sign in instead, or use Forgot password on the sign-in page.', code: 'EMAIL_IN_USE' } };
        const page = await open('/registration.html', null, state, size);
        await page.fill('#reg-firstname', 'Nia'); await page.fill('#reg-lastname', 'Newbie'); await page.fill('#reg-email', 'nia@example.com');
        await page.fill('#reg-username', 'nia_newbie'); await page.fill('#reg-password', 'Tr@ining2026!'); await page.fill('#reg-password2', 'Tr@ining2026!');
        await page.click('.auth-submit'); await page.waitForTimeout(1500);
        const seen = await page.evaluate(() => { const el = document.getElementById('auth-register-msg'), b = el.getBoundingClientRect(); return { text: el.innerText, onScreen: b.top >= 0 && b.bottom <= innerHeight && b.height > 0 }; });
        if (!/already exists/.test(seen.text) || !seen.onScreen) fail(`a refused sign-up should show its reason on screen at ${size.width}px: ${JSON.stringify(seen)}`);
        if (state.log.filter(x => x.path === '/api/register' && x.body).length !== 1) fail('the sign-up should be sent once');
        await page.close();
    }

    await browser.close(); server.close();
    if (failures.length) { console.log(`\n${failures.length} failure(s):`); failures.forEach((f, i) => console.log(`${i + 1}. ${f}`)); process.exit(1); }
    console.log('Pending-note test passed (no pop-up over an admin page, only a small note that counts registrations still waiting and can be put away; a trainee never sees it; the registration page says the account is ready, or that an administrator checks an Admin account first).');
})().catch(e => { console.error(e); process.exit(1); });
