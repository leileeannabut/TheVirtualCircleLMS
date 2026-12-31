// 🧑‍🏫 Facilitated sessions on a phone, on the real endpoints: a trainee picks a weekend hour, an admin accepts it with a link, the
// trainee opens the checkout for the fee, the payment is verified and the link shows. Run: node .github/scripts/facilitated-ui.cjs [shots folder]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const { DatabaseSync } = require('node:sqlite'), ROOT = path.join(__dirname, '../..'), SHOTS = process.argv[2];
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png' };
let bad = 0, n = 0; const ok = (m, v) => { n++; if (!v) { bad++; console.error('✗ ' + m); } };
const d1 = (s) => ({ prepare: (q) => { let a = []; const o = { bind: (...x) => { a = x; return o; }, run: async () => { const r = s.prepare(q).run(...a); return { meta: { changes: r.changes, last_row_id: Number(r.lastInsertRowid) } }; }, first: async () => s.prepare(q).get(...a) ?? null, all: async () => ({ results: s.prepare(q).all(...a) }) }; return o; } });
(async () => {
    const load = (p) => import('file://' + path.join(ROOT, p)), fa = await load('functions/api/facilitated.js'), pay = await load('functions/api/payments.js'), u = await load('functions/_utils.js');
    const acc = new DatabaseSync(':memory:'), trn = new DatabaseSync(':memory:');
    acc.exec(`CREATE TABLE users (id INTEGER PRIMARY KEY, username TEXT, first_name TEXT, mi TEXT, last_name TEXT, suffix TEXT, email TEXT, status TEXT, user_type TEXT, batch_id TEXT);
    CREATE TABLE heartbeats (username TEXT PRIMARY KEY, full_name TEXT, batch_id TEXT, user_type TEXT, current_case TEXT, last_seen TEXT); CREATE TABLE site_state (id INTEGER PRIMARY KEY, locked INTEGER, locked_by_batch TEXT, paused INTEGER); INSERT INTO site_state VALUES (1,0,NULL,0);
    INSERT INTO users VALUES (1,'nora','Nora',NULL,'Vale',NULL,'nora@x.example','Approved','Trainee','B1'); INSERT INTO heartbeats VALUES ('nora','Nora','B1','Trainee',NULL,datetime('now')), ('${u.MASTER_USERNAME}','M','','Admin',NULL,datetime('now'));`);
    trn.exec(`CREATE TABLE topics (key TEXT PRIMARY KEY, name TEXT); CREATE TABLE activity_log (actor_username TEXT, actor_batch TEXT, action TEXT, details TEXT); CREATE TABLE trainee_topic_access (trainee_username TEXT, topic_key TEXT, status TEXT, requested_at TEXT, decided_at TEXT, decided_by TEXT, PRIMARY KEY (trainee_username, topic_key));`);
    const env = { DB: d1(acc), TRAINING_DB: d1(trn), SESSION_SECRET: 's' }; let who = 'nora', B = '';
    const sess = () => ({ username: who, fullName: who === 'nora' ? 'Nora Vale' : 'Owner', userType: who === 'nora' ? 'Trainee' : 'Admin', batchId: 'B1' });
    const srv = http.createServer(async (q, r) => {
        const p = decodeURIComponent(q.url.split('?')[0]), J = (o) => { r.writeHead(200, { 'content-type': 'application/json' }); r.end(JSON.stringify(o)); };
        const mod = { '/api/facilitated': fa, '/api/payments': pay }[p];
        if (mod) { let b = ''; for await (const c of q) b += c;
            const res = await (q.method === 'POST' ? mod.onRequestPost : mod.onRequestGet)({ env, request: new Request(B + q.url, { method: q.method, body: b || undefined, headers: { Origin: B, Cookie: 'tvc_session=' + await u.createSessionToken(sess(), 's') } }) });
            r.writeHead(res.status, { 'content-type': 'application/json' }); return r.end(await res.text()); }
        if (p === '/api/me') return J({ success: true, user: sess() });
        if (p === '/api/topics') return J({ success: true, topics: [{ key: 'CM TRAINING', name: 'Case Management Suite', sort_order: 1 }], access: [], programs: [] });
        if (p === '/api/my-path') return J({ success: true, lessons: {}, card: null });
        if (p.startsWith('/api/')) return J({ success: true });
        fs.readFile(path.join(ROOT, path.normalize(p)), (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(p)] || 'text/plain' }); r.end(e ? '' : d); });
    }).listen(0); await new Promise((r) => srv.once('listening', r)); B = `http://localhost:${srv.address().port}`;
    const post = (mod, body) => u.createSessionToken(sess(), 's').then((t) => mod.onRequestPost({ env, request: new Request(B + '/api/x', { method: 'POST', body: JSON.stringify(body), headers: { Origin: B, Cookie: 'tvc_session=' + t } }) })).then((r) => r.json());
    who = u.MASTER_USERNAME; await post(pay, { action: 'SET_SETTINGS', gcash: { number: '0917 123 4567' } }); who = 'nora';
    const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: SHOTS ? 2 : 1 }), p = await c.newPage(); p.setDefaultTimeout(10000);
    await c.route((x) => !x.href.startsWith(B), (r) => r.abort()); p.on('pageerror', (e) => ok('no page error: ' + e.message, false));
    const shot = async (name, sel) => { if (sel) await p.$eval(sel, (e) => e.scrollIntoView({ block: 'start' })); if (SHOTS) { await p.waitForTimeout(300); await p.screenshot({ path: path.join(SHOTS, name + '.png') }); } };
    const fits = () => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
    const enter = () => p.evaluate((s) => { for (const k of [localStorage, sessionStorage]) k.setItem('TVC_SESSION_V1', JSON.stringify(s)); }, sess());

    await p.goto(B + '/offline.html'); await enter(); await p.goto(B + '/programs.html'); await p.waitForSelector('#facilitated');
    ok('the card gives the fee and the weekend rule', /Saturdays and Sundays only\. ₱1,000/.test(await p.textContent('#facilitated')));
    await p.click('[data-ask]'); const days = await p.$$eval('[data-day]', (e) => e.map((x) => new Date(x.dataset.day + 'T00:00:00Z').getUTCDay()));
    ok('only Saturdays and Sundays can be picked', days.length > 13 && days.every((d) => d === 0 || d === 6));
    await p.click('[data-day] >> nth=0'); await p.click('[data-hour="10"]'); await p.fill('#fa-topic', 'Practice calls with an upset client'); await shot('1-pick', '#facilitated'); ok('the form fits a phone', await fits());
    await p.click('#fa-form button'); await p.waitForSelector('.fa-msg.good'); ok('sent, with nothing to pay yet', /Nothing to pay yet/.test(await p.textContent('.fa-s')) && !await p.$('[data-pay]')); await shot('2-sent', '#facilitated');

    who = u.MASTER_USERNAME; await enter(); await p.goto(B + '/facilitated.html'); await p.waitForSelector('.fs-item input');
    ok('the owner sees who, when and what', /New request[\s\S]*Nora[\s\S]*Practice calls/.test(await p.textContent('#app')) && await fits());
    await p.fill('.fs-item input', 'https://meet.example/abc'); await p.click('text="Accept"'); await p.waitForSelector('text=Waiting for payment'); ok('and is told when an email could not be sent', /email to the trainee was not sent/.test(await p.textContent('#msg'))); await shot('3-owner', '.fs-msg');

    who = 'nora'; await enter(); await p.goto(B + '/programs.html#facilitated'); await p.click('[data-pay]'); await p.waitForSelector('.co-exact.code');
    ok('the normal checkout asks for ₱1,000 and its centavos', /Pay for your session/.test(await p.textContent('.co-top')) && /₱1,000\.\d\d/.test(await p.textContent('.co-exact b'))); await shot('4-pay');
    const id = trn.prepare('SELECT id FROM facilitated_sessions').get().id, code = (await p.textContent('.co-exact.code b')).trim();
    await post(pay, { action: 'SUBMIT', item: 'session:' + id, method: 'GCash', code, reference: '1009876543210', sender: '09175550001', receipt: 'data:image/png;base64,iVBORw0KGgo=' });
    who = u.MASTER_USERNAME; await post(pay, { action: 'VERIFY', id: 1 }); who = 'nora';
    await p.reload(); await p.waitForSelector('.fa-s'); ok('paid: confirmed, with the link and the calendar button', await p.getAttribute('.fa-s a.go', 'href') === 'https://meet.example/abc' && await p.locator('text=Add to Google Calendar').count() === 1); await shot('5-confirmed', '#facilitated');
    ok('nothing says a session is "unlocked"', !/Facilitated session[^.]*unlocked/.test(await p.textContent('body')));
    await b.close(); srv.close();
    if (bad) { console.error(`${bad} of ${n} checks failed`); process.exit(1); } console.log(`✓ facilitated sessions work on a phone (${n} checks)`);
})().catch((e) => { console.error(e); process.exit(1); });
