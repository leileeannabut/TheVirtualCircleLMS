// 🌐 Pay on the website (functions/api/paymongo.js, functions/api/paymongo-webhook.js), with PayMongo itself faked.
// Checks: off without the key; a subscriber starts a PayMongo checkout for a priced Suite (right amount, PHP, our return
// pages); coming back before paying unlocks nothing; once paid, coming back records a Verified payment and unlocks the
// Suite, once; the webhook needs a valid signature (test vs live), ignores checkouts it didn't start, and never counts a
// payment twice; admins can't start one; the checkout screen and the Financials tab offer it.
// The money rules: the wrong amount or currency, an unpaid / failed / expired / refunded payment, an unknown account or Suite,
// swapped metadata and a reused payment unlock nothing; return-first and webhook-first end the same; a broken run is finished by
// the retry; a refund locks again; an admin's Revoke / Suspend stays; not set up = closed; one email per unlock.
// Run: node --no-warnings .github/scripts/paymongo.mjs   (from the repository root)
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-'));
const put = (name, text) => { const p = path.join(tmp, name); fs.writeFileSync(p, text); return pathToFileURL(p).href; };
const utilsUrl = put('_utils.mjs', fs.readFileSync('functions/_utils.js', 'utf8'));
const dtUrl = put('_deck-tracks.mjs', fs.readFileSync('functions/_deck-tracks.js', 'utf8'));
const pwUrl = put('_paywall.mjs', fs.readFileSync('functions/_paywall.js', 'utf8').replace("'./_deck-tracks.js'", `'${dtUrl}'`));
const salesUrl = put('_sales.mjs', fs.readFileSync('functions/_sales.js', 'utf8'));
const promoUrl = put('_promo.mjs', fs.readFileSync('functions/_promo.js', 'utf8').replace("'./_sales.js'", `'${salesUrl}'`));
const notifyUrl = put('_payment-notify.mjs', fs.readFileSync('functions/_payment-notify.js', 'utf8').replace("'./_utils.js'", `'${utilsUrl}'`).replace("'./_email.js'", `'${put('_email-n.mjs', fs.readFileSync('functions/_email.js', 'utf8'))}'`));
const emailUrl = put('_email.mjs', fs.readFileSync('functions/_email.js', 'utf8'));
const payUrl = put('payments.mjs', fs.readFileSync('functions/api/payments.js', 'utf8').replace("'../_facilitated.js'", `'${new URL('../../functions/_facilitated.js', import.meta.url).href}'`).replace("'../_utils.js'", `'${utilsUrl}'`).replace("'../_paywall.js'", `'${pwUrl}'`).replace("'../_promo.js'", `'${promoUrl}'`).replace("'../_sales.js'", `'${salesUrl}'`).replace("'../_payment-notify.js'", `'${notifyUrl}'`).replace("'../_email.js'", `'${emailUrl}'`));
put('_programs.js', fs.readFileSync('functions/_programs.js', 'utf8'));   // (_ft-block.js reads the program list from beside it)
const ftbUrl = put('_ft-block.mjs', fs.readFileSync('functions/_ft-block.js', 'utf8').replace("'./_utils.js'", `'${utilsUrl}'`));
const pmUrl = put('paymongo.mjs', fs.readFileSync('functions/api/paymongo.js', 'utf8').replace("'../_utils.js'", `'${utilsUrl}'`).replace("'./payments.js'", `'${payUrl}'`).replace("'../_promo.js'", `'${promoUrl}'`).replace("'../_sales.js'", `'${salesUrl}'`).replace("'../_email.js'", `'${emailUrl}'`).replace("'../_ft-block.js'", `'${ftbUrl}'`));
const hookUrl = put('paymongo-webhook.mjs', fs.readFileSync('functions/api/paymongo-webhook.js', 'utf8').replace("'../_utils.js'", `'${utilsUrl}'`).replace("'./paymongo.js'", `'${pmUrl}'`));
const pay = await import(payUrl), pm = await import(pmUrl), hook = await import(hookUrl), u = await import(utilsUrl);

const sql = new DatabaseSync(':memory:');
sql.exec(`CREATE TABLE users (id TEXT, username TEXT, status TEXT, user_type TEXT);
CREATE TABLE heartbeats (username TEXT PRIMARY KEY, full_name TEXT, batch_id TEXT, user_type TEXT, current_case TEXT, last_seen TEXT);
CREATE TABLE site_state (id INTEGER PRIMARY KEY, locked INTEGER, locked_by_batch TEXT, paused INTEGER);
CREATE TABLE activity_log (actor_username TEXT, actor_batch TEXT, action TEXT, details TEXT);
CREATE TABLE topics (key TEXT PRIMARY KEY, name TEXT, sort_order INTEGER, payment_url TEXT);
CREATE TABLE trainee_topic_access (trainee_username TEXT, topic_key TEXT, status TEXT, requested_at TEXT, decided_at TEXT, decided_by TEXT, PRIMARY KEY (trainee_username, topic_key));
CREATE TABLE suite_access (trainee_username TEXT PRIMARY KEY, status TEXT, requested_at TEXT, decided_at TEXT, decided_by TEXT);
INSERT INTO topics VALUES ('CM TRAINING','Case Management Suite',4,NULL);
INSERT INTO users VALUES ('1','ann','Approved','Trainee'), ('2','bob','Approved','Trainee'), ('3','boss','Approved','Admin');`);
const stmt = (q) => { let a = []; const o = { bind: (...x) => { a = x; return o; }, run: async () => { const r = sql.prepare(q).run(...a); return { meta: { changes: r.changes, last_row_id: Number(r.lastInsertRowid) } }; }, first: async () => sql.prepare(q).get(...a) || null, all: async () => ({ results: sql.prepare(q).all(...a) }) }; return o; };
const env = { DB: { prepare: stmt }, TRAINING_DB: { prepare: stmt }, SESSION_SECRET: 'test-secret' };

// a fake PayMongo
const sessions = {}, expired = [], paymentsApi = {}; let lastCreate = null, lastAuth = '', n = 0, creates = 0, gets = 0, pmDown = '';
globalThis.fetch = async (url, init = {}) => {
    const u2 = new URL(url); lastAuth = (init.headers || {}).Authorization || '';
    const reply = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
    if (!u2.href.startsWith(pm.PAYMONGO_API)) return reply(404, {});
    if (pmDown) return reply(500, { errors: [{ code: 'server_error', detail: pmDown }] });
    if (init.method === 'POST' && u2.pathname === '/v1/checkout_sessions') {
        lastCreate = JSON.parse(init.body); creates++;
        const id = 'cs_test_' + (++n);
        sessions[id] = { id, type: 'checkout_session', attributes: { ...lastCreate.data.attributes, status: 'active', checkout_url: 'https://checkout.paymongo.com/' + id, payments: [] } };
        return reply(200, { data: sessions[id] });
    }
    const x = /^\/v1\/checkout_sessions\/([^/]+)\/expire$/.exec(u2.pathname);
    if (init.method === 'POST' && x && sessions[x[1]]) { sessions[x[1]].attributes.status = 'expired'; expired.push(x[1]); return reply(200, { data: sessions[x[1]] }); }
    const pay1 = /^\/v1\/payments\/(.+)$/.exec(u2.pathname);
    if (init.method === 'GET' && pay1 && paymentsApi[pay1[1]]) return reply(200, { data: paymentsApi[pay1[1]] });
    const m = /^\/v1\/checkout_sessions\/([^/]+)$/.exec(u2.pathname);
    if (init.method === 'GET' && m && sessions[m[1]]) { gets++; return reply(200, { data: sessions[m[1]] }); }
    return reply(404, { errors: [{ code: 'resource_not_found', detail: 'No such checkout session.' }] });
};
const markPaid = (id, source = 'gcash') => { const s = sessions[id]; s.attributes.payments = [{ id: 'pay_' + id, type: 'payment', attributes: { amount: s.attributes.line_items[0].amount, currency: 'PHP', status: 'paid', source: { type: source } } }]; };

