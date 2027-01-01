// The lesson player when things get in the way: a video clicked, a video on the full screen, a phone turned round, and the
// keyboard inside the Knowledge Check. Run from the repository root: node .github/scripts/lesson-turning.cjs   (SHOTS=dir keeps pictures)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), http = require('http');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.vtt': 'text/vtt', '.png': 'image/png', '.jpg': 'image/jpeg' };
const D = 'agentic-ai-01-basics', slides = JSON.parse(fs.readFileSync(`decks/data/${D}.json`)).slides;
const film = slides.findIndex((s) => (s.blocks || []).some((b) => b.type === 'video' && !/youtu/.test(JSON.stringify(b)))) + 1, check = slides.findIndex((s) => s.layout === 'kc') + 1;
// thirty dark blue seconds in place of each lesson video: the browser the checks run on can't play MP4, and would wait for ever
const CLIP = Buffer.from('GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQJChYECGFOAZwEAAAAAAAeyEU2bdLpNu4tTq4QVSalmU6yBoU27i1OrhBZUrmtTrIHYTbuMU6uEElTDZ1OsggEeTbuMU6uEHFO7a1Osggec7AEAAAAAAABZAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVSalmsirXsYMPQkBNgI1MYXZmNjAuMTYuMTAwV0GNTGF2ZjYwLjE2LjEwMESJiEDdTAAAAAAAFlSua8GuAQAAAAAAADjXgQFzxYgQPAr8FmQsv5yBACK1nIN1bmSIgQCGhVZfVlA4g4EBI+ODhB3NZQDgibCBQLqBJJqBAhJUw2f8c3OgY8CAZ8iaRaOHRU5DT0RFUkSHjUxhdmY2MC4xNi4xMDBzc9ZjwItjxYgQPAr8FmQsv2fIoUWjh0VOQ09ERVJEh5RMYXZjNjAuMzEuMTAyIGxpYnZweGfIoUWjiERVUkFUSU9ORIeTMDA6MDA6MzAuMDAwMDAwMDAwAB9DtnVBMueBAKO+gQAAgBADAJ0BKkAAJAAARwiFhYiFhIgCAgJ1qgIG5jzCCmNnhYD+/43k//20D/9tA//bQP/toH+N5vNasQCjloEB9ADRAQABEBAAGAAYWC/0AAiMAACjloED6ADRAQABEBAAGAAYWC/0AAiMAACjloEF3ADRAQABEBAAGAAYWC/0AAiMAACjloEH0ADRAQABEBAAGAAYWC/0AAiMAACjloEJxADRAQABEBAAGAAYWC/0AAiMAACjloELuADRAQABEBAAGAAYWC/0AAiMAACjlYENrACxAQABEBAUYABhYL/QACIwAKOWgQ+gANEBAAEQEAAYABhYL/QACIwAAKOWgRGUANEBAAEQEAAYABhYL/QACIwAAKOWgROIANEBAAEQEAAYABhYL/QACIwAAB9DtnVBC+eCFXyjloEAAADRAQABEBAAGAAYWC/0AAiMAACjloEB9ADRAQABEBAAGAAYWC/0AAiMAACjloED6ADRAQABEBAAGAAYWC/0AAiMAACjloEF3ADRAQABEBAAGAAYWC/0AAiMAACjloEH0ADRAQABEBAAGAAYWC/0AAiMAACjloEJxADRAQABEBAAGAAYWC/0AAiMAACjloELuADRAQABEBAAGAAYWC/0AAiMAACjlYENrACxAQABEBAUYABhYL/QACIwAKOWgQ+gANEBAAEQEAAYABhYL/QACIwAAKOWgRGUANEBAAEQEAAYABhYL/QACIwAAKOWgROIANEBAAEQEAAYABhYL/QACIwAAB9DtnVBC+eCKvijloEAAADRAQABEBAAGAAYWC/0AAiMAACjloEB9ADRAQABEBAAGAAYWC/0AAiMAACjloED6ADRAQABEBAAGAAYWC/0AAiMAACjloEF3ADRAQABEBAAGAAYWC/0AAiMAACjloEH0ADRAQABEBAAGAAYWC/0AAiMAACjloEJxADRAQABEBAAGAAYWC/0AAiMAACjloELuADRAQABEBAAGAAYWC/0AAiMAACjlYENrACxAQABEBAUYABhYL/QACIwAKOWgQ+gANEBAAEQEAAYABhYL/QACIwAAKOWgRGUANEBAAEQEAAYABhYL/QACIwAAKOWgROIANEBAAEQEAAYABhYL/QACIwAAB9DtnVBC+eCQHSjloEAAADRAQABEBAAGAAYWC/0AAiMAACjloEB9ADRAQABEBAAGAAYWC/0AAiMAACjloED6ADRAQABEBAAGAAYWC/0AAiMAACjloEF3ADRAQABEBAAGAAYWC/0AAiMAACjloEH0ADRAQABEBAAGAAYWC/0AAiMAACjloEJxADRAQABEBAAGAAYWC/0AAiMAACjloELuADRAQABEBAAGAAYWC/0AAiMAACjlYENrACxAQABEBAUYABhYL/QACIwAKOWgQ+gANEBAAEQEAAYABhYL/QACIwAAKOWgRGUANEBAAEQEAAYABhYL/QACIwAAKOWgROIANEBAAEQEAAYABhYL/QACIwAAB9DtnVBC+eCVfCjloEAAADRAQABEBAAGAAYWC/0AAiMAACjloEB9ADRAQABEBAAGAAYWC/0AAiMAACjloED6ADRAQABEBAAGAAYWC/0AAiMAACjloEF3ADRAQABEBAAGAAYWC/0AAiMAACjloEH0ADRAQABEBAAGAAYWC/0AAiMAACjloEJxADRAQABEBAAGAAYWC/0AAiMAACjloELuADRAQABEBAAGAAYWC/0AAiMAACjlYENrACxAQABEBAUYABhYL/QACIwAKOWgQ+gANEBAAEQEAAYABhYL/QACIwAAKOWgRGUANEBAAEQEAAYABhYL/QACIwAAKOWgROIANEBAAEQEAAYABhYL/QACIwAAB9DtnX854JrbKOWgQAAANEBAAEQEAAYABhYL/QACIwAAKOWgQH0ANEBAAEQEAAYABhYL/QACIwAAKOWgQPoANEBAAEQEAAYABhYL/QACIwAAKOWgQXcANEBAAEQEAAYABhYL/QACIwAAKOWgQfQANEBAAEQEAAYABhYL/QACIwAABxTu2uRu4+zgQC3iveBAfGCAZ/wgQM=', 'base64');
const srv = http.createServer((q, r) => {
    const u = new URL(q.url, 'http://x'), f = '.' + path.normalize(u.pathname), js = (o) => { r.setHeader('content-type', 'application/json'); r.end(JSON.stringify(o)); };
    if (u.pathname === '/api/kc') return js({ success: true, pass: 80, total: 3, mine: null, questions: [1, 2, 3].map((n) => ({ id: 'q' + n, q: 'Question ' + n, options: [0, 1, 2].map((id) => ({ id, text: 'Answer ' + id })) })) });
    if (u.pathname === '/api/my-path') return js({ success: true, next: null });
    if (u.pathname === '/api/me') return js({ success: true, user: { username: 'nora', fullName: 'Nora T', userType: 'Trainee' } });
    if (u.pathname.startsWith('/api/')) return js({ success: true, messages: [], unread: 0 });
    if (/\.mp4$/.test(u.pathname)) {
        const m = /bytes=(\d+)-(\d*)/.exec(q.headers.range || ''), a = m ? +m[1] : 0, z = m && m[2] ? Math.min(+m[2], CLIP.length - 1) : CLIP.length - 1;
        r.writeHead(m ? 206 : 200, { 'content-type': 'video/webm', 'accept-ranges': 'bytes', 'content-length': z - a + 1, ...(m ? { 'content-range': `bytes ${a}-${z}/${CLIP.length}` } : {}) }); return r.end(CLIP.subarray(a, z + 1));
    }
    let st; try { st = fs.statSync(f); } catch (e) { r.statusCode = 404; return r.end(''); }
    r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream', 'content-length': st.size }); fs.createReadStream(f).pipe(r);
});
let n = 0, bad = 0; const ok = (t, name, more) => { n++; if (!t) { bad++; console.log('FAIL', name, more === undefined ? '' : JSON.stringify(more)); } };
setTimeout(() => { console.log('FAIL the check took more than two minutes: something never answered'); process.exit(1); }, 120000).unref();
srv.listen(0, async () => {
    const base = 'http://127.0.0.1:' + srv.address().port, b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
    const open = async (o, s, d = D) => { const c = await b.newContext({ serviceWorkers: 'block', ...o, slowFonts: undefined }), p = await c.newPage(); p.setDefaultTimeout(8000);
        await p.route('**/*', (r) => r.request().url().startsWith(base) ? r.continue() : r.abort());
        await p.addInitScript(() => { window.SpeechSynthesisUtterance = function (t) { this.text = t; }; Object.defineProperty(window, 'speechSynthesis', { value: { getVoices: () => [], cancel() {}, speak() {} } }); });
        if (o.slowFonts) await p.route('**/fonts/*.woff2', async (r) => { await new Promise((t) => setTimeout(t, 700)); await r.continue(); });
        if (o.slowFonts) await p.route('**/decks/deck.css*', async (r) => r.fulfill({ contentType: 'text/css', body: fs.readFileSync('decks/deck.css', 'utf8').replace(/'Cambria', /g, '') }));   // (Android has no Cambria: the titles are in Merriweather, which is wider)
        await p.goto(`${base}/decks/deck.html?d=${d}&s=${s}`); await p.waitForSelector('.sl'); return p; };
    const at = (p) => p.evaluate(() => +new URL(location.href).searchParams.get('s')), v = (p) => p.evaluate(() => { const x = document.querySelector('.sl-video video'); return x && { t: x.currentTime, on: !x.paused, w: Math.round(x.getBoundingClientRect().width), h: Math.round(x.getBoundingClientRect().height) }; });
    const start = (p) => p.evaluate(async () => { const x = document.querySelector('.sl-video video'); x.muted = true; await x.play(); x.currentTime = 6; }), shot = (p, f) => process.env.SHOTS && p.screenshot({ path: `${process.env.SHOTS}/${f}.png` });
    const up = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, side = { width: 844, height: 390 };
    await Promise.all([
        (async () => { // a laptop: the picture of a video is the video's, not the page's
            const p = await open({ viewport: { width: 1366, height: 768 } }, film), box = await p.locator('.sl-video video').boundingBox();
            await p.mouse.click(box.x + box.width / 2, box.y + box.height / 3); await p.waitForTimeout(500);
            ok(await at(p) === film, 'a click on the video keeps the page', await at(p));
            await p.focus('.sl-video video'); await p.keyboard.press('ArrowRight'); ok(await at(p) === film, 'an arrow on the video keeps the page');
            await p.click('#dk-play-btn'); await p.evaluate(() => document.querySelector('.sl-video video').pause()); await start(p); await p.waitForTimeout(300);
            ok(!(await p.evaluate(() => window.VCNarrator.isPlaying())), 'the read-aloud stops when the video starts');
            await p.focus('#dk-notes-btn'); const was = await p.evaluate(() => document.getElementById('dk-notes').hidden); await p.keyboard.press(' ');
            ok(await at(p) === film && was !== await p.evaluate(() => document.getElementById('dk-notes').hidden), 'a space presses the button');
            await p.locator('body').evaluate(() => document.activeElement.blur()); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(200); ok(await at(p) !== film || await p.locator('#dk-quick.open,#dk-part.open').count(), 'an arrow still turns the page');
        })(),
        (async () => { // a phone: full screen, then turned
            const p = await open(up, film); await start(p);
            await p.evaluate(() => { window.film = document.querySelector('.sl-video video'); return window.film.requestFullscreen(); }); await p.waitForTimeout(700);
            ok(await p.evaluate(() => document.fullscreenElement === window.film && !window.film.paused), 'the video stays on the full screen');
            await p.evaluate(() => document.exitFullscreen()); await p.waitForTimeout(400); let x = await v(p); ok(x && x.t > 5.5 && x.on, 'and plays on afterwards', x);
            await p.setViewportSize(side); await p.waitForTimeout(500); x = await v(p); ok(x && x.t > 5.5 && x.on && x.h > 150 && x.h < 300, 'turning the phone keeps the video going', x); await shot(p, 'side-video');
            await p.setViewportSize(up.viewport); await p.waitForTimeout(400); x = await v(p); ok(x && x.t > 5.5 && x.on && x.w > 300, 'and back again', x);
        })(),
        (async () => { // the last slide's button, and a slide read on a phone lying on its side
            const p = await open(up, slides.length); await p.waitForSelector('.sl-actions .sl-go'); await p.setViewportSize(side); await p.waitForTimeout(500);
            ok(await p.locator('.sl-actions .sl-go').count() === 1, 'the last button is there after a turn');
            for (const d of [D, 'family-law-training-day-4', 'us-immigration-law-day-1']) { await p.goto(`${base}/decks/deck.html?d=${d}&s=1`); await p.waitForSelector('.sl.cover');
                const y = await p.evaluate(() => { const r = (q) => document.querySelector(q).getBoundingClientRect(), t = r('.sl-title'), a = r('.st-room'), f = document.querySelector('.dk-stage-wrap').getBoundingClientRect(); return { top: t.top, bottom: t.bottom, floor: f.bottom, art: a.height, side: a.left >= t.right - 2 }; });
                ok(y.top > 0 && y.bottom <= y.floor && y.side && y.art > 80, 'the first slide shows its title and picture on a phone on its side', [d, y]); await shot(p, 'side-cover-' + d.slice(0, 6)); }
            await p.goto(`${base}/decks/deck.html?d=${D}&s=${slides.length}`); await p.waitForSelector('.sl'); await shot(p, 'side-last');
            for (const [i, s] of slides.entries()) if (i && i < 14) { await p.goto(`${base}/decks/deck.html?d=${D}&s=${i + 1}`); await p.waitForSelector('.sl');
                const px = await p.evaluate(() => Math.min(99, ...[...document.querySelectorAll('.sl-p,.sl-list li,.sl-card,.st-opt,.fg-t')].map((e) => parseFloat(getComputedStyle(e).fontSize) * (e.getBoundingClientRect().width / e.offsetWidth || 1))));
                ok(px >= 14, 'text on a phone lying on its side is big enough', [i + 1, px]); if (i === 5 || s.layout === 'choose') await shot(p, 'side-' + (i + 1)); }
        })(),
        (async () => { // the Knowledge Check keeps the keyboard, and the answers
            const p = await open({ viewport: { width: 1366, height: 768 } }, check); await p.focus('[data-kc]'); await p.keyboard.press(' '); await p.waitForSelector('.kc-opt');
            const here = () => p.evaluate(() => !!(document.activeElement && document.activeElement.closest('#dk-kc'))); ok(await here(), 'the keyboard starts in the check');
            await p.keyboard.press('Enter'); ok(await here(), 'and stays there after an answer'); await p.keyboard.press('ArrowRight'); ok(await at(p) === check, 'the lesson behind does not move', await at(p));
            await p.click('[data-k="next"]'); await p.mouse.click(5, 400); ok(await p.locator('#dk-kc.open').count() === 1 && /2 of 3/.test(await p.textContent('.kc-count')), 'a stray click keeps the answers');
            await p.keyboard.press('Escape'); ok(await p.locator('#dk-kc.open').count() === 0, 'Escape closes it');
        })(),
        (async () => { // captions beside the Help button; long formulas stay on the screen
            const p = await open(up, 6); await p.click('#dk-play-btn'); await p.waitForTimeout(500);
            const g = await p.evaluate(() => { const c = document.getElementById('dk-caption'), h = document.getElementById('vcc-btn'), r = document.createRange(); r.selectNodeContents(c); return h && { text: Math.max(...[...r.getClientRects()].map((x) => x.right)), help: h.getBoundingClientRect().left }; });
            ok(g && g.text <= g.help, 'the captions end before Help', g); await shot(p, 'caption');
            for (const d of ['documents-and-spreadsheets', 'va-foundations-04-google-workspace-sheets-forms-meet', 'health-insurance-subrogation-day-3', 'health-insurance-subrogation-day-4', 'business-law-training-material']) {
                await p.goto(`${base}/decks/deck.html?d=${d}&s=1`); await p.waitForSelector('.sl'); const N = JSON.parse(fs.readFileSync(`decks/data/${d}.json`)).slides.length;
                const cut = await p.evaluate((N) => { const out = []; for (let i = 1; i < N; i++) { document.getElementById('dk-next').click(); document.querySelectorAll('[data-q="skip"],[data-p="next"]').forEach((x) => x.offsetParent && x.click()); if (document.querySelector('#dk-quick.open')) document.querySelector('[data-q="skip"]').click(); if (document.querySelector('#dk-part.open [data-p="next"]')) document.querySelector('[data-p="next"]').click();
                    for (const e of document.querySelectorAll('.sl-p,.sl-callout,.sl-card,.sl-list li')) if (e.scrollWidth > e.clientWidth + 2 || e.getBoundingClientRect().right > 391) out.push([location.search, e.textContent.slice(0, 50)]); } return out; }, N);
                ok(!cut.length, 'nothing runs off an upright phone in ' + d, cut.slice(0, 3)); }
        })(),
        (async () => { // a picture never climbs over the title; a video leaves room for the line under it
            for (const [d, kind] of [['va-foundations-01-welcome-to-the-va-world', 'figure'], ['day-1-crossword-puzzle-legal-terms', 'figure'], ['business-law-training-material', 'video']]) {
                const s = JSON.parse(fs.readFileSync(`decks/data/${d}.json`)).slides.map((x) => (x.blocks || []).some((y) => y.type === kind)).lastIndexOf(true) + 1; ok(s > 0, 'there is a ' + kind + ' to look at in ' + d);   // found by its kind: the number of a slide changes when a lesson does
                const p = await open({ viewport: { width: 1366, height: 768 }, slowFonts: true }, s, d);   // (the letters come after the slide was measured, as on a slow phone: it is measured again)
                await p.waitForTimeout(900); await p.evaluate(() => document.fonts.ready.then(() => new Promise((r) => setTimeout(r, 100))));
                const g = await p.evaluate(() => { const q = (x) => document.querySelector(x) && document.querySelector(x).getBoundingClientRect(), f = q('.sl .fg ol') || q('.sl-video'), l = q('.st-lights,.sl-lights,[class*="lights"]'); return { head: q('.sl-head').bottom, top: f.top, bottom: f.bottom, room: q('.sl-body').bottom, l: l && l.top }; });
                ok(g.top >= g.head - 2 && g.bottom <= g.room + 2, 'the picture stays under the title', [d, s, g]); await shot(p, 'pic-' + d.slice(0, 12)); }
        })(),
    ]).catch((e) => { bad++; console.log('FAIL', e.message.split('\n')[0], e.stack.split('\n').find((l) => /lesson-turning/.test(l))); });
    await b.close(); srv.close(); console.log(bad ? `${bad} of ${n} failed` : `✓ videos, turning the phone, and the keyboard (${n} checks)`); process.exit(bad ? 1 : 0);
});
