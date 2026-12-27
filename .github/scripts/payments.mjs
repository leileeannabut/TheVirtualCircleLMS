// 💰 Payments and financials (functions/api/payments.js): payment is per Suite (never per lesson); a subscriber pays by GCash,
// bank transfer, Wise or PayPal and sees the accounts masked only; then submits the reference for a priced Suite; the Master
// Account verifies it (the item unlocks), rejects it, or refunds it (locked again); offline payments are recorded as Verified;
// prices and the GCash details are the Master Account's to set; the ledger and summary are the Master Account's only.
// 📧 GoTyme, and the Master Account's "payment to check" email (functions/_payment-notify.js) with its two signed one-click
// links (functions/api/payment-decision.js): opening one changes nothing; its button approves exactly as Verify does, or rejects;
// a reused, expired, changed or wrong link, or a payment already decided, changes nothing; no mail set up = no email, nothing breaks.
// Run: node --no-warnings .github/scripts/payments.mjs   (from the repository root)
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pay-'));
const put = (name, text) => { const p = path.join(tmp, name); fs.writeFileSync(p, text); return pathToFileURL(p).href; };
const utilsUrl = put('_utils.mjs', fs.readFileSync('functions/_utils.js', 'utf8'));
const dtUrl = put('_deck-tracks.mjs', fs.readFileSync('functions/_deck-tracks.js', 'utf8'));
const pwUrl = put('_paywall.mjs', fs.readFileSync('functions/_paywall.js', 'utf8').replace("'./_deck-tracks.js'", `'${dtUrl}'`));
const salesUrl = put('_sales.mjs', fs.readFileSync('functions/_sales.js', 'utf8'));
const promoUrl = put('_promo.mjs', fs.readFileSync('functions/_promo.js', 'utf8').replace("'./_sales.js'", `'${salesUrl}'`));
const pw = await import(pwUrl);
const emailUrl = put('_email.mjs', fs.readFileSync('functions/_email.js', 'utf8'));
const notifyUrl = put('_payment-notify.mjs', fs.readFileSync('functions/_payment-notify.js', 'utf8').replace("'./_utils.js'", `'${utilsUrl}'`).replace("'./_email.js'", `'${emailUrl}'`));
const payUrl = put('payments.mjs', fs.readFileSync('functions/api/payments.js', 'utf8').replace("'../_facilitated.js'", `'${new URL('../../functions/_facilitated.js', import.meta.url).href}'`).replace("'../_utils.js'", `'${utilsUrl}'`).replace("'../_paywall.js'", `'${pwUrl}'`).replace("'../_promo.js'", `'${promoUrl}'`).replace("'../_sales.js'", `'${salesUrl}'`).replace("'../_payment-notify.js'", `'${notifyUrl}'`).replace("'../_email.js'", `'${emailUrl}'`));
const api = await import(payUrl);
const decision = await import(put('payment-decision.mjs', fs.readFileSync('functions/api/payment-decision.js', 'utf8').replace("'../_utils.js'", `'${utilsUrl}'`).replace("'./payments.js'", `'${payUrl}'`).replace("'../_payment-notify.js'", `'${notifyUrl}'`).replace("'../_email.js'", `'${emailUrl}'`)));
const notify = await import(notifyUrl);
// 📧 Postmark, stubbed: every message the portal sends is kept here (nothing leaves the machine)
const mail = [], attemptMail = [];
globalThis.fetch = async (url, init = {}) => {
    if (String(url).startsWith('https://api.postmarkapp.com/')) { const m = JSON.parse(init.body); (m.Tag === 'payment-attempt' ? attemptMail : mail).push(m); return new Response(JSON.stringify({ ErrorCode: 0, MessageID: 'm' + mail.length }), { status: 200 }); }
    throw new Error('no network in this check: ' + url);
};
const u = await import(utilsUrl);
const { DECK_TRACKS } = await import(dtUrl);

const sql = new DatabaseSync(':memory:');
sql.exec(`CREATE TABLE users (id TEXT, username TEXT, status TEXT, user_type TEXT);
CREATE TABLE heartbeats (username TEXT PRIMARY KEY, full_name TEXT, batch_id TEXT, user_type TEXT, current_case TEXT, last_seen TEXT);
CREATE TABLE site_state (id INTEGER PRIMARY KEY, locked INTEGER, locked_by_batch TEXT, paused INTEGER);
CREATE TABLE activity_log (actor_username TEXT, actor_batch TEXT, action TEXT, details TEXT);
CREATE TABLE topics (key TEXT PRIMARY KEY, name TEXT, sort_order INTEGER, payment_url TEXT);
CREATE TABLE trainee_topic_access (trainee_username TEXT, topic_key TEXT, status TEXT, requested_at TEXT, decided_at TEXT, decided_by TEXT, PRIMARY KEY (trainee_username, topic_key));
INSERT INTO topics VALUES ('CM TRAINING','Case Management Suite',4,NULL), ('EA  PA TRAINING-OUTSOURCED MANP','EA / PA Suite',2,NULL);
INSERT INTO users VALUES ('1','ann','Approved','Trainee'), ('2','bob','Approved','Trainee'), ('3','boss','Approved','Admin');`);
const stmt = (q) => { let a = []; const o = { bind: (...x) => { a = x; return o; }, run: async () => { const r = sql.prepare(q).run(...a); return { meta: { changes: r.changes, last_row_id: Number(r.lastInsertRowid) } }; }, first: async () => sql.prepare(q).get(...a) || null, all: async () => ({ results: sql.prepare(q).all(...a) }) }; return o; };
const env = { DB: { prepare: stmt }, TRAINING_DB: { prepare: stmt }, SESSION_SECRET: 'test-secret' };

