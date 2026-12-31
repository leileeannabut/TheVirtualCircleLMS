// 🛡 Fake-payment guard, the payment monitor and the email log (functions/api/payments.js START / SUBMIT / CLEAR_FLAG /
// CLEAR_STALE, functions/api/payment-monitor.js, functions/_payment-notify.js, functions/_email.js email_log):
//   • every checkout attempt gets its own code and exact amount (₱299.37), the same one while it is open; two open attempts at
//     one price never share an amount; START is limited per day
//   • a submission needs that attempt's own code, the reference (GCash 13 digits, GoTyme, Wise transfer number), the account
//     paid from and a real receipt image; the same receipt twice is refused; submissions are limited per day; an expired code fails
//   • a rejection flags the account, the second blocks it (it can't start or submit), a rejected payment verified after all takes
//     one back, the Master Account clears it
//   • the Master Account is emailed on an attempt (once per subscriber and Suite in 30 minutes) and on a submission, with the
//     code, exact amount, sender and a ⚠ for a flagged account; the email's page shows the receipt; the subscriber is emailed the
//     decision; every email is in email_log, sent or not (and why)
//   • the receipt and the monitor are the Master Account's only; the monitor shows attempts, flags, shared receipts and senders,
//     emails and access with what is behind it; abandoned attempts can be removed
//   • ledger days are Manila days; PayMongo stays off without PAYMONGO_ENABLED=1
// Run: node --no-warnings .github/scripts/payment-guard.mjs   (from the repository root)
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'guard-'));
const put = (name, text) => { const p = path.join(tmp, name); fs.writeFileSync(p, text); return pathToFileURL(p).href; };
const utilsUrl = put('_utils.mjs', fs.readFileSync('functions/_utils.js', 'utf8'));
const dtUrl = put('_deck-tracks.mjs', fs.readFileSync('functions/_deck-tracks.js', 'utf8'));
const pwUrl = put('_paywall.mjs', fs.readFileSync('functions/_paywall.js', 'utf8').replace("'./_deck-tracks.js'", `'${dtUrl}'`));
const salesUrl = put('_sales.mjs', fs.readFileSync('functions/_sales.js', 'utf8'));
const promoUrl = put('_promo.mjs', fs.readFileSync('functions/_promo.js', 'utf8').replace("'./_sales.js'", `'${salesUrl}'`));
const emailUrl = put('_email.mjs', fs.readFileSync('functions/_email.js', 'utf8'));
const notifyUrl = put('_payment-notify.mjs', fs.readFileSync('functions/_payment-notify.js', 'utf8').replace("'./_utils.js'", `'${utilsUrl}'`).replace("'./_email.js'", `'${emailUrl}'`));
const payUrl = put('payments.mjs', fs.readFileSync('functions/api/payments.js', 'utf8').replace("'../_facilitated.js'", `'${new URL('../../functions/_facilitated.js', import.meta.url).href}'`).replace("'../_utils.js'", `'${utilsUrl}'`).replace("'../_paywall.js'", `'${pwUrl}'`)
    .replace("'../_promo.js'", `'${promoUrl}'`).replace("'../_sales.js'", `'${salesUrl}'`).replace("'../_payment-notify.js'", `'${notifyUrl}'`).replace("'../_email.js'", `'${emailUrl}'`));
const api = await import(payUrl);
const decision = await import(put('payment-decision.mjs', fs.readFileSync('functions/api/payment-decision.js', 'utf8').replace("'../_utils.js'", `'${utilsUrl}'`).replace("'./payments.js'", `'${payUrl}'`).replace("'../_payment-notify.js'", `'${notifyUrl}'`)));
const monitor = await import(put('payment-monitor.mjs', fs.readFileSync('functions/api/payment-monitor.js', 'utf8').replace("'../_utils.js'", `'${utilsUrl}'`).replace("'./payments.js'", `'${payUrl}'`).replace("'../_email.js'", `'${emailUrl}'`)));
const u = await import(utilsUrl);

