// The practice simulators on a phone in Manila: a date typed the American way is right (and a day late is wrong), exact answers need
// their punctuation, a refresh keeps the work, a task can be tried again without changing the score, writing is marked when the coach
// can't be reached; the Due Date Workshop, Filing Counter and Mail Sorting Room fit the screen; each person has their own docket.
// Run: node .github/scripts/lab-phone.cjs
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../..'), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };
let bad = 0, n = 0; const ok = (m, v) => { n++; if (!v) { bad++; console.error('✗ ' + m); } };
const PACK = { title: 'Test pack', skill: 'x', lesson: 'ea-pa-training-day-1', brief: '', pass: 80, tasks: [
    { type: 'fields', title: 'Dates', prompt: 'p', points: 10, fields: [{ label: 'A', kind: 'date', accept: ['2026-07-16'] }, { label: 'B', kind: 'date', accept: ['2026-07-16'] }, { label: 'C', kind: 'date', accept: ['2026-07-16'] }, { label: 'D', kind: 'exact', accept: ['"settlement offer"'] }] },
    { type: 'choose', title: 'Pick', prompt: 'p', points: 10, options: [{ text: 'yes', best: true, feedback: 'f' }, { text: 'no', best: false, feedback: 'f' }] },
    { type: 'write', title: 'Write', prompt: 'p', points: 10, minWords: 3, rubric: [{ criterion: 'c', points: 10, keywords: ['thank', 'friday'] }], model: 'Thank you. Friday.' }] };