let failed = 0;
const check = (ok, what) => { console.log((ok ? 'PASS ' : 'FAIL ') + what); if (!ok) failed++; };
const S = (username, userType) => ({ username, userType, batchId: 'B1' });
const ann = S('ann', 'Trainee'), bob = S('bob', 'Trainee'), boss = S('boss', 'Admin'), master = S(u.MASTER_USERNAME, 'Admin');
for (const s of [ann, bob, boss, master]) await u.upsertSessionHeartbeat(env.DB, { username: s.username, fullName: s.username, batchId: 'B1', userType: s.userType });
const call = async (who, method, body, qs = '') => {
    const cookie = 'tvc_session=' + await u.createSessionToken({ ...who, fullName: who.username }, env.SESSION_SECRET);
    const request = new Request('https://portal.example/api/payments' + qs, { method, headers: { Cookie: cookie, Origin: 'https://portal.example', 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    const res = await (method === 'GET' ? api.onRequestGet : api.onRequestPost)({ request, env });
    return { status: res.status, body: await res.json() };
};
// 🛡 paying is two steps now: START (this attempt's code and exact amount), then SUBMIT with the code, the reference, the account
// paid from and a receipt screenshot. Each receipt here is a different tiny PNG (the same image twice is refused).
let receiptN = 0;
const receiptOf = (n) => 'data:image/png;base64,' + Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, n & 255, (n >> 8) & 255]).toString('base64');
const SENDER = { GCash: '0917 555 0001', GoTyme: '0917 555 0002', 'Bank transfer': 'Juan Dela Cruz', Wise: 'Bob Smith', PayPal: 'bob@pp.example' };
const lastStart = {};
const pay = async (who, body, extra = {}) => {
    const st = await call(who, 'POST', { action: 'START', item: body.item, method: body.method });
    lastStart[who.username] = st;
    if (st.status !== 200) return st;
    return call(who, 'POST', { action: 'SUBMIT', code: st.body.code, sender: SENDER[body.method], receipt: receiptOf(++receiptN), ...body, ...extra });
};
const cm = Object.keys(DECK_TRACKS).filter(s => DECK_TRACKS[s] === 'CM TRAINING');

// settings and prices: the Master Account's
let r = await call(boss, 'POST', { action: 'SET_PRICE', item: 'suite', php: '9999', usd: '199' });
check(r.status === 403, 'an ordinary admin cannot set prices');
r = await call(master, 'POST', { action: 'SET_PRICE', item: 'suite', php: '9,999', usd: '199.50' });
check(r.status === 200 && r.body.php === 999900 && r.body.usd === 19950, 'the Master Account prices the Full Suite (₱9,999 / $199.50)');
await call(master, 'POST', { action: 'SET_PRICE', item: 'topic:CM TRAINING', php: '2500', usd: '49' });
r = await call(master, 'POST', { action: 'SET_PRICE', item: 'lesson:' + cm[0], php: '600' });
check(r.status === 404, 'a single lesson (day) cannot be priced: payment is per Suite');
r = await call(master, 'POST', { action: 'SET_PRICE', item: 'suite', php: 'abc' });
check(r.status === 400, 'a price must be a number');
const QR = 'data:image/png;base64,iVBORw0KGgo=';
r = await call(master, 'POST', { action: 'SET_SETTINGS', gcash: { name: 'Leila Founder', number: '0917 123 4567', qr: QR }, bank: { bank: 'BDO', name: 'Leila Founder', number: '001234567890', qr: QR },
    wise: { name: 'Leila Founder', email: 'leila@wise.example', link: 'https://wise.com/pay/me/leilaf' }, paypal: { email: 'leila@pp.example', link: 'https://paypal.me/leilaf' } });
check(r.status === 200 && r.body.settings.methods.gcash.number === '09171234567' && r.body.settings.methods.bank.number === '001234567890', 'the Master Account sets GCash, bank, Wise and PayPal (and sees them in full)');
r = await call(master, 'POST', { action: 'SET_SETTINGS', gcash: { number: '12345' } });
check(r.status === 400, 'a wrong GCash number is refused');
r = await call(master, 'POST', { action: 'SET_SETTINGS', paypal: { link: 'http://paypal.me/x' } });
check(r.status === 400, 'a payment link must be https');
r = await call(ann, 'GET');
const m = r.body.settings.methods;
check(Object.keys(m).join() === 'gcash,bank,wise,paypal', 'a subscriber sees the four ways to pay');
check(m.gcash.number === '0917 ••• •567' && m.bank.number === '0012 ••• •890', `account numbers are masked (${m.gcash.number}, ${m.bank.number})`);
// (Wise is a bank transfer: the sender needs the account's own name and details, so those are shown for Wise only)
check(Object.entries(m).every(([k, x]) => x.name === (k === 'wise' ? 'Leila Founder' : 'TVC Learning Suite')) && r.body.settings.payeeName === 'TVC Learning Suite', 'every account shows as paid to TVC Learning Suite, except Wise, which shows its account name');
check(Object.values(m).every((x) => !('email' in x)), 'no account email reaches a subscriber');
const notWise = JSON.stringify({ ...r.body, settings: { ...r.body.settings, methods: { ...m, wise: undefined } } });
check(!notWise.includes('1234567') && !/leila@|Leila|L\*+ F\./.test(notWise) && !/leila@/.test(JSON.stringify(r.body)), 'outside the Wise transfer details, the owner\'s name and full numbers never reach a subscriber, and no email does anywhere');
r = await call(master, 'POST', { action: 'SET_SETTINGS', payeeName: '  TVC   Learning Hub ' });
check(r.status === 200 && r.body.settings.payeeName === 'TVC Learning Hub' && r.body.settings.methods.gcash.name === 'Leila Founder', 'the Master Account renames the payee and still sees the real account name');
r = await call(ann, 'GET');
check(r.body.settings.methods.gcash.name === 'TVC Learning Hub', 'subscribers see the new payee name');
r = await call(master, 'POST', { action: 'SET_SETTINGS', payeeName: '' });
r = await call(ann, 'GET');
check(r.body.settings.methods.paypal.name === 'TVC Learning Suite', 'a blank payee name falls back to TVC Learning Suite');
check(r.body.prices.suite.php === 999900 && !r.body.ledger, 'a subscriber sees prices, not the ledger');
r = await call(master, 'POST', { action: 'SET_PRICE', item: 'topic:CM TRAINING', php: '299', phpWas: '499', usd: '49' });
check(r.status === 200 && r.body.php === 29900 && r.body.phpWas === 49900 && r.body.usdWas === null, 'the Master Account sets a discount: ₱299, was ₱499');
r = await call(ann, 'GET');
check(r.body.prices['topic:CM TRAINING'].phpWas === 49900 && r.body.prices['topic:CM TRAINING'].php === 29900, 'subscribers see the original price next to the discounted one');
r = await call(master, 'POST', { action: 'SET_PRICE', item: 'topic:CM TRAINING', php: '299', usd: '49' });
check(r.body.phpWas === 49900, 'saving without an original price keeps it');
r = await call(master, 'POST', { action: 'SET_PRICE', item: 'topic:CM TRAINING', php: '599', usd: '49' });
check(r.body.phpWas === null, 'an original price below the price is not shown as a discount');
r = await call(master, 'POST', { action: 'SET_PRICE', item: 'topic:CM TRAINING', php: '2500', phpWas: '', usd: '49' });
check(r.body.php === 250000 && r.body.phpWas === null, 'clearing the original price ends the discount');
r = await call(ann, 'GET', null, '?view=ledger');
check(r.status === 403, 'a subscriber cannot open the ledger');
r = await call(boss, 'GET', null, '?view=ledger');
check(r.status === 403, 'an ordinary admin cannot open the ledger');

// a subscriber pays
r = await pay(ann, { item: 'lesson:' + cm[0], method: 'GCash', reference: '1009876543210' });
check(r.status === 404, 'a single lesson cannot be bought');
r = await pay(ann, { item: 'topic:CM TRAINING', method: 'Venmo', reference: '1009876543210' });
check(r.status === 400, 'only the payment methods set up are taken');
r = await pay(ann, { item: 'topic:CM TRAINING', method: 'GCash', reference: '12345' });
check(r.status === 400, 'a GCash reference must be 13 digits');
r = await pay(ann, { item: 'topic:EA  PA TRAINING-OUTSOURCED MANP', method: 'GCash', reference: '1009876543219' });
check(r.status === 400, 'a Suite with no price cannot be paid');
r = await pay(ann, { item: 'topic:CM TRAINING', method: 'GCash', reference: '1009 876 543 210', payerName: 'Ann' });
check(r.status === 200 && r.body.status === 'Submitted', 'a subscriber submits a GCash payment for a Suite');
const topicGcash = r.body.id;
check(!(await pw.trackUnlocked(env, ann, 'CM TRAINING')), 'a submitted payment does not unlock anything yet');
r = await pay(ann, { item: 'topic:CM TRAINING', method: 'Bank transfer', reference: 'BDO-998877' });
check(r.status === 409, 'a second payment for the same Suite while one is being confirmed is refused');
r = await pay(bob, { item: 'suite', method: 'GCash', reference: '1009876543210' });
check(r.status === 409, 'a reference number cannot be used twice');
r = await pay(bob, { item: 'suite', method: 'PayPal', reference: 'pp-7788aa' });
check(r.status === 200, 'a subscriber pays the Full Suite in dollars by PayPal');
const suitePay = r.body.id;
r = await call(boss, 'POST', { action: 'VERIFY', id: topicGcash });
check(r.status === 403, 'an ordinary admin cannot verify a payment');

// the Master Account verifies, rejects, refunds
r = await call(master, 'POST', { action: 'VERIFY', id: topicGcash });
check(r.status === 200 && (await Promise.all(cm.map(s => pw.lessonUnlocked(env, ann, s)))).every(Boolean), 'a verified payment opens the whole Suite at once');
check(!(await pw.trackUnlocked(env, ann, 'EA  PA TRAINING-OUTSOURCED MANP')), 'only that Suite');
r = await call(master, 'POST', { action: 'VERIFY', id: topicGcash });
check(r.status === 409, 'a payment cannot be verified twice');
r = await call(master, 'POST', { action: 'REJECT', id: suitePay, note: 'no such transfer' });
check(r.status === 200 && !(await pw.suiteUnlocked(env, bob)), 'a rejected payment unlocks nothing');
r = await pay(bob, { item: 'suite', method: 'Wise', reference: 'PP-7788AA' });
check(r.status === 200, 'after a rejection the subscriber can submit again (the rejected reference is free again)');
r = await call(master, 'POST', { action: 'VERIFY', id: r.body.id });
check(r.status === 200 && await pw.suiteUnlocked(env, bob) && await pw.lessonUnlocked(env, bob, cm[2]), 'a verified Full Suite payment opens everything');
r = await call(master, 'POST', { action: 'REFUND', id: topicGcash, note: 'refund asked' });
check(r.status === 200 && !(await pw.trackUnlocked(env, ann, 'CM TRAINING')) && !(await pw.lessonUnlocked(env, ann, cm[0])), 'a refund locks the Suite again');

// an offline payment
r = await call(master, 'POST', { action: 'RECORD', username: 'bob', item: 'topic:EA  PA TRAINING-OUTSOURCED MANP', currency: 'PHP', amount: '1,500', method: 'Cash', note: 'paid at the office' });
check(r.status === 200, 'the Master Account records a cash payment');

// the ledger and summary
r = await call(master, 'GET', null, '?view=ledger');
const s = r.body.summary;
check(mail.length === 0, 'with no mail set up (no POSTMARK_SERVER_TOKEN / EMAIL_FROM), submitting sends nothing and still works');
check(r.status === 200 && r.body.ledger.length === 4, 'the ledger lists every payment, the rejected one too (4)');
// (a payment's amount is its attempt's exact amount: the price plus the few centavos / cents that made it its own)
const L = r.body.ledger, ver = L.filter((p) => p.status === 'Verified' && p.amount > 0);
const sum = (rows, c) => rows.filter((p) => p.currency === c).reduce((t, p) => t + p.amount, 0);
const bobWise = L.find((p) => p.username === 'bob' && p.method === 'Wise' && p.status === 'Verified');
check(s.all.PHP === sum(ver, 'PHP') && s.all.PHP === 150000 && s.all.USD === bobWise.amount && bobWise.amount > 19950 && bobWise.amount < 19950 + 100, `revenue: ₱${s.all.PHP / 100} and $${s.all.USD / 100} verified (the Full Suite's $199.50 plus its own cents)`);
const refunded = L.find((p) => p.status === 'Refunded');
check(s.refunded.PHP === refunded.amount && refunded.amount > 250000 && refunded.amount < 250100, `refunds are counted apart (₱${refunded.amount / 100})`);
check(s.today.PHP === s.all.PHP && s.month.USD === s.all.USD, 'today and this month');
check(s.byKind.suite.USD === s.all.USD && s.byKind.topic.PHP === 150000, 'revenue by kind: Suite and Full Suite');
check(s.rejectedCount === 1 && s.byMethod.Cash && s.byMethod.Cash.PHP === 150000 && s.byMethod.Wise.count === 1, 'the summary counts rejected payments apart and splits revenue by method');
check(s.pending === 0, 'nothing pending');
r = await call(ann, 'GET');
check(r.body.mine.length === 1 && r.body.mine[0].status === 'Refunded', 'a subscriber sees their own payments');


// ---------- 📧 GoTyme, the payment email and its one-click links ----------
for (const c of ['first_name', 'mi', 'last_name', 'suffix', 'email']) sql.exec(`ALTER TABLE users ADD COLUMN ${c} TEXT`);
sql.exec(`UPDATE users SET first_name = 'Ann', last_name = 'Cruz' WHERE username = 'ann';
INSERT INTO users (id, username, status, user_type, first_name, last_name) VALUES ('5','carl','Approved','Trainee','Carl','Reyes'), ('6','dina','Approved','Trainee','Dina','Santos');`);
const carl = S('carl', 'Trainee'), dina = S('dina', 'Trainee');
for (const x of [carl, dina]) await u.upsertSessionHeartbeat(env.DB, { username: x.username, fullName: x.username, batchId: 'B1', userType: 'Trainee' });
r = await call(master, 'POST', { action: 'SET_SETTINGS', gotyme: { number: '12' } });
check(r.status === 400, 'a wrong GoTyme account number is refused');
r = await call(master, 'POST', { action: 'SET_SETTINGS', gotyme: { name: 'Leila Founder', number: '0123 4567 8901', qr: QR } });
check(r.status === 200 && r.body.settings.methods.gotyme.number === '012345678901' && r.body.settings.methods.gotyme.method === 'GoTyme', 'the Master Account sets up GoTyme (and sees it in full)');
r = await call(ann, 'GET');
check(r.body.settings.methods.gotyme && r.body.settings.methods.gotyme.number === '0123 ••• •901' && r.body.settings.methods.gotyme.currency === 'PHP' && !JSON.stringify(r.body.settings.methods.gotyme).includes('Leila'),
    'a subscriber sees GoTyme in pesos, masked and paid to the payee name');

const payRow = (id) => sql.prepare(`SELECT * FROM payments WHERE id = ?`).get(id);
const accessRow = (who, key) => sql.prepare(`SELECT * FROM trainee_topic_access WHERE trainee_username = ? AND topic_key = ?`).get(who, key);
const logCount = () => sql.prepare(`SELECT COUNT(*) AS n FROM activity_log`).get().n;
const snapshot = () => JSON.stringify([sql.prepare(`SELECT * FROM payments ORDER BY id`).all(), sql.prepare(`SELECT * FROM trainee_topic_access ORDER BY trainee_username, topic_key`).all(),
    sql.prepare(`SELECT * FROM suite_access ORDER BY trainee_username`).all(), sql.prepare(`SELECT * FROM referrals ORDER BY referred`).all(), logCount()]);
let ipN = 0;
const dcall = async (method, link, { origin = 'https://portal.example', who = null, ip } = {}) => {
    const headers = { 'CF-Connecting-IP': ip || '10.1.0.' + (++ipN % 250) };
    if (method === 'POST' && origin) headers.Origin = origin;
    if (who) headers.Cookie = 'tvc_session=' + await u.createSessionToken({ ...who, fullName: who.username }, env.SESSION_SECRET);
    if (method === 'POST') headers['Content-Type'] = 'application/x-www-form-urlencoded';
    const request = new Request(link, { method, headers, body: method === 'POST' ? '' : undefined });
    const res = await (method === 'GET' ? decision.onRequestGet : decision.onRequestPost)({ request, env });
    return { status: res.status, text: await res.text(), headers: res.headers };
};

// mail is set up from here on
env.POSTMARK_SERVER_TOKEN = 'pm-token'; env.EMAIL_FROM = 'portal@example.test';
r = await pay(carl, { item: 'topic:CM TRAINING', method: 'GoTyme', reference: '12345' });
check(r.status === 400 && /GoTyme reference/.test(r.body.error), 'a GoTyme reference that is too short is refused');
r = await pay(carl, { item: 'topic:CM TRAINING', method: 'GoTyme', reference: 'ABCDEFGHJK' });
check(r.status === 400, 'a GoTyme reference with no digits is refused');
r = await pay(carl, { item: 'topic:CM TRAINING', method: 'GoTyme', reference: 'GT12<script>34567' });
check(r.status === 400 && mail.length === 0, 'a GoTyme reference with odd characters is refused, and a refused payment sends no email');
// carl was referred by bob (a paying client): his paid Suite counts as bob's paying referral (onPaid), the same either way it is verified
sql.exec(`INSERT INTO referrals (referred, referrer) VALUES ('carl', 'bob'), ('dina', 'bob')`);
r = await pay(carl, { item: 'topic:CM TRAINING', method: 'GoTyme', reference: 'gt 2026-1218 7788', payerName: 'Carl R.' });
check(r.status === 200 && r.body.status === 'Submitted', 'a subscriber submits a GoTyme payment for a Suite');
const carlPay = payRow(r.body.id);
check(carlPay.method === 'GoTyme' && carlPay.reference === 'GT202612187788' && carlPay.currency === 'PHP', `the GoTyme payment is kept in pesos with its reference cleaned (${carlPay.reference})`);
check(!(await pw.trackUnlocked(env, carl, 'CM TRAINING')), 'a submitted GoTyme payment unlocks nothing yet');
check(mail.length === 1, `submitting sends exactly one email (${mail.length})`);
const m1 = mail[0] || {};
const linkOf = (txt, a) => (String(txt).match(new RegExp('https://portal\\.example/api/payment-decision\\?[^\\s"<]*a=' + a + '[^\\s"<]*')) || [])[0];
const approveCarl = linkOf(m1.TextBody, 'approve'), rejectCarl = linkOf(m1.TextBody, 'reject');
check(m1.To === 'thevirtualcirclevabootcamp@gmail.com' && m1.From === 'portal@example.test' && m1.MessageStream === 'outbound', 'it goes to the LMS email by default, on the transactional stream');
const wantFields = ['Carl Reyes', 'Username: carl', 'Case Management Suite', notify.money(carlPay.amount, 'PHP') + ' (PHP)', 'Method: GoTyme', 'Reference: GT202612187788', 'Name on the payment: Carl R.', '(Manila time)'];
check(wantFields.every((f) => String(m1.TextBody).includes(f)), 'it carries the trainee\'s name and username, the Suite, the server\'s amount and currency, the method, the reference, the payer name and the time in Manila');
check(/Payment to check/.test(m1.Subject) && m1.Subject.includes(notify.money(carlPay.amount, 'PHP')) && m1.Subject.includes('GoTyme'), `its subject says what to check (${m1.Subject})`);
check(!!approveCarl && !!rejectCarl && approveCarl !== rejectCarl && /Payment received: unlock/.test(m1.TextBody) && /Not received: reject/.test(m1.TextBody), 'it has two links: "Payment received: unlock" and "Not received: reject"');
check(/Payment received: unlock<\/a>/.test(m1.HtmlBody) && /Not received: reject<\/a>/.test(m1.HtmlBody) && m1.HtmlBody.includes(approveCarl.replace(/&/g, '&amp;')), 'the HTML version has the two buttons');
check(new URL(approveCarl).searchParams.get('p') === String(carlPay.id), 'each link names this payment');
env.PAYMENTS_NOTIFY_EMAIL = 'owner@example.test';
r = await pay(dina, { item: 'topic:CM TRAINING', method: 'GCash', reference: '2009876543210' });
check(r.status === 200 && mail.length === 2 && mail[1].To === 'owner@example.test' && /Method: GCash/.test(mail[1].TextBody), 'PAYMENTS_NOTIFY_EMAIL sends it elsewhere; a GCash payment is told the same way');
const dinaPay = payRow(r.body.id);
delete env.PAYMENTS_NOTIFY_EMAIL;

// opening a link (a mail scanner, or the Master Account) changes nothing
let before = snapshot();
r = await dcall('GET', approveCarl);
check(r.status === 200 && /Payment received: unlock<\/button>/.test(r.text) && /<form method="POST"/.test(r.text) && r.text.includes('GT202612187788') && r.text.includes('Carl Reyes'), 'opening the unlock link shows the payment and one button that POSTs');
check(r.headers.get('X-Frame-Options') === 'DENY' && /no-store/.test(r.headers.get('Cache-Control')), 'the page cannot be framed or cached');
await dcall('GET', approveCarl); await dcall('GET', rejectCarl);
check(snapshot() === before && payRow(carlPay.id).status === 'Submitted' && !(await pw.trackUnlocked(env, carl, 'CM TRAINING')), 'opening the links (even several times) changes nothing at all');

// links that must not work
const withParam = (link, k, v) => { const x = new URL(link); x.searchParams.set(k, v); return x.href; };
const t0 = new URL(approveCarl).searchParams.get('t');
const tampered = withParam(approveCarl, 't', t0.slice(0, -2) + (t0.endsWith('AA') ? 'BB' : 'AA'));
const expired = await notify.decisionUrl(env, 'https://portal.example', carlPay, 'approve', Math.floor(Date.now() / 1000) - 8 * 86400);
const longer = withParam(approveCarl, 'e', String(Number(new URL(approveCarl).searchParams.get('e')) + 86400));
const wrongAction = withParam(approveCarl, 'a', 'reject');
const otherPayment = withParam(approveCarl, 'p', String(dinaPay.id));
const otherSecret = await notify.decisionUrl({ ...env, SESSION_SECRET: 'not-the-site-secret' }, 'https://portal.example', carlPay, 'approve');
const noToken = withParam(approveCarl, 't', '');
const sessionAsToken = withParam(approveCarl, 't', (await u.createSessionToken({ ...master, fullName: 'x' }, env.SESSION_SECRET)).split('.').pop());
before = snapshot();
const tries = [['a changed (tampered) link', tampered, 400], ['an expired link', expired, 410], ['a link with its expiry pushed back', longer, 400], ['an unlock link turned into a reject link', wrongAction, 400],
    ['a link moved to another payment', otherPayment, 400], ['a link signed with another secret', otherSecret, 400], ['a link with no token', noToken, 400], ['a session signature used as a token', sessionAsToken, 400]];
for (const [what, link, code] of tries) {
    const g = await dcall('GET', link), p = await dcall('POST', link);
    check(g.status === code && p.status === code && snapshot() === before, `${what} is refused (${g.status}/${p.status}) and changes nothing`);
}
check(/expired/i.test((await dcall('POST', expired)).text), 'an expired link says it expired');
// the trainee cannot approve their own payment: not with their session, not with a made-up token, not through /api/payments
r = await dcall('POST', withParam(approveCarl, 't', 'made-up-token'), { who: carl });
const r2 = await dcall('POST', 'https://portal.example/api/payment-decision?p=' + carlPay.id + '&a=approve', { who: carl });
const r3 = await call(carl, 'POST', { action: 'VERIFY', id: carlPay.id });
check(r.status === 400 && r2.status === 400 && r3.status === 403 && snapshot() === before && !(await pw.trackUnlocked(env, carl, 'CM TRAINING')), 'a trainee signed in cannot approve their own payment without the real link');
r = await dcall('POST', approveCarl, { origin: 'https://evil.example' });
check(r.status === 403 && snapshot() === before, 'the button only works from this site\'s own page (another site cannot post it)');

// approve from the email: exactly what Verify does
r = await dcall('POST', approveCarl);
const cp = payRow(carlPay.id), ca = accessRow('carl', 'CM TRAINING');
check(r.status === 200 && /Unlocked/.test(r.text) && cp.status === 'Verified' && !!cp.decided_at, 'pressing "Payment received: unlock" verifies the payment');
check((await Promise.all(cm.map((x) => pw.lessonUnlocked(env, carl, x)))).every(Boolean) && !(await pw.trackUnlocked(env, carl, 'EA  PA TRAINING-OUTSOURCED MANP')), 'and opens that whole Suite at once (only that Suite)');
check(cp.decided_by === 'MASTERLEI (email link)' && ca.decided_by === 'MASTERLEI (email link)' && ca.status === 'Approved', 'the ledger and the program access say it was decided from the email link');
const carlRef = sql.prepare(`SELECT * FROM referrals WHERE referred = 'carl'`).get();
check(!!carlRef.paid_at && carlRef.payment_id === carlPay.id, 'the referral counts as paid, as with Verify');
const carlLog = sql.prepare(`SELECT * FROM activity_log WHERE action = 'PAYMENT_VERIFIED' ORDER BY rowid DESC LIMIT 1`).get();
const carlLogD = JSON.parse(carlLog.details);
check(carlLog.actor_username === 'MASTERLEI' && carlLogD.id === carlPay.id && carlLogD.via === 'email link' && carlLogD.decidedBy === 'MASTERLEI (email link)', 'the activity log records it, from the email link');
// the same payment verified by the Master Account in Financials ends the same way (dina)
r = await call(master, 'POST', { action: 'VERIFY', id: dinaPay.id });
const dp = payRow(dinaPay.id), da = accessRow('dina', 'CM TRAINING'), dinaRef = sql.prepare(`SELECT * FROM referrals WHERE referred = 'dina'`).get();
const dinaLogD = JSON.parse(sql.prepare(`SELECT details FROM activity_log WHERE action = 'PAYMENT_VERIFIED' ORDER BY rowid DESC LIMIT 1`).get().details);
const same = (a, b, keys) => keys.every((k) => a[k] === b[k]);
check(r.status === 200 && same(cp, dp, ['status', 'item', 'item_label', 'currency']) && ca.status === da.status && !!dinaRef.paid_at && dp.decided_by === u.MASTER_USERNAME
    && Object.keys(dinaLogD).sort().join() === Object.keys(carlLogD).filter((k) => k !== 'via' && k !== 'decidedBy').sort().join(), 'approving from the email ends exactly as Verify in Financials does (payment, access, referral, log)');
const rewards = sql.prepare(`SELECT COUNT(*) AS n FROM referral_rewards WHERE username = 'bob'`).get().n;
check(rewards >= 1, `the referrer (bob) earns a reward for two paying referrals (${rewards})`);

// used once: the same link, the other link, and opening either again change nothing
before = snapshot();
for (const [what, link] of [['the unlock link used a second time', approveCarl], ['the reject link after the payment was approved', rejectCarl]]) {
    const g = await dcall('GET', link), p = await dcall('POST', link);
    check(g.status === 409 && p.status === 409 && /already decided/.test(p.text) && snapshot() === before, `${what} is refused and changes nothing`);
}
r = await call(master, 'POST', { action: 'VERIFY', id: carlPay.id });
check(r.status === 409, 'Financials cannot verify it again either');

// reject from the email: exactly what Reject does
r = await pay(ann, { item: 'suite', method: 'GoTyme', reference: 'GT55667788' });
check(r.status === 200, 'a GoTyme payment for the Full Suite');
const annPay = payRow(r.body.id), mAnn = mail[mail.length - 1];
check(/Ann Cruz/.test(mAnn.TextBody) && mAnn.TextBody.includes(notify.money(annPay.amount, 'PHP')), 'its email names Ann Cruz and the server\'s amount');
const rejectAnn = linkOf(mAnn.TextBody, 'reject'), approveAnn = linkOf(mAnn.TextBody, 'approve');
r = await dcall('GET', rejectAnn);
check(r.status === 200 && /Not received: reject<\/button>/.test(r.text) && payRow(annPay.id).status === 'Submitted', 'opening the reject link shows the payment and changes nothing');
r = await dcall('POST', rejectAnn);
const ap = payRow(annPay.id);
check(r.status === 200 && /Rejected/.test(r.text) && ap.status === 'Rejected' && ap.decided_by === 'MASTERLEI (email link)' && /email/.test(ap.note || '') && !(await pw.suiteUnlocked(env, ann)), 'pressing "Not received: reject" rejects it and unlocks nothing');
check(JSON.parse(sql.prepare(`SELECT details FROM activity_log WHERE action = 'PAYMENT_REJECTED' ORDER BY rowid DESC LIMIT 1`).get().details).via === 'email link', 'the rejection is in the activity log, from the email link');
before = snapshot();
r = await dcall('POST', approveAnn);
const rAgain = await dcall('POST', rejectAnn);
check(r.status === 409 && rAgain.status === 409 && snapshot() === before && !(await pw.suiteUnlocked(env, ann)), 'after a rejection, neither link does anything any more');
r = await call(master, 'POST', { action: 'VERIFY', id: annPay.id });
check(r.status === 200 && await pw.suiteUnlocked(env, ann), 'Financials can still "Verify anyway" a rejected payment, as before');

// the link page is rate limited per connection
let last = null;
for (let i = 0; i <= decision.DECISION_LIMIT; i++) last = await dcall('GET', rejectCarl, { ip: '203.0.113.9' });
const other = await dcall('GET', rejectCarl, { ip: '203.0.113.10' });
check(last.status === 429 && other.status === 409, `more than ${decision.DECISION_LIMIT} tries in 10 minutes from one connection are turned away (${last.status}); others are not`);

// mail set up but Postmark down: the submission still goes through and waits in Financials
const realFetch = globalThis.fetch;
globalThis.fetch = async () => { throw new Error('Postmark is down'); };
await env.TRAINING_DB.prepare(`DELETE FROM trainee_topic_access WHERE trainee_username = 'bob'`).run(); await env.TRAINING_DB.prepare(`DELETE FROM suite_access WHERE trainee_username = 'bob'`).run();
r = await pay(bob, { item: 'topic:CM TRAINING', method: 'GoTyme', reference: 'GT99887766' });
globalThis.fetch = realFetch;
check(r.status === 200 && payRow(r.body.id).status === 'Submitted', 'if the email cannot go out, the payment is still taken');
// nothing is paid for a Suite that is already open, or that an admin paused; and a paused one is never called unlocked
{
    const set = (st) => env.TRAINING_DB.prepare(`INSERT INTO trainee_topic_access (trainee_username, topic_key, status) VALUES ('bob', 'CM TRAINING', ?) ON CONFLICT(trainee_username, topic_key) DO UPDATE SET status = excluded.status`).bind(st).run();
    const id = r.body.id, start = () => call(bob, 'POST', { action: 'START', item: 'topic:CM TRAINING', method: 'GCash' });
    await set('Approved'); let x = await start(); check(x.status === 409 && /already open/.test(x.body.error), 'a Suite already open cannot be paid for by reference');
    await set('Suspended'); x = await start(); check(x.status === 409 && /paused/.test(x.body.error), 'nor one an admin paused');
    const said = mail.length; globalThis.fetch = async (u, init) => { mail.push(JSON.parse(init.body)); return new Response('{"ErrorCode":0}', { status: 200 }); };
    x = await call(master, 'POST', { action: 'VERIFY', id });
    const news = mail.slice(said).map((m) => m.Subject + ' ' + m.TextBody).join(' ');
    check(x.status === 200 && /still locked/.test(x.body.warning || '') && !/is now unlocked|is unlocked/.test(news), 'verified while paused: the Master Account is warned, and the trainee is not told it is unlocked');
    x = await call(master, 'POST', { action: 'REFUND', id, note: 'Refunded' });
    check(x.status === 200, 'and it can be refunded');
    globalThis.fetch = realFetch;
    // recorded by hand, pressed twice
    const rec = { action: 'RECORD', username: 'bob', item: 'suite', currency: 'PHP', amount: '1,234', method: 'Other' };
    const a1 = await call(master, 'POST', rec), a2 = await call(master, 'POST', rec);
    check(a1.status === 200 && a2.status === 409 && /moment ago/.test(a2.body.error), 'Record payment pressed twice is one payment');
    await env.TRAINING_DB.prepare(`DELETE FROM payments WHERE username = 'bob' AND amount = 123400`).run(); await env.TRAINING_DB.prepare(`DELETE FROM suite_access WHERE trainee_username = 'bob'`).run(); await env.TRAINING_DB.prepare(`DELETE FROM trainee_topic_access WHERE trainee_username = 'bob'`).run();
    await env.TRAINING_DB.prepare(`UPDATE payments SET status = 'Submitted' WHERE id = ?`).bind(id).run();
}
// no mail set up: no email, and the payment waits under "Waiting to verify" as before
delete env.POSTMARK_SERVER_TOKEN; delete env.EMAIL_FROM;
const sent = mail.length;
r = await pay(dina, { item: 'suite', method: 'GoTyme', reference: 'GT11223344' });
check(r.status === 200 && mail.length === sent, 'with no mail set up, a GoTyme payment is taken and nothing is sent');
r = await call(master, 'GET', null, '?view=ledger');
check(r.body.summary.pending === 2 && r.body.ledger.filter((p) => p.status === 'Submitted').every((p) => p.method === 'GoTyme'), 'both wait in Financials → Waiting to verify, with Verify and Reject as before');

console.log(failed ? `\n${failed} failed` : '\nPayments test passed (GCash and GoTyme checkout, the payment email and its one-click links, Master verification, refunds, offline payments, ledger and summary).');
process.exit(failed ? 1 : 0);
