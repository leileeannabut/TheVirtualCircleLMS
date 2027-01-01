// 🔎 Every story lesson, played as a learner plays it, on a computer and on an upright phone: a clue's light stays red until its question is
// answered, a choice replies and can't be changed, cards turn over, the message's lights turn green, nothing is cut off before or after a
// choice, and the read-aloud waits for the learner and then goes on. Run: node .github/scripts/story-player.cjs   (needs Playwright)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../..'), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };
let bad = 0, n = 0; const ok = (name, v) => { n++; if (!v) { bad++; console.error('✗ ' + name); } };
const srv = http.createServer((q, r) => fs.readFile(path.join(ROOT, path.normalize(decodeURIComponent(q.url.split('?')[0]))), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(q.url.split('?')[0])] || 'text/plain' }); r.end(e ? '{}' : b); })).listen(0, async () => {
    const base = `http://localhost:${srv.address().port}`, b = await chromium.launch(), read = (s) => JSON.parse(fs.readFileSync(path.join(ROOT, `decks/data/${s}.json`), 'utf8'));
    const L = fs.readdirSync(path.join(ROOT, 'decks/data')).filter((f) => f !== 'index.json').map((f) => f.slice(0, -5)).filter((s) => read(s).story && (!process.argv[2] || s.includes(process.argv[2]))).filter((_, i) => { const [k, n] = (process.env.PART || '0/1').split('/'); return i % n === +k; });   // PART=0/4: one quarter of the lessons, to run four at once
    const play = async (name, viewport, slug) => {
        const S = read(slug).slides, c = await b.newContext({ viewport, hasTouch: name === 'phone', isMobile: name === 'phone', reducedMotion: 'reduce' }), p = await c.newPage(), say = (m) => `${slug}, ${name}: ${m}`; p.setDefaultTimeout(8000);
        p.on('pageerror', (e) => ok(say('no page error: ' + e.message), false));
        await p.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
        await p.addInitScript(() => { window.SpeechSynthesisUtterance = function (t) { this.text = t; }; Object.defineProperty(window, 'speechSynthesis', { value: { getVoices: () => [], cancel() {}, speak(u) { setTimeout(() => u.onend && u.onend(), 1); } } }); });
        const go = async (i) => { await p.goto(`${base}/decks/deck.html?d=${slug}&s=${i + 1}`); await p.waitForSelector('.sl'); }, at = () => p.evaluate(() => +new URL(location.href).searchParams.get('s') - 1);
        const green = () => p.locator('.st-lights i.on').count(), before = (i) => S.slice(0, i).filter((s) => s.clue).length;
        const cut = () => p.evaluate(() => { const y = document.querySelector('.sl-body'), s = document.querySelector('.sl'), w = document.body.classList.contains('reader');
            const f = (e) => e.getBoundingClientRect(), parts = [...document.querySelectorAll('.st-choose,.st-desk,.st-clue')].map(f), over = parts.some((a, i) => parts.some((z, j) => j > i && a.bottom > z.top + 2 && a.top < z.top));
            return [!w && y && y.scrollHeight - y.clientHeight > 6 && 'cut off', over && 'one thing on top of another', [...s.querySelectorAll('.sl-body *,.sl-title')].some((e) => f(e).right > innerWidth + 1) && 'too wide'].filter(Boolean).join(', '); });
        for (const [i, s] of S.entries()) {
            if (!['scene', 'choose', 'write'].includes(s.layout) && !(s.blocks || []).some((x) => x.tap)) continue;
            await go(i); if (i === S.length - 1) await p.waitForSelector('.sl-actions');   // the last slide's button comes a moment later, and takes room
            let w = await cut(); ok(say(`slide ${i + 1} fits (${w})`), !w);
            if (s.layout === 'choose') {
                ok(say(`slide ${i + 1}: no clue before the answer`), await green() === before(i) && !await p.locator('.st-clue,.st-say').count());
                await p.click(`[data-st="${s.options.reduce((a, o, k) => (o.say.length > s.options[a].say.length && !o.ok ? k : a), 0)}"]`);   // the longest reply
                ok(say(`slide ${i + 1}: a reply, and the clue`), await p.locator('.st-say').count() === 1 && await green() === before(i) + (s.clue ? 1 : 0) && await p.locator('.st-opt:not(:disabled)').count() === 0 && await at() === i);
                w = await cut(); ok(say(`slide ${i + 1} fits with its reply (${w})`), !w);
            }
            if (s.layout === 'write') {
                await p.fill('textarea', s.model); ok(say('the message turns the lights green'), await p.locator('.st-checks li.ok').count() === s.checks.length && (await p.textContent('.st-done')).includes(s.done || 'back to work'));
                await p.click('.st-model'); w = await cut(); ok(say(`the model message fits (${w})`), !w && await p.inputValue('textarea') === s.model);
                await p.focus('textarea'); await p.keyboard.press('ArrowRight'); await p.keyboard.press(' '); ok(say('typing doesn’t turn the page'), await at() === i);
            }
            for (const x of await p.$$('.sl-card.tap')) await x.click(); ok(say(`slide ${i + 1}: every card turns over`), await at() === i && await p.locator('.sl-card.tap:not(.open)').count() === 0);
            w = await cut(); ok(say(`slide ${i + 1} fits at the end (${w})`), !w);
        }
        // the read-aloud: waits at a choice, then goes on by itself
        const g = S.findIndex((s) => s.layout === 'choose' && !s.guess); await go(g - 1); await p.click('#dk-play-btn'); await p.waitForFunction(() => /Your turn/.test(document.getElementById('dk-caption').textContent) || document.querySelector('#dk-quick.open,#dk-part.open'));
        if (await p.locator('#dk-quick.open').count()) { await p.click('#dk-quick [data-q="skip"]'); await p.waitForFunction(() => /Your turn/.test(document.getElementById('dk-caption').textContent)); }
        ok(say('the read-aloud waits at a choice'), await at() === g); await p.click('[data-st="0"]'); await p.click('.st-on');
        for (let k = 0; k < 4 && await p.locator('#dk-quick.open,#dk-part.open').count(); k++) await p.click('#dk-quick.open [data-q="skip"], #dk-part.open [data-p="next"]');
        await p.waitForFunction((x) => +new URL(location.href).searchParams.get('s') - 1 > x && /Pause|Play/.test(document.getElementById('dk-play-btn').textContent) && document.getElementById('dk-caption').textContent, g); ok(say('and then goes on'), true);
        await c.close();
    };
    const jobs = L.flatMap((s) => [['computer', { width: 1280, height: 800 }, s], ['phone', { width: 390, height: 780 }, s]]);   // four at a time
    await Promise.all([0, 1, 2, 3].map(async () => { for (let j; (j = jobs.shift());) await play(...j).catch((e) => ok(`${j[2]}, ${j[0]}: ${e.message.split('\n')[0]}`, false)); }));
    console.log(bad ? `${bad} of ${n} failed` : `✓ ${L.length} story lesson${L.length === 1 ? '' : 's'}, ${n} checks`); await b.close(); srv.close(); process.exit(bad ? 1 : 0);
});
