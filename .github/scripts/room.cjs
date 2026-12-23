// 🗨 The community chat on the real endpoint (functions/api/room.js), then its page with three people at once: a trainee on a phone,
// another on a desktop, and an admin. Run: node --no-warnings .github/scripts/room.cjs [shots folder]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const { DatabaseSync } = require('node:sqlite'), ROOT = path.join(__dirname, '../..'), SHOTS = process.argv[2];
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png' };
let bad = 0, n = 0; const ok = (m, v, x) => { n++; if (!v) { bad++; console.error('✗ ' + m, x === undefined ? '' : JSON.stringify(x).slice(0, 400)); } };
const d1 = (s) => ({ prepare: (q) => { let a = []; const o = { bind: (...x) => { a = x; return o; }, run: async () => { const r = s.prepare(q).run(...a); return { meta: { changes: r.changes, last_row_id: Number(r.lastInsertRowid) } }; }, first: async () => s.prepare(q).get(...a) || null, all: async () => ({ results: s.prepare(q).all(...a) }) }; return o; } });
(async () => {
    const load = (p) => import('file://' + path.join(ROOT, p)), api = await load('functions/api/room.js'), R = await load('functions/_room.js'), u = await load('functions/_utils.js'), purge = await load('functions/_purge.js');
    const acc = new DatabaseSync(':memory:'), trn = new DatabaseSync(':memory:');
    acc.exec(`CREATE TABLE users (id INTEGER PRIMARY KEY, username TEXT, first_name TEXT, mi TEXT, last_name TEXT, suffix TEXT, email TEXT, status TEXT, user_type TEXT, batch_id TEXT);
        CREATE TABLE heartbeats (username TEXT PRIMARY KEY, full_name TEXT, batch_id TEXT, user_type TEXT, current_case TEXT, last_seen TEXT); CREATE TABLE site_state (id INTEGER PRIMARY KEY, locked INTEGER, locked_by_batch TEXT, paused INTEGER); INSERT INTO site_state VALUES (1, 0, NULL, 0)`);
    trn.exec(`CREATE TABLE activity_log (actor_username TEXT, actor_batch TEXT, action TEXT, details TEXT)`);
    const P = { nora_v: ['Nora', 'Vale', 'Trainee'], benj: ['Ben', 'Oro', 'Trainee'], cara: ['Cara', 'Lim', 'Trainee'], dino: ['Dino', 'Paz', 'Trainee'], boss: ['Ana', 'Reyes', 'Admin'] };
    for (const [k, [f, l, t]] of Object.entries(P)) { acc.prepare(`INSERT INTO users (username, first_name, last_name, email, status, user_type) VALUES (?, ?, ?, ?, 'Approved', ?)`).run(k, f, l, k + '@x.example', t); acc.prepare(`INSERT INTO heartbeats VALUES (?, ?, 'B1', ?, NULL, datetime('now'))`).run(k, f, t); }
    const env = { DB: d1(acc), TRAINING_DB: d1(trn), SESSION_SECRET: 's', POSTMARK_SERVER_TOKEN: 'pm', EMAIL_FROM: 'portal@x.example' }, mail = [], net = globalThis.fetch;
    globalThis.fetch = async (a, i) => { if (String(a).includes('postmark')) { mail.push(JSON.parse(i.body)); return new Response('{"ErrorCode":0}'); } return net(a, i); };
    const cookie = async (k) => 'tvc_session=' + await u.createSessionToken({ username: k, fullName: P[k][0] + ' ' + P[k][1], userType: P[k][2], batchId: 'B1' }, 's');
    let B = 'https://x.example';
    const call = async (k, q, body) => { const r = await (body ? api.onRequestPost : api.onRequestGet)({ env, request: new Request(B + '/api/room' + q, { method: body ? 'POST' : 'GET', body: body && JSON.stringify(body), headers: { Origin: B, ...(k ? { Cookie: await cookie(k) } : {}) } }) }); return { ...(await r.json()), code: r.status }; };
    const say = (k, text, more) => call(k, '', { action: 'SEND', text, ...more }), last = () => trn.prepare(`SELECT * FROM room_messages ORDER BY id DESC LIMIT 1`).get();

    /* the rules */
    ok('signed out: refused', (await call(null, '')).code === 401);
    ok('another site cannot post for them', (await api.onRequestPost({ env, request: new Request(B + '/api/room', { method: 'POST', body: '{}', headers: { Origin: 'https://evil.example', Cookie: await cookie('benj') } }) })).status === 403);
    let d = await call('nora_v', ''); ok('no nickname yet: no messages', d.success && d.me.nick === '' && !d.messages.length);
    ok('no nickname: cannot post', (await say('nora_v', 'hi')).code === 409);
    for (const x of ['a', 'x'.repeat(25), 'Admin Ana', 'T.V.C Support', '4dm1n', '<b>hi</b>', 'join bit.ly', 'nora_v', 'NoraV', '   ', 'Adm\u200bin', 'shit head']) ok('nickname refused: ' + x, (await call('nora_v', '', { action: 'NICK', nick: x })).code === 400);
    ok('a good nickname', (await call('nora_v', '', { action: 'NICK', nick: 'Sunny Day' })).success);
    ok('the same one, written another way, is taken', (await call('benj', '', { action: 'NICK', nick: '5unny-d4y' })).code === 409);
    ok('not changed again within 30 days', (await call('nora_v', '', { action: 'NICK', nick: 'Rainy Day' })).code === 429);
    for (const [k, v] of [['benj', 'Benji'], ['cara', 'Cee'], ['dino', 'Dee'], ['boss', 'Coach Ana']]) ok(k + ' joins', (await call(k, '', { action: 'NICK', nick: v })).success);
    ok('a message shows at once', (await say('nora_v', 'Hello everyone! I passed lesson 3, 12/12.')).success && last().status === 'shown');
    const hello = last().id; d = await call('benj', '');
    ok('another trainee sees the nickname and nothing else about them', d.messages.length === 1 && d.messages[0].nick === 'Sunny Day' && !/nora_v|Nora|Vale|x\.example|username|reports/.test(JSON.stringify(d)), d);
    d = await call('boss', ''); ok('an admin sees who it is', d.messages[0].name === 'Nora Vale' && d.messages[0].username === 'nora_v');
    ok('the same message twice: refused', (await say('nora_v', 'Hello everyone! I passed lesson 3, 12/12.')).code === 409);
    ok('empty, and too long: refused', (await say('benj', ' \n ')).code === 400 && (await say('benj', 'x'.repeat(601))).code === 400);
    const W = (t) => R.waitsFor(t);
    for (const t of ['see https://a.example/x', 'www.thing.zz', 'go to mysite.com now', 'me@mail.com', 'call 0917 123 4567', '+63 (917) 123-4567', 'join t.me/abc', 'you are a b1tch']) ok('waits: ' + t, !!W(t));
    for (const t of ['I scored 12/12 on day 3.', 'My rate is ₱25,000 or $450 a month', 'Dec 26, 2026 at 9:30 AM', 'e.g. notes.Then email', 'Case 24-1187', 'I love my class assignment', 'Is Scunthorpe a city?', 'Order 12345678']) ok('shows: ' + t, !W(t), W(t));
    let r = await say('benj', 'Try https://jobs.example/va please'); const link = last().id;
    ok('a link waits, and the sender is told why', r.success && r.waiting === 'a link' && last().status === 'waiting');
    ok('the owner is emailed once', mail.length === 1 && /link/.test(mail[0].Subject) && /community-chat\.html/.test(mail[0].TextBody));
    await say('benj', 'and b@x.example'); ok('not again within the hour', mail.length === 1); const second = last().id;
    const has = async (k, id) => (await call(k, '')).messages.some((m) => m.id === id);
    ok('its sender and the admin see it, others do not', await has('benj', link) && await has('boss', link) && !await has('cara', link));
    ok('others cannot reach it by number either', (await call('cara', '', { action: 'REPORT', id: link })).code === 404 && !JSON.stringify(await call('cara', '?rev=0')).includes('jobs.example'));
    await say('cara', 'reply', { reply: link }); ok('nor by replying to it', last().reply_to === null);
    d = await call('boss', ''); ok('it is on the admin’s list', d.todo.length === 2 && (await call('boss', '?count=1')).waiting === 2);
    ok('a trainee has no such list', !('todo' in await call('cara', '')) && !('waiting' in await call('cara', '?count=1')));
    for (const a of ['ALLOW', 'PIN', 'UNPIN', 'MUTE', 'UNMUTE']) ok('a trainee cannot ' + a, (await call('benj', '', { action: a, id: hello, for: 'day' })).code === 403);
    const seen = (await call('cara', '')).rev; await call('boss', '', { action: 'ALLOW', id: link });
    ok('allowed: it reaches a page already open', (await call('cara', '?rev=' + seen)).messages.some((m) => m.id === link && /jobs/.test(m.text)));
    ok('a trainee cannot delete another’s message', (await call('cara', '', { action: 'DELETE', id: hello })).code === 403);
    ok('an admin can', (await call('boss', '', { action: 'DELETE', id: second })).success && trn.prepare(`SELECT text FROM room_messages WHERE id = ?`).get(second).text === '');
    d = await call('benj', '?rev=' + seen); ok('and open pages drop it', d.messages.some((m) => m.id === second && m.gone));
    await say('dino', 'Rude words here'); const rude = last().id;
    ok('not your own message', (await call('dino', '', { action: 'REPORT', id: rude })).code === 400);
    for (const k of ['nora_v', 'nora_v', 'benj']) await call(k, '', { action: 'REPORT', id: rude });
    ok('one person counts once; two do not hide it', await has('cara', rude) && (await call('boss', '')).todo.find((m) => m.id === rude).reports === 2);
    await call('cara', '', { action: 'REPORT', id: rude }); ok('three do', !await has('nora_v', rude) && await has('boss', rude));
    ok('pinned', (await call('boss', '', { action: 'PIN', id: hello })).success && (await call('cara', '')).pins[0].id === hello);
    ok('muted for a week', (await call('boss', '', { action: 'MUTE', id: rude, for: 'week' })).success && (await say('dino', 'x y z')).code === 403 && !!(await call('dino', '')).me.muted);
    ok('muted people still read', (await call('dino', '')).messages.length > 0); await call('boss', '', { action: 'UNMUTE', id: rude }); ok('and can post once unmuted', (await say('dino', 'Sorry about that.')).success);
    ok('a mute is written down', trn.prepare(`SELECT COUNT(*) AS n FROM activity_log WHERE action IN ('ROOM_MUTE', 'ROOM_UNMUTE')`).get().n === 2);
    let sent = 0; for (let i = 0; i < 12; i++) if ((await say('cara', 'fast ' + i)).success) sent++; ok('too fast: stopped at 8 in 2 minutes', sent === 7, sent);   // (one was sent above)
    trn.exec(`UPDATE room_messages SET created_at = '2026-01-01T00:00:00.000Z' WHERE text LIKE 'fast%'`);
    ok('new messages are counted for the Hub', (await call('nora_v', '?count=1')).unread === 1, await call('nora_v', '?count=1'));
    const ins = trn.prepare(`INSERT INTO room_messages (username, text, rev, created_at) VALUES ('dino', ?, (SELECT MAX(rev) + 1 FROM room_messages), ?)`); for (let i = 0; i < 700; i++) ins.run('m' + i, new Date(Date.now() - 864e5).toISOString());
    d = await call('benj', ''); ok('fifty at a time, the newest', d.messages.length === 50 && d.more && d.messages[49].text === 'm699'); d = await call('benj', '?before=' + d.messages[0].id); ok('then the older ones', d.messages.length === 50 && d.messages[49].text === 'm649');
    let rev = seen, got = 0, turns = 0; do { d = await call('benj', '?rev=' + rev); got += d.messages.length; if (d.rev <= rev) break; rev = d.rev; } while (++turns < 9); ok('a page left open catches up on everything', turns < 6 && got >= 700, { turns, got });
    const before = rev; await purge.purgeUserRecords(env, { username: 'dino' }, {}).catch((e) => ok('purge ran', false, e.message));
    const left = JSON.stringify([trn.prepare(`SELECT * FROM room_messages WHERE username = 'dino' OR text LIKE 'm6%'`).all(), trn.prepare(`SELECT * FROM room_members WHERE username = 'dino'`).all(), trn.prepare(`SELECT * FROM room_reports WHERE username = 'dino'`).all()]);
    ok('a deleted account takes its words along', left === '[[],[],[]]', left); rev = before; turns = 0; got = 0; do { d = await call('benj', '?rev=' + rev); got += d.messages.filter((m) => m.gone).length; if (d.rev <= rev) break; rev = d.rev; } while (++turns < 9); ok('and open pages drop them', got >= 700 && turns < 6, { got, turns });

    /* the page */
    trn.exec(`DELETE FROM room_messages; DELETE FROM room_reports; DELETE FROM room_members WHERE username = 'cara'; UPDATE room_state SET v = '2020'`);
    const srv = http.createServer(async (q, s) => {
        const p = decodeURIComponent(q.url.split('?')[0]), who = (q.headers.cookie || '').match(/who=(\w+)/), k = who && who[1], J = (o, c) => { s.writeHead(c || 200, { 'content-type': 'application/json' }); s.end(JSON.stringify(o)); };
        if (p === '/api/room') { let b = ''; for await (const c of q) b += c; const o = await call(k, q.url.slice(9), q.method === 'POST' ? JSON.parse(b) : null); return J(o, o.code); }
        if (p === '/api/me') return J({ success: true, user: { username: k, fullName: P[k][0], userType: P[k][2], batchId: 'B1' } });
        if (p === '/api/topics') return J({ success: true, topics: [{ key: 'VA FOUNDATIONS', name: 'VA Foundational Suite', sort_order: 0 }], access: [], programs: [] });
        if (p === '/api/facilitated') return J({ success: false }, 404);
        if (p === '/api/my-path') return J({ success: true, lessons: {}, card: null });
        if (p.startsWith('/api/')) return J({ success: true });
        fs.readFile(path.join(ROOT, path.normalize(p)), (e, f) => { s.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(p)] || 'text/plain' }); s.end(e ? '' : f); });
    }).listen(0); await new Promise((f) => srv.once('listening', f)); B = `http://localhost:${srv.address().port}`;
    const br = await chromium.launch(), errs = [];
    const open = async (k, o) => { const c = await br.newContext(o); await c.addCookies([{ name: 'who', value: k, url: B }]); const p = await c.newPage(); p.on('pageerror', (e) => errs.push(k + ': ' + e.message + ' ' + String(e.stack).split('\n')[1])); await p.route(/fonts\.g/, (x) => x.abort());
        await p.addInitScript((s) => sessionStorage.setItem('TVC_SESSION_V1', s), JSON.stringify({ username: k, fullName: P[k][0], userType: P[k][2], batchId: 'B1' })); await p.goto(B + '/community-chat.html'); return p; };
    const phone = { viewport: { width: 375, height: 740 }, isMobile: true, hasTouch: true, deviceScaleFactor: SHOTS ? 2 : 1 }, desk = { viewport: { width: 1280, height: 800 } };
    const shot = (p, name) => SHOTS && p.screenshot({ path: path.join(SHOTS, name + '.png') }), wide = (p) => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    const c = await open('cara', phone); await c.waitForSelector('#cc-join'); await shot(c, 'room-join'); ok('join: fits a phone', await wide(c) <= 0);
    await c.fill('#cc-join input', 'Benji'); await c.click('#cc-join .go'); await c.waitForSelector('#cc-join .cc-err:not([hidden])'); ok('a taken nickname says so', /already uses/.test(await c.innerText('#cc-join .cc-err')));
    await c.fill('#cc-join input', 'Cee'); await c.click('#cc-join .go'); await c.waitForSelector('#cc-form:not([hidden])'); ok('an empty room invites them', /Say hello/.test(await c.innerText('#cc-log')));
    const b = await open('benj', desk), a = await open('boss', desk); await b.waitForSelector('#cc-form:not([hidden])'); await a.waitForSelector('#cc-form:not([hidden])');
    const type = async (p, t) => { await p.fill('#cc-text', t); await p.click('#cc-send'); await p.waitForFunction((x) => [...document.querySelectorAll('.cc-t')].some((e) => e.textContent === x), t); };
    await type(c, 'Hi! I’m new here. I’m training for customer support.'); await b.waitForSelector('text=I’m new here', { timeout: 9000 }); ok('it reaches another person by itself', true);
    await b.locator('.cc-m', { hasText: 'new here' }).locator('.cc-dots').click(); await b.click('[data-a=reply]'); await b.keyboard.type('Welcome, Cee! <img src=x onerror=alert(1)> Lesson 1 is fun.'); await b.keyboard.press('Enter');
    await c.waitForSelector('.cc-q', { timeout: 9000 }); ok('a reply shows what it answers, as plain text', /new here/.test(await c.innerText('.cc-q')) && !await c.$('.cc-t img') && /<img/.test(await c.innerText('#cc-log')));
    await type(c, 'My portfolio: https://cee.example/work'); ok('the sender is told that a link waits', /checks it before others/.test(await c.innerText('#cc-err')) && /Only you can see this/.test(await c.innerText('#cc-log'))); await shot(c, 'room-phone');
    await a.waitForSelector('#cc-todo:not([hidden])', { timeout: 9000 }); ok('the admin sees it waiting, with the real name', /Cara Lim/.test(await a.innerText('#cc-todo'))); await shot(a, 'room-admin');
    ok('the other trainee does not', !/portfolio/.test(await b.innerText('body')) && !/Cara|Lim/.test(await b.innerText('body')));
    await a.click('#cc-todo [data-a=ALLOW]'); await a.waitForSelector('#cc-todo', { state: 'hidden' }); await b.waitForSelector('.cc-t a', { timeout: 9000 });
    ok('allowed: a link that opens apart', await b.$eval('.cc-t a', (x) => x.target === '_blank' && /noopener/.test(x.rel) && x.href === 'https://cee.example/work'));
    await type(a, 'Live Q&A this Saturday, 10 AM Manila time.'); await a.locator('.cc-m', { hasText: 'Live Q&A' }).locator('.cc-dots').click(); await a.click('#cc-log [data-a=PIN]'); await c.waitForSelector('#cc-pins:not([hidden])', { timeout: 9000 }); ok('a pinned message, and the Team mark', /Live Q&A/.test(await c.innerText('#cc-pins')) && await c.locator('.cc-w i', { hasText: 'Team' }).count() === 1);
    await b.locator('.cc-m', { hasText: 'portfolio' }).locator('.cc-dots').click(); await b.click('[data-a=REPORT]'); ok('Report asks first', /Yes, report it/.test(await b.innerText('.cc-acts'))); await b.click('[data-a=REPORT]'); await b.waitForSelector('#cc-err.ok:not([hidden])'); ok('and thanks them', /Thank you/.test(await b.innerText('#cc-err'))); await shot(b, 'room-desk');
    await a.waitForSelector('#cc-todo:not([hidden])', { timeout: 9000 }); await a.click('#cc-todo [data-a=MUTE]'); await a.click('#cc-todo [data-a="MUTE:day"]'); await c.waitForFunction(() => document.getElementById('cc-text').disabled, null, { timeout: 9000 }); ok('a mute reaches an open page', /not post/.test(await c.getAttribute('#cc-text', 'placeholder')));
    const small = await c.evaluate(() => [...document.querySelectorAll('button, .cc-back')].filter((x) => x.offsetParent && !x.classList.contains('cc-q') && x.getBoundingClientRect().height < 43).map((x) => x.textContent)); ok('buttons are big enough to tap', !small.length, small); ok('the chat fits a phone', await wide(c) <= 0, await wide(c));
    await type(b, 'One more message'); await c.goto(B + '/programs.html'); await c.waitForFunction(() => /new message/.test((document.getElementById('idx-room-p') || {}).textContent)); ok('the Hub shows what is new', /1 new message/.test(await c.innerText('#idx-room')) && await wide(c) <= 0, await c.innerText('#idx-room')); await c.waitForTimeout(500); await c.evaluate(() => document.getElementById('idx-room').scrollIntoView({ block: 'center' })); await shot(c, 'room-hub');
    ok('no script errors', !errs.length, errs);
    await br.close(); srv.close(); console.log(bad ? `${bad} of ${n} failed` : `The community chat: all ${n} checks passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
