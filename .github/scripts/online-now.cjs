// 🟢 Online now is true, and an admin sees where a trainee is and what they did, on the real endpoints in a real browser:
// a trainee reads a lesson (online, with the slide), leaves the tab (not in use), closes it (gone); live.html shows the same,
// opens the same slide, and lists the history. Run: node .github/scripts/online-now.cjs [shots folder]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const { DatabaseSync } = require('node:sqlite'), ROOT = path.join(__dirname, '../..'), SHOTS = process.argv[2];
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png' };
let bad = 0, n = 0; const ok = (m, v, x) => { n++; if (!v) { bad++; console.error('✗ ' + m, x === undefined ? '' : JSON.stringify(x).slice(0, 900)); } };
const d1 = (s) => ({ prepare: (q) => { let a = []; const o = { bind: (...x) => { a = x; return o; }, run: async () => { const r = s.prepare(q).run(...a); return { meta: { changes: r.changes } }; }, first: async () => s.prepare(q).get(...a) ?? null, all: async () => ({ results: s.prepare(q).all(...a) }) }; return o; }, batch: async (l) => { const o = []; for (const x of l) o.push(await x.run()); return o; } });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
    const load = (p) => import('file://' + path.join(ROOT, p)), hb = await load('functions/api/heartbeat.js'), live = await load('functions/api/trainee-live.js'), P = await load('functions/_presence.js'), u = await load('functions/_utils.js');
    const acc = new DatabaseSync(':memory:'), trn = new DatabaseSync(':memory:');
    acc.exec(`CREATE TABLE users (id INTEGER PRIMARY KEY, username TEXT, first_name TEXT, mi TEXT, last_name TEXT, suffix TEXT, email TEXT, status TEXT, user_type TEXT, batch_id TEXT, created_at TEXT);
    CREATE TABLE heartbeats (username TEXT PRIMARY KEY, full_name TEXT, batch_id TEXT, user_type TEXT, current_case TEXT, last_seen TEXT); CREATE TABLE site_state (id INTEGER PRIMARY KEY, locked INTEGER, locked_by_batch TEXT, paused INTEGER); INSERT INTO site_state VALUES (1,0,NULL,0);
    CREATE TABLE activity_log (actor_username TEXT, actor_batch TEXT, action TEXT, details TEXT, timestamp TEXT);
    INSERT INTO users VALUES (1,'nora','Nora',NULL,'Vale',NULL,'nora@x.example','Approved','Trainee','B1','2026-12-20 01:00:00'), (2,'paolo','Paolo',NULL,'Reyes',NULL,'p@x.example','Approved','Trainee','B1','2026-12-21 01:00:00'), (3,'${u.MASTER_USERNAME}','Owner',NULL,'One',NULL,'o@x.example','Approved','Admin','','2026-01-01 01:00:00');
    INSERT INTO activity_log VALUES ('nora','B1','login','', '2026-12-20 01:05:00'); INSERT INTO heartbeats VALUES ('nora','Nora Vale','B1','Trainee',NULL,datetime('now')), ('${u.MASTER_USERNAME}','Owner','','Admin',NULL,datetime('now'));`);
    trn.exec(`CREATE TABLE lesson_opens (username TEXT, slug TEXT, first_at TEXT, last_at TEXT); INSERT INTO lesson_opens VALUES ('nora','agentic-ai-01-basics','2026-12-20T01:10:00Z','2026-12-20T01:10:00Z');
    CREATE TABLE kc_attempts (id INTEGER PRIMARY KEY, username TEXT, slug TEXT, score REAL, passed INTEGER, created_at TEXT); INSERT INTO kc_attempts VALUES (1,'nora','agentic-ai-01-basics',40,0,'2026-12-20T01:40:00Z');`);
    const env = { DB: d1(acc), TRAINING_DB: d1(trn), SESSION_SECRET: 's' }; let B = ''; const got = [];
    const people = { nora: { username: 'nora', fullName: 'Nora Vale', userType: 'Trainee', batchId: 'B1' }, admin: { username: u.MASTER_USERNAME, fullName: 'Owner One', userType: 'Admin' } };
    const srv = http.createServer(async (q, r) => {
        const p = decodeURIComponent(q.url.split('?')[0]), J = (o) => { r.writeHead(200, { 'content-type': 'application/json' }); r.end(JSON.stringify(o)); }, me = /who=(\w+)/.exec(q.headers.cookie || '');
        const mod = { '/api/heartbeat': hb, '/api/trainee-live': live }[p];
        if (mod && me) { let b = ''; for await (const c of q) b += c; if (b) got.push(b);
            const res = await (q.method === 'POST' ? mod.onRequestPost : mod.onRequestGet)({ env, waitUntil: () => {}, request: new Request(B + q.url, { method: q.method, body: b || undefined, headers: { Origin: B, Cookie: 'tvc_session=' + await u.createSessionToken(people[me[1]], 's') } }) });
            r.writeHead(res.status, { 'content-type': 'application/json' }); return r.end(await res.text()); }
        if (p === '/api/me') return J({ success: true, user: people[(me || [])[1]] });
        if (p === '/api/live') return J({ success: true, siteState: { success: true, locked: false, paused: false }, alert: { active: false }, pings: [], pending: null });
        if (p.startsWith('/api/')) return J({ success: true });
        fs.readFile(path.join(ROOT, path.normalize(p)), (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(p)] || 'text/plain' }); r.end(e ? '' : d); });
    }).listen(0); await new Promise((r) => srv.once('listening', r)); B = `http://localhost:${srv.address().port}`;
    const as = async (who) => ({ Origin: B, Cookie: 'tvc_session=' + await u.createSessionToken(people[who], 's') });
    const place = async () => (await (await hb.onRequestGet({ env, request: new Request(B + '/api/heartbeat', { headers: await as('admin') }) })).json()).find((r) => r.username === 'nora') || {};
    const send = async (presence) => (await hb.onRequestPost({ env, waitUntil: () => {}, request: new Request(B + '/api/heartbeat', { method: 'POST', body: JSON.stringify({ presence }), headers: await as('nora') }) })).status;
    ok('a trainee cannot read the list', (await live.onRequestGet({ env, request: new Request(B + '/api/trainee-live', { headers: await as('nora') }) })).status === 403);
    ok('only this site’s own pages and parameters are kept', P.cleanPage('https://bad.example/x') === '' && P.cleanPage('/decks/deck.html?d=a-1&email=x@y.z&token=abc&s=4') === '/decks/deck.html?d=a-1&s=4');

    const b = await chromium.launch(), ctx = async (who, size) => { const c = await b.newContext({ viewport: size, deviceScaleFactor: SHOTS ? 2 : 1 }); await c.addCookies([{ name: 'who', value: who, url: B }]); await c.route((x) => !x.href.startsWith(B), (r) => r.abort());
        await c.addInitScript((s) => { localStorage.setItem('TVC_SESSION_V1', s); sessionStorage.setItem('TVC_SESSION_V1', s); }, JSON.stringify(people[who])); return c; };
    const c = await ctx('nora', { width: 1200, height: 800 }), p = await c.newPage(); p.on('pageerror', (e) => ok('no page error: ' + e.message, false));
    await p.goto(B + '/decks/deck.html?d=agentic-ai-01-basics'); await wait(1200);
    let x = await place(); ok('reading a lesson counts as online, with the lesson and slide', x.status === 'online' && /^Slide 1 of \d+/.test(x.step) && x.label && x.page.includes('d=agentic-ai-01-basics'), x);
    for (let i = 0; i < 3; i++) { await p.click('#dk-next'); await wait(250); if (await p.$('[data-q="skip"]')) await p.click('[data-q="skip"]'); }
    await wait(5500); x = await place(); const at = /^Slide (\d+)/.exec(x.step || ''); ok('and the slide follows them', at && Number(at[1]) > 1, x);

    const a = await (await ctx('admin', { width: 1200, height: 900 })).newPage(); a.on('pageerror', (e) => ok('no page error for the admin: ' + e.message, false));
    await a.goto(B + '/live.html'); await a.waitForSelector('.lv-one'); const t = await a.textContent('#lv-on');
    ok('the admin page shows the trainee, the lesson and the slide', /Nora Vale/.test(t) && /Online/.test(t) && t.includes(`Slide ${at && at[1]} of`), t);
    ok('one trainee online', /^1trainees online now/.test(await a.textContent('#lv-tiles')), await a.textContent('#lv-tiles'));
    if (SHOTS) await a.screenshot({ path: path.join(SHOTS, 'live.png'), fullPage: true });
    await a.click('[data-see="nora"]'); await a.waitForSelector('#lv-frame'); await wait(1500);
    const f = a.frames().find((z) => z.url().includes('/decks/deck.html')); ok('See their page opens the same slide', f && (await f.textContent('#dk-count')).startsWith(`${at && at[1]} /`), f && f.url());
    if (SHOTS) await a.screenshot({ path: path.join(SHOTS, 'live-see.png') });
    await a.keyboard.press('Escape'); await a.focus('[data-close]').catch(() => {}); if (await a.$('[data-close]')) await a.click('[data-close]');
    ok('the preview is not counted as a visit of the admin', !trn.prepare(`SELECT 1 FROM person_presence WHERE username = ? AND page LIKE '/decks/%'`).get(u.MASTER_USERNAME));
    await a.click('.lv-name[data-who="nora"]'); await a.waitForSelector('.lv-line'); const h = await a.textContent('#lv-in');
    ok('the history: signed up, signed in, the lesson, the check and how far', /Signed up/.test(h) && /Signed in/.test(h) && /Knowledge Check not passed: 40%/.test(h) && /Got to: Slide/.test(h) && /Pressed: /.test(h) && /Furthest step: Took a Knowledge Check/.test(h), h);
    if (SHOTS) await a.screenshot({ path: path.join(SHOTS, 'live-history.png') });
    await a.click('[data-close]'); await a.click('[data-step="0"]'); ok('where people stopped: signed up only', /Paolo Reyes/.test(await a.textContent('#lv-list')) && !/Nora/.test(await a.textContent('#lv-list')));
    await a.setViewportSize({ width: 390, height: 844 }); ok('it fits a phone', await a.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)); if (SHOTS) await a.screenshot({ path: path.join(SHOTS, 'live-phone.png'), fullPage: true });

    await p.goto(B + '/registration.html'); await wait(300); const reg = await p.textContent('body'); ok('sign-up says what admins can see', /our admins can see which pages, lessons and steps/.test(reg));
    await p.goto(B + '/simulators/docket.html'); await wait(1500); x = await place(); ok('a simulator reports with the page’s own heartbeat', x.status === 'online' && x.page === '/simulators/docket.html', x);
    const field = await p.$('input:not([type=checkbox]):not([type=radio]), textarea'); if (field) await field.fill('my private words').catch(() => {}); await p.mouse.click(5, 5); await wait(4500);
    ok('what is typed is never sent', got.length > 3 && !got.some((g) => g.includes('my private words')));
    await p.close(); await wait(700); x = await place(); ok('closing the page: no longer online at once', x.status === 'away', x);

    // the rules, by the clock
    const V = (o) => ({ visit: 'aaaaaaaa11', page: '/programs.html', label: 'Hub', step: '', state: 'active', secs: 5, acts: [], ...o });
    await send(V({})); ok('back again: online', (await place()).status === 'online');
    await send(V({ state: 'idle' })); ok('a tab left open is not online', (await place()).status === 'idle');
    await send(V({})); await send(V({ visit: 'bbbbbbbb22', state: 'idle', page: '/lessons.html' })); x = await place(); ok('a background tab does not hide the one in use', x.status === 'online' && x.page === '/programs.html', x);
    await send(V({ visit: 'bbbbbbbb22', state: 'left', page: '/lessons.html' })); ok('and closing it changes nothing', (await place()).status === 'online');
    await send(V({ state: 'left' })); await send(V({ state: 'idle' })); ok('a closing page’s last “not in use” report, arriving late, does not bring it back', (await place()).status === 'away');
    await send(V({})); ok('coming back to it does (the browser’s Back button)', (await place()).status === 'online');
    trn.prepare(`UPDATE person_presence SET seen_at = ? WHERE username = 'nora'`).run(new Date(Date.now() - 170000).toISOString()); acc.prepare(`UPDATE heartbeats SET last_seen = datetime('now', '-170 seconds') WHERE username = 'nora'`).run();
    ok('no word for longer than the limit: away', (await place()).status === 'away');
    await send(V({ secs: 99999 })); ok('the time spent cannot be more than the time that passed', trn.prepare(`SELECT secs FROM trainee_visits WHERE visit = 'aaaaaaaa11'`).get().secs <= 65);
    ok('a strange report is refused and the heartbeat still counts', (await send({ visit: '<x>', page: 'javascript:1' })) === 200);
    await b.close(); srv.close(); console.log(bad ? `${bad} of ${n} FAILED` : `online-now passed (${n} checks)`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
