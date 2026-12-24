// 🎓 The lesson player as a learner uses it, on a computer and on an upright phone: the quick check between slides (asked once,
// can't be passed over by a key, says what's right, can be skipped, the read-aloud waits for it), the saved place, and slides that
// read at a normal size on a phone with nothing cut off sideways. Long lessons: the stop at the end of a part, the list of parts,
// finished parts remembered, and the read-aloud waiting there. Pictures: drawn, and whole on both screens.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../..'), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };
let bad = 0, n = 0; const ok = (name, v) => { n++; if (!v) { bad++; console.error('✗ ' + name); } };
const srv = http.createServer((q, r) => fs.readFile(path.join(ROOT, path.normalize(decodeURIComponent(q.url.split('?')[0]))), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(q.url.split('?')[0])] || 'text/plain' }); r.end(e ? '' : b); })).listen(0, async () => {
    const url = `http://localhost:${srv.address().port}/decks/deck.html?d=`, L = 'ea-pa-training-day-1', b = await chromium.launch();
    for (const [name, viewport] of [['computer', { width: 1280, height: 800 }], ['phone', { width: 390, height: 780 }]]) {
        const c = await b.newContext({ viewport, hasTouch: name === 'phone', isMobile: name === 'phone' }), p = await c.newPage(); p.setDefaultTimeout(8000);
        p.on('pageerror', (e) => ok(`${name}: no page error (${e.message})`, false));
        await p.addInitScript(() => {   // a voice that finishes each sentence at once
            window.SpeechSynthesisUtterance = function (t) { this.text = t; };
            Object.defineProperty(window, 'speechSynthesis', { value: { getVoices: () => [], cancel() {}, speak(u) { setTimeout(() => u.onend && u.onend(), 1); } } });
        });
        const open = async (q) => { await p.goto(url + q); await p.waitForSelector('.sl'); }, at = () => p.evaluate(() => +new URL(location.href).searchParams.get('s')), asks = () => p.locator('#dk-quick.open').count();
        await open(L);
        ok(`${name}: nothing to carry on from the first time`, !await p.locator('#dk-resume').count());
        for (let k = 0; k < 40 && !await asks(); k++) await p.click('#dk-next');
        const i = await at(); ok(`${name}: a quick check comes within 40 slides`, await asks());
        await p.keyboard.press('ArrowRight'); ok(`${name}: a key doesn't pass over the question`, await at() === i && await asks());
        await p.click('#dk-quick .kc-opt'); ok(`${name}: it says what's right`, await p.locator('#dk-quick .qk-say').count() === 1 && await p.locator('#dk-quick .kc-opt.right').count() === 1);
        for (let k = 0; k < 6 && await asks(); k++) await p.click(await p.locator('#dk-quick [data-q="next"]').count() ? '#dk-quick [data-q="next"]' : '#dk-quick .kc-opt');
        ok(`${name}: then the next slide`, await at() === i + 1);
        await p.click('#dk-prev'); await p.click('#dk-next'); ok(`${name}: asked once`, await at() === i + 1 && !await asks());
        await open(L); await p.click('#dk-resume [data-r="go"]'); ok(`${name}: carries on where they stopped`, await at() === i + 1);
        await open(L + '&s=2'); for (let k = 0; k < 40 && !await asks(); k++) await p.click('#dk-next');
        await p.keyboard.press('Escape'); ok(`${name}: Escape skips it`, await at() === i + 1 && !await asks());
        await open(L + `&s=${i}`); if (await p.locator('#dk-play-btn').count()) {
            await p.click('#dk-play-btn'); await p.waitForSelector('#dk-quick.open'); ok(`${name}: the read-aloud waits for the question`, await at() === i);
            await p.click('#dk-quick [data-q="skip"]'); await p.waitForFunction((x) => +new URL(location.href).searchParams.get('s') > x + 1, i); ok(`${name}: and then goes on by itself`, true);
        }
        // 🧩 parts
        const P = 'the-intake-specialist-role', S = JSON.parse(fs.readFileSync(path.join(ROOT, `decks/data/${P}.json`), 'utf8')).slides, end = S.findIndex((s, i) => i && s.part), stop = () => p.locator('#dk-part.open').count();
        const past = async () => { if (await asks()) await p.click('#dk-quick [data-q="skip"]'); };
        await open(P + `&s=${end}`); ok(`${name}: says which part this is`, /Part 1 of \d/.test(await p.textContent('#dk-count')));
        await p.click('#dk-next'); await past(); ok(`${name}: stops at the end of a part`, await stop() && await at() === end);
        await p.keyboard.press('ArrowRight'); ok(`${name}: a key doesn't pass over the stop`, await at() === end && await stop());
        await p.click('#dk-part [data-p="next"]'); ok(`${name}: then the next part begins`, await at() === end + 1 && /Part 2 of/.test(await p.textContent('#dk-count')));
        await p.click('#dk-prev'); await p.click('#dk-next'); ok(`${name}: it stops there once`, await at() === end + 1 && !await stop());
        await open(P); await p.click('#dk-parts-btn'); ok(`${name}: the list shows the finished part`, await p.locator('#dk-part li.ok').count() === 1 && await p.locator('#dk-part li').count() === S.filter((s) => s.part).length);
        await p.click('#dk-part [data-p="2"]'); ok(`${name}: the list opens a part`, /Part 3 of/.test(await p.textContent('#dk-count')) && !await stop());
        await open(P + `&s=${end}`); await p.click('#dk-play-btn'); await p.waitForSelector('#dk-part.open, #dk-quick.open'); await past(); await p.waitForSelector('#dk-part.open');
        await p.click('#dk-part [data-p="next"]'); await p.waitForFunction((x) => +new URL(location.href).searchParams.get('s') > x + 1, end); ok(`${name}: the read-aloud goes on after the stop`, true);
        // 🎭 the story: first thing on a first visit, again just before the Practical, never twice, and never in the way
        const V = 'va-foundations-01-welcome-to-the-va-world', D = JSON.parse(fs.readFileSync(path.join(ROOT, `decks/data/${V}.json`), 'utf8')), last = D.slides.findIndex((s) => s.layout === 'practice') - 1, tale = () => p.locator('#dk-story.open').count();
        await open(V); ok(`${name}: a first visit opens on the story`, await tale() && (await p.textContent('#dk-story')).includes(D.story.q));
        await p.keyboard.press('ArrowRight'); ok(`${name}: a key doesn't pass over the story`, await at() === 1 && await tale());
        const wrong = (D.story.best + 1) % 3; await p.click(`#dk-story [data-o="${wrong}"]`);
        ok(`${name}: it shows where the choice leads, and doesn't give the answer away`, (await p.textContent('#dk-story')).includes(D.story.options[wrong].then) && !await p.locator('#dk-story .right').count() && !(await p.textContent('#dk-story')).includes(D.story.why));
        ok(`${name}: the story fits the screen`, await p.evaluate(() => { const k = document.querySelector('#dk-story .kc-panel').getBoundingClientRect(); return k.left >= 0 && k.right <= innerWidth && k.top >= 0 && k.bottom <= innerHeight; }));
        await p.click('#dk-story .gold'); ok(`${name}: then the lesson`, !await tale() && await at() === 1);
        await open(V); ok(`${name}: an answered story isn't asked again at the start`, !await tale());
        await open(V + `&s=${last + 1}`); await p.click('#dk-next'); await past(); if (await stop()) await p.click('#dk-part [data-p="next"]');
        ok(`${name}: the same moment comes back before the Practical`, await tale() && await at() === last + 1);
        await p.click(`#dk-story [data-o="${D.story.best}"]`); const say = await p.textContent('#dk-story');
        ok(`${name}: now with the best move, why, and the next episode`, /chose differently/.test(say) && say.includes(D.story.why) && say.includes(D.story.next));
        await p.click('#dk-story .gold'); ok(`${name}: and on to the Practical`, !await tale() && await at() === last + 2);
        await open('va-foundations-02-google-workspace-gmail-calendar&play=1'); await p.click('#dk-story [data-o="0"]'); await p.click('#dk-story .gold'); await p.waitForFunction(() => +new URL(location.href).searchParams.get('s') > 1); ok(`${name}: answering starts the read-aloud`, !await p.locator('#dk-play-start').count());
        await open('mychart'); ok(`${name}: a short lesson has no parts`, !await p.locator('#dk-parts-btn').count());
        // 🖼 pictures
        const pic = JSON.parse(fs.readFileSync(path.join(ROOT, 'decks/data/mychart.json'), 'utf8')).slides.findIndex((s) => (s.blocks || []).some((b) => b.type === 'figure')) + 1;
        await open(`mychart&s=${pic}`); ok(`${name}: the picture is drawn, whole`, await p.evaluate(() => { const f = document.querySelector('.fg'); return !!f && f.querySelectorAll('.fg-i > *').length > 3 && [...f.querySelectorAll('.fg-b,figcaption')].every((e) => { const r = e.getBoundingClientRect(); return r.width > 40 && r.right <= innerWidth + 1; }); }));
        if (name === 'phone') for (const slug of ['case-management-training-day-3', 'documents-and-spreadsheets', 'business-law-training-material', 'us-immigration-law-day-1', 'va-foundations-04-google-workspace-sheets-forms-meet', 'mychart']) {
            await open(slug + '&s=2');
            const out = await p.evaluate(async () => {
                const wrong = [], N = +document.getElementById('dk-count').textContent.split('/')[1].match(/\d+/)[0];
                for (let k = 2; k <= N; k++) {
                    const sl = document.querySelector('.sl'), w = document.getElementById('dk-wrap'), small = [...sl.querySelectorAll('.sl-p,.sl-card,.sl-list li,.sl-callout,.fg-w b,.fg-t')].filter((e) => parseFloat(getComputedStyle(e).fontSize) < 15).length;
                    const wide = [...sl.querySelectorAll('.sl-body *,.sl-title')].some((e) => e.getBoundingClientRect().right > innerWidth + 1), hidden = sl.scrollHeight - sl.clientHeight > 2;
                    if (small || wide || hidden || w.scrollWidth > w.clientWidth) wrong.push([k, small && 'small', wide && 'wide', hidden && 'hidden'].filter(Boolean).join(' '));
                    document.getElementById('dk-next').click(); document.querySelector('#dk-quick.open [data-q="skip"]')?.click(); document.querySelector('#dk-part.open [data-p="next"]')?.click(); document.querySelector('#dk-story.open [data-t="go"]')?.click();
                }
                return wrong;
            });
            ok(`phone: ${slug} reads well (${out.slice(0, 6).join('; ')})`, !out.length);
        }
        await c.close();
    }
    {   // 📱 signed in on a phone, with the Help button on the page: a finger on Next / Submit reaches the button, to the end of the check
        const c = await b.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true }), p = await c.newPage(), J = (o) => ({ contentType: 'application/json', body: JSON.stringify({ success: true, ...o }) }); p.setDefaultTimeout(8000);
        const questions = [1, 2, 3].map((id) => ({ id, q: 'Which one is right for this client, and why does it matter to the firm?', options: [0, 1, 2, 3].map((k) => ({ id: k, text: 'An answer long enough to run over two lines on a phone ' + k })) }));
        await p.route('**/api/**', (r) => { const u = r.request().url(), post = r.request().method() === 'POST';
            if (/\/api\/me/.test(u)) return r.fulfill(J({ user: { username: 'nora', userType: 'Trainee' } }));
            if (/\/api\/kc/.test(u)) return r.fulfill(J(post ? { score: 100, passed: true, pass: 80, correct: 3, total: 3, review: [], mine: { attempts: 1, best: 100, passed: true }, saved: true } : { title: 'Check', pass: 80, total: 3, questions, mine: { attempts: 0, best: null, passed: false, last: null } }));
            if (/\/api\/my-path/.test(u)) return r.fulfill(J({ lessons: {}, card: null, next: { slug: 'ea-pa-training-day-2', title: 'Day 2', open: true } }));
            return r.fulfill(J({ messages: [], unread: 0 })); });
        await p.goto(url + L + '&at=kc'); await p.waitForSelector('[data-kc]'); await p.waitForSelector('#vcc-btn');
        ok('phone: ?at=kc opens on the Knowledge Check', true); await p.click('[data-kc]');
        const onTop = (sel) => p.evaluate((s) => { const e = document.querySelector(s); e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return [0.15, 0.5, 0.85].every((f) => e.contains(document.elementFromPoint(r.x + r.width * f, r.y + r.height / 2))); }, sel);
        for (let i = 0; i < 3; i++) { const go = i < 2 ? '#dk-kc [data-k="next"]' : '#dk-kc [data-k="submit"]'; await p.click('#dk-kc .kc-opt'); await p.waitForSelector(go); ok(`phone: nothing covers the button on question ${i + 1}`, await onTop(go)); await p.$eval(go, (e) => e.click()); }
        await p.waitForSelector('#dk-kc .kc-result'); const nx = p.locator('#dk-kc a.gold, #dk-kc button.gold'); await nx.first().waitFor().catch(() => {});
        ok('phone: after a pass, the gold button is the next lesson', /Next lesson/.test(await nx.first().textContent().catch(() => '')));
        ok('phone: that button is wide, not squeezed beside the others', await nx.first().evaluate((e) => { const r = e.getBoundingClientRect(); return r.width > 260 && r.height < 90; }).catch(() => false));
        await c.close();
    }
    await b.close(); srv.close();
    if (bad) { console.error(`${bad} of ${n} checks failed`); process.exit(1); }
    console.log(`✓ the lesson player works on a computer and a phone (${n} checks)`);
});
