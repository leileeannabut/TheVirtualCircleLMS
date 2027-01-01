// 📱 monitor.html (what the owner's Android app opens): its numbers, a part that does not load, one 401 is asked again,
// a real sign-out goes to the sign-in and back, and the visitor numbers are the Master Account's.
//   NODE_PATH=$(npm root -g) node .github/scripts/monitor-page.cjs
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..'), TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json' };
let bad = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) bad++; };
const now = new Date().toISOString(), old = new Date(Date.now() - 5 * 864e5).toISOString();
const DATA = {
    '/api/trainee-live': { success: true, now, stages: ['Signed up only', 'Looked around', 'Opened a lesson'], counts: [1, 0, 1], online: [{ username: 'a', name: 'Ana <b>Reyes</b>', status: 'online', label: 'Lesson 1', step: 'Slide 3' }, { username: 'm', name: 'Owner', admin: true, status: 'online', page: '/monitor' }, { username: 'z', name: 'Idle One', status: 'idle', page: '/' }], trainees: [{ username: 'a', name: 'Ana', joined: now, stage: 2 }, { username: 'z', name: 'Zed', joined: old, stage: 0 }] },
    '/api/chat': { success: true, waiting: 2, unread: 1 }, '/api/live': { success: true, siteState: { success: true }, pending: [{ id: 1 }] },
    '/api/visits': { success: true, days: 7, today: { visitors: 41 }, yesterday: { visitors: 30 }, period: { leads: 5 } },
    '/api/journey': { success: true, days: 7, report: { findings: [{ title: 'They leave at the form', why: '12 of 20 stopped there' }] } } };
(async () => {
    const b = await chromium.launch();
    const open = async (user, answer) => {
        const c = await b.newContext({ viewport: { width: 390, height: 844 } }), p = await c.newPage(), asked = []; p.errs = []; p.asked = asked;
        p.on('pageerror', (e) => p.errs.push(e.message));
        await c.addInitScript((u) => { if (u) sessionStorage.setItem('TVC_SESSION_V1', JSON.stringify(u)); }, user);
        await c.route('**/*', (r) => {
            const u = new URL(r.request().url()); if (u.hostname !== 'portal.test') return r.abort();
            if (u.pathname.startsWith('/api/')) { asked.push(u.pathname); const a = answer && answer(u.pathname, asked); if (a) return r.fulfill({ status: a, json: { success: false } }); return DATA[u.pathname] ? r.fulfill({ json: DATA[u.pathname] }) : r.fulfill({ json: { success: false } }); }
            const f = path.join(ROOT, u.pathname); return fs.existsSync(f) && fs.statSync(f).isFile() ? r.fulfill({ body: fs.readFileSync(f), contentType: TYPE[path.extname(f)] || 'application/octet-stream' }) : r.fulfill({ status: 404, body: '' });
        });
        await p.goto('http://portal.test/monitor.html?source=app'); return p;
    };
    const M = { username: 'MASTERLEI', fullName: 'Owner', userType: 'Admin' }, tiles = (p) => p.$$eval('#mo-tiles a', (a) => a.map((x) => x.querySelector('b').textContent + ' ' + x.childNodes[1].textContent.trim()).join(' | '));
    let p = await open(M); await p.waitForSelector('#mo-tiles a');
    ok(await tiles(p) === '1 Trainees Online | 3 Chats To Answer | 1 New Sign-ups | 1 To Approve | 41 Visitors Today | 5 New Leads', `the numbers: ${await tiles(p)}`);
    ok((await p.$$('#mo-tiles a.act')).length === 2, 'what needs an answer stands out (chats and approvals)');
    ok(/Ana <b>Reyes<\/b>/.test(await p.textContent('#mo-on')) && !/Owner|Idle/.test(await p.textContent('#mo-on')), 'a name is shown as text, and only trainees using the site are listed');
    ok(/They leave at the form/.test(await p.textContent('#mo-why')) && await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'what stops visitors is shown, and the page fits a phone');
    ok(!p.errs.length, 'no page errors ' + p.errs.join()); await p.context().close();
    p = await open({ ...M, username: 'trainer1' }); await p.waitForSelector('#mo-tiles a');
    ok((await p.$$('#mo-tiles a')).length === 4 && !p.asked.some((x) => /visits|journey/.test(x)) && await p.isHidden('#mo-stop'), 'another administrator sees no visitor numbers, and they are not asked for'); await p.context().close();
    p = await open(M, (u) => u === '/api/visits' ? 500 : 0); await p.waitForSelector('#mo-tiles a');
    ok(/– Visitors Today/.test(await tiles(p)) && /^1 Trainees Online/.test(await tiles(p)), 'a part that fails says so; the rest still shows'); await p.context().close();
    p = await open(M, (u, asked) => u === '/api/trainee-live' && asked.filter((x) => x === u).length === 1 ? 401 : 0); await p.waitForSelector('#mo-tiles a');
    ok(/monitor/.test(p.url()), 'one refused request is asked again, not a sign-out'); await p.context().close();
    p = await open(M, (u) => u === '/api/trainee-live' ? 401 : 0); await p.waitForURL('**/admin-login.html**');
    ok(/next=\/monitor\.html/.test(p.url()) && await p.evaluate(() => VCJoin.next()) === '/monitor.html', 'signed out: to the sign-in, which comes back here'); await p.context().close();
    await b.close(); console.log(bad ? `\n${bad} failed` : '\nall passed'); process.exit(bad ? 1 : 0);
})();