let failed = 0;
const check = (ok, what) => { console.log((ok ? 'PASS ' : 'FAIL ') + what); if (!ok) failed++; };
const S = (username, userType) => ({ username, userType, batchId: 'B1' });
const ann = S('ann', 'Trainee'), bob = S('bob', 'Trainee'), boss = S('boss', 'Admin'), master = S(u.MASTER_USERNAME, 'Admin');
for (const s of [ann, bob, boss, master]) await u.upsertSessionHeartbeat(env.DB, { username: s.username, fullName: s.username, batchId: 'B1', userType: s.userType });
const call = async (mod, file, who, method, body) => {
    const headers = { Origin: 'https://portal.example', 'Content-Type': 'application/json' };
    if (who) headers.Cookie = 'tvc_session=' + await u.createSessionToken({ ...who, fullName: who.username }, env.SESSION_SECRET);
    const request = new Request('https://portal.example/api/' + file, { method, headers, body: body ? JSON.stringify(body) : undefined });
    const res = await (method === 'GET' ? mod.onRequestGet : mod.onRequestPost)({ request, env });
    return { status: res.status, body: await res.json() };
};
const access = (who, key) => (sql.prepare(`SELECT status FROM trainee_topic_access WHERE trainee_username = ? AND topic_key = ?`).get(who, key) || {}).status;
const payments = () => sql.prepare(`SELECT * FROM payments ORDER BY id`).all();

await call(pay, 'payments', master, 'POST', { action: 'SET_PRICE', item: 'topic:CM TRAINING', php: '2,500' });
await call(pay, 'payments', master, 'POST', { action: 'SET_PRICE', item: 'suite', php: '9,999' });

let r = await call(pay, 'payments', ann, 'GET');
check(r.body.settings.online === false, 'without the PayMongo key, Pay online is off');
r = await call(pm, 'paymongo', ann, 'POST', { action: 'START', item: 'topic:CM TRAINING' });
check(r.status === 503, 'and starting one is refused');

env.PAYMONGO_SECRET_KEY = 'sk_test_abc';
r = await call(pay, 'payments', ann, 'GET');
check(r.body.settings.online === false, 'the key alone does not turn Pay online on (no business permit yet: PAYMONGO_ENABLED is off)');
r = await call(pm, 'paymongo', ann, 'POST', { action: 'START', item: 'topic:CM TRAINING' });
check(r.status === 503, 'and with the key alone, starting an online payment is refused');
env.PAYMONGO_ENABLED = '1';
r = await call(pay, 'payments', ann, 'GET');
check(r.body.settings.online === true, 'with the key and PAYMONGO_ENABLED=1, Pay online is on');
r = await call(pm, 'paymongo', boss, 'POST', { action: 'START', item: 'topic:CM TRAINING' });
check(r.status === 403, 'an admin does not pay');
r = await call(pm, 'paymongo', ann, 'POST', { action: 'START', item: 'topic:NOPE' });
check(r.status === 404, 'an unknown Suite is refused');

r = await call(pm, 'paymongo', ann, 'POST', { action: 'START', item: 'topic:CM TRAINING' });
const a = lastCreate.data.attributes;
check(r.status === 200 && r.body.url === 'https://checkout.paymongo.com/cs_test_1', 'a subscriber gets a PayMongo checkout page');
check(lastAuth === 'Basic ' + Buffer.from('sk_test_abc:').toString('base64'), 'the portal signs in to PayMongo with the secret key');
check(a.line_items[0].amount === 250000 && a.line_items[0].currency === 'PHP' && a.line_items[0].name === 'Case Management Suite', 'for the Suite\'s peso price (₱2,500)');
check(a.success_url === 'https://portal.example/paid.html' && a.cancel_url === 'https://portal.example/programs.html', 'and comes back to this portal');
check(a.payment_method_types.join() === 'gcash,paymaya,card,grab_pay', 'with GCash, Maya, cards and GrabPay');
check(!JSON.stringify(a).includes('Leila'), 'and no personal name');

r = await call(pm, 'paymongo', ann, 'POST', { action: 'CONFIRM' });
check(r.body.paid.length === 0 && r.body.waiting === 1 && !access('ann', 'CM TRAINING') && payments().length === 0, 'coming back before paying unlocks nothing');

markPaid('cs_test_1');
r = await call(pm, 'paymongo', bob, 'POST', { action: 'CONFIRM' });
check(r.body.paid.length === 0 && !access('ann', 'CM TRAINING'), 'someone else coming back does not record ann\'s payment');
r = await call(pm, 'paymongo', ann, 'POST', { action: 'CONFIRM' });
let p = payments();
check(r.body.paid[0] === 'Case Management Suite' && access('ann', 'CM TRAINING') === 'Approved', 'once paid, coming back unlocks the Suite');
check(p.length === 1 && p[0].status === 'Verified' && p[0].amount === 250000 && p[0].method === 'PayMongo · GCash' && p[0].reference === 'pay_cs_test_1', 'and records a Verified PayMongo payment in the ledger');
r = await call(pm, 'paymongo', ann, 'POST', { action: 'CONFIRM' });
check(payments().length === 1 && r.body.waiting === 0, 'coming back again does not count it twice');

