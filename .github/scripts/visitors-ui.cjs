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
const STEP = [['visit', 'Visited the site', 312], ['opened', 'Opened the sign-up page', 96], ['began', 'Started filling it in', 61], ['sent', 'Pressed Create My Account', 38], ['joined', 'Got an account', 29], ['hub', 'Reached the Training Hub', 27], ['lesson', 'Opened a free lesson', 12]];
const JOURNEY = { success: true, days: 30, report: { members: 14, loginOnly: 74, bounced: 90, home: 210, steps: STEP.map(([step, label, count], i) => ({ step, label, count, lost: i ? STEP[i - 1][2] - count : 0, pct: i ? Math.round(count / STEP[i - 1][2] * 100) : null })),
    findings: [{ n: 142, title: '69% never open the sign-up page', why: '216 people looked around and left. Most visits end on Main page.', fix: 'Make the free sign-up button the first thing on the page most visits end on.' }, { n: 74, title: '74 people landed on the sign-in page and had no account', why: 'They opened the sign-in page but never the sign-up page.', fix: 'Send the free buttons straight to the sign-up page.' }],
    fields: [{ what: 'Password', n: 11 }, { what: 'Username', n: 7 }], errors: [{ what: 'That username is already taken.', n: 6, later: 2 }], sections: [{ what: 'The first Multi-Niche Virtual Assistant Full Suite Bootcamp.', n: 210 }, { what: 'How it works', n: 70 }], devices: [{ kind: 'device', what: 'Phone', n: 240, joined: 14 }, { kind: 'device', what: 'Computer', n: 72, joined: 15 }], sources: [{ kind: 'source', what: 'facebook.com', n: 160, joined: 9 }],
    pages: [{ path: '/', visitors: 210, ended: 120, secs: 48, depth: 37 }] } };
