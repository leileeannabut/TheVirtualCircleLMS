// 🛎 The Front Desk on the Training Hub: a new trainee first sees the welcome video (it plays, with captions, and can be skipped), then
// is asked what work they want, then taken to lesson 1; the page stays calm until then; a trainee who has started is not interrupted, and
// anyone can watch the video again from the welcome box. The test's Chromium can't play H.264, so a stand-in answers play().
// Run: node .github/scripts/front-desk.cjs [shots folder]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const KINDS = (/const GROUPS = \[([\s\S]*?)\n    \];/.exec(require('fs').readFileSync(require('path').join(__dirname, '../../niche.js'), 'utf8'))[1].match(/\n        \['/g) || []).length;
const ROOT = path.join(__dirname, '../..'), SHOTS = process.argv[2], T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png' };
let bad = 0, n = 0; const ok = (m, v) => { n++; if (!v) { bad++; console.error('✗ ' + m); } };
const L1 = 'va-foundations-01-welcome-to-the-va-world', ME = { username: 'nora', fullName: 'Nora Vale', userType: 'Trainee', batchId: 'B1' };
const srv = http.createServer((q, r) => fs.readFile(path.join(ROOT, path.normalize(decodeURIComponent(q.url.split('?')[0]))), (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(q.url.split('?')[0])] || 'text/plain' }); r.end(e ? '' : d); })).listen(0, async () => {
    const B = `http://localhost:${srv.address().port}`, b = await chromium.launch();
    await Promise.all([['phone', { width: 390, height: 780 }], ['desktop', { width: 1366, height: 768 }]].map(async ([mode, viewport]) => {
        let kind = 'start', niche = null;
        const c = await b.newContext({ viewport, isMobile: mode === 'phone', hasTouch: mode === 'phone', deviceScaleFactor: SHOTS ? 2 : 1 }), p = await c.newPage(); p.setDefaultTimeout(10000);
        p.on('pageerror', (e) => ok(mode + ': no page error: ' + e.message, false));
        await c.route((u) => !u.href.startsWith(B), (r) => r.abort());
        await c.addInitScript((s) => { for (const k of [localStorage, sessionStorage]) k.setItem('TVC_SESSION_V1', JSON.stringify(s)); }, ME);
        await c.route('**/api/**', (r) => { const u = r.request().url(), J = (o) => r.fulfill({ contentType: 'application/json', body: JSON.stringify(o) });
            if (/\/api\/me(\?|$)/.test(u)) return J({ success: true, user: ME });
            if (/my-path/.test(u)) return J({ success: true, lessons: {}, niche, card: { kind, slug: L1, title: 'VA Foundations 1: Welcome to the VA World' } });
            if (/api\/niche/.test(u)) { niche = { track: '' }; return J({ success: true, track: '', slug: '' }); }
            if (/api\/topics/.test(u)) return J({ success: true, topics: [{ key: 'VA FOUNDATIONS', name: 'VA Foundational Suite', sort_order: 1 }, { key: 'CM TRAINING', name: 'Case Management Suite', sort_order: 2 }], access: [], programs: [] });
            if (/api\/facilitated/.test(u)) return J({ success: true, fee: 100000, days: [], times: [], taken: [], mine: [] });
            if (/api\/follow-through/.test(u)) return J({ success: true, show: true, key: 'k', track: 'VA FOUNDATIONS', lesson: 'lesson 1', slugs: [L1] });
            return J({ success: true }); });
        const shot = async (x) => { if (SHOTS) { await p.waitForTimeout(350); await p.screenshot({ path: path.join(SHOTS, `${mode}-${x}.png`) }); } };
        const fits = (sel) => p.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight + 1 && r.left >= 0 && r.right <= innerWidth + 1; }, sel), fire = (e) => p.evaluate((x) => document.querySelector('.fd-tv video').dispatchEvent(new Event(x)), e);
        await c.addInitScript(() => { addEventListener('error', (e) => { if (e.isTrusted && e.target.tagName === 'VIDEO') e.stopImmediatePropagation(); }, true); HTMLMediaElement.prototype.play = function () { window.__played = (window.__played || 0) + 1; this.dispatchEvent(new Event('play')); return Promise.resolve(); }; });
        await p.goto(B + '/programs.html'); await p.waitForSelector('#fd .fd-tv'); await p.waitForSelector('#facilitated', { state: 'attached' });
        const v = await p.evaluate(() => { const v = document.querySelector('.fd-tv video'), t = v.querySelector('track'); return [v.getAttribute('src'), v.getAttribute('poster'), t.getAttribute('src'), t.default, v.controls, v.playsInline, v.autoplay, v.getBoundingClientRect().width / document.querySelector('.fd-card').clientWidth > 0.85]; });
        ok(`${mode}: the first thing a new trainee sees is the welcome video, by name (${v})`, /Welcome, Nora!/.test(await p.textContent('.fd-card')) && String(v) === '/videos/welcome.mp4,/videos/welcome.jpg,/videos/welcome.vtt,true,false,true,false,true' && await fits('.fd-card')); await shot('0-video');
        ok(mode + ': the play button is ready to press', await p.evaluate(() => document.activeElement.className === 'fd-play'));
        await p.keyboard.press('Shift+Tab'); ok(mode + ': the keyboard stays in the window', await p.evaluate(() => !!document.activeElement.closest('#fd')));
        await p.click('.fd-play'); ok(mode + ': one press plays it', await p.evaluate(() => window.__played === 1) && await p.isHidden('.fd-play') && await p.evaluate(() => document.querySelector('.fd-tv video').controls));
        await fire('error'); ok(mode + ': if it can’t play, it says so and they can go on', /can’t play/.test(await p.innerText('.fd-err')) && await p.isVisible('[data-fd=on]'));
        await fire('ended'); await p.waitForSelector('.fd-pick');
        ok(mode + ': when it ends, it asks what work they want: every kind in niche.js, and “not sure”', /What kind of work/.test(await p.textContent('.fd-card')) && await p.locator('.fd-pick button').count() === KINDS + 1 && await fits('.fd-card')); await shot('1-ask');
        await p.click('[data-track=""]'); await p.waitForSelector('[data-fd=lesson]');
        ok(mode + ': then it takes them to lesson 1', /all set, Nora[\s\S]*VA Foundations 1[\s\S]*Start lesson 1/.test(await p.textContent('.fd-card')) && await p.evaluate(() => document.activeElement.dataset.fd === 'lesson')); await shot('2-end');
        await p.click('[data-fd=close]');
        const vis = () => p.evaluate(() => ['#idx-go', '#idx-nudge', '#practice-tools', '#niche-tools', '#fd-more'].map((s) => { const e = document.querySelector(s); return !!e && e.getClientRects().length > 0; }));
        ok(mode + ': the page is calm: one start button, tools behind one button', String(await vis()) === 'true,false,false,false,true'); await shot('8-calm');
        await p.click('#fd-more'); ok(mode + ': all the tools, one press away', String((await vis()).slice(2)) === 'true,true,false');
        ok(mode + ': the video has its own card, apart from the welcome', await p.isVisible('#idx-film #fd-film') && !await p.$('#idx-welcome #fd-film') && /Watch/.test(await p.textContent('#fd-film')) && await p.evaluate(() => { const i = document.querySelector('#fd-film img'); return i.complete && i.naturalWidth > 600; }));
        await p.reload(); await p.waitForSelector('#fd-film'); await p.waitForSelector('#fd-choose', { state: 'attached' }); await p.waitForTimeout(300); ok(mode + ': it does not open by itself twice', !await p.$('#fd'));
        await p.click('#fd-film'); ok(mode + ': one press on it plays it again', await p.evaluate(() => window.__played === 1) && await p.isVisible('.fd-tv')); await fire('ended'); ok(mode + ': and it stays, with the play button back', await p.isVisible('.fd-play'));
        await p.keyboard.press('Escape'); ok(mode + ': Esc closes it', !await p.$('#fd'));
        await p.evaluate(() => localStorage.removeItem('tvc_front_desk:nora')); niche = null; await p.reload(); await p.click('[data-fd=on]'); await p.click('[data-track=""]'); await p.click('[data-fd=lesson]'); await p.waitForURL(/deck\.html/); ok(mode + ': the video can be skipped, and its last button opens lesson 1', p.url().includes(L1));
        kind = 'continue'; await p.goto(B + '/programs.html'); await p.evaluate(() => localStorage.removeItem('tvc_front_desk:nora')); await p.reload(); await p.waitForSelector('#fd-film'); await p.waitForFunction(() => /place is saved/.test(document.querySelector('#idx-welcome-p').textContent)); await p.waitForTimeout(300);
        ok(mode + ': someone who has started sees every tool and is not interrupted', !await p.$('#fd') && (await vis())[2] && (await vis())[3]); await shot('3-started');
        await c.close();
    }));
    await b.close(); srv.close();
    if (bad) { console.error(`${bad} of ${n} checks failed`); process.exit(1); } console.log(`✓ the Front Desk works on a phone and a desktop (${n} checks)`);
});