// the webhook
const sign = (secret, t, raw) => crypto.createHmac('sha256', secret).update(t + '.' + raw).digest('hex');
const hookCall = async (event, sigFor) => {
    const raw = JSON.stringify(event), t = '1700000000';
    const request = new Request('https://portal.example/api/paymongo-webhook', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Paymongo-Signature': sigFor(raw, t) }, body: raw });
    const res = await hook.onRequestPost({ request, env });
    return { status: res.status, body: await res.json() };
};
const ev = (id, live = false) => ({ data: { id: 'evt_' + id, type: 'event', attributes: { type: 'checkout_session.payment.paid', livemode: live, data: sessions[id] } } });
r = await hookCall(ev('cs_test_1'), () => 't=1700000000,te=x,li=');
check(r.status === 503, 'the webhook is off until its secret is set');
env.PAYMONGO_WEBHOOK_SECRET = 'whsk_test';

await call(pm, 'paymongo', bob, 'POST', { action: 'START', item: 'suite' });
markPaid('cs_test_2', 'card');
r = await hookCall(ev('cs_test_2'), (raw, t) => `t=${t},te=${sign('wrong', t, raw)},li=`);
check(r.status === 401 && !sql.prepare(`SELECT 1 FROM suite_access WHERE trainee_username='bob'`).get(), 'a webhook call with a bad signature is refused');
r = await hookCall(ev('cs_test_2', true), (raw, t) => `t=${t},te=${sign('whsk_test', t, raw)},li=`);
check(r.status === 401, 'a live event must carry the live signature');
r = await hookCall(ev('cs_test_2'), (raw, t) => `t=${t},te=${sign('whsk_test', t, raw)},li=`);
check(r.status === 200 && r.body.recorded === true && (sql.prepare(`SELECT status FROM suite_access WHERE trainee_username='bob'`).get() || {}).status === 'Approved', 'a signed webhook unlocks the Full Suite');
check(payments().some((x) => x.username === 'bob' && x.method === 'PayMongo · Card' && x.status === 'Verified' && x.amount === 999900), 'and records the card payment');
r = await hookCall(ev('cs_test_2'), (raw, t) => `t=${t},te=${sign('whsk_test', t, raw)},li=`);
check(r.body.recorded === false && payments().length === 2, 'a repeated webhook is not counted twice');
r = await call(pm, 'paymongo', bob, 'POST', { action: 'CONFIRM' });
check(payments().length === 2, 'nor when the subscriber also comes back');
sessions.cs_other = { id: 'cs_other', type: 'checkout_session', attributes: { line_items: [{ amount: 100 }], payments: [] } }; markPaid('cs_other');
r = await hookCall(ev('cs_other'), (raw, t) => `t=${t},te=${sign('whsk_test', t, raw)},li=`);
check(r.status === 200 && r.body.ignored && payments().length === 2, 'a checkout this portal did not start is ignored');

r = await call(pay, 'payments', master, 'GET', null);
const led = await (async () => { const request = new Request('https://portal.example/api/payments?view=ledger', { headers: { Cookie: 'tvc_session=' + await u.createSessionToken({ ...master, fullName: 'm' }, env.SESSION_SECRET) } }); return (await pay.onRequestGet({ request, env })).json(); })();
check(led.summary.all.PHP === 250000 + 999900, 'online payments count in the Financials revenue');

const co = fs.readFileSync('checkout.js', 'utf8'), fin = fs.readFileSync('finance-admin.js', 'utf8'), paid = fs.readFileSync('paid.html', 'utf8');
check(/'online'/.test(co) && /\/api\/paymongo/.test(co) && /action: 'START'/.test(co), 'checkout offers Pay online');
check(/action: 'CONFIRM'/.test(paid), 'the return page confirms the payment');
check(/PAYMONGO_SECRET_KEY/.test(fin) && /PAYMONGO_ENABLED/.test(fin), 'Financials says whether Pay online is on, and how to switch it on');
check(!/paid\.html/.test(fs.readFileSync('functions/_middleware.js', 'utf8')), 'the return page is not behind a sign-in redirect');


// ───────── 🔒 The money rules: a Suite unlocks only on a payment PayMongo confirms, for the right account, Suite and amount ─────────
const signed = (raw, t) => `t=${t},te=${sign('whsk_test', t, raw)},li=`;
const hookPaid = (id) => hookCall(ev(id), signed);
const evOf = (type, data, live = false) => ({ data: { id: 'evt_' + type, type: 'event', attributes: { type, livemode: live, data } } });
const suiteOf = (who) => (sql.prepare(`SELECT status FROM suite_access WHERE trainee_username = ?`).get(who) || {}).status;
const rowsOf = (who) => sql.prepare(`SELECT * FROM payments WHERE username = ? ORDER BY id`).all(who);
const verifiedOf = (who) => rowsOf(who).filter((x) => x.status === 'Verified');
const ckOf = (id) => sql.prepare(`SELECT * FROM paymongo_checkouts WHERE id = ?`).get(id);
const logged = (action) => sql.prepare(`SELECT * FROM activity_log WHERE action = ?`).all(action);
const setPay = (id, attrs, payId) => { sessions[id].attributes.payments = [{ id: payId || 'pay_' + id, type: 'payment', attributes: { amount: sessions[id].attributes.line_items[0].amount, currency: 'PHP', status: 'paid', source: { type: 'gcash' }, ...attrs } }]; };
sql.exec(`ALTER TABLE users ADD COLUMN email TEXT; ALTER TABLE users ADD COLUMN first_name TEXT;
INSERT INTO topics VALUES ('LIT','Litigation Suite',5,NULL), ('TMP','Temporary Suite',9,NULL);`);
const T = {};
for (const [i, name] of ['cat', 'dan', 'eve', 'fay', 'gus', 'hal', 'ivy', 'jo', 'kim', 'lee', 'mia', 'nan', 'oli', 'pat', 'quin', 'rae', 'sam', 'tia', 'uma', 'vic', 'wes', 'xia', 'yul', 'zed', 'abe', 'bea', 'cy'].entries()) {
    sql.prepare(`INSERT INTO users (id, username, status, user_type, email, first_name) VALUES (?, ?, 'Approved', 'Trainee', ?, ?)`).run(String(10 + i), name, name + '@example.test', name);
    T[name] = S(name, 'Trainee');
    await u.upsertSessionHeartbeat(env.DB, { username: name, fullName: name, batchId: 'B1', userType: 'Trainee' });
}
await call(pay, 'payments', master, 'POST', { action: 'SET_PRICE', item: 'topic:LIT', php: '1,000' });
await call(pay, 'payments', master, 'POST', { action: 'SET_PRICE', item: 'topic:TMP', php: '500' });
const start = async (who, item = 'topic:CM TRAINING') => { const x = await call(pm, 'paymongo', T[who] || { ann, bob }[who], 'POST', { action: 'START', item }); return x.status === 200 ? x.body.url.split('/').pop() : x; };
const confirm = (who) => call(pm, 'paymongo', T[who] || { ann, bob }[who], 'POST', { action: 'CONFIRM' });
// 📧 a fake Postmark beside the fake PayMongo
const mails = []; let mailDown = false;
const pmFetch = globalThis.fetch;
globalThis.fetch = async (url, init = {}) => {
    if (!String(url).startsWith('https://api.postmarkapp.com/')) return pmFetch(url, init);
    if (mailDown) return new Response(JSON.stringify({ ErrorCode: 10, Message: 'down' }), { status: 500 });
    mails.push({ ...JSON.parse(init.body), token: (init.headers || {})['X-Postmark-Server-Token'] });
    return new Response(JSON.stringify({ ErrorCode: 0 }), { status: 200 });
};

// what the Master Account sees of an automatic unlock
check(sql.prepare(`SELECT decided_by FROM trainee_topic_access WHERE trainee_username = 'ann'`).get().decided_by === 'PayMongo (auto: pay_cs_test_1)', 'the access row says what unlocked it: PayMongo, automatically, and which payment');
check(payments()[0].decided_by === 'PayMongo' && payments()[0].checkout === 'cs_test_1' && /unlocked automatically/.test(payments()[0].note), 'the ledger row names PayMongo and its checkout');
check(logged('PAYMENT_PAID_ONLINE').length === 2 && logged('PAYMENT_PAID_ONLINE').every((x) => JSON.parse(x.details).unlocked === 'auto'), 'each automatic unlock is in the activity log, once');
check(ckOf('cs_test_1').status === 'Paid' && ckOf('cs_test_2').status === 'Paid', 'and its checkout is closed as Paid');
r = await confirm('bob');
check(r.body.paid.join() === 'Full Suite (everything)' && r.body.waiting === 0, 'webhook first, return page second: the page still says what was unlocked');

// not set up → closed
delete env.PAYMONGO_SECRET_KEY;
r = await confirm('ann');
check(r.status === 503 && /not set up/.test(r.body.error) && r.body.success === false, 'without the key the return page is refused too, with a clear message');
env.PAYMONGO_SECRET_KEY = 'sk_test_abc';
r = await hookCall(ev('cs_test_2'), () => '');
check(r.status === 401, 'a webhook call with no signature is refused');

// nothing to pay twice
r = await start('ann');
check(r.status === 409 && /already open/.test(r.body.error), 'a Suite already unlocked cannot be paid for again');
r = await start('bob');
check(r.status === 409, 'nor a Suite the Full Suite already covers');
r = await start('bob', 'suite');
check(r.status === 409, 'nor the Full Suite twice');

// the wrong amount (webhook) → nothing unlocks; it waits for the Master Account with the reason
let id = await start('cat');
setPay(id, { amount: 100 });
r = await hookPaid(id);
check(r.status === 200 && r.body.recorded === false && r.body.state === 'review' && !access('cat', 'CM TRAINING') && verifiedOf('cat').length === 0, 'a payment below the price unlocks nothing');
check(rowsOf('cat').length === 1 && rowsOf('cat')[0].status === 'Submitted' && rowsOf('cat')[0].amount === 100 && /NOT unlocked/.test(rowsOf('cat')[0].note) && ckOf(id).status === 'Review', 'it waits in Financials with the reason, for the Master Account');
r = await hookPaid(id); await hookPaid(id);
check(rowsOf('cat').length === 1 && !access('cat', 'CM TRAINING') && logged('PAYMENT_ONLINE_NEEDS_REVIEW').length === 1, 'retries of it change nothing');
r = await confirm('cat');
check(r.body.paid.length === 0 && r.body.review.join() === 'Case Management Suite', 'and the return page says it is being checked, not unlocked');
r = await start('cat');
check(r.status === 409, 'while it is being checked they are not asked to pay again');
r = await call(pay, 'payments', master, 'POST', { action: 'VERIFY', id: rowsOf('cat')[0].id });
check(r.status === 200 && access('cat', 'CM TRAINING') === 'Approved', 'the Master Account can still verify it by hand (override)');
r = await hookPaid(id);
check(r.body.recorded === false && verifiedOf('cat').length === 1, 'and a late retry does not count it again');
r = await confirm('cat');
check(r.body.paid.join() === 'Case Management Suite' && r.body.review.length === 0, 'after which the return page says it is unlocked');

// more than the price is not the price either
id = await start('quin');
setPay(id, { amount: 250001 });
r = await hookPaid(id);
check(r.body.state === 'review' && !access('quin', 'CM TRAINING'), 'an amount that is not exactly the price unlocks nothing');

// the wrong currency (return page)
id = await start('dan');
setPay(id, { currency: 'USD' });
r = await confirm('dan');
check(r.body.paid.length === 0 && r.body.review.length === 1 && !access('dan', 'CM TRAINING') && verifiedOf('dan').length === 0, 'a payment in another currency unlocks nothing');
id = await start('dan', 'topic:LIT');
setPay(id, { currency: undefined });
r = await hookPaid(id);
check(r.body.state === 'review' && !access('dan', 'LIT'), 'nor one with no currency at all');

// unpaid, failed, expired, refunded
id = await start('eve');
r = await confirm('eve');
check(r.body.waiting === 1 && r.body.paid.length === 0, 'an unpaid checkout unlocks nothing');
for (const status of ['failed', 'pending', 'refunded', 'awaiting_payment_method']) {
    setPay(id, { status });
    r = await confirm('eve'); const h = await hookPaid(id);
    check(r.body.paid.length === 0 && r.body.waiting === 1 && h.body.ignored === 'not paid' && !access('eve', 'CM TRAINING') && rowsOf('eve').length === 0, `a ${status} payment unlocks nothing (return page and webhook)`);
}
sessions[id].attributes.payments = []; sessions[id].attributes.status = 'expired';
r = await confirm('eve'); let h = await hookPaid(id);
check(r.body.paid.length === 0 && h.body.ignored === 'not paid' && !access('eve', 'CM TRAINING') && rowsOf('eve').length === 0, 'an expired checkout unlocks nothing');
r = await hookCall(evOf('payment.paid', { id: 'pay_loose', type: 'payment', attributes: { amount: 250000, currency: 'PHP', status: 'paid', metadata: { username: 'eve', item: 'topic:CM TRAINING' } } }), signed);
check(r.body.ignored === 'payment.paid' && !access('eve', 'CM TRAINING'), 'a paid event that is not one of this portal\'s checkouts unlocks nothing, whatever its metadata says');

// swapped metadata: PayMongo's copy says another account and Suite
sessions[id].attributes.status = 'active'; setPay(id, {});
sessions[id].attributes.metadata = { username: 'fay', item: 'suite' };
r = await hookPaid(id);
check(r.body.recorded === false && !access('eve', 'CM TRAINING') && !suiteOf('fay') && !suiteOf('eve') && !access('fay', 'CM TRAINING') && verifiedOf('eve').length + verifiedOf('fay').length === 0, 'swapped metadata unlocks nothing, for either account');

// an account or a Suite that is gone
id = await start('gus');
sql.prepare(`DELETE FROM users WHERE username = 'gus'`).run();
setPay(id, {});
r = await hookPaid(id);
check(r.body.state === 'review' && !access('gus', 'CM TRAINING') && verifiedOf('gus').length === 0, 'a payment for an account that no longer exists unlocks nothing');
id = await start('hal');
sql.prepare(`UPDATE users SET status = 'Suspended' WHERE username = 'hal'`).run();
setPay(id, {});
r = await hookPaid(id);
check(r.body.state === 'review' && !access('hal', 'CM TRAINING'), 'nor for a suspended account');
id = await start('fay', 'topic:TMP');
sql.prepare(`DELETE FROM topics WHERE key = 'TMP'`).run();
setPay(id, {});
r = await hookPaid(id);
check(r.body.state === 'review' && !access('fay', 'TMP') && verifiedOf('fay').length === 0, 'a payment for a Suite that no longer exists unlocks nothing');

// one payment, one Suite, one account
const ivyCm = await start('ivy'), joCm = await start('jo'), ivyLit = await start('ivy', 'topic:LIT');
setPay(ivyCm, {});
r = await hookPaid(ivyCm);
check(r.body.recorded === true && access('ivy', 'CM TRAINING') === 'Approved' && !access('ivy', 'LIT') && !access('jo', 'CM TRAINING'), 'a paid checkout unlocks that Suite for that account, and nothing else');
setPay(joCm, {}, 'pay_' + ivyCm); setPay(ivyLit, { amount: 100000 }, 'pay_' + ivyCm);
r = await hookPaid(joCm); h = await hookPaid(ivyLit);
const c2 = await confirm('jo'), c3 = await confirm('ivy');
check(r.body.recorded === false && h.body.recorded === false && !access('jo', 'CM TRAINING') && !access('ivy', 'LIT') && sql.prepare(`SELECT COUNT(*) AS n FROM payments WHERE reference = ?`).get('pay_' + ivyCm).n === 1 && c2.body.paid.length === 0 && !c3.body.paid.includes('Litigation Suite'),
    'the same payment cannot unlock a second account or a second Suite');
let threw = false; try { sql.prepare(`INSERT INTO payments (username, item, currency, amount, reference, status, checkout) VALUES ('jo', 'suite', 'PHP', 1, 'pay_x', 'Verified', ?)`).run(ivyCm); } catch (e) { threw = true; }
check(threw, 'the database itself refuses a second payment row for one checkout');

// paid twice for one Suite (two tabs): one unlock, and the second payment waits for a refund decision
// one open payment page per Suite: pressing Pay again gives the same page, not a new one
const pat1 = await start('pat'); let made = creates;
const patAgain = await start('pat');
check(patAgain === pat1 && creates === made && sql.prepare(`SELECT COUNT(*) AS n FROM paymongo_checkouts WHERE username = 'pat'`).get().n === 1, 'pressing Pay online again for the same Suite gives the same payment page (no second checkout at PayMongo)');
// 💲 the price changes while a page is open: the page is closed, and paying on it anyway unlocks nothing
await call(pay, 'payments', master, 'POST', { action: 'SET_PRICE', item: 'topic:CM TRAINING', php: '2,600' });
check(ckOf(pat1).status === 'Expired' && expired.includes(pat1) && sessions[pat1].attributes.status === 'expired', 'when the Master Account changes a price, the payment pages opened at the old price are closed, here and at PayMongo');
await call(pay, 'payments', master, 'POST', { action: 'SET_PRICE', item: 'topic:CM TRAINING', php: '2,500' });
const pat2 = await start('pat');
check(typeof pat2 === 'string' && pat2 !== pat1 && ckOf(pat2).status === 'Open', 'after that, Pay online opens a new page at the price of the day');
setPay(pat1, {}); setPay(pat2, {});
await hookPaid(pat2); r = await hookPaid(pat1);
check(access('pat', 'CM TRAINING') === 'Approved' && verifiedOf('pat').length === 1 && r.body.state === 'review' && /paid twice/.test(rowsOf('pat')[1].note) && /had closed/.test(rowsOf('pat')[1].note) && ckOf(pat1).status === 'Review',
    'a second payment for the same Suite, made on the closed page, is not counted as revenue: it is flagged for the Master Account');

// 📧 mail on, and the two orders: return page first vs webhook first
check(mails.length === 0, 'with no mail set up, nothing was emailed (and every unlock above still happened)');
env.POSTMARK_SERVER_TOKEN = 'pm-token'; env.EMAIL_FROM = 'hello@example.test';
const shape = (who, cid) => JSON.stringify({ pay: rowsOf(who).map((x) => [x.item, x.amount, x.currency, x.status, x.method, x.decided_by, !!x.checkout]), access: access(who, 'CM TRAINING'), ck: ckOf(cid).status,
    by: sql.prepare(`SELECT decided_by FROM trainee_topic_access WHERE trainee_username = ?`).get(who).decided_by.replace(/pay_\w+/, 'pay'), mail: mails.filter((m) => m.To === who + '@example.test').length });
const kimCm = await start('kim'), leeCm = await start('lee');
setPay(kimCm, {}); setPay(leeCm, {});
r = await confirm('kim'); h = await hookPaid(kimCm);                 // return page first, then the webhook
check(r.body.paid.join() === 'Case Management Suite' && h.body.recorded === false && h.body.state === 'already', 'return page first: it unlocks, and the webhook after it changes nothing');
h = await hookPaid(leeCm); r = await confirm('lee');                 // the webhook first, then the return page
check(h.body.recorded === true && r.body.paid.join() === 'Case Management Suite' && r.body.waiting === 0, 'webhook first: it unlocks, and the return page says so');
check(shape('kim', kimCm) === shape('lee', leeCm) && JSON.parse(shape('kim', kimCm)).access === 'Approved' && JSON.parse(shape('kim', kimCm)).pay.length === 1, 'both orders end in exactly the same state');
for (let i = 0; i < 3; i++) await hookPaid(leeCm);
await confirm('lee');
check(rowsOf('lee').length === 1 && mails.filter((m) => m.To === 'lee@example.test').length === 1, 'the same webhook three more times: still one payment, one unlock, one email');
const mail = mails.find((m) => m.To === 'kim@example.test');
check(mails.length === 2 && mail.From === 'hello@example.test' && mail.MessageStream === 'outbound' && /Case Management Suite is unlocked/.test(mail.Subject) && /2,500\.00/.test(mail.TextBody) && mail.TextBody.includes('https://portal.example/programs.html') && !mail.Headers && !/—/.test(mail.Subject + mail.TextBody),
    'the subscriber gets one plain email: payment received, the Suite is unlocked');
mailDown = true;
const miaCm = await start('mia'); setPay(miaCm, {});
r = await hookPaid(miaCm);
check(r.body.recorded === true && access('mia', 'CM TRAINING') === 'Approved', 'if the email cannot be sent, the Suite still unlocks');
mailDown = false;

// a run that broke half way is finished by the retry
const nanCm = await start('nan'); setPay(nanCm, {});
let boom = true; env.TRAINING_DB = { prepare: (q) => { if (boom && /INSERT INTO trainee_topic_access/.test(q)) throw new Error('database hiccup'); return stmt(q); } };
r = await hookPaid(nanCm);
check(r.status === 500 && !access('nan', 'CM TRAINING') && ckOf(nanCm).status === 'Open' && mails.filter((m) => m.To === 'nan@example.test').length === 0, 'if the unlock breaks half way, the webhook answers 500 and the checkout stays open (PayMongo will call again)');
boom = false;
r = await hookPaid(nanCm);
check(r.body.recorded === true && access('nan', 'CM TRAINING') === 'Approved' && rowsOf('nan').length === 1 && mails.filter((m) => m.To === 'nan@example.test').length === 1, 'and the retry finishes it: unlocked, one payment, one email');
env.TRAINING_DB = { prepare: stmt };

// ↩ a refund made in PayMongo locks the Suite again
const refundEv = (payId, attrs = {}) => evOf('payment.refunded', { id: payId, type: 'payment', attributes: { amount: 250000, currency: 'PHP', status: 'refunded', ...attrs } });
const partEv = (refId, payId, amount, status = 'succeeded') => evOf('payment.refund.updated', { id: refId, type: 'refund', attributes: { payment_id: payId, status, amount } });
r = await hookCall(refundEv('pay_' + kimCm), (raw, t) => `t=${t},te=${sign('wrong', t, raw)},li=`);
check(r.status === 401 && access('kim', 'CM TRAINING') === 'Approved', 'a refund event with a bad signature changes nothing');
r = await hookCall(refundEv('pay_' + kimCm), signed);
check(r.body.refunded === true && access('kim', 'CM TRAINING') === 'Denied' && rowsOf('kim')[0].status === 'Refunded' && ckOf(kimCm).status === 'Refunded', 'a signed refund event locks the Suite again and marks the payment Refunded');
r = await hookCall(refundEv('pay_' + kimCm), signed);
check(r.body.refunded === false && logged('PAYMENT_REFUNDED_ONLINE').length === 1, 'once');
h = await hookPaid(kimCm); r = await confirm('kim');
check(h.body.recorded === false && access('kim', 'CM TRAINING') === 'Denied' && r.body.paid.length === 0 && verifiedOf('kim').length === 0, 'and the old paid event replayed after the refund does not unlock it again');
r = await hookCall(refundEv('pay_nobody'), signed);
check(r.status === 200 && r.body.refunded === false && payments().every((x) => x.reference !== 'pay_nobody'), 'a refund for a payment this portal never recorded locks nothing');
r = await hookCall(evOf('payment.refund.updated', { id: 'ref_0', type: 'refund', attributes: { payment_id: 'pay_' + miaCm, status: 'succeeded', amount: 50000 } }), signed);
check(r.body.refunded === false && access('mia', 'CM TRAINING') === 'Approved' && rowsOf('mia')[0].status === 'Verified' && logged('PAYMENT_PART_REFUNDED_ONLINE').length === 1, 'a part refund locks nothing by itself: it is logged for the Master Account');
r = await hookCall(evOf('payment.refund.updated', { id: 'ref_0', type: 'refund', attributes: { payment_id: 'pay_' + miaCm, status: 'pending', amount: 250000 } }), signed);
check(r.body.ignored === 'refund not finished' && access('mia', 'CM TRAINING') === 'Approved', 'nor a refund that has not gone through');
r = await hookCall(evOf('payment.refund.updated', { id: 'ref_1', type: 'refund', attributes: { payment_id: 'pay_' + miaCm, status: 'succeeded' } }), signed);
check(r.body.refunded === true && access('mia', 'CM TRAINING') === 'Denied', 'a finished refund reported the other way locks it too');
const kim2 = await start('kim');
check(typeof kim2 === 'string', 'after a refund the Suite can be bought again');

// ───────── 🔎 Found in review: stale prices, refunds out of order, part refunds, and a few smaller holes ─────────
// 💲 a price that changed without the page being closed (say PayMongo could not be reached): the old price still unlocks nothing
const raeCm = await start('rae');
sql.prepare(`UPDATE prices SET php = 400000 WHERE item = 'topic:CM TRAINING'`).run();
setPay(raeCm, {});
h = await hookPaid(raeCm); r = await confirm('rae');
check(h.body.state === 'review' && !access('rae', 'CM TRAINING') && verifiedOf('rae').length === 0 && /price has changed/.test(rowsOf('rae')[0].note) && /4,000\.00/.test(rowsOf('rae')[0].note) && r.body.paid.length === 0 && r.body.review.length === 1,
    'a page opened at an old price and paid after the price went up unlocks nothing: it waits for the Master Account, with the new price in the note');
sql.prepare(`UPDATE prices SET php = 250000 WHERE item = 'topic:CM TRAINING'`).run();
const raeLit = await start('rae', 'topic:LIT'); setPay(raeLit, {});
h = await hookPaid(raeLit);
check(h.body.recorded === true && access('rae', 'LIT') === 'Approved', 'while a page paid at the price of the day unlocks as before');

// ↩ a refund that arrives BEFORE the paid event was recorded is remembered: the late paid event unlocks nothing
const tiaCm = await start('tia'); setPay(tiaCm, {});
r = await hookCall(refundEv('pay_' + tiaCm), signed);
check(r.status === 200 && r.body.refunded === false && rowsOf('tia').length === 0 && sql.prepare(`SELECT whole FROM paymongo_refunds WHERE payment_id = ?`).get('pay_' + tiaCm).whole === 1, 'a refund for a payment not on record yet is written down');
h = await hookPaid(tiaCm); r = await confirm('tia');
check(h.body.recorded === false && h.body.state === 'ignored' && !access('tia', 'CM TRAINING') && rowsOf('tia').length === 0 && ckOf(tiaCm).status === 'Refunded' && r.body.paid.length === 0 && r.body.waiting === 0 && logged('PAYMENT_REFUNDED_BEFORE_UNLOCK').length === 1,
    'so the paid event that turns up afterwards (a retry, or the return page) unlocks nothing and counts no revenue');
h = await hookPaid(tiaCm);
check(!access('tia', 'CM TRAINING') && rowsOf('tia').length === 0 && logged('PAYMENT_REFUNDED_BEFORE_UNLOCK').length === 1, 'however often it is sent');
// the same when the refund only shows on the payment PayMongo hands over
const umaCm = await start('uma'); setPay(umaCm, { refunds: [{ id: 'ref_u', type: 'refund', attributes: { amount: 250000, status: 'succeeded' } }] });
h = await hookPaid(umaCm); r = await confirm('uma');
check(h.body.recorded === false && !access('uma', 'CM TRAINING') && rowsOf('uma').length === 0 && r.body.paid.length === 0, 'a payment PayMongo itself shows as refunded in full unlocks nothing, even with status paid');
const umaLit = await start('uma', 'topic:LIT'); setPay(umaLit, { amount_refunded: 10000 });
h = await hookPaid(umaLit);
check(h.body.state === 'review' && !access('uma', 'LIT') && /part of it has been refunded/.test(rowsOf('uma')[0].note), 'and one refunded in part is held for the Master Account, not unlocked');

// ↩ part refunds are added up per payment; the Suite locks when they reach what was paid
const vicCm = await start('vic'); setPay(vicCm, {}); await hookPaid(vicCm);
const partLogs = logged('PAYMENT_PART_REFUNDED_ONLINE').length;
r = await hookCall(partEv('ref_v1', 'pay_' + vicCm, 100000), signed);
check(r.body.refunded === false && access('vic', 'CM TRAINING') === 'Approved' && rowsOf('vic')[0].status === 'Verified', 'a first part refund (1,000 of 2,500) leaves the Suite open');
r = await hookCall(partEv('ref_v1', 'pay_' + vicCm, 100000), signed); await hookCall(partEv('ref_v1', 'pay_' + vicCm, 100000), signed);
check(r.body.refunded === false && access('vic', 'CM TRAINING') === 'Approved' && logged('PAYMENT_PART_REFUNDED_ONLINE').length === partLogs + 1, 'the same refund sent again is not added twice');
r = await hookCall(partEv('ref_v2', 'pay_' + vicCm, 150000), signed);
check(r.body.refunded === true && access('vic', 'CM TRAINING') === 'Denied' && rowsOf('vic')[0].status === 'Refunded' && ckOf(vicCm).status === 'Refunded', 'a second part refund that brings the total to the full amount locks the Suite and marks the payment Refunded');
// payment.refunded says how much went back: a small goodwill refund does not lock a paying customer
const wesCm = await start('wes'); setPay(wesCm, {}); await hookPaid(wesCm);
r = await hookCall(refundEv('pay_' + wesCm, { status: 'paid', refunds: [{ id: 'ref_w1', attributes: { amount: 10000, status: 'succeeded' } }] }), signed);
check(r.body.refunded === false && access('wes', 'CM TRAINING') === 'Approved' && rowsOf('wes')[0].status === 'Verified', 'a payment.refunded event for part of the amount (100 of 2,500) locks nothing and leaves the payment Verified');
paymentsApi['pay_' + wesCm] = { id: 'pay_' + wesCm, attributes: { amount: 250000, amount_refunded: 20000, status: 'paid' } };
r = await hookCall(refundEv('pay_' + wesCm, { status: 'paid' }), signed);
check(r.body.refunded === false && access('wes', 'CM TRAINING') === 'Approved' && sql.prepare(`SELECT refunded FROM paymongo_refunds WHERE payment_id = ?`).get('pay_' + wesCm).refunded === 20000, 'when the event does not say how much, the portal asks PayMongo for the payment');
delete paymentsApi['pay_' + wesCm];
r = await hookCall(refundEv('pay_' + wesCm, { amount_refunded: 250000 }), signed);
check(r.body.refunded === true && access('wes', 'CM TRAINING') === 'Denied' && rowsOf('wes')[0].status === 'Refunded', 'and locks once the whole amount has gone back');

// ↩ a refund does not lock a Suite that another confirmed payment still pays for
const xia1 = await start('xia'); setPay(xia1, {}); await hookPaid(xia1);
sql.prepare(`UPDATE trainee_topic_access SET status = 'Denied' WHERE trainee_username = 'xia'`).run();   // revoked by mistake
const xia2 = await start('xia'); setPay(xia2, {}); await hookPaid(xia2);
check(typeof xia2 === 'string' && access('xia', 'CM TRAINING') === 'Approved' && verifiedOf('xia').length === 2, '(a Suite revoked by mistake and paid for a second time)');
r = await hookCall(refundEv('pay_' + xia1), signed);
check(r.body.refunded === false && access('xia', 'CM TRAINING') === 'Approved' && rowsOf('xia')[0].status === 'Refunded' && verifiedOf('xia').length === 1, 'refunding the first of two payments leaves the Suite open: the second still pays for it');
r = await hookCall(refundEv('pay_' + xia2), signed);
check(r.body.refunded === true && access('xia', 'CM TRAINING') === 'Denied', 'refunding the last one locks it');
const zedCm = await start('zed'); setPay(zedCm, {}); await hookPaid(zedCm);
await call(pay, 'payments', master, 'POST', { action: 'RECORD', username: 'zed', item: 'suite', currency: 'PHP', amount: '9999', method: 'Cash' });
r = await call(pay, 'payments', master, 'POST', { action: 'REFUND', id: rowsOf('zed')[0].id, note: 'paid for both' });
check(r.status === 200 && rowsOf('zed')[0].status === 'Refunded' && access('zed', 'CM TRAINING') === 'Approved' && suiteOf('zed') === 'Approved', 'the Master Account refunding a single Suite leaves it open when a confirmed Full Suite payment covers it');

// ↩ a held payment refunded in PayMongo is closed as Refunded: Verify cannot unlock a Suite for money that went back
const quinRow = rowsOf('quin')[0];
r = await hookCall(refundEv(quinRow.reference), signed);
check(r.body.refunded === false && rowsOf('quin')[0].status === 'Refunded' && !access('quin', 'CM TRAINING'), 'a payment that was waiting for the Master Account and is refunded in PayMongo becomes Refunded');
r = await call(pay, 'payments', master, 'POST', { action: 'VERIFY', id: quinRow.id });
check(r.status === 409 && !access('quin', 'CM TRAINING') && rowsOf('quin')[0].status === 'Refunded', 'and Verify refuses it: nothing unlocks');

// 🩹 the accounts database cannot be read for a moment: the payment is NOT turned into manual work
const yulCm = await start('yul'); setPay(yulCm, {});
const goodDb = env.DB;
env.DB = { prepare: (q) => { if (/FROM users WHERE username/.test(q)) throw new Error('D1_ERROR: no such table: users'); return stmt(q); } };
h = await hookPaid(yulCm);
check(h.status === 500 && rowsOf('yul').length === 0 && ckOf(yulCm).status === 'Open' && !access('yul', 'CM TRAINING') && !/D1_ERROR|users/.test(JSON.stringify(h.body)), 'if the account cannot be read, the webhook answers 500 and nothing is recorded (not even a held payment)');
delete env.DB;
h = await hookPaid(yulCm);
check(h.status === 500 && rowsOf('yul').length === 0 && ckOf(yulCm).status === 'Open', 'the same when the accounts database is not connected at all');
env.DB = goodDb;
h = await hookPaid(yulCm);
check(h.body.recorded === true && access('yul', 'CM TRAINING') === 'Approved' && rowsOf('yul').length === 1 && rowsOf('yul')[0].status === 'Verified', 'and PayMongo\'s retry unlocks it by itself');

// 🚦 pressing Pay on a page that was already paid settles it instead of opening another
const abeCm = await start('abe'); setPay(abeCm, {}); made = creates;
r = await start('abe');
check(r.status === 409 && r.body.paid === true && /unlocked/.test(r.body.error) && creates === made && access('abe', 'CM TRAINING') === 'Approved' && verifiedOf('abe').length === 1, 'pressing Pay online again after paying unlocks the Suite and opens no second page');
// the return page looks at every open page, not only the newest five
const beaCm = await start('bea');
for (let i = 0; i < 7; i++) sql.prepare(`INSERT INTO paymongo_checkouts (id, username, item, amount, status, created_at) VALUES (?, 'bea', 'topic:LIT', 100000, 'Open', datetime('now', '+1 minute'))`).run('cs_gone_' + i);
setPay(beaCm, {});
r = await confirm('bea');
check(r.body.paid.join() === 'Case Management Suite' && access('bea', 'CM TRAINING') === 'Approved', 'someone with several newer open pages who paid on an older one is still unlocked by the return page');
// a cap on new pages per account per hour
sql.prepare(`DELETE FROM paymongo_checkouts WHERE id LIKE 'cs_gone_%'`).run();
for (let i = 0; i < pm.STARTS_PER_HOUR; i++) sql.prepare(`INSERT INTO paymongo_checkouts (id, username, item, amount, status) VALUES (?, 'cy', 'topic:LIT', 100000, 'Expired')`).run('cs_cy_' + i);
made = creates;
r = await start('cy');
check(r.status === 429 && /last hour/.test(r.body.error) && creates === made, 'an account that keeps opening payment pages is stopped for the hour (' + pm.STARTS_PER_HOUR + ' an hour), and PayMongo is not called');
sql.prepare(`UPDATE paymongo_checkouts SET created_at = datetime('now', '-2 hours') WHERE id LIKE 'cs_cy_%'`).run();
r = await start('cy');
check(typeof r === 'string', 'and can pay again once the hour has passed');
// what goes wrong inside stays inside
pmDown = 'The API key sk_account_state: account is under review';
r = await start('sam');
check(r.status === 502 && r.body.error === 'Online payment could not be reached. Please try again in a moment.' && !/account|key|PayMongo:/.test(r.body.error), 'when PayMongo answers with an error, the subscriber sees one plain line, not PayMongo\'s words');
check(logged('PAYMENT_ONLINE_ERROR').length === 1 && /under review/.test(logged('PAYMENT_ONLINE_ERROR')[0].details), 'and the detail is kept in the activity log for the Master Account');
pmDown = '';
env.TRAINING_DB = { prepare: (q) => { if (/FROM paymongo_checkouts WHERE username = \? AND status IN/.test(q)) throw new Error('D1_ERROR: no such column: secret_col'); return stmt(q); } };
r = await confirm('sam');
check(r.status === 502 && !/D1_ERROR|secret_col/.test(JSON.stringify(r.body)), 'nor a database error on the return page');
env.TRAINING_DB = { prepare: stmt };

// the admin's overrides win over an automatic unlock, and stay
put('_programs.js', fs.readFileSync('functions/_programs.js', 'utf8'));
const topics = await import(put('topics.mjs', fs.readFileSync('functions/api/topics.js', 'utf8').replace("'../_utils.js'", `'${utilsUrl}'`).replace("'../_ft-block.js'", `'${ftbUrl}'`).replace("'../_paywall.js'", `'${pwUrl}'`)));
r = await call(topics, 'topics', boss, 'POST', { action: 'DENY', topicKey: 'CM TRAINING', traineeUsername: 'lee' });
h = await hookPaid(leeCm); await confirm('lee');
check(r.status === 200 && access('lee', 'CM TRAINING') === 'Denied' && h.body.recorded === false, 'an admin revoking a Suite that unlocked by itself locks it, and a replayed payment does not undo that');
r = await call(topics, 'topics', boss, 'POST', { action: 'SUSPEND', topicKey: 'CM TRAINING', traineeUsername: 'nan' });
h = await hookPaid(nanCm); await confirm('nan');
check(r.status === 200 && access('nan', 'CM TRAINING') === 'Suspended' && h.body.recorded === false, 'an admin suspending it locks it, and a replayed payment does not undo that');
r = await start('nan');
check(r.status === 409 && /paused/.test(r.body.error), 'a suspended Suite cannot be paid for: the subscriber is told to contact us first');
r = await call(topics, 'topics', boss, 'POST', { action: 'RESTORE', topicKey: 'CM TRAINING', traineeUsername: 'nan' });
check(access('nan', 'CM TRAINING') === 'Approved', 'and Restore brings it back');
r = await call(topics, 'topics', boss, 'POST', { action: 'GRANT', topicKey: 'LIT', traineeUsername: 'nan' });
check(r.status === 403 && access('nan', 'LIT') !== 'Approved', 'an ordinary admin cannot open a Suite by hand');
r = await call(topics, 'topics', master, 'POST', { action: 'GRANT', topicKey: 'LIT', traineeUsername: 'nan' });
check(r.status === 200 && access('nan', 'LIT') === 'Approved', 'the Master Account can: the Suite opens at once, without a payment');
r = await call(topics, 'topics', master, 'POST', { action: 'GRANT', topicKey: 'LIT', traineeUsername: 'nan' });
check(r.status === 409 && /already open/.test(r.body.error), 'opening it twice says it is already open');
r = await call(topics, 'topics', boss, 'POST', { action: 'SUSPEND', topicKey: 'LIT', traineeUsername: 'nan' });
r = await call(topics, 'topics', master, 'POST', { action: 'GRANT', topicKey: 'LIT', traineeUsername: 'nan' });
check(r.status === 409 && /suspended/.test(r.body.error) && access('nan', 'LIT') === 'Suspended', 'a suspended Suite is restored, not opened again');
sql.prepare(`DELETE FROM trainee_topic_access WHERE trainee_username = 'nan' AND topic_key = 'LIT'`).run();
r = await call(pay, 'payments', master, 'POST', { action: 'REFUND', id: rowsOf('pat')[0].id, note: 'test' });
h = await hookPaid(pat1);
check(r.status === 200 && access('pat', 'CM TRAINING') === 'Denied' && h.body.recorded === false, 'the Master Account refunding an online payment locks the Suite, and it stays locked');
// suspended after the checkout was opened, then paid: the suspension wins, and nobody is told "unlocked"
const oliCm = await start('oli');
sql.prepare(`INSERT INTO trainee_topic_access (trainee_username, topic_key, status) VALUES ('oli', 'CM TRAINING', 'Suspended')`).run();
setPay(oliCm, {});
h = await hookPaid(oliCm); r = await confirm('oli');
check(h.body.state === 'review' && access('oli', 'CM TRAINING') === 'Suspended' && r.body.paid.length === 0 && r.body.review.length === 1 && verifiedOf('oli').length === 0, 'paying for a Suite an admin suspended meanwhile unlocks nothing, and the page does not say unlocked');

// a live key takes live payments only
env.PAYMONGO_SECRET_KEY = 'sk_live_abc';
const jo2 = await start('jo', 'topic:LIT'); setPay(jo2, { livemode: false });
h = await hookPaid(jo2);
check(h.body.ignored && !access('jo', 'LIT') && verifiedOf('jo').length === 0, 'on a live key, a test-mode event unlocks nothing');
r = await confirm('jo');
check(r.body.paid.length === 0 && !access('jo', 'LIT'), 'nor a test-mode payment on the return page');
env.PAYMONGO_SECRET_KEY = 'sk_test_abc';

// free stays free; the ledger still adds up
check(verifiedOf('ann').length === 1 && led.summary.all.PHP === 1249900, '(the earlier ledger total was untouched by the refused payments)');
const led2 = await (async () => { const request = new Request('https://portal.example/api/payments?view=ledger', { headers: { Cookie: 'tvc_session=' + await u.createSessionToken({ ...master, fullName: 'm' }, env.SESSION_SECRET) } }); return (await pay.onRequestGet({ request, env })).json(); })();
const sumVerified = sql.prepare(`SELECT COALESCE(SUM(amount), 0) AS n FROM payments WHERE status = 'Verified'`).get().n;
check(led2.summary.all.PHP === sumVerified && led2.ledger.filter((x) => x.status === 'Submitted').every((x) => /NOT unlocked/.test(x.note)), 'only confirmed payments count as revenue; the held ones wait with their reason');

// the wording no longer promises an admin step for an online payment
const prog = fs.readFileSync('programs.html', 'utf8'), hookSrc = fs.readFileSync('functions/api/paymongo-webhook.js', 'utf8'), pmSrc = fs.readFileSync('functions/api/paymongo.js', 'utf8');
check(!/Pay through the link, then ask again/.test(prog) && !/an admin unlocks it for you/.test(prog) && !/an admin will review it\.' *—|—\s*an admin/.test(prog), 'the Suites page no longer says "pay, then ask again"');
check(/unlocks by itself/.test(co) && /checked by hand/.test(co), 'checkout says which way unlocks by itself and which is checked by hand');
check(!/already recorded/.test(paid) && /Nothing to confirm/.test(paid) && /needs a quick check/.test(paid) && /r\.status === 503/.test(paid) && !/—/.test(paid), 'the return page tells the truth: unlocked, being checked, nothing found, or not set up');
check(/settleCheckout/.test(hookSrc) && !/setAccess|INSERT INTO payments/.test(hookSrc) && (pmSrc.match(/setAccess\(db, info, c\.username, 'Approved'/g) || []).length === 1, 'the webhook and the return page unlock through the one shared function');
check(/announcePaid/.test(prog) && /tvc_paid_seen/.test(prog), 'the Suites page tells a subscriber once that their payment unlocked a Suite');
check(/function paidSeen\(/.test(prog) && /paidSeen\(done\.filter/.test(prog.slice(prog.indexOf('async function checkAccessNow'))), 'and not twice when the page was open while it was confirmed (the live check marks it as told)');

console.log(failed ? `\n${failed} check(s) failed` : '\nPayMongo test passed (online checkout, automatic unlock under the money rules, signed webhook, refunds, admin overrides, no double counting).');
process.exit(failed ? 1 : 0);