const mail = [];
let mailDown = false;
globalThis.fetch = async (url, init = {}) => {
    if (String(url).startsWith('https://api.postmarkapp.com/')) {
        if (mailDown) return new Response(JSON.stringify({ ErrorCode: 406, Message: 'Inactive recipient' }), { status: 422 });
        mail.push(JSON.parse(init.body)); return new Response(JSON.stringify({ ErrorCode: 0 }), { status: 200 });
    }
    throw new Error('no network in this check: ' + url);
};

const sql = new DatabaseSync(':memory:');
sql.exec(`CREATE TABLE users (id TEXT, username TEXT, status TEXT, user_type TEXT, first_name TEXT, mi TEXT, last_name TEXT, suffix TEXT, email TEXT);
CREATE TABLE heartbeats (username TEXT PRIMARY KEY, full_name TEXT, batch_id TEXT, user_type TEXT, current_case TEXT, last_seen TEXT);
CREATE TABLE site_state (id INTEGER PRIMARY KEY, locked INTEGER, locked_by_batch TEXT, paused INTEGER);
CREATE TABLE activity_log (actor_username TEXT, actor_batch TEXT, action TEXT, details TEXT);
CREATE TABLE topics (key TEXT PRIMARY KEY, name TEXT, sort_order INTEGER, payment_url TEXT);
CREATE TABLE trainee_topic_access (trainee_username TEXT, topic_key TEXT, status TEXT, requested_at TEXT, decided_at TEXT, decided_by TEXT, PRIMARY KEY (trainee_username, topic_key));
INSERT INTO topics VALUES ('CM TRAINING','Case Management Suite',4,NULL), ('LITIGATION','Litigation Suite',14,NULL);
INSERT INTO users VALUES ('1','ann','Approved','Trainee','Ann','','Cruz','','ann@example.test'), ('2','bob','Approved','Trainee','Bob','','Reyes','',''),
  ('3','cy','Approved','Trainee','Cy','','Lim','','cy@example.test'), ('4','dee','Approved','Trainee','Dee','','Tan','','dee@example.test'), ('5','old','Approved','Trainee','Old','','Timer','','old@example.test'), ('6','boss','Approved','Admin','Boss','','Admin','','');`);
const stmt = (q) => { let a = []; const o = { bind: (...x) => { a = x; return o; }, run: async () => { const r = sql.prepare(q).run(...a); return { meta: { changes: r.changes, last_row_id: Number(r.lastInsertRowid) } }; }, first: async () => sql.prepare(q).get(...a) || null, all: async () => ({ results: sql.prepare(q).all(...a) }) }; return o; };
const env = { DB: { prepare: stmt }, TRAINING_DB: { prepare: stmt }, SESSION_SECRET: 'test-secret', POSTMARK_SERVER_TOKEN: 'pm', EMAIL_FROM: 'portal@example.test' };