const srv = http.createServer((q, r) => fs.readFile(path.join(ROOT, path.normalize(decodeURIComponent(q.url.split('?')[0]))), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(q.url.split('?')[0])] || 'text/plain' }); r.end(e ? '' : b); })).listen(0, async () => {
    const B = `http://localhost:${srv.address().port}`, b = await chromium.launch(), saved = []; let who = 'nora';
    const c = await b.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, timezoneId: 'Asia/Manila' }), p = await c.newPage(); p.setDefaultTimeout(8000);
    p.on('pageerror', (e) => ok('no page error: ' + e.message, false));
    await c.route((u) => !u.href.startsWith(B), (r) => r.abort());
    await c.route('**/api/**', (r) => { const u = r.request().url(), J = (o, s = 200) => r.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(o) });
        if (/\/api\/me/.test(u)) return J({ success: true, user: { username: who, fullName: who + ' Vale', userType: 'Trainee', batchId: 'B1' } });
        if (/\/api\/sim-ai/.test(u)) return J({ success: false, error: 'offline' }, 503);
        if (/\/api\/sim-results/.test(u) && r.request().method() === 'POST') saved.push(JSON.parse(r.request().postData()));
        return J({ success: true, results: [], messages: [], items: [] }); });
    await c.route('**/lab-packs/test.json', (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify(PACK) }));
    const wide = () => p.evaluate(() => document.documentElement.scrollWidth - innerWidth), result = () => p.textContent('.lab-result');

    await p.goto(B + '/simulators/lab.html?pack=test'); await p.waitForSelector('[data-field]');
    for (const [i, v] of ['07/16/2026', 'July 16, 2026', '07/17/2026', 'settlement offer'].entries()) await p.fill(`[data-field="${i}"]`, v);
    await p.click('#lab-check'); await p.waitForSelector('.lab-result');
    ok('in Manila, 07/16/2026 and July 16, 2026 are right, a day late is wrong, and quotation marks count', /2\/4/.test(await result()));
    await p.click('[data-go="1"]'); await p.click('[data-opt="1"]'); await p.click('#lab-check'); await p.waitForSelector('.lab-result');
    await p.reload(); await p.waitForSelector('.lab-task'); ok('a refresh keeps the place and the marks', /Task 2 of 3/.test(await p.textContent('.lab-kind')) && await p.locator('.lab-steps .part, .lab-steps .no').count() >= 1);
    await p.click('[data-go="1"]'); await p.fill('[data-write]', 'half a letter'); await p.reload(); await p.waitForSelector('[data-write]'); ok('a refresh keeps an answer not checked yet', await p.inputValue('[data-write]') === 'half a letter');
    await p.fill('[data-write]', 'banana '.repeat(20)); await p.click('#lab-check'); await p.waitForSelector('.lab-result'); ok('nonsense earns nothing when the coach is away', /0\/10/.test(await result()));
    await p.click('[data-go="1"]'); await p.waitForSelector('.lab-done'); await p.waitForFunction(() => /Saved/.test(document.getElementById('lab-saved').textContent)); const score = await p.textContent('.lab-score');
    ok('the score is saved once', saved.length === 1 && score === '17%');
    await p.click('[data-redo="1"]'); await p.click('[data-opt="0"]'); await p.click('#lab-check'); await p.waitForSelector('.lab-result'); ok('a task can be tried again', /10 of 10/.test(await result()));
    await p.click('[data-back]'); await p.waitForSelector('.lab-done'); ok('and the saved score stays as it was', await p.textContent('.lab-score') === score && saved.length === 1);
    await p.click('[data-again]'); await p.waitForSelector('[data-field]'); ok('"Run it again" starts clean', await p.inputValue('[data-field="0"]') === '' && /Task 1/.test(await p.textContent('.lab-kind')));

    await p.goto(B + '/simulators/docket.html?assign=doe&lesson=ea-pa-training-day-1'); await p.waitForSelector('.dk-mail');
    ok('?assign= opens that assignment', /John Doe/.test(await p.textContent('.dk-case-mini')));
    ok('a lesson that opened a simulator is one tap away', await p.getAttribute('.sim-lesson', 'href') === '/decks/deck.html?d=ea-pa-training-day-1&from=hub&at=kc');
    await p.click('.dk-mail'); ok('tapping a notice shows it', await p.evaluate(() => { const r = document.querySelector('.dk-read').getBoundingClientRect(); return r.top < innerHeight - 100 && r.bottom > 0; }));
    await p.click('button:has-text("Calendar a Deadline")'); await p.waitForSelector('#d-due'); ok(`the deadline form fits a phone (${await wide()}px over)`, await wide() <= 1 && await p.evaluate(() => [...document.querySelectorAll('.dk-form input,.dk-form select,.dk-form button')].every((e) => e.getBoundingClientRect().right <= innerWidth + 1)));
    await p.fill('#d-label', 'Mine'); await p.fill('#d-due', '2026-07-01'); await p.click('.dk-form button[type=submit]'); await p.waitForTimeout(150);
    who = 'paolo'; await p.evaluate(() => sessionStorage.clear()); await p.goto(B + '/simulators/docket.html'); await p.waitForSelector('.dk-tabs .n'); ok("another person on this computer starts with their own calendar", await p.textContent('.dk-tabs .n') === '0');
    who = 'nora'; await p.evaluate(() => sessionStorage.clear()); await p.goto(B + '/simulators/docket.html'); await p.waitForSelector('.dk-tabs .n'); ok('and the first person finds theirs again', await p.textContent('.dk-tabs .n') === '1');

    await p.goto(B + '/simulators/efiling.html?scenario=state-new'); await p.waitForSelector('.ef-brief'); ok('?scenario= opens that filing', true); ok('the Filing Counter fits a phone', await wide() <= 1);
    await p.goto(B + '/simulators/email.html'); await p.waitForTimeout(500); const lbl = await p.evaluate(() => { const d = document.createElement('div'); d.className = 'gm-lbl'; d.textContent = 'x'; document.body.appendChild(d); const v = getComputedStyle(d).display; d.remove(); return v; }); ok('mail labels stay reachable on a phone', lbl !== 'none');

    await p.goto(B + '/simulators/lead-circle.html?task=1'); await p.waitForSelector('[data-act="submit"]'); await p.click('[data-act="submit"]'); await p.waitForSelector('.cc-next'); ok('a scored task shows what it could lead to', (await p.textContent('.cc-next')).length > 60);
    // a locked pack says so, with the way to its Suite; the list shows what can be opened first
    await c.route('**/lab-packs/shut.json', (r) => r.fulfill({ status: 403, contentType: 'application/json', body: JSON.stringify({ success: false, code: 'LOCKED', suite: 'AGENTIC AI' }) }));
    await c.route('**/lab-packs/index.json', (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify([{ pack: 'shut', title: 'Shut', skill: 's', tasks: 2, locked: true, suite: 'AGENTIC AI' }, { pack: 'test', title: 'Open', skill: 's', tasks: 3 }]) }));
    await p.goto(B + '/simulators/lab.html?pack=shut'); await p.waitForSelector('.lab-task'); ok('a locked pack says so and leads to its Suite', /locked/.test(await p.textContent('.lab-task h3')) && await p.getAttribute('.lab-actions .orange', 'href') === '/programs.html?suite=AGENTIC%20AI');
    if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/lab-locked.png' });
    await p.click('.lab-actions .ghost'); await p.waitForSelector('.lab-list'); ok('the list puts the open packs first', await p.evaluate(() => { const a = [...document.querySelectorAll('.lab-list a')]; return a.length === 2 && /pack=test/.test(a[0].href) && a[1].classList.contains('locked') && /suite=AGENTIC/.test(a[1].href); }) && /1 open, 1 locked/.test(await p.textContent('.lab-top')) && await wide() <= 1);
    if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/lab-list.png' });
    await b.close(); srv.close();
    if (bad) { console.error(`${bad} of ${n} checks failed`); process.exit(1); } console.log(`✓ the practice simulators work on a phone in Manila (${n} checks)`);
});
