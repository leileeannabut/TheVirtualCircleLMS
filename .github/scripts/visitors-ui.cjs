// 👀 The page counter, the lead form and the pop-up on the public pages, and the Visitors & Leads dashboard, on a phone and a desktop.
// Run: node .github/scripts/visitors-ui.cjs   (SHOTS=folder also saves pictures)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../..'), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, r) => fs.readFile(path.join(ROOT, path.normalize(decodeURIComponent(q.url.split('?')[0]))), (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(q.url.split('?')[0])] || 'text/plain' }); r.end(e ? '' : d); }));
let B = ''; const SHOTS = process.env.SHOTS;
let failed = 0;
const check = (ok, what) => { console.log((ok ? 'PASS ' : 'FAIL ') + what); if (!ok) failed++; };
const days = Array.from({ length: 30 }, (_, i) => ({ day: new Date(Date.UTC(2026, 10, 24 + i)).toISOString().slice(0, 10), visitors: (i * 7) % 23, views: (i * 11) % 40, leads: i % 4 === 0 ? 1 : 0 }));
const REPORT = { success: true, days: 30, today: { visitors: 18, views: 40, leads: 2 }, yesterday: { visitors: 11, views: 20, leads: 1 }, previous: { visitors: 200, views: 300, leads: 4 },
    period: { visitors: 312, views: 690, leads: 14, vaLeads: 11, clientLeads: 3, leadRate: 4.5, daily: days,
        pages: [{ path: '/', name: 'Main page', visitors: 210, views: 330, leads: 8, registered: 12, leadRate: 3.8 }, { path: '/employers', name: 'For employers', visitors: 41, views: 60, leads: 3, registered: 0, leadRate: 7.3 }],
        sources: [{ src: 'facebook.com', visitors: 160 }, { src: 'direct', visitors: 90 }], countries: [{ country: 'US', visitors: 120 }, { country: 'CA', visitors: 30 }] } };
const LEADS = { success: true, total: 2, counts: {}, sources: [], leads: [
    { id: 2, email: 'cleo@averylongfirmname.example', first_name: 'Cleo', kind: 'client', source: 'site', page: '/employers', src: 'direct', status: 'active', note: 'Intake help, <b>20 hours</b> a week', created_at: '2026-12-22 03:00:00' },
    { id: 1, email: 'vi@x.example', first_name: 'Vi', kind: 'va', source: 'site', page: '/', src: 'facebook.com', status: 'registered', created_at: '2026-12-21 03:00:00' }] };
