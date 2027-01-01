// 💬 The Help Chat in a real browser (chat-widget.js, chat-inbox.html), with the server played by this file:
//   • a message typed while an answer is on its way is sent next; one that could not be sent stays, with Send again
//   • a person's reply that arrives while the chat is closed shows as a number, and is there when the chat is opened
//   • waiting for a person, the learner can go back to the assistant; on the next visit the number still shows
//   • the inbox: Enter sends once, a missed look never wipes what is being written, and switching chats never mixes them
// Usage: node .github/scripts/chat-ui.cjs   (from the repository root; needs `npm i playwright`)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), ROOT = process.cwd();
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };
let msgs, thread, unread, down, slow, posts, slowThread;
const reset = () => { msgs = []; thread = null; unread = 0; down = false; slow = 0; posts = []; slowThread = 0; };
const say = (role, text, author) => { const m = { id: msgs.length + 1, role, text, author, created_at: '2027-01-01 08:00:00' }; msgs.push(m); return m; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function chat(q, u) {
    if (down) return [500, { success: false, error: 'Down for a moment.' }];
    if (u.searchParams.get('view') === 'inbox') {
        const id = Number(u.searchParams.get('thread'));
        if (!id) return [200, { success: true, waiting: 1, threads: [1, 2].map((i) => ({ id: i, username: 'u' + i, name: 'Learner ' + i, status: 'human', waiting: i === 1, unread: 0, last: 'hi', updated_at: '2027-01-01 08:00:00' })) }];
        if (id === slowThread) await wait(900);
        return [200, { success: true, thread: { id, username: 'u' + id, name: 'Learner ' + id, status: 'human', created_at: '2027-01-01 08:00:00' }, messages: Number(u.searchParams.get('since')) ? [] : [{ id: id * 100, role: 'user', text: 'from learner ' + id, created_at: '2027-01-01 08:00:00' }], record: '' }];
    }
    if (q.method === 'GET') { const since = Number(u.searchParams.get('since')) || 0; return [200, { success: true, thread, messages: msgs.filter((m) => m.id > since), unread }]; }
    let raw = ''; for await (const c of q) raw += c; const b = JSON.parse(raw); posts.push(b); if (slow) await wait(slow);
    if (b.action === 'REPLY') return [200, { success: true, thread: { id: b.thread, status: 'human', agent: 'Lei' }, messages: [{ id: 900 + posts.length, role: 'admin', text: b.text, author: 'Lei', created_at: '2027-01-01 08:00:00' }] }];
    thread = { id: 1, status: b.action === 'HUMAN' ? 'human' : 'bot', agent: null, waiting: b.action === 'HUMAN' };
    const out = []; if (b.action !== 'BOT') out.push(say('user', b.text)); out.push(b.action === 'SEND' ? say('bot', 'Answer to: ' + b.text) : say('system', b.action === 'BOT' ? 'You\'re back with the assistant.' : 'A person will join you.'));
    return [200, { success: true, thread, messages: out }];
}
const server = http.createServer(async (q, s) => {
    const u = new URL(q.url, 'http://x'), J = (c, o) => { s.writeHead(c, { 'Content-Type': 'application/json' }); s.end(JSON.stringify(o)); };
    if (u.pathname === '/api/chat') return J(...await chat(q, u));
    if (u.pathname.startsWith('/api/')) return J(200, { success: true, locked: false, paused: false, alert: null, pings: [], pending: [] });
    if (u.pathname === '/t.html') { s.writeHead(200, { 'Content-Type': 'text/html' }); return s.end('<!doctype html><title>t</title><body><script src="/chat-widget.js"></script>'); }
    const f = path.join(ROOT, decodeURIComponent(u.pathname)); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end(); }
    s.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); s.end(fs.readFileSync(f));
});
(async () => {
    await new Promise((r) => server.listen(0, r));
    const B = 'http://localhost:' + server.address().port, browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    let passed = 0; const failures = [], ok = (what, yes, got) => { if (yes) passed++; else failures.push(what + (got === undefined ? '' : ' (' + JSON.stringify(got) + ')')); };
    const page = async (user, w = 1280) => { const ctx = await browser.newContext({ viewport: { width: w, height: 800 }, serviceWorkers: 'block' }); await ctx.route(/^https:/, (r) => r.fulfill({ contentType: 'text/css', body: '' }));
        await ctx.addInitScript((s) => { sessionStorage.setItem('TVC_SESSION_V1', s); localStorage.setItem('TVC_SESSION_V1', s); }, JSON.stringify(user));
        const p = await ctx.newPage(); p.on('pageerror', (e) => ok('page error ' + e.message, false)); return p; };
    const ann = { username: 'ann', userType: 'Trainee', fullName: 'Ann' };
    for (const w of [1280, 390]) {
        reset(); const p = await page(ann, w), write = async (t) => { await p.fill('#vcc-t', t); await p.press('#vcc-t', 'Enter'); };
        await p.goto(B + '/t.html'); await p.click('#vcc-btn');
        slow = 500; await write('first'); await write('second'); await p.waitForFunction(() => /Answer to: second/.test(document.getElementById('vcc-log').textContent)); slow = 0;
        ok(w + ': two messages in a row are both sent, in order', posts.map((x) => x.text).join() === 'first,second', posts);
        ok(w + ': and each shows once', await p.locator('.vcc-m.user').count() === 2);
        down = true; await write('lost?'); await p.waitForSelector('.vcc-m.fail'); ok(w + ': one that failed stays', /lost\?/.test(await p.textContent('.vcc-m.fail'))); down = false;
        await p.click('.vcc-m.fail [data-v=retry]'); await p.waitForFunction(() => /Answer to: lost/.test(document.getElementById('vcc-log').textContent));
        ok(w + ': Send again sends it', await p.locator('.vcc-m.fail').count() === 0 && await p.locator('.vcc-m.user').count() === 3);
        await p.click('[data-v=human]'); await p.waitForSelector('[data-v=bot]'); await p.click('[data-v=bot]'); await p.waitForFunction(() => /back with the assistant/.test(document.getElementById('vcc-log').textContent));
        ok(w + ': waiting for a person, they can go back to the assistant', thread.status === 'bot');
        await p.click('[data-v=human]'); await p.waitForSelector('[data-v=bot]'); await p.click('.vcc-top [data-v=close]');
        say('admin', 'Hello Ann, this is Lei.', 'Lei'); thread.agent = 'Lei'; unread = 1;
        await p.goto(B + '/t.html'); await p.waitForSelector('#vcc-btn i'); ok(w + ': a reply while they were away shows as a number', await p.textContent('#vcc-btn i') === '1');
        await p.click('#vcc-btn'); await p.waitForFunction(() => /this is Lei/.test(document.getElementById('vcc-log').textContent)); ok(w + ': and is there when the chat opens', true);
        await p.context().close();
    }
    reset(); const a = await page({ username: 'LEI', userType: 'Admin', fullName: 'Lei' });
    await a.goto(B + '/chat-inbox.html?thread=1'); await a.waitForSelector('#ci-text');
    await a.fill('#ci-text', 'half a reply'); down = true; await a.waitForTimeout(4600);
    ok('inbox: a missed look keeps the chat and what is being written', await a.inputValue('#ci-text') === 'half a reply' && /from learner 1/.test(await a.textContent('#ci-log'))); down = false;
    slow = 300; await a.press('#ci-text', 'Enter'); await a.evaluate(() => document.getElementById('ci-form').requestSubmit()); await a.waitForSelector('.ci-m.admin'); await a.waitForTimeout(400); slow = 0;
    ok('inbox: Enter sends, once', posts.length === 1 && posts[0].text === 'half a reply' && await a.inputValue('#ci-text') === '', posts);
    slowThread = 1; await a.click('[data-t="1"]'); await a.click('[data-t="2"]'); await a.waitForSelector('#ci-log .ci-m'); await a.waitForTimeout(1100);
    ok('inbox: a slow chat never lands in the one opened after it', /from learner 2/.test(await a.textContent('#ci-log')) && !/from learner 1/.test(await a.textContent('#ci-main')));
    await browser.close(); server.close();
    if (failures.length) { console.error(failures.map((f) => '✗ ' + f).join('\n')); process.exit(1); }
    console.log(`Help Chat in a browser: passed (${passed} checks).`);
})().catch((e) => { console.error(e); process.exit(1); });