let failed = 0;
const check = (ok, what) => { console.log((ok ? 'PASS ' : 'FAIL ') + what); if (!ok) failed++; };
const S = (username, userType) => ({ username, userType, batchId: 'B1' });
const ann = S('ann', 'Trainee'), bob = S('bob', 'Trainee'), cy = S('cy', 'Trainee'), dee = S('dee', 'Trainee'), master = S(u.MASTER_USERNAME, 'Admin'), boss = S('boss', 'Admin');
for (const s of [ann, bob, cy, dee, master, boss]) await u.upsertSessionHeartbeat(env.DB, { username: s.username, fullName: s.username, batchId: 'B1', userType: s.userType });
const req = async (who, url, method, body) => {
    const cookie = 'tvc_session=' + await u.createSessionToken({ ...who, fullName: who.username }, env.SESSION_SECRET);
    return new Request('https://portal.example' + url, { method, headers: { Cookie: cookie, Origin: 'https://portal.example', 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
};
const call = async (who, method, body, qs = '') => {
    const res = await (method === 'GET' ? api.onRequestGet : api.onRequestPost)({ request: await req(who, '/api/payments' + qs, method, body), env });
    const type = res.headers.get('Content-Type') || '';
    return { status: res.status, type, body: /json/.test(type) ? await res.json() : await res.arrayBuffer() };
};
const mon = async (who, qs = '') => { const res = await monitor.onRequestGet({ request: await req(who, '/api/payment-monitor' + qs, 'GET'), env }); return { status: res.status, body: await res.json() }; };
let rn = 0;
const receipt = (n = ++rn) => 'data:image/png;base64,' + Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, n & 255, (n >> 8) & 255]).toString('base64');
const start = (who, item, method = 'GCash') => call(who, 'POST', { action: 'START', item, method });
let refN = 3000000000000;
const submit = (who, item, it, extra = {}) => call(who, 'POST', { action: 'SUBMIT', item, method: it.method, code: it.code, reference: String(++refN), sender: '0917 555 0001', receipt: receipt(), ...extra });
const row = (id) => sql.prepare(`SELECT * FROM payments WHERE id = ?`).get(id);
const logRows = (kind) => sql.prepare(`SELECT * FROM email_log WHERE kind = ? ORDER BY id`).all(kind);
const CM = 'topic:CM TRAINING', LIT = 'topic:LITIGATION';

// set up: GCash, GoTyme, Wise; prices
await call(master, 'POST', { action: 'SET_SETTINGS', gcash: { name: 'Owner', number: '09171234567', qr: 'data:image/png;base64,iVBORw0KGgo=' }, gotyme: { name: 'Owner', number: '012345678901' }, wise: { name: 'Owner', number: '12345678', routing: '026073150', link: 'https://wise.com/pay/me/owner' } });
await call(master, 'POST', { action: 'SET_PRICE', item: CM, php: '299', usd: '9' });
await call(master, 'POST', { action: 'SET_PRICE', item: LIT, php: '299', usd: '9' });
await call(master, 'POST', { action: 'SET_PRICE', item: 'suite', php: '2999', usd: '99' });

// 🌐 PayMongo stays off without PAYMONGO_ENABLED
check(!api.onlineEnabled({}) && !api.onlineEnabled({ PAYMONGO_SECRET_KEY: 'sk_live_x' }) && api.onlineEnabled({ PAYMONGO_SECRET_KEY: 'sk_live_x', PAYMONGO_ENABLED: '1' }), 'PayMongo is offered only with its key AND PAYMONGO_ENABLED=1');
env.PAYMONGO_SECRET_KEY = 'sk_live_x';
check((await call(ann, 'GET')).body.settings.online === false, 'a PayMongo key alone leaves checkout on GCash, GoTyme and Wise');
delete env.PAYMONGO_SECRET_KEY;

// ---------- START: this attempt's own code and exact amount ----------
let r = await start(ann, CM);
const a1 = r.body;
check(r.status === 200 && /^TVC-[A-HJ-NP-Z2-9]{4}$/.test(a1.code) && a1.base === 29900 && a1.amount > 29900 && a1.amount < 30000 && a1.currency === 'PHP', `an attempt gets its own code and exact amount (${a1.code}, ₱${a1.amount / 100})`);
r = await start(ann, CM);
check(r.body.code === a1.code && r.body.amount === a1.amount, 'opening checkout again gives the same attempt while it is open');
const amounts = new Set([a1.amount]);
for (const who of [bob, cy, dee]) amounts.add((await start(who, CM)).body.amount);
check(amounts.size === 4, 'four open attempts at one price never share an exact amount');
r = await start(bob, CM, 'Wise');
check(r.status === 200 && r.body.currency === 'USD' && r.body.amount > 900 && r.body.amount < 1000, `a Wise attempt is in dollars with its own cents ($${r.body.amount / 100})`);
const bobWise = r.body;
r = await start(boss, CM);
check(r.status === 403, 'an admin cannot start a payment');
r = await start(ann, 'topic:NOPE');
check(r.status === 404, 'an unknown Suite cannot be paid');

// the Master Account is emailed about the attempt, once per subscriber and Suite in 30 minutes
const att = mail.filter((m) => m.Tag === 'payment-attempt');
const annAtt = att.filter((m) => /Ann Cruz/.test(m.TextBody));
check(annAtt.length === 1 && annAtt[0].TextBody.includes(a1.code) && annAtt[0].TextBody.includes('₱' + (a1.amount / 100).toFixed(2)) && /Payment attempt/.test(annAtt[0].Subject), 'an attempt emails the Master Account once, with the code and the exact amount to expect');
check(att.length === 4 && logRows('payment-attempt').length === 4 && logRows('payment-attempt').every((l) => l.ok === 1), `every attempt email is in the email log as sent (${att.length}: bob's Wise attempt for the same Suite was grouped with his GCash one)`);
r = await start(ann, CM, 'GoTyme');
check(mail.filter((m) => m.Tag === 'payment-attempt' && /Ann Cruz/.test(m.TextBody)).length === 1, 'a second attempt for the same Suite within 30 minutes is not emailed again');

// ---------- SUBMIT: the attempt's code, reference, sender and receipt ----------
const at = { ...a1, method: 'GCash' };
r = await submit(ann, CM, at, { code: '' });
check(r.status === 400 && /payment code/.test(r.body.error), 'no payment code: refused');
r = await submit(ann, CM, { ...at, code: (await start(bob, CM)).body.code });
check(r.status === 400, "another subscriber's code: refused");
r = await submit(ann, CM, at, { method: 'GoTyme', reference: 'GT12345678' });
check(r.status === 400, 'a code made for GCash cannot be used for GoTyme');
r = await submit(ann, CM, at, { sender: '12345' });
check(r.status === 400 && /GCash number you paid from/.test(r.body.error), 'a GCash payment needs the GCash number it came from');
r = await submit(ann, CM, at, { receipt: '' });
check(r.status === 400 && /screenshot/.test(r.body.error), 'no receipt screenshot: refused');
r = await submit(ann, CM, at, { receipt: 'data:image/png;base64,' + Buffer.from('<svg onload=alert(1)>').toString('base64') });
check(r.status === 400, 'a "receipt" that is not really an image is refused');
r = await submit(ann, CM, at, { reference: '12345' });
check(r.status === 400, 'a GCash reference must be 13 digits');
check(!sql.prepare(`SELECT 1 FROM payments`).get(), 'nothing refused was recorded');
const annReceipt = receipt();
r = await submit(ann, CM, at, { reference: '3009 876 543 210', sender: '+63 917 555 0001', receipt: annReceipt, payerName: 'Ann C.' });
const p1 = row(r.body.id);
check(r.status === 200 && p1.amount === a1.amount && p1.intent_code === a1.code && p1.sender_account === '09175550001' && p1.reference === '3009876543210' && !!p1.receipt_sha, 'a full submission records the exact amount, code, cleaned sender and reference, and the receipt');
check(sql.prepare(`SELECT status, payment_id FROM payment_intents WHERE code = ?`).get(a1.code).status === 'Used'
    && sql.prepare(`SELECT COUNT(*) AS n FROM payment_intents WHERE username = 'ann' AND item = ? AND status = 'Open'`).get(CM).n === 0, 'the attempt is used, and her other open attempts for that Suite are closed');
r = await submit(ann, CM, at);
check(r.status === 409, 'the same code cannot be used twice');
const toCheck = mail.filter((m) => m.Tag === 'payment-to-check');
check(toCheck.length === 1 && ['Payment code: ' + a1.code, 'Sent from: 09175550001', 'Receipt screenshot: attached', 'exact amount', 'YOUR GCash app'].every((f) => toCheck[0].TextBody.includes(f)) && !/FLAGGED/.test(toCheck[0].TextBody),
    'the "payment to check" email carries the code, the sender, the receipt note and how to check it in the owner\'s own app');
// the same receipt image again (another subscriber), with another reference
const cyAt = { ...(await start(cy, CM)).body, method: 'GCash' };
r = await submit(cy, CM, cyAt, { receipt: annReceipt });
check(r.status === 409 && /receipt was already sent/.test(r.body.error), 'a receipt image already sent on another payment is refused');

// ---------- the receipt and the decision page ----------
r = await call(ann, 'GET', null, '?receipt=' + p1.id);
check(r.status === 403, 'a subscriber cannot open receipts (even their own, through the API)');
r = await call(master, 'GET', null, '?receipt=' + p1.id);
check(r.status === 200 && r.type === 'image/png' && new Uint8Array(r.body)[0] === 0x89, 'the Master Account opens the receipt as an image');
const link = (String(toCheck[0].TextBody).match(/https:\/\/portal\.example\/api\/payment-decision\?[^\s]*a=reject[^\s]*/) || [])[0];
let page = await (await decision.onRequestGet({ request: new Request(link, { headers: { 'CF-Connecting-IP': '10.9.9.1' } }), env })).text();
check(page.includes(annReceipt) && page.includes(a1.code) && page.includes('09175550001') && /own GCash app/.test(page), 'the email\'s page shows the receipt, the code, the sender and what to check');

// ---------- rejection flags, the second blocks ----------
r = await call(master, 'POST', { action: 'REJECT', id: p1.id, note: 'No such GCash payment' });
let f = await api.flagOf(env.TRAINING_DB, 'ann');
check(r.status === 200 && f.rejections === 1 && !f.blocked && f.lastReason === 'No such GCash payment', 'a rejected payment flags the account (1 rejection, not blocked)');
const annMail = mail.filter((m) => m.To === 'ann@example.test');
check(annMail.length === 1 && /could not confirm/.test(annMail[0].Subject) && logRows('payment-rejected').length === 1, 'the subscriber is emailed that the payment could not be confirmed, and it is logged');
const a2 = { ...(await start(ann, CM)).body, method: 'GCash' };
const flaggedAttempt = mail.filter((m) => m.Tag === 'payment-attempt').pop();
check(a2.code && a2.code !== a1.code && /FLAGGED ACCOUNT/.test(flaggedAttempt.TextBody) && /^⚠/.test(flaggedAttempt.Subject), 'a flagged account can still pay, and its attempt email is marked ⚠ FLAGGED');
r = await submit(ann, CM, a2);
check(r.status === 200 && /FLAGGED ACCOUNT: 1 earlier payment was rejected/.test(mail.filter((m) => m.Tag === 'payment-to-check').pop().TextBody), 'its "payment to check" email is marked too');
r = await call(master, 'POST', { action: 'REJECT', id: r.body.id, note: 'Edited screenshot' });
f = await api.flagOf(env.TRAINING_DB, 'ann');
check(f.rejections === 2 && f.blocked, 'a second rejection blocks the account');
r = await start(ann, LIT);
check(r.status === 403 && r.body.code === 'payments-blocked', 'a blocked account cannot start a payment');
// a rejected payment verified after all takes one rejection back (and unblocks)
r = await call(master, 'POST', { action: 'VERIFY', id: p1.id });
f = await api.flagOf(env.TRAINING_DB, 'ann');
check(r.status === 200 && f.rejections === 1 && !f.blocked, 'verifying a rejected payment after all takes one rejection back');
check(mail.filter((m) => m.To === 'ann@example.test').some((m) => /is unlocked/.test(m.Subject)) && logRows('payment-unlock').some((l) => l.ok === 1 && l.username === 'ann'), 'the subscriber is emailed that it is unlocked, and it is logged as sent');
r = await call(ann, 'POST', { action: 'CLEAR_FLAG', username: 'ann' });
check(r.status === 403, 'a subscriber cannot clear their own flag');
r = await call(master, 'POST', { action: 'CLEAR_FLAG', username: 'ann' });
check(r.status === 200 && (await api.flagOf(env.TRAINING_DB, 'ann')).rejections === 0, 'the Master Account clears a flag');

// an account with no email address: logged as not sent, with the reason
const bobAt = { ...(await start(bob, LIT)).body, method: 'GCash' };
r = await submit(bob, LIT, bobAt, { sender: '09175559999' });
await call(master, 'POST', { action: 'VERIFY', id: r.body.id });
check(logRows('payment-unlock').some((l) => l.username === 'bob' && l.ok === 0 && /no email address/.test(l.error)), 'an unlock email that could not go out (no address) is logged as not sent, with why');
// mail refused by the provider: logged as failed
mailDown = true;
const deeAt = { ...(await start(dee, LIT)).body, method: 'GCash' };
r = await submit(dee, LIT, deeAt, { sender: '09175559999' });
mailDown = false;
check(r.status === 200 && sql.prepare(`SELECT * FROM email_log WHERE ok = 0 AND kind = 'payment-to-check'`).get().error.includes('Postmark'), 'a "payment to check" email the provider refused is logged as not sent, with the provider\'s answer');

// ---------- limits and expiry ----------
const cyGt = { ...(await start(cy, LIT, 'GoTyme')).body, method: 'GoTyme' };
sql.prepare(`UPDATE payment_intents SET expires_at = datetime('now', '-1 minute') WHERE code = ?`).run(cyGt.code);
r = await submit(cy, LIT, cyGt, { reference: 'GT20261221001', sender: '09175550003' });
check(r.status === 409 && /expired/.test(r.body.error), 'an expired payment code is refused, with what to do');
sql.exec(`DELETE FROM payment_intents WHERE username = 'cy' AND status = 'Open'`);
for (let i = 0; i < api.STARTS_PER_DAY; i++) sql.prepare(`INSERT INTO payment_intents (code, username, item, method, currency, base, amount, status, expires_at) VALUES (?, 'cy', ?, 'GCash', 'PHP', 29900, 29901, 'Expired', datetime('now'))`).run('TVC-Z' + String(i).padStart(3, '2'), LIT);
r = await start(cy, 'suite');
check(r.status === 429, `more than ${api.STARTS_PER_DAY} attempts a day are refused`);
sql.exec(`DELETE FROM payment_intents WHERE username = 'cy'`);
check(api.cleanReference('Wise', '#123 456 789') === '123456789' && api.cleanReference('Wise', 'ACH-TRACE-778899') === 'ACH-TRACE-778899' && api.cleanReference('Wise', '12') === null, 'a Wise transfer number is kept as its digits; a bank transfer into Wise keeps its own reference');
r = await call(bob, 'POST', { action: 'SUBMIT', item: CM, method: 'Wise', code: bobWise.code, reference: '#887 766 554', sender: 'Bob Reyes', receipt: receipt() });
check(r.status === 200 && row(r.body.id).reference === '887766554' && row(r.body.id).currency === 'USD' && row(r.body.id).amount === bobWise.amount, 'a Wise payment is recorded in dollars with its transfer number and exact amount');

// ---------- the monitor ----------
check((await mon(ann)).status === 403 && (await mon(boss)).status === 403, 'the monitor is the Master Account\'s only');
// access with nothing behind it, and an old one
sql.exec(`INSERT INTO trainee_topic_access VALUES ('old', 'LITIGATION', 'Approved', datetime('now','-90 days'), datetime('now','-90 days'), 'someadmin')`);
sql.exec(`INSERT INTO heartbeats (username, full_name, batch_id, user_type, last_seen) VALUES ('old', 'Old', 'B1', 'Trainee', datetime('now', '-60 days'))`);
// a sender shared by two subscribers
const cyShared = { ...(await start(cy, CM)).body, method: 'GCash' };
await submit(cy, CM, cyShared, { sender: '0917 555 0001' });
const m = (await mon(master, '?days=30')).body;
check(m.success && m.attempts.length >= 8 && m.attempts.some((x) => x.status === 'Used') && m.attempts.every((x) => 'amount' in x && 'code' in x), `it lists every checkout attempt with its code, exact amount and state (${m.attempts.length})`);
check(m.payments.some((p) => p.status === 'Rejected') && m.payments.every((p) => 'hours_waited' in p && 'has_receipt' in p), 'it lists payments with how long they waited and whether there is a receipt');
check(m.flags.length === 0 || m.flags.every((x) => x.rejections > 0), 'flagged accounts only (ann was cleared)');
check(m.senders.some((x) => x.sender === '09175550001' && /ann/.test(x.users) && /cy/.test(x.users)), 'a sender number used by two subscribers is shown');
const old = m.access.find((a) => a.username === 'old'), annAcc = m.access.find((a) => a.username === 'ann' && a.item === CM), bobAcc = m.access.find((a) => a.username === 'bob' && a.item === LIT);
check(old && old.source === 'granted' && old.decided_by === 'someadmin' && /-/.test(old.lastSeen), 'access with no payment behind it shows who granted it and when they were last seen');
check(annAcc && annAcc.source === 'paid' && annAcc.unlockEmail && annAcc.unlockEmail.ok === true, 'paid access shows its payment and that the unlock email went out');
check(bobAcc && bobAcc.source === 'paid' && bobAcc.unlockEmail && bobAcc.unlockEmail.ok === false && !bobAcc.hasEmail, 'paid access whose unlock email could not go out is shown as such');
check(m.emails.some((e) => !e.ok) && m.emailStats['payment-attempt'].sent >= 4 && m.emailStats['payment-to-check'].failed === 1, 'every automated email is listed with sent / not sent counts by kind');
check(m.names.ann === 'Ann Cruz', 'names are filled in');
// abandoned attempts can be removed
sql.exec(`UPDATE payment_intents SET expires_at = datetime('now', '-1 minute') WHERE status = 'Open'`);
r = await call(master, 'POST', { action: 'CLEAR_STALE' });
check(r.status === 200 && r.body.removed > 0 && !sql.prepare(`SELECT 1 FROM payment_intents WHERE status IN ('Open', 'Expired')`).get() && sql.prepare(`SELECT COUNT(*) AS n FROM payment_intents WHERE status = 'Used'`).get().n > 0, `abandoned attempts are removed (${r.body.removed}); used ones (the record of a payment) stay`);
check((await call(ann, 'POST', { action: 'CLEAR_STALE' })).status === 403, 'only the Master Account removes them');

// ---------- the ledger on Manila days ----------
check(api.manilaDay('2026-12-18 17:30:00') === '2026-12-19' && api.manilaDay('2026-12-18 15:59:00') === '2026-12-18', 'a payment at 1:30 AM Manila counts on that Manila day (not the UTC day before)');
const sumRows = [{ status: 'Verified', amount: 1000, currency: 'PHP', item: 'suite', method: 'GCash', decided_at: '2026-12-20 17:00:00' },
    { status: 'Verified', amount: 0, currency: 'PHP', item: CM, method: 'Promo', decided_at: '2026-12-20 17:00:00' },
    { status: 'Rejected', amount: 500, currency: 'PHP', item: CM, method: 'GCash' }];
const sm = api.summarize(sumRows, new Date('2026-12-20T18:00:00Z'));
check(sm.today.PHP === 1000 && sm.verifiedCount === 1 && sm.freeCount === 1 && sm.rejectedCount === 1 && sm.rejected.PHP === 500 && sm.byMethod.GCash.count === 1, 'the summary uses Manila days, keeps free promo unlocks and rejected payments apart, and splits by method');

console.log(failed ? `\n${failed} failed` : '\nPayment guard test passed (codes and exact amounts, receipts, flags and blocks, the attempt and decision emails, the email log, the monitor, Manila days).');
process.exit(failed ? 1 : 0);