const VISITS = { success: true, visits: [{ visit: 'visit-00000001', at: '2026-12-22 03:00:00', here: true, pages: 2, secs: 130, began: 1, sent: 1, opened: 1, err: 'That username is already taken.', field: 'Username', path: '/registration', name: 'Register', src: 'facebook.com', device: 'Phone', country: 'PH', before: 1, joined: 0, known: 0 }, { visit: 'visit-00000002', at: '2026-12-22 02:00:00', pages: 1, secs: 9, path: '/', name: 'Main page', section: 'How it works', src: 'direct', device: 'Computer', country: 'US', before: 0, joined: 0, known: 0 }] };
const ONE = { success: true, pages: [{ path: '/', name: 'Main page', secs: 50, depth: 60, acts: [{ t: 4, kind: 'section', what: 'How it works' }, { t: 41, kind: 'press', what: 'Free <b>Suites</b>' }] }, { path: '/registration', name: 'Register', secs: 80, depth: 100, acts: [{ t: 5, kind: 'field', what: 'Username' }, { t: 70, kind: 'send', what: 'Create' }, { t: 71, kind: 'error', what: 'That username is already taken.' }] }] };
(async () => {
    await new Promise((ok) => srv.listen(0, ok)); B = `http://localhost:${srv.address().port}`;
    const br = await chromium.launch();
    for (const [name, viewport, phone] of [['desktop', { width: 1366, height: 900 }, false], ['phone', { width: 390, height: 844 }, true]]) {
        const open = async (path, session) => {
            const cx = await br.newContext({ viewport, hasTouch: phone, isMobile: phone }), p = await cx.newPage(), sent = { j: [], visits: [], leads: [], acts: [], errors: [] };
            p.on('pageerror', (e) => sent.errors.push(e.message));
            await p.route('**/*', (rt) => {
                const q = rt.request(), url = new URL(q.url()), ok = (d) => rt.fulfill({ contentType: 'application/json', body: JSON.stringify(d) });
                if (url.origin !== B) return rt.abort();
                if (url.pathname === '/api/visits') { if (q.method() === 'POST') { sent.visits.push(q.postDataJSON()); return ok({ success: true }); } return ok(REPORT); }
                if (url.pathname === '/api/journey') { if (q.method() === 'POST') { sent.j.push(JSON.parse(q.postData())); return ok({ success: true }); } const v = url.searchParams.get('view'); sent.asked = url.search; return ok(v === 'visit' ? ONE : v === 'visits' ? VISITS : JOURNEY); }
                if (url.pathname === '/api/register' && q.method() === 'POST') return ok({ success: false, error: 'That username is already taken.' });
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
        {   // 🧭 the journey: what is sent from the sign-up form, and what never is
            const { p, sent, cx } = await open('/registration.html');
            await p.fill('#reg-firstname', 'Secretname'); await p.fill('#reg-email', 'secret@mail.example'); await p.fill('#reg-username', 'secretuser'); await p.fill('#reg-password', 'Secretpass1!'); await p.fill('#reg-password2', 'Secretpass1!');
            await p.locator('.auth-submit').click(); await p.waitForTimeout(400); await p.evaluate(() => dispatchEvent(new Event('pagehide'))); await p.waitForTimeout(200);
            const acts = sent.j.flatMap((x) => x.acts), of = (k) => acts.filter((a) => a[2] === k).map((a) => a[3]);
            check(of('field').join('|') === 'First Name|Email|Username|Password|Retype Password' && of('send').length === 1 && of('error').join() === 'That username is already taken.', `${name}: the sign-up form says which boxes were reached, that it was sent and what it answered (${of('field').join('|')}; ${of('send')}; ${of('error')})`);
            check(!/secret/i.test(JSON.stringify(sent.j)) && sent.j[0].phone === phone && sent.j[0].visit && sent.j[0].sid === sent.visits[0].sid, `${name}: nothing that was typed is ever sent`); await cx.close();
        }
        {
            const { p, sent, cx } = await open('/index.html'); await p.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' })); await p.waitForTimeout(500);
            await p.evaluate(() => { const a = document.querySelector('.lp-free'); a.addEventListener('click', (e) => e.preventDefault()); a.click(); dispatchEvent(new Event('pagehide')); }); await p.waitForTimeout(200);
            const acts = sent.j.flatMap((x) => x.acts), end = sent.j[sent.j.length - 1];
            check(acts.some((a) => a[2] === 'section' && /Bootcamp/.test(a[3])) && acts.some((a) => a[2] === 'press' && /Free Suites/.test(a[3])) && end.depth >= 95 && !sent.errors.length, `${name}: the main page sends the parts seen, the button pressed and how far down (${end.depth}%) ${sent.errors.join()}`);
            check(await p.getByText('we record, without your name').count() === 1, `${name}: and says so at its foot`); await cx.close();
        }
        {
            const { p, sent, cx } = await open('/index.html', { username: 'ann', userType: 'Trainee', fullName: 'Ann' }); await p.evaluate(() => { document.querySelector('.lp-badge').click(); dispatchEvent(new Event('pagehide')); }); await p.waitForTimeout(4200);
            check(sent.j.every((x) => x.member && !x.acts.length), `${name}: somebody signed in: the page only, nothing they press`); await cx.close();
        }
        {   // never in the lesson player: its footer is its controls
            const { p, cx } = await open('/decks/deck.html?d=lemon-law-01-basics&s=7'), { p: h, cx: c2 } = await open('/programs.html', { username: 'ann', userType: 'Trainee', fullName: 'Ann' });
            check(await p.getByText('we record, without your name').count() === 0 && await h.getByText('we record, without your name').count() === 0, `${name}: the line stays out of the lesson player and the Training Hub`); await cx.close(); await c2.close();
        }
        {   // a signed-in page
            const { p, sent, cx } = await open('/simulators.html'); const kept = await p.evaluate(() => Object.keys(localStorage).filter((k) => /^tvc_(f|lead)/.test(k)));
            check(sent.visits.length === 1 && /^q/.test(sent.visits[0].sid) && !kept.length && await p.locator('.vl').count() === 0, `${name}: a simulator page is counted, keeps nothing in the browser and asks nothing`); await cx.close();
        }
        {   // the dashboard
            const { p, sent, cx } = await open('/visitors.html', { username: 'MASTERLEI', userType: 'Admin', fullName: 'Master', batchId: 'B1' });
            await p.waitForSelector('#l-rows tr'); const t = await p.locator('.gr-main').innerText();
            check(/312/.test(t) && /For employers/.test(t) && /United States/.test(t) && /Cleo/.test(t) && await p.locator('#l-rows b').count() === 2 && await wide(p) <= 0, `${name}: the dashboard shows the numbers and the leads (what a lead typed is never HTML), nothing wider than the screen (${await wide(p)})`);
            check(/Started filling it in/.test(t) && /69% never open the sign-up page/.test(t) && /Was refused: “That username is already taken.”/.test(t) && /Stopped on Main page, at: How it works/.test(t) && /Here now/.test(t), `${name}: where visitors stop, what stops them, and each visit in words`);
            await p.locator('.vj-v summary').first().click(); await p.waitForTimeout(250); const tl = await p.locator('.vj-t').first().innerText();
            check(/Pressed “Free <b>Suites<\/b>”/.test(tl) && /The form said: “That username/.test(tl) && await wide(p) <= 0, `${name}: a visit opens into everything they did, in order`);
            await shot(p, 'dashboard', true);
            await p.locator('[data-j=form]').click(); await p.waitForTimeout(150); check(/filter=form/.test(sent.asked), `${name}: the visits can be filtered`);
            await p.locator('[data-a=CONTACTED]').first().click(); await p.waitForTimeout(150);
            check(sent.acts[0] && sent.acts[0].action === 'CONTACTED' && sent.acts[0].id === 2 && sent.acts[0].on === true && !sent.visits.length, `${name}: a lead can be marked contacted; the dashboard counts no visit`);
            check(!sent.errors.length, `${name}: no errors on the dashboard ${sent.errors.join(' | ')}`); await cx.close();
        }
    }
    await br.close(); srv.close();
    console.log(failed ? `\n${failed} check(s) FAILED` : '\nAll visitor page checks passed.'); process.exit(failed ? 1 : 0);
})();
