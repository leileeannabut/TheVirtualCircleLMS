// 🚪 join.js: on the main page a visitor with no account is sent to sign-up (not "Trainee Log In"), and lands on what they pressed
// once the account is made; somebody signed in, or with an account on this browser, goes where they always did.
// Run: node .github/scripts/join-ui.cjs   (SHOTS=folder also saves pictures)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../..'), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, r) => fs.readFile(path.join(ROOT, path.normalize(decodeURIComponent(q.url.split('?')[0]))), (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(q.url.split('?')[0])] || 'text/plain' }); r.end(e ? '' : d); }));
let failed = 0; const check = (ok, what) => { console.log((ok ? 'PASS ' : 'FAIL ') + what); if (!ok) failed++; };
(async () => {
    await new Promise((ok) => srv.listen(0, ok)); const B = `http://localhost:${srv.address().port}`, br = await chromium.launch();
    const open = async (url, { me = false, known = false, reg, phone } = {}) => {
        const cx = await br.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: 1366, height: 900 } }), p = await cx.newPage();
        await p.route('**/*', (rt) => { const u = new URL(rt.request().url()), ok = (d) => rt.fulfill({ contentType: 'application/json', body: JSON.stringify(d) });
            if (u.origin !== B) return rt.abort();
            if (u.pathname === '/api/me') return ok(me ? { success: true, username: 'ann', userType: 'Trainee' } : { success: false });
            if (u.pathname === '/api/register' && rt.request().method() === 'POST') return ok(reg);
            if (u.pathname === '/api/login') return ok({ success: true, user: { username: 'ann', userType: 'Trainee', fullName: 'Ann' } });
            if (u.pathname.startsWith('/api/')) return ok({ success: false });
            if (u.pathname === '/programs.html') return rt.fulfill({ contentType: 'text/html', body: 'hub' });
            return rt.continue(); });
        if (known) await p.addInitScript(() => localStorage.setItem('tvc_has_account', '1'));
        await p.goto(B + url); await p.waitForTimeout(500); return { p, cx };
    };
    const hrefs = (p) => p.$$eval('a', (l) => l.map((a) => a.getAttribute('href') || '')), hub = (l) => l.filter((h) => h.startsWith('/programs.html')).length;
    const fill = async (p) => { for (const [k, v] of Object.entries({ firstname: 'Ann', lastname: 'Cruz', email: 'a@x.example', username: 'annc', password: 'Passw0rd!x', password2: 'Passw0rd!x' })) await p.fill('#reg-' + k, v); await p.click('.auth-submit'); };
    {   const { p, cx } = await open('/index.html?ref=abc'), l = await hrefs(p);
        check(hub(l) === 0 && l.filter((h) => h.startsWith('/registration.html?next=')).length >= 8, 'a new visitor: no button on the main page leads to the sign-in page');
        check((await p.getAttribute('.lp-free', 'href')) === '/registration.html?next=%2Fprograms.html&ref=abc', 'Free Suites opens sign-up, with the referral kept');
        check(l.some((h) => h === '/registration.html?next=%2Fprograms.html%3Fsuite%3DAGENTIC%2520AI&ref=abc') && l.includes('#niches'), 'a Suite\'s own button remembers the Suite; See the Suites stays on the page');
        await p.click('.lp-free'); await p.waitForURL(/registration/); await p.waitForTimeout(300);
        check(/Free\. No card needed\./.test(await p.innerText('.auth-card')) && /next=/.test(await p.getAttribute('.auth-card a[href*="trainee-login"]', 'href')), 'sign-up says it is free; its log-in link keeps what they pressed'); await cx.close(); }
    for (const [o, what] of [[{ me: true }, 'somebody signed in'], [{ known: true }, 'a browser that has had an account']]) { const { p, cx } = await open('/index.html', o); check(hub(await hrefs(p)) >= 12, what + ': the buttons go to the Hub as before'); await cx.close(); }
    for (const [next, want] of [['%2Fprograms.html%3Fsuite%3DAGENTIC%2520AI', '/programs.html?suite=AGENTIC%20AI'], ['https%3A%2F%2Fevil.example', '/programs.html'], ['%2F%2Fevil.example', '/programs.html']]) {
        const { p, cx } = await open('/registration.html?next=' + next, { reg: { success: true, signedIn: true, user: { username: 'annc', userType: 'Trainee' } } }); await fill(p); await p.waitForURL((u) => u.pathname === '/programs.html', { timeout: 6000 }).catch(() => {});
        const u = new URL(p.url()); check(u.origin === B && u.pathname + u.search === want && await p.evaluate(() => localStorage.getItem('tvc_has_account') === '1'), `after sign-up (${decodeURIComponent(next)}) they land on ${want}`); await cx.close(); }
    {   const { p, cx } = await open('/registration.html?next=%2Fprograms.html', { reg: { success: true, status: 'Approved' } }); await fill(p); await p.waitForURL(/trainee-login/, { timeout: 6000 }).catch(() => {}); check(/trainee-login\.html\?next=/.test(p.url()) && await p.locator('#join-new').isHidden(), 'an account that has to log in first keeps what they pressed and is not asked to register again'); await cx.close(); }
    for (const phone of [false, true]) {
        const { p, cx } = await open('/trainee-login.html?next=%2Fprograms.html', { phone }); const n = phone ? 'phone' : 'desktop';
        check(await p.locator('#join-new').isVisible() && await p.getAttribute('#join-new a', 'href') === '/registration.html?next=%2Fprograms.html' && await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${n}: sent to sign in with no account: "New here?" comes first`);
        if (process.env.SHOTS) { await p.screenshot({ path: `${process.env.SHOTS}/login-${n}.png` }); await p.goto(B + '/registration.html?next=%2Fprograms.html'); await p.waitForTimeout(400); await p.screenshot({ path: `${process.env.SHOTS}/register-${n}.png` }); } await cx.close(); }
    for (const [u, o, what] of [['/trainee-login.html', {}, 'opened by itself'], ['/trainee-login.html?next=%2Fprograms.html', { known: true }, 'with an account']]) { const { p, cx } = await open(u, o); check(await p.locator('#join-new').isHidden(), `the sign-in page ${what}: no "New here?"`); await cx.close(); }
    await br.close(); srv.close(); console.log(failed ? `\n${failed} FAILED` : '\nAll sign-up path checks passed.'); process.exit(failed ? 1 : 0);
})();
