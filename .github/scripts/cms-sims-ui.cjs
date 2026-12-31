// The client management simulators in a browser: a signed-in trainee works one graded task in each system by clicking and typing, as
// they would, and it scores 100 and reaches /api/sim-results; the work is still there after a reload; another person on the same
// browser never sees it; and no screen of any system throws or scrolls a phone sideways.
// Usage: node .github/scripts/cms-sims-ui.cjs   (from the repository root; needs `npm i playwright`; SHOTS=<folder> keeps screenshots;
// PART=tasks | tasks2 | tasks3 | desktop | phone runs that part alone, so the parts can run side by side)
const { chromium } = require('playwright');
const http = require('http'); const fs = require('fs'); const path = require('path');
const ROOT = process.cwd(), SHOTS = process.env.SHOTS, PART = process.env.PART || '';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png' };
let user = { username: 'acruz', fullName: 'Ana Cruz', userType: 'Trainee', batchId: 'B250926' }, posts = [];
const server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x'), send = (o) => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); };
    if (u.pathname === '/api/me') return send({ success: true, user });
    if (u.pathname === '/api/heartbeat') return send({ success: true });
    if (u.pathname === '/api/sim-results') { if (req.method !== 'POST') return send({ success: true, admin: false, results: [] }); let b = ''; req.on('data', (c) => { b += c; }); return req.on('end', () => { posts.push(JSON.parse(b)); send({ success: true }); }); }
    if (u.pathname.startsWith('/api/')) return send({ success: false, error: 'offline test' });
    const f = path.join(ROOT, decodeURIComponent(u.pathname));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f));
});
let bad = 0; const fail = (m) => { bad++; console.log('  FAIL ' + m); };
(async () => {
    await new Promise((r) => server.listen(0, r));
    const base = `http://localhost:${server.address().port}/simulators/`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await ctx.route((x) => !/^(localhost|127\.0\.0\.1)$/.test(x.hostname), (r) => r.abort());
    const p = await ctx.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', (e) => fail('page error: ' + e.message));
    const shot = async (n, full) => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, n + '.png'), fullPage: !!full }); };
    const D = (js) => p.evaluate((j) => { const D = CMS.store.D; return eval(j); }, js);
    const start = async (page, t) => { await p.goto(base + page + '.html'); await p.click(`[data-act="start"][data-t="${t}"]`); };
    const nav = (l) => p.click(`.cc-nav button:has-text("${l}")`), btn = (l) => p.click(`.cc-body button:text-is("${l}")`), tab = (l) => p.click(`.cc-tabs button:has-text("${l}")`), rec = (l) => p.click(`.cc-body a.cc-link:text-is("${l}")`);
    const fill = async (o) => { for (const [k, v] of Object.entries(o)) { const el = p.locator(`.cc-dialog [name="${k}"]`); if (await el.evaluate((e) => e.tagName) === 'SELECT') await el.selectOption({ label: v }); else await el.fill(v); } await p.click('.cc-dialog button.primary'); await p.waitForSelector('.cc-dialog', { state: 'detached' }).catch(async () => fail('the form was not accepted: ' + await p.locator('.cc-err').innerText().catch(() => '?'))); };
    const done = async (name) => { await p.click('[data-act="submit"]'); await p.waitForSelector('.cc-result'); await p.waitForTimeout(250); const s = await p.locator('.cc-result .sim-score').innerText(), miss = await p.locator('.cc-result li.no').allInnerTexts(); if (s !== '100%') fail(`${name}: scores ${s}: ${miss.join(' | ')}`); const r = posts[posts.length - 1]; if (!r || r.score !== 100 || (r.who || {}).name !== 'Ana Cruz') fail(`${name}: the score didn't reach the trainee's record: ${JSON.stringify(r).slice(0, 200)}`); await shot('done-' + name); };

    if (!PART || PART === 'tasks') {
    // 🟢 PETITION: send the questionnaire and request documents
    await p.goto(base + 'petition-circle.html'); await p.waitForSelector('.cc-tasks'); await p.waitForTimeout(400); await shot('start-petition', true);
    await start('petition-circle', 2); await shot('home-petition'); let due = await D('D.wd(10)');
    await nav('Matters'); await rec('Kowalczyk – N-400'); await tab('Questionnaires'); await btn('Add');
    await fill({ template: 'N-400 client questionnaire', contact: 'Daniel Kowalczyk', lang: 'Polish' }); await rec('N-400 client questionnaire'); await btn('Send to the client’s portal');
    await p.click('[data-act="back"]'); await tab('Documents'); for (const name of ['Green card, front and back', 'Passport travel pages', 'Tax transcripts, last 5 years']) { await btn('Add'); await fill({ name, status: 'Requested', due }); }
    await shot('rec-petition'); await p.click('.cc-steps button:text-is("Gathering documents")'); await tab('Communications'); await btn('Email');
    await p.selectOption('#cc-tpl', { label: 'Document request' }); await p.click('.cc-dialog button.primary'); if (!/brackets/.test(await p.locator('.cc-err').innerText())) fail('a template with blanks left in it can be sent');
    await fill({ subject: 'Documents', body: 'Your questionnaire is in the portal. Please send your green card, passport travel pages and tax transcripts.' }); await done('petition');
    // the work is there after a reload, and not for someone else on the same browser
    await p.goto(base + 'petition-circle.html?task=2'); await p.waitForSelector('.cc-result'); await nav('Matters'); if (!await p.locator('tr:has-text("Kowalczyk – N-400"):has-text("Gathering documents")').count()) fail('the work is lost after a reload');
    user = { username: 'bsantos', fullName: 'Bea Santos', userType: 'Trainee', batchId: 'B1' }; await p.evaluate(() => sessionStorage.clear()); await p.goto(base + 'petition-circle.html?task=2'); await p.waitForSelector('.cc-app'); if (await p.locator('.cc-result').count()) fail('another person sees the first one’s work');
    user = { username: 'acruz', fullName: 'Ana Cruz', userType: 'Trainee', batchId: 'B250926' }; await p.evaluate(() => sessionStorage.clear());
    // the returned questionnaire and the form preview
    await start('petition-circle', 3); await nav('Questionnaires'); await p.click('tr:has-text("Lucía") a.cc-link'); await p.click('tr:has-text("Mailing address") [data-act="acceptAnswer"]'); if (!/260 Garden/.test(await D('CMS.store.get("contact","c2").address'))) fail('accepting an answer doesn’t update the profile'); await shot('quest-petition');
    await start('petition-circle', 8); await nav('Smart forms'); await p.click('tr:has-text("I-485") a.cc-link'); if (!await p.locator('.cc-form-page .miss').count()) fail('the form preview shows no missing field'); await shot('form-petition');

    // 🟠 LEAD: merge a duplicate, with a conflict check on the way
    await start('lead-circle', 5); await nav('Conflict check'); await p.fill('.cc-body [name="q"]', 'Harmon'); await p.click('.cc-body form[data-submit="conflictSearch"] button'); if (await p.locator('.cc-body tbody tr').count() !== 2) fail('the conflict search doesn’t find both Harmons'); await shot('conflict-lead');
    await nav('Pipeline'); await shot('board-lead'); await rec('Tobias Granger'); await btn('Merge a duplicate'); await p.locator('.cc-dialog [name="dup"]').selectOption({ index: await p.locator('.cc-dialog [name="dup"] option').evaluateAll((o) => o.findIndex((x) => /Toby Granger/.test(x.textContent))) }); await p.click('.cc-dialog button.primary');
    await btn('Edit'); await fill({ phone: '(555) 010-5244' }); await btn('Add note'); await fill({ body: 'Duplicate web form from today merged. The phone number changed.' }); await shot('rec-lead'); await done('lead');
    // dragging a card on the board
    await start('lead-circle', 8); await nav('Pipeline'); await p.dragAndDrop('.cc-card[data-id="l10"]', '.cc-col[data-drop="Contacted"]'); if (await D('CMS.store.get("lead","l10").stage') !== 'Contacted') fail('dragging a card doesn’t move the lead');

    // 🔵 MATTER: prepare a bill
    await start('matter-circle', 5); await nav('Activities'); await shot('list-matter'); await rec('Reyes: review of separation agreement'); await btn('Edit'); await fill({ matter: '00106 Reyes – employment separation' });
    await nav('Matters'); await rec('00105 Novak Design – vendor agreements'); await shot('rec-matter'); await btn('Generate draft bill'); await btn('Send for attorney approval'); await shot('bill-matter'); await nav('Matters'); await rec('00105 Novak Design – vendor agreements'); await tab('Communications'); await btn('Add note'); await fill({ body: 'Bill 1045 is ready for you: $587.00.' }); await done('matter');
    await start('matter-circle', 6); await nav('Bills'); await rec('Bill 1041'); await btn('Apply trust funds'); await p.fill('.cc-dialog [name="amount"]', '1450'); await p.click('.cc-dialog button.primary'); if (!/below zero/.test(await p.locator('.cc-err').innerText())) fail('a trust account can be overdrawn'); await p.click('.cc-dialog [data-close]'); await nav('Calendar'); await shot('cal-matter');

    // 🟣 LIEN: verify a lien
    await start('lien-circle', 4); await nav('Projects'); await rec('Vance, Orla'); await tab('Liens'); await rec('Mercy Falls Hospital · MF-55210'); await btn('Edit'); await fill({ verified: '3,740.00', status: 'Verified' }); await btn('Email'); await fill({ subject: 'Disputed charge', body: 'We dispute $1,120.00: that visit was before the accident.' });
    await nav('Projects'); await rec('Vance, Orla'); await tab('Activity feed'); await btn('Add note'); await fill({ body: 'Claimed $4,860.00, removed $1,120.00, verified $3,740.00.' }); await shot('rec-lien'); await done('lien'); await tab('Settlement breakdown'); await shot('net-lien');

    // 🔴 CLIENT: schedule across time zones
    await start('client-circle', 4); let day = await D('D.wd(3)'); await nav('Deal board'); await shot('board-client'); await rec('Verano Foods – spring campaign'); await p.click('.cc-head.sub:has-text("Meetings") button'); await fill({ title: 'Spring campaign: Verano Foods', date: day, time: '11:15', dur: '45', contact: 'Camila Duarte', location: 'Video call', agenda: 'Goals for spring\nBudget\nTimeline' }); await btn('Email'); await fill({ subject: 'Confirmed', body: 'Confirmed: 8:15 AM Pacific / 11:15 AM Eastern, by video.' }); await shot('rec-client'); await done('client');

    }
    const act = async (l, o) => { await btn(l); await fill(o); }, write = (how, body, subject) => act({ note: 'Add note', call: 'Log call', email: 'Email', text: 'Text' }[how], subject ? { subject, body } : { body });
    if (!PART || PART === 'tasks2') {
    // CAMPAIGN: schedule the approved posts
    await start('campaign-circle', 2); for (const [t, d, time] of [['Sourdough Saturday', 3, '08:00'], ['Meet the baker', 4, '12:00'], ['Cinnamon roll reel', 5, '17:30']]) { const date = await D(`D.wd(${d})`); await nav('Posts'); await rec(t); await btn('Edit'); await fill({ status: 'Scheduled', date, time }); }
    await nav('Content board'); await shot('board-campaign'); await rec('Holiday box preorder'); await write('email', 'Hello Odile, could you approve this post?', 'For your approval'); await shot('rec-campaign'); await done('campaign');
    // LEDGER: two payments, and an overpayment that is refused
    await start('ledger-circle', 3); await nav('Invoices'); await rec('Invoice 2041'); await btn('Receive payment'); await p.fill('.cc-dialog [name="amount"]', '5000'); await p.click('.cc-dialog button.primary'); if (!/more than the balance/.test(await p.locator('.cc-err').innerText())) fail('an invoice can be overpaid'); await fill({ amount: '1000', memo: 'TR-5518' }); await write('email', 'Thank you! $860.00 is still due.', 'Receipt'); await shot('rec-ledger');
    await nav('Invoices'); await rec('Invoice 2038'); await act('Receive payment', { amount: '875.50', memo: '3307' }); await done('ledger'); await nav('Bank transactions'); await shot('list-ledger');
    // REALTY: a showing
    await start('realty-circle', 3); let when = await D('D.wd(2)'); await nav('Calendar'); await p.click('.cc-body .cc-head [data-act="new"]'); await fill({ title: 'Showing: Owen Castile', kind: 'Showing', date: when, time: '14:00', dur: '45', agent: 'Dev Anand (Agent, south side)', person: 'Owen Castile', listing: '18 Larkspur Ct', notes: 'Lockbox at the side door.' }); await nav('People'); await rec('Owen Castile'); await write('text', 'You are confirmed to see 18 Larkspur Ct at 2:00 PM.'); await shot('rec-realty'); await done('realty');
    // ORDER: a return, refunded and restocked, and one that is too late
    await start('order-circle', 4); await nav('Orders'); await rec('#1047'); await act('Refund', { amount: '62', why: 'Return, less the label', product: 'Linen throw, moss', qty: '1' }); await write('email', 'We refunded $62.00.', 'Your refund'); await shot('rec-order'); await nav('Orders'); await rec('#1044'); await write('email', 'I am sorry, returns close 30 days after the order. Please use HELLO10 next time.', 'Your return'); await done('order'); await nav('Products'); await shot('list-order');
    // SUPPORT: merge two tickets
    await start('support-circle', 4); await nav('Tickets'); await shot('list-support'); await rec('#498 Hub will not connect'); await btn('Merge a duplicate'); await p.locator('.cc-dialog [name="dup"]').selectOption({ index: await p.locator('.cc-dialog [name="dup"] option').evaluateAll((o) => o.findIndex((x) => /#499/.test(x.textContent))) }); await p.click('.cc-dialog button.primary');
    await write('note', 'Red light. Serial number HB-77120.'); await write('email', 'I am sorry for the wait. I have both messages. Could you unplug the hub for 30 seconds?', 'Your hub'); await btn('Edit'); await fill({ priority: 'High', status: 'Pending' }); await shot('rec-support'); await done('support');
    // CARE: move a visit
    await start('care-circle', 2); when = await D('D.wd(3)'); await nav('Appointments'); await rec('Celia Ngata · Follow-up'); await btn('Edit'); await fill({ date: when, time: '08:00' }); await nav('Clients'); await rec('Celia Ngata'); await tab('Communications'); await write('call', 'Told Celia the visit is now at 8:00 AM.', 'New time'); await shot('rec-care'); await done('care'); await nav('Schedule'); await shot('cal-care');
    }
    if (!PART || PART === 'tasks3') {
    const newTask = async (v) => { await nav('Tasks'); await p.click('.cc-body .cc-head [data-act="new"]'); await fill(v); };
    // CLAIMANT: merge a double entry
    await start('claimant-circle', 4); await nav('Claimants'); await shot('list-claimant'); await rec('Lorna Whitby'); await btn('Merge a duplicate'); await p.locator('.cc-dialog [name="dup"]').selectOption({ index: await p.locator('.cc-dialog [name="dup"] option').evaluateAll((o) => o.findIndex((x) => /Whitbey/.test(x.textContent))) }); await p.click('.cc-dialog button.primary');
    await btn('Edit'); await fill({ phone: '(555) 016-1055' }); await write('note', 'Merged a duplicate: same date of birth. Updated the phone number.'); await shot('rec-claimant'); await done('claimant');
    // ESTATE: a signing
    await start('estate-circle', 5); let day = await D('D.wd(3)'); await nav('Calendar'); await p.click('.cc-body .cc-head [data-act="new"]'); await fill({ title: 'Signing: Balogun', date: day, time: '14:30', dur: '60', who: 'Atty. Verity Moss', family: 'Balogun, Tunde and Sade', notes: 'Two witnesses needed.' }); await nav('Client files'); await rec('Balogun, Tunde and Sade'); await btn('Edit'); await fill({ signing: day }); await tab('Activity feed'); await write('email', 'Your signing is at 2:30 PM. Please bring photo ID.', 'Your signing'); await shot('rec-estate'); await done('estate');
    // DECREE: shared expenses
    await start('decree-circle', 6); await nav('Shared expenses'); await shot('list-decree'); await newTask({ title: 'Expense claim', assignee: 'Atty. Isolde Thorne', due: await D('D.wd(2)'), notes: '3 expenses, $515.00 in all. 60% is $309.00.' }); await nav('Cases'); await rec('FL-201 Naomi Prescott'); await tab('Communications'); await write('note', 'Dentist, school trip and soccer fees.'); await shot('rec-decree'); await done('decree');
    // MARK: a maintenance deadline
    await start('mark-circle', 3); await nav('Docket'); await p.click('.cc-body .cc-head [data-act="new"]'); await fill({ kind: 'Declaration of use (years 5–6)', mark: 'JUNIPER TRAIL', due: await D('D.years(1, D.add(-40))') }); await nav('Trademarks'); await rec('JUNIPER TRAIL'); await write('note', `Window opened ${await D('D.long(D.add(-40))')} and closes ${await D('D.long(D.years(1, D.add(-40)))')}.`); await write('email', 'Do you still sell coffee and tea under this name? Please send a photo of each.', 'Your trademark'); await shot('rec-mark'); await done('mark');
    // CLOSING: cash to close
    await start('closing-circle', 7); await nav('Closing files'); await rec('26-102 412 Cedar Bluff'); await shot('rec-closing'); await tab('Activity feed'); await write('email', 'We are checking the figure. Petra will call you with it.', 'Your closing'); await newTask({ title: 'Approve the cash to close', assignee: 'Petra Voss (Closing officer)', due: await D('D.today'), priority: 'High', file: '26-102 412 Cedar Bluff', notes: 'Fees $4,000.00. Cash to close $52,000.00.' }); await done('closing');
    // SITE: the page problems
    await start('site-circle', 7); for (const [t, fix] of [['Image has no description (alt text)', 'Two hikers cross a wooden bridge over a stream'], ['Broken link', '/trail-map'], ['Link says only “click here”', 'See tour prices']]) { await nav('Page check'); await rec(t); await btn('Edit'); await fill({ fix, status: 'Fixed' }); }
    await nav('Page check'); await shot('list-site'); await nav('Websites'); await rec('Mossback Trails'); await btn('Edit'); await fill({ used: '1.5' }); await tab('Communications'); await write('email', 'We described the bridge photo, fixed the map link and renamed the tour price link.', 'Three fixes'); await shot('rec-site'); await done('site'); await nav('Request board'); await shot('board-site');
    // TALENT: two interviews, in three time zones
    await start('talent-circle', 4); await nav('Candidates'); await shot('list-talent'); day = await D('D.wd(2)');
    for (const [who, time, theirs] of [['Rex Dalloway', '09:00', '11:00 AM Central'], ['Ines Rocha', '11:00', '12:00 noon Mountain']]) { await nav('Calendar'); await p.click('.cc-body .cc-head [data-act="new"]'); await fill({ title: 'Interview', cand: who, who: 'Odette Bloom (People manager)', date: day, time, dur: '45', place: 'Video' }); await nav('Candidates'); await rec(who); await tab('Activity feed'); await write('email', `Your interview is on ${await D('D.long(D.wd(2))')} at ${theirs}. It’s 45 minutes.`, 'Your interview'); await btn('Edit'); await fill({ stage: 'Interview' }); }
    await shot('rec-talent'); await done('talent');
    }
    // every screen of every system: no errors, and nothing wider than a phone
    for (const [w, h, n] of [[1440, 900, 'desktop'], [390, 844, 'phone']]) {
        if (PART && PART !== n) continue;
        await p.setViewportSize({ width: w, height: h });
        for (const s of ['petition', 'lead', 'matter', 'lien', 'client', 'campaign', 'ledger', 'realty', 'order', 'support', 'care', 'claimant', 'estate', 'decree', 'mark', 'closing', 'lemon', 'site', 'talent']) {
            await p.goto(`${base}${s}-circle.html`); await p.waitForSelector('.cc-tasks'); const wide = async (n) => { if (w < 500 && await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) fail(`${s} ${n}: scrolls a phone sideways`); };
            await wide('start'); if (w < 500) await shot('phone-start-' + s); await p.click('[data-act="free"]'); if (w < 500) await shot('phone-' + s);
            const n = await p.locator('.cc-nav button').count(); for (let i = 0; i < n; i++) { await p.locator('.cc-nav button').nth(i).click(); await wide('screen ' + i); const l = p.locator('.cc-body td.cc-main a').first(); if (await l.count()) { await l.click(); await wide('record ' + i); const t = await p.locator('.cc-tabs button').count(); for (let j = 0; j < t; j++) { await p.locator('.cc-tabs button').nth(j).click(); await wide(`record ${i} tab ${j}`); } if (w < 500 && i === 2) await shot('phone-rec-' + s); await p.locator('.cc-rec-head [data-act="edit"]').click(); await wide('form ' + i); await p.click('.cc-dialog [data-close]'); await p.waitForSelector('.cc-dialog', { state: 'detached' }); } }
            const types = await p.locator('.cc-drop button').count(); for (let i = 0; i < types; i++) { await p.click('[data-act="menu"]'); await p.locator('.cc-drop button').nth(i).click(); await p.waitForSelector('.cc-dialog'); await p.click('.cc-dialog [data-close]'); }
        }
    }
    await browser.close(); server.close();
    if (bad) { console.log(`${bad} failure(s).`); process.exit(1); }
    console.log(`Client management simulators in a browser (${PART || 'all'}): passed.`);
})().catch((e) => { console.error(e); process.exit(1); });
