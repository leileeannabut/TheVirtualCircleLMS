// 🎓 The lesson player as a learner uses it, on a computer and on an upright phone: the quick check between slides (asked once,
// can't be passed over by a key, says what's right, can be skipped, the read-aloud waits for it), the saved place, and slides that
// read at a normal size on a phone with nothing cut off sideways.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../..'), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };
let bad = 0, n = 0; const ok = (name, v) => { n++; if (!v) { bad++; console.error('✗ ' + name); } };
const srv = http.createServer((q, r) => fs.readFile(path.join(ROOT, path.normalize(decodeURIComponent(q.url.split('?')[0]))), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(q.url.split('?')[0])] || 'text/plain' }); r.end(e ? '' : b); })).listen(0, async () => {
    const url = `http://localhost:${srv.address().port}/decks/deck.html?d=`, L = 'ea-pa-training-day-1', b = await chromium.launch();
    for (const [name, viewport] of [['computer', { width: 1280, height: 800 }], ['phone', { width: 390, height: 780 }]]) {
        const c = await b.newContext({ viewport, hasTouch: name === 'phone' }), p = await c.newPage(); p.setDefaultTimeout(8000);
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
        if (name === 'phone') for (const slug of ['case-management-training-day-3', 'documents-and-spreadsheets', 'business-law-training-material', 'us-immigration-law-day-1', 'va-foundations-04-google-workspace-sheets-forms-meet', 'mychart']) {
            await open(slug + '&s=2');
            const out = await p.evaluate(async () => {
                const wrong = [], N = +document.getElementById('dk-count').textContent.split('/')[1].match(/\d+/)[0];
                for (let k = 2; k <= N; k++) {
                    const sl = document.querySelector('.sl'), w = document.getElementById('dk-wrap'), small = [...sl.querySelectorAll('.sl-p,.sl-card,.sl-list li,.sl-callout')].filter((e) => parseFloat(getComputedStyle(e).fontSize) < 15).length;
                    const wide = [...sl.querySelectorAll('.sl-body *,.sl-title')].some((e) => e.getBoundingClientRect().right > innerWidth + 1), hidden = sl.scrollHeight - sl.clientHeight > 2;
                    if (small || wide || hidden || w.scrollWidth > w.clientWidth) wrong.push([k, small && 'small', wide && 'wide', hidden && 'hidden'].filter(Boolean).join(' '));
                    document.getElementById('dk-next').click(); document.querySelector('#dk-quick.open [data-q="skip"]')?.click();
                }
                return wrong;
            });
            ok(`phone: ${slug} reads well (${out.slice(0, 6).join('; ')})`, !out.length);
        }
        await c.close();
    }
    await b.close(); srv.close();
    if (bad) { console.error(`${bad} of ${n} checks failed`); process.exit(1); }
    console.log(`✓ the lesson player works on a computer and a phone (${n} checks)`);
});
