// 📨 Growth → Law firms on a phone and a desktop: details, adding firms, the state, the preview, the switch.  Run: node .github/scripts/outreach-ui.cjs [shots folder]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../..'), SHOTS = process.argv[2], T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml' };
let bad = 0, n = 0; const ok = (m, v) => { n++; if (!v) { bad++; console.error('✗ ' + m); } };
const srv = http.createServer((q, r) => fs.readFile(path.join(ROOT, path.normalize(decodeURIComponent(q.url.split('?')[0]))), (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(q.url.split('?')[0])] || 'text/plain' }); r.end(e ? '' : d); })).listen(0, async () => {
    const B = `http://localhost:${srv.address().port}`, b = await chromium.launch();
    await Promise.all([['phone', { width: 390, height: 780 }], ['desktop', { width: 1366, height: 768 }]].map(async ([mode, viewport]) => {
        const c = await b.newContext({ viewport, deviceScaleFactor: SHOTS ? 2 : 1 }), p = await c.newPage(); p.setDefaultTimeout(10000); p.on('pageerror', (e) => ok(mode + ': no page error: ' + e.message, false)); p.on('dialog', (d) => d.accept());
        let on = true, s = { sender: '', address: '', perDay: 10 }, firms = []; const posts = [];
        await c.route((u) => !u.href.startsWith(B), (r) => r.abort());
        await c.addInitScript(() => { for (const k of [localStorage, sessionStorage]) k.setItem('TVC_SESSION_V1', JSON.stringify({ username: 'MASTERLEI', fullName: 'M', userType: 'Admin' })); });
        await c.route('**/api/**', (r) => { const q = r.request(), u = new URL(q.url()).pathname, J = (x, st) => r.fulfill({ status: st || 200, contentType: 'application/json', body: JSON.stringify(x) }), d = q.method() === 'POST' ? q.postDataJSON() : null;
            if (u === '/api/outreach' && d) { posts.push(d); if (d.action === 'SAVE') s = { ...d, perDay: +d.perDay }; if (d.action === 'ADD') { firms = [{ id: 1, firm: '<b>Ash</b> Law', email: 'a@a.example', status: 'active', step: 0 }]; return J({ success: true, added: 1, skipped: [{ line: 2, firm: 'No Mail', why: 'no email address' }] }); } if (d.action === 'STOP') firms[0].status = 'stopped'; return J({ success: true }); }
            if (u === '/api/outreach') return J({ success: true, settings: s, missing: s.address ? [] : ['Your postal address is not saved yet.'], firms, counts: firms.length ? { [firms[0].status]: 1 } : {}, labels: { active: 'Waiting', stopped: 'Stopped by you' }, sentToday: 0, preview: [{ subject: 'Training for your new VA', text: 'Hi Sam,\n\nHello' }, { subject: 'One more note', text: 'x' }] });
            if (u === '/api/growth' && d) { on = d.enabled; return J({ success: true }); }
            if (u === '/api/growth') return J({ success: true, settings: { nurture: { cap: 1, days: [], templates: [] } }, jobs: [{ job: 'outreach', enabled: on }], log: [], windows: [], links: {}, status: { tick: {} } });
            if (/follow-through|learner-mail/.test(u)) return J({ success: false, error: 'not in this test' }, 400);
            return J({ success: true, leads: [], counts: {}, sources: [], posts: [], articles: [], people: [], funnels: [] }); });
        await p.goto(B + '/growth.html'); await p.click('#tab-firms'); await p.waitForSelector('#of-state .gr-note');
        ok(mode + ': it says what is missing', /Not sending yet[\s\S]*postal address/.test(await p.textContent('#of-state')));
        await p.fill('#of-sender', 'Lee Sample'); await p.fill('#of-address', 'PO Box 12, Cebu City 6000, Philippines'); await p.click('#of-save'); await p.waitForFunction(() => /Ready/.test(document.getElementById('of-state').textContent)); ok(mode + ': details saved, ready', posts[0].perDay === '5');
        await p.fill('#of-list', 'Ash Law, a@a.example\nNo Mail'); await p.click('#of-add'); await p.waitForFunction(() => /Added 1/.test(document.getElementById('of-add-msg').textContent));
        ok(mode + ': the line not added stays to be fixed, and says why', await p.inputValue('#of-list') === 'No Mail' && /no email address/.test(await p.textContent('#of-add-msg')));
        ok(mode + ': the firm shows as text, never as code', /<b>Ash<\/b> Law/.test(await p.textContent('#of-rows'))); if (SHOTS) await p.screenshot({ path: path.join(SHOTS, `o-${mode}.png`), fullPage: true });
        ok(mode + ': nothing runs off the screen', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
        await p.click('[data-stop]'); await p.waitForFunction(() => /Stopped by you/.test(document.getElementById('of-rows').textContent)); ok(mode + ': a firm can be stopped', !await p.$('[data-stop]'));
        await p.click('#of-on'); await p.waitForFunction(() => /Off\./.test(document.getElementById('of-state').textContent)); ok(mode + ': the switch turns it off', on === false);
        await c.close();
    }));
    await b.close(); srv.close(); if (bad) { console.error(`${bad} of ${n} checks failed`); process.exit(1); } console.log(`✓ the Law firms tab works on a phone and a desktop (${n} checks)`);
});
