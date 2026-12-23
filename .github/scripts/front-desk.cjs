// 🛎 The Front Desk tour on the Training Hub: a new trainee is greeted once, shown each part (lit up and on the screen, on a phone and a
// desktop), and taken to lesson 1; the page stays calm until then; a trainee who has started is not interrupted.
// Run: node .github/scripts/front-desk.cjs [shots folder]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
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
        await p.goto(B + '/programs.html'); await p.waitForSelector('#fd .fd-card'); await p.waitForSelector('#facilitated', { state: 'attached' });
        ok(mode + ': it asks what work they want, in five choices', /Welcome, Nora![\s\S]*What kind of work/.test(await p.textContent('.fd-card')) && await p.locator('.fd-pick button').count() === 5); await shot('0-ask');
        await p.click('[data-track=""]'); await p.waitForSelector('[data-fd=next]');
        ok(mode + ': the Front Desk greets a new trainee by name', /Welcome, Nora!/.test(await p.textContent('.fd-card')) && await p.evaluate(() => document.activeElement.dataset.fd === 'next')); await shot('0-hello');
        await p.keyboard.press('Shift+Tab'); ok(mode + ': the keyboard stays in the tour', await p.evaluate(() => !!document.activeElement.closest('#fd')));
        await p.click('[data-fd=next]'); const seen = [];
        for (let i = 0; i < 10 && await p.$('.fd-hole'); i++) {
            await p.waitForTimeout(300); seen.push(await p.textContent('#fd-h'));
            const g = await p.evaluate(() => { const r = (s) => document.querySelector(s).getBoundingClientRect(), h = r('.fd-hole'), k = r('.fd-card'); const v = document.querySelector('#vcc-btn'), hp = /Help/.test(document.querySelector('#fd-h').textContent) ? v.getBoundingClientRect() : null; return { on: (!hp || h.bottom >= hp.bottom) && h.top >= 0 && h.bottom <= innerHeight + 1 && h.height > 30 && h.width > 40, card: k.top >= 0 && k.bottom <= innerHeight + 1 && k.left >= 0 && k.right <= innerWidth + 1, over: Math.max(0, Math.min(h.bottom, k.bottom) - Math.max(h.top, k.top)) * Math.max(0, Math.min(h.right, k.right) - Math.max(h.left, k.left)) / (h.width * h.height) }; });
            ok(`${mode}, "${seen.at(-1)}": the part and its words are both on the screen (${JSON.stringify(g)})`, g.on && g.card && g.over < 0.35); await shot(seen.length);
            await p.click('[data-fd=next]');
        }
        ok(`${mode}: six stops (${seen.join(' | ')})`, seen.length === 6 && /Your next step/.test(seen[0]) && /Help/.test(seen[5]));
        ok(mode + ': it ends at lesson 1', /all set[\s\S]*VA Foundations 1[\s\S]*Start lesson 1/.test(await p.textContent('.fd-card'))); await shot('7-end');
        await p.click('[data-fd=close]');
        const vis = () => p.evaluate(() => ['#idx-go', '#idx-nudge', '#idx-free', '#practice-tools', '#niche-tools', '#fd-more'].map((s) => { const e = document.querySelector(s); return !!e && e.getClientRects().length > 0; }));
        ok(mode + ': the page is calm: one start button, tools behind one button', String(await vis()) === 'true,false,false,false,false,true'); await shot('8-calm');
        await p.click('#fd-more'); ok(mode + ': all the tools, one press away', String((await vis()).slice(3)) === 'true,true,false');
        await p.reload(); await p.waitForSelector('#fd-again'); await p.waitForTimeout(300); ok(mode + ': it does not open by itself twice', !await p.$('#fd'));
        await p.click('#fd-again'); await p.keyboard.press('Escape'); ok(mode + ': it opens again when asked, and Esc closes it', !await p.$('#fd'));
        await p.click('#fd-again'); await p.click('[data-fd=lesson]'); await p.waitForURL(/deck\.html/); ok(mode + ': its button opens lesson 1', p.url().includes(L1));
        kind = 'continue'; await p.goto(B + '/programs.html'); await p.evaluate(() => localStorage.removeItem('tvc_front_desk:nora')); await p.reload(); await p.waitForSelector('#fd-again'); await p.waitForTimeout(300);
        ok(mode + ': someone who has started sees every tool and is not interrupted', !await p.$('#fd') && (await vis())[3] && (await vis())[4]);
        await c.close();
    }));
    await b.close(); srv.close();
    if (bad) { console.error(`${bad} of ${n} checks failed`); process.exit(1); } console.log(`✓ the Front Desk tour works on a phone and a desktop (${n} checks)`);
});