(async () => {
    await new Promise((ok) => srv.listen(0, ok)); B = `http://localhost:${srv.address().port}`;
    const br = await chromium.launch();
    for (const [name, viewport, phone] of [['desktop', { width: 1366, height: 900 }, false], ['phone', { width: 390, height: 844 }, true]]) {
        const open = async (path, session) => {
            const cx = await br.newContext({ viewport, hasTouch: phone, isMobile: phone }), p = await cx.newPage(), sent = { visits: [], leads: [], acts: [], errors: [] };
            p.on('pageerror', (e) => sent.errors.push(e.message));
            await p.route('**/*', (rt) => {
                const q = rt.request(), url = new URL(q.url()), ok = (d) => rt.fulfill({ contentType: 'application/json', body: JSON.stringify(d) });
                if (url.origin !== B) return rt.abort();
                if (url.pathname === '/api/visits') { if (q.method() === 'POST') { sent.visits.push(q.postDataJSON()); return ok({ success: true }); } return ok(REPORT); }
                if (url.pathname === '/api/lead') { sent.leads.push(q.postDataJSON()); return ok({ success: true }); }
                if (url.pathname === '/api/growth-leads') { if (q.method() === 'POST') { sent.acts.push(q.postDataJSON()); return ok({ success: true }); } return ok(LEADS); }
                if (url.pathname === '/api/me') return ok(session ? { success: true, ...session } : { success: false });
                if (url.pathname.startsWith('/api/')) return ok({ success: false });
                return rt.continue();
            });
            if (session) await p.addInitScript((s) => sessionStorage.setItem('TVC_SESSION_V1', JSON.stringify(s)), session);
            await p.goto(B + path); await p.waitForTimeout(500);
            return { p, sent, cx };
        };
        const wide = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        const shot = async (p, n, full) => { if (SHOTS) await p.screenshot({ path: `${SHOTS}/${name}-${n}.png`, fullPage: !!full }); };
        const leave = async (p) => { await p.evaluate(() => { const real = Date.now; Date.now = () => real() + 60000; }); await p.evaluate(() => document.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, clientY: -1 }))); await p.waitForTimeout(150); };

        for (const f of ['/index.html', '/start.html', '/bootcamp.html', '/community.html', '/jobs.html', '/red-flags.html', '/employers.html', '/blueprint.html', '/certificate.html', '/trainee-login.html']) {
            const { p, sent, cx } = await open(f);
            check(sent.visits.length === 1 && sent.visits[0].sid && await p.locator('.vl-wrap form').count() === 1 && await wide(p) <= 0, `${name}: ${f} counts the visit and has the form, nothing wider than the screen (${await wide(p)})`);
            check(await p.evaluate(() => [...document.querySelectorAll('.vl-wrap label:not(.trap *)')].every((l) => { const c = getComputedStyle(l); return c.textTransform === 'none' && c.fontSize === '14px'; })), `${name}: ${f} does not restyle the form's labels`);
            await p.locator('.vl-wrap').scrollIntoViewIfNeeded(); await shot(p, 'form-' + f.slice(1, -5)); await cx.close();
        }
        {   // the form
            const { p, sent, cx } = await open('/index.html?utm_source=ad'); const f = p.locator('.vl-wrap');
            await f.locator('button').click(); check(/first name/.test(await f.locator('.msg').innerText()) && !sent.leads.length, `${name}: an empty form says what is missing`);
            await f.locator('[name=firstName]').fill('Vi'); await f.locator('[name=email]').fill('vi@x.example'); await f.locator('button').click();
            check(/tick the box/.test(await f.locator('.msg').innerText()) && !sent.leads.length, `${name}: nothing is sent without the tick`);
            await f.locator('[name=consent]').check(); await f.locator('button').click(); await p.waitForTimeout(200);
            check(sent.leads.length === 1 && sent.leads[0].kind === 'va' && sent.leads[0].page === '/index.html' && sent.leads[0].src === 'ad' && await f.locator('a.go').getAttribute('href') === '/registration.html?utm_source=ad', `${name}: the lead is sent with its page and source, then the free lesson opens from the thank-you`);
            await shot(p, 'thanks'); await leave(p); check(await p.locator('dialog.vl-pop').count() === 0, `${name}: no pop-up for somebody who left their email`); await cx.close();
        }
        {   // the pop-up
            const { p, cx } = await open('/employers.html'); await p.evaluate(() => scrollTo(0, 0)); await p.evaluate(() => { document.querySelector('.vl-wrap').style.marginTop = '2000px'; });
            await leave(p); check(await p.locator('dialog.vl-pop[open]').count() === 1 && await p.locator('dialog.vl-pop textarea').count() === 1, `${name}: leaving opens the pop-up, for a client on the employers page`);
            await shot(p, 'popup'); await p.keyboard.press('Escape'); await p.waitForTimeout(100); await leave(p);
            check(await p.locator('dialog.vl-pop').count() === 0, `${name}: Escape closes it and it does not come back`);
            await p.reload(); await p.waitForTimeout(300); await leave(p); check(await p.locator('dialog.vl-pop').count() === 0, `${name}: nor on the next page`); await cx.close();
        }
        for (const [f, who, what] of [['/hire.html', null, 'a page with its own form asks only in the pop-up'], ['/registration.html', null, 'so does Register'], ['/index.html', { username: 'ann', userType: 'Trainee', fullName: 'Ann' }, 'somebody signed in is counted but never asked']]) {
            const { p, sent, cx } = await open(f, who); const none = await p.locator('.vl-wrap').count() === 0; await p.evaluate(() => scrollTo(0, 0)); await leave(p);
            check(sent.visits.length === 1 && none && await p.locator('dialog.vl-pop').count() === (who ? 0 : 1), `${name}: ${what}`); await cx.close();
        }
        {   // a signed-in page
            const { p, sent, cx } = await open('/simulators.html'); const kept = await p.evaluate(() => Object.keys(localStorage).filter((k) => /^tvc_(f|lead)/.test(k)));
            check(sent.visits.length === 1 && /^q/.test(sent.visits[0].sid) && !kept.length && await p.locator('.vl').count() === 0, `${name}: a simulator page is counted, keeps nothing in the browser and asks nothing`); await cx.close();
        }
        {   // the dashboard
            const { p, sent, cx } = await open('/visitors.html', { username: 'MASTERLEI', userType: 'Admin', fullName: 'Master', batchId: 'B1' });
            await p.waitForSelector('#l-rows tr'); const t = await p.locator('.gr-main').innerText();
            check(/312/.test(t) && /For employers/.test(t) && /United States/.test(t) && /Cleo/.test(t) && await p.locator('#l-rows b').count() === 2 && await wide(p) <= 0, `${name}: the dashboard shows the numbers and the leads (what a lead typed is never HTML), nothing wider than the screen (${await wide(p)})`);
            await shot(p, 'dashboard', true);
            await p.locator('[data-a=CONTACTED]').first().click(); await p.waitForTimeout(150);
            check(sent.acts[0] && sent.acts[0].action === 'CONTACTED' && sent.acts[0].id === 2 && sent.acts[0].on === true && !sent.visits.length, `${name}: a lead can be marked contacted; the dashboard counts no visit`);
            check(!sent.errors.length, `${name}: no errors on the dashboard ${sent.errors.join(' | ')}`); await cx.close();
        }
    }
    await br.close(); srv.close();
    console.log(failed ? `\n${failed} check(s) FAILED` : '\nAll visitor page checks passed.'); process.exit(failed ? 1 : 0);
})();
