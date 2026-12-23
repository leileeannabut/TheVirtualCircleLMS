// 🎯 A new trainee chooses their work and follows it: the Front Desk's question, the path on the Hub, the free first lesson, the offer
// after passing (never before), "Not now", and the button that lands on the checkout.  Run: node .github/scripts/niche-ui.cjs [shots folder]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../..'), SHOTS = process.argv[2], T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };
let bad = 0, n = 0; const ok = (m, v) => { n++; if (!v) { bad++; console.error('✗ ' + m); } };
const S1 = 'us-immigration-law-day-1', IMM = 'IMMIGRATION LAW', ME = { username: 'nora', fullName: 'Nora Vale', userType: 'Trainee', batchId: 'B1' };
const srv = http.createServer((q, r) => fs.readFile(path.join(ROOT, path.normalize(decodeURIComponent(q.url.split('?')[0]))), (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(q.url.split('?')[0])] || 'text/plain' }); r.end(e ? '' : d); })).listen(0, async () => {
    const B = `http://localhost:${srv.address().port}`, b = await chromium.launch();
    await Promise.all([['phone', { width: 390, height: 780 }], ['desktop', { width: 1366, height: 768 }]].map(async ([mode, viewport]) => {
        let niche = null, opened = false, passed = false, done = false; const TASK = () => ({ title: 'Open a new naturalization file', href: '/simulators/petition-circle.html?task=1', done });
        const c = await b.newContext({ viewport, isMobile: mode === 'phone', hasTouch: mode === 'phone', deviceScaleFactor: SHOTS ? 2 : 1 }), p = await c.newPage(); p.setDefaultTimeout(10000);
        p.on('pageerror', (e) => ok(mode + ': no page error: ' + e.message, false));
        await c.route((u) => !u.href.startsWith(B), (r) => r.abort());
        await c.addInitScript((s) => { for (const k of [localStorage, sessionStorage]) k.setItem('TVC_SESSION_V1', JSON.stringify(s)); }, ME);
        await c.route('**/api/**', (r) => { const q = r.request(), u = q.url(), J = (o, status) => r.fulfill({ status: status || 200, contentType: 'application/json', body: JSON.stringify(o) });
            if (/\/api\/me(\?|$)/.test(u)) return J({ success: true, user: ME });
            if (/api\/niche/.test(u)) { niche = q.postDataJSON().track; return J({ success: true, track: niche, slug: niche ? S1 : '' }); }
            if (/my-path/.test(u)) { const N = niche ? { track: niche, slug: S1, title: 'US Immigration Law Day 1', opened, passed, lessons: 3, passedCount: passed ? 1 : 0, unlocked: false, task: TASK() } : null;
                return J({ success: true, lessons: opened ? { [S1]: { opened: true, best: passed ? 90 : null, passed } } : {}, niche: N, next: { slug: 'us-immigration-law-day-2', title: 'Day 2', open: false },
                    card: passed && !done ? { kind: 'task', title: TASK().title, href: TASK().href, from: 'US Immigration Law Day 1' } : { kind: opened ? 'next' : 'start', slug: N ? S1 : 'va-foundations-01-welcome-to-the-va-world', title: N ? N.title : 'VA Foundations 1', from: 'x' },
                    offer: passed ? { track: niche, left: ['US Immigration Law Day 2', 'US Immigration Law Day 3'], task: TASK() } : null }); }
            if (/api\/topics/.test(u)) return J({ success: true, topics: [{ key: 'VA FOUNDATIONS', name: 'VA Foundational Suite', sort_order: 1 }, { key: IMM, name: 'Immigration Law Suite', sort_order: 2 }, { key: 'BOOKKEEPING', name: 'Bookkeeping Suite', sort_order: 3 }], access: [], programs: [] });
            if (/api\/facilitated/.test(u)) return J({ success: true, fee: 100000, days: [], times: [], taken: [], mine: [] });
            if (/api\/unlocks/.test(u)) return J({ success: true, suite: { status: '' }, lessons: niche ? { [S1]: 'Approved' } : {}, lessonLinks: {} });
            if (/api\/payments/.test(u)) return J({ success: true, mine: [], prices: { ['topic:' + IMM]: { php: 29900, usd: 599 }, 'topic:BOOKKEEPING': { php: 29900, usd: 599 } }, settings: { methods: { gcash: { method: 'GCash', currency: 'PHP', name: 'N•• V••', number: '•••• 1234' } } } });
            if (/api\/kc/.test(u) && q.method() === 'POST') { passed = q.postDataJSON().answers.q1 === 1; return J({ success: true, score: passed ? 100 : 0, passed, correct: passed ? 1 : 0, total: 1, pass: 80, saved: true, review: [{ q: 'Q', right: passed, chosenText: 'A', answerText: 'A' }], mine: { attempts: 1, best: 100, passed } }); }
            if (/api\/kc/.test(u)) return J({ success: true, pass: 80, total: 1, questions: [{ id: 'q1', q: 'Which form?', options: [{ id: 1, text: 'N-400' }, { id: 2, text: 'W-2' }] }], mine: { attempts: 0 } });
            return J({ success: true, results: [] }); });
        const shot = async (x) => { if (SHOTS) { await p.waitForTimeout(400); await p.screenshot({ path: path.join(SHOTS, `n-${mode}-${x}.png`) }); } };
        const fits = () => p.evaluate(() => { const r = document.querySelector('.fd-card').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight + 1 && r.left >= 0 && r.right <= innerWidth + 1; });

        await p.goto(B + '/programs.html'); await p.click('[data-fd=on]'); await p.waitForSelector('#fd .fd-pick'); ok(mode + ': the question fits the screen', await fits());
        await p.click('[data-work="1"]'); ok(mode + ': then the kinds of law firm, on one screen', await p.locator('[data-track]').count() === 7 && await fits()); await shot('1-pick');
        await p.click(`[data-track="${IMM}"]`); await p.waitForSelector('[data-fd=lesson]');
        ok(mode + ': it says the first lesson is open, free', /Good choice, Nora![\s\S]*Immigration[\s\S]*free/.test(await p.textContent('.fd-card'))); await shot('2-chosen');
        await p.click('[data-fd=close]'); await p.waitForSelector('.nf-path');
        ok(mode + ': the Hub shows their path', /Your path: Immigration[\s\S]*Free lesson[\s\S]*Practice task[\s\S]*3 lessons[\s\S]*Certificate/.test(await p.textContent('.nf-path')) && (await p.getAttribute('#idx-go', 'href')).includes(S1));
        ok(mode + ': the Suite they chose is the one shown, with its first lesson open', /Immigration Law Suite/.test(await p.textContent('#tp-detail')) && await p.locator('#tp-detail .tp-ll li.op').count() === 1 && await p.isHidden('#fd-choose')); await shot('3-path');
        await p.evaluate(() => pickTraining('BOOKKEEPING')); ok(mode + ': another Suite can still be the free one, until a lesson is opened', /Try lesson 1 free/.test(await p.textContent('#tp-detail')));
        opened = true; await p.reload(); await p.waitForSelector('.nf-path'); await p.evaluate(() => pickTraining('BOOKKEEPING')); ok(mode + ': and not after', !/Try lesson 1 free/.test(await p.textContent('#tp-detail')));

        // the lesson: no offer on a fail, one on a pass
        await p.goto(`${B}/decks/deck.html?d=${S1}&from=hub`); await p.waitForFunction(() => document.querySelector('#dk-stage .slide, #dk-stage .sl, #dk-stage section'));
        const take = async (o) => { await p.click(`.kc-opt[data-o="${o}"]`); await p.click('[data-k=submit]'); await p.waitForSelector('.kc-result'); };
        await p.evaluate(() => { const a = document.createElement('button'); a.dataset.kc = '1'; document.getElementById("dk-stage").appendChild(a); a.click(); a.remove(); });
        await p.waitForSelector('.kc-opt'); await take(2); await p.waitForTimeout(400); ok(mode + ': no offer after a fail', !await p.$('.nf-offer'));
        await p.click('[data-k=again]'); await p.waitForSelector('.kc-opt'); await take(1); await p.waitForSelector('.nf-offer');
        const o = await p.textContent('.nf-offer'); ok(mode + ': after a pass: what is in the Suite and what it costs', /Day 2[\s\S]*Day 3[\s\S]*pay once[\s\S]*₱299 · \$5\.99/.test(o) && !/hurry|only today|last chance|left!/i.test(o));
        ok(mode + ': and the free practice task is the gold button', /Now try it for real/.test(await p.textContent('.kc-nav a.gold'))); await p.locator('.nf-offer').scrollIntoViewIfNeeded(); await shot('4-offer');
        await p.click('.nf-offer button'); ok(mode + ': "Not now" closes it', !await p.$('.nf-offer'));
        await p.click('[data-k=again]'); await p.waitForSelector('.kc-opt'); await take(1); await p.waitForTimeout(500); ok(mode + ': and it stays away for the day', !await p.$('.nf-offer'));

        // the Hub after it, and the button's landing place
        await p.goto(B + '/programs.html'); await p.waitForSelector('.nf-path'); ok(mode + ': the Hub sends them to the practice task', /practice task/i.test(await p.textContent('#idx-go')) && /Unlock the other 2 lessons/.test(await p.textContent('.nf-path'))); await shot('5-hub');
        await p.click('.nf-path > a'); await p.waitForSelector('#vc-co.open'); ok(mode + ': one press opens the checkout for that Suite', /Immigration Law Suite/.test(await p.textContent('#vc-co')) && !/unlock=1/.test(p.url())); await shot('6-pay');
        // the simulator's offer
        done = true; await p.evaluate(() => localStorage.removeItem('tvc_offer_off:IMMIGRATION LAW')); await p.goto(B + '/simulators/petition-circle.html?task=1'); await p.waitForSelector('[data-act=submit]');
        await p.evaluate(async () => { const s = document.createElement('script'); s.src = '/niche.js'; await new Promise((k) => { s.onload = k; document.head.appendChild(s); }); const h = document.createElement('div'); h.id = 't-h'; document.body.appendChild(h); await VCNiche.offer(h, 'task'); });
        ok(mode + ': after the practice task it says so', /You just did real VA work/.test(await p.textContent('#t-h')));
        await c.close();
    }));
    await b.close(); srv.close();
    if (bad) { console.error(`${bad} of ${n} checks failed`); process.exit(1); } console.log(`✓ choosing the work, the path and the offer work on a phone and a desktop (${n} checks)`);
});
