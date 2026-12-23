// 🧪 Mock ledger (functions/api/payments.js): a busy week of made-up payments run through the real checkout, decisions, offline
// records and refunds, with the database answering after a few random milliseconds like the real one, so two requests at once
// really overlap. The ledger's rows and totals are then checked against a tally taken straight from the table:
//   • a double-click on Submit makes ONE payment (the checkout code is claimed in one step); two people typing one reference at
//     once make one, and the other can correct it with the same code; "Verify anyway" never puts two live payments on a reference;
//   • the email's Approve button and the ledger's Verify button pressed together verify once;
//   • total, today (Manila), waiting, refunded and paid-unlock counts match the table; a PayMongo part refund is taken off revenue;
//   • every Verified Suite is unlocked and every Refunded one is locked again; old duplicates are listed for the Master Account.
// Run: node --no-warnings .github/scripts/ledger-mock.mjs   (from the repository root)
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
const jitter = () => new Promise((r) => setTimeout(r, Math.random() * 4));   // the real database answers after a few ms, so two requests at once overlap
const stmt = (q) => { let a = []; const o = { bind: (...x) => { a = x; return o; }, run: async () => { await jitter(); const r = sql.prepare(q).run(...a); return { meta: { changes: r.changes, last_row_id: Number(r.lastInsertRowid) } }; }, first: async () => { await jitter(); return sql.prepare(q).get(...a) || null; }, all: async () => { await jitter(); return { results: sql.prepare(q).all(...a) }; } }; return o; };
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

// ================= 🧪 MOCK LEDGER: a busy week of payments, checked against an independent tally =================
for (const c of ['first_name', 'mi', 'last_name', 'suffix', 'email']) sql.exec(`ALTER TABLE users ADD COLUMN ${c} TEXT`);
const N = 12, people = [];
for (let i = 0; i < N; i++) { const n = 'mock' + i; sql.prepare(`INSERT INTO users (id, username, status, user_type, first_name, last_name, email) VALUES (?, ?, 'Approved', 'Trainee', ?, 'Test', ?)`).run(String(100 + i), n, 'Mock' + i, n + '@x.example'); const s = S(n, 'Trainee'); people.push(s); await u.upsertSessionHeartbeat(env.DB, { username: n, fullName: n, batchId: 'B1', userType: 'Trainee' }); }
await call(master, 'POST', { action: 'SET_PRICE', item: 'suite', php: '9999', usd: '199' });
await call(master, 'POST', { action: 'SET_PRICE', item: 'topic:CM TRAINING', php: '2500', usd: '49' });
await call(master, 'POST', { action: 'SET_PRICE', item: 'topic:EA  PA TRAINING-OUTSOURCED MANP', php: '3000', usd: '59' });
const QR = 'data:image/png;base64,iVBORw0KGgo=';
await call(master, 'POST', { action: 'SET_SETTINGS', gcash: { name: 'L F', number: '0917 123 4567', qr: QR }, gotyme: { name: 'L F', number: '0123 4567 8901', qr: QR }, wise: { name: 'L F', email: 'l@w.example', link: 'https://wise.com/pay/me/lf' } });
const problems = [];
const ref13 = (n) => String(1000000000000 + n);
let refN = 0;
const ITEMS = ['topic:CM TRAINING', 'topic:EA  PA TRAINING-OUTSOURCED MANP', 'suite'];
const METHODS = [['GCash', () => ref13(++refN)], ['GoTyme', () => 'GT' + String(10000000 + (++refN))], ['Wise', () => '#' + String(300000000 + (++refN))]];

// 1) everyone pays, some double-click Submit (two requests at once with the same code)
const ids = [];
for (let i = 0; i < N; i++) {
    const who = people[i], item = ITEMS[i % 3], [method, mkRef] = METHODS[i % 3];
    const st = await call(who, 'POST', { action: 'START', item, method });
    if (st.status !== 200) { problems.push(`START failed for ${who.username}: ${JSON.stringify(st.body)}`); continue; }
    const body = { action: 'SUBMIT', item, method, code: st.body.code, reference: mkRef(), sender: SENDER[method], receipt: receiptOf(++receiptN) };
    if (i % 4 === 0) {   // double click: same code, same reference, same receipt, at the same moment
        const [a, b] = await Promise.all([call(who, 'POST', body), call(who, 'POST', body)]);
        const okN = [a, b].filter((x) => x.status === 200).length;
        if (okN !== 1) problems.push(`double-click Submit by ${who.username} made ${okN} payments (expected 1)`);
        ids.push(...[a, b].filter((x) => x.status === 200).map((x) => x.body.id));
    } else {
        const r1 = await call(who, 'POST', body);
        if (r1.status !== 200) problems.push(`Submit failed for ${who.username}: ${JSON.stringify(r1.body)}`); else ids.push(r1.body.id);
    }
}
// 2) the Master Account decides: verify most, reject one, verify twice at once (button + button), refund one
const row = (id) => sql.prepare(`SELECT * FROM payments WHERE id = ?`).get(id);
const uniq = [...new Set(ids)];
for (const [k, id] of uniq.entries()) {
    if (k === 1) { await call(master, 'POST', { action: 'REJECT', id, note: 'not found' }); continue; }
    if (k === 2) { const [a, b] = await Promise.all([call(master, 'POST', { action: 'VERIFY', id }), call(master, 'POST', { action: 'VERIFY', id })]);
        if ([a, b].filter((x) => x.status === 200).length !== 1) problems.push('two Verify clicks at once both went through'); continue; }
    if (k === 5) continue;   // left waiting
    await call(master, 'POST', { action: 'VERIFY', id });
    if (k === 3) await call(master, 'POST', { action: 'REFUND', id, note: 'changed mind' });
}
// 3) an offline payment recorded by hand, and the same reference typed again with spaces
let r1 = await call(master, 'POST', { action: 'RECORD', username: 'mock0', item: 'topic:EA  PA TRAINING-OUTSOURCED MANP', currency: 'PHP', amount: '3000', method: 'GCash', reference: '2000000000001' });
if (r1.status !== 200) problems.push('RECORD failed: ' + JSON.stringify(r1.body));
r1 = await call(master, 'POST', { action: 'RECORD', username: 'mock1', item: 'topic:EA  PA TRAINING-OUTSOURCED MANP', currency: 'PHP', amount: '3000', method: 'GCash', reference: '2000 0000 00001' });
if (r1.status === 200) problems.push('the same GCash reference typed with spaces was recorded twice');
// 4) a Manila-midnight payment: verified at 16:30 UTC yesterday = 00:30 Manila today
const late = sql.prepare(`INSERT INTO payments (username, item, item_label, currency, amount, method, reference, status, decided_at, submitted_at) VALUES ('night', 'suite', 'Full Suite', 'USD', 19900, 'Wise', '999000111', 'Verified', ?, ?)`);
const t = new Date(); t.setUTCHours(16, 30, 0, 0); if (t > new Date()) t.setUTCDate(t.getUTCDate() - 1);
const stamp = t.toISOString().replace('T', ' ').slice(0, 19); late.run(stamp, stamp);

// 5) two different people type the same GCash reference at the same moment: only one may keep it
{
    const [x, y] = [people[1], people[5]], item = 'topic:CM TRAINING';
    const [sx, sy] = await Promise.all([call(x, 'POST', { action: 'START', item, method: 'GCash' }), call(y, 'POST', { action: 'START', item, method: 'GCash' })]);
    const ref = ref13(777);
    const [a, b] = await Promise.all([
        call(x, 'POST', { action: 'SUBMIT', item, method: 'GCash', code: sx.body.code, reference: ref, sender: SENDER.GCash, receipt: receiptOf(++receiptN) }),
        call(y, 'POST', { action: 'SUBMIT', item, method: 'GCash', code: sy.body.code, reference: ref, sender: SENDER.GCash, receipt: receiptOf(++receiptN) })]);
    const okN = [a, b].filter((q) => q.status === 200).length;
    if (okN !== 1) problems.push(`one reference typed by two people at once made ${okN} payments (expected 1)`);
    const loser = a.status === 200 ? [y, sy, b] : [x, sx, a];
    if (okN === 1) {   // the one refused can correct the reference with the same code
        const again = await call(loser[0], 'POST', { action: 'SUBMIT', item, method: 'GCash', code: loser[1].body.code, reference: ref13(778), sender: SENDER.GCash, receipt: receiptOf(++receiptN) });
        if (again.status !== 200) problems.push('after a refused duplicate reference, the same code could not be used with the right reference: ' + JSON.stringify(again.body));
    }
}
// 6) a rejected payment whose reference someone else now uses: "Verify anyway" must not make two live rows
{
    const rej = sql.prepare(`SELECT * FROM payments WHERE status = 'Rejected' LIMIT 1`).get();
    const who = people[7], item = 'topic:CM TRAINING';
    const st = await call(who, 'POST', { action: 'START', item, method: rej.method });
    const r2 = await call(who, 'POST', { action: 'SUBMIT', item, method: rej.method, code: st.body.code, reference: rej.reference, sender: SENDER[rej.method], receipt: receiptOf(++receiptN) });
    if (r2.status !== 200) problems.push('a reference from a rejected payment could not be used for a new one: ' + JSON.stringify(r2.body));
    const v = await call(master, 'POST', { action: 'VERIFY', id: rej.id });
    if (v.status === 200) problems.push('"Verify anyway" put a second live payment on one reference');
    else if (v.status >= 500) problems.push('"Verify anyway" on a reused reference crashed: ' + JSON.stringify(v.body));
}
// 7) the email's Approve button and the ledger's Verify button pressed at the same moment
{
    const who = people[9], item = 'topic:EA  PA TRAINING-OUTSOURCED MANP';
    const st = await call(who, 'POST', { action: 'START', item, method: 'GCash' });
    const sub = await call(who, 'POST', { action: 'SUBMIT', item, method: 'GCash', code: st.body.code, reference: ref13(888), sender: SENDER.GCash, receipt: receiptOf(++receiptN) });
    const p = sql.prepare(`SELECT * FROM payments WHERE id = ?`).get(sub.body.id);
    const link = await notify.decisionUrl(env, 'https://portal.example', p, 'approve');
    const viaMail = async () => { const res = await decision.onRequestPost({ request: new Request(link, { method: 'POST', headers: { Origin: 'https://portal.example', 'Content-Type': 'application/x-www-form-urlencoded', 'CF-Connecting-IP': '10.9.9.9' }, body: '' }), env }); return res.status; };
    const [m, b] = await Promise.all([viaMail(), call(master, 'POST', { action: 'VERIFY', id: p.id })]);
    const acts = sql.prepare(`SELECT COUNT(*) AS n FROM activity_log WHERE action = 'PAYMENT_VERIFIED' AND details LIKE ?`).get('%"id":' + p.id + ',%').n;
    if (acts !== 1) problems.push(`the email button and the ledger button at once verified one payment ${acts} times`);
}
// 8) duplicates already in an old database (from before the lock) are listed for the Master Account
{
    const old = [{ id: 901, username: 'zed', item: 'suite', item_label: 'Full Suite', amount: 999900, currency: 'PHP', status: 'Verified', reference: '5550001112223', submitted_at: '2026-12-01 02:00:00' },
        { id: 902, username: 'zed', item: 'suite', item_label: 'Full Suite', amount: 999900, currency: 'PHP', status: 'Submitted', reference: '5550001112223', submitted_at: '2026-12-01 02:00:01' },
        { id: 903, username: 'amy', item: 'suite', item_label: 'Full Suite', amount: 999917, currency: 'PHP', status: 'Verified', reference: 'A1', submitted_at: '2026-12-02 01:00:00' },
        { id: 904, username: 'amy', item: 'suite', item_label: 'Full Suite', amount: 999933, currency: 'PHP', status: 'Verified', reference: 'A2', submitted_at: '2026-12-02 03:00:00' },
        { id: 905, username: 'amy', item: 'suite', item_label: 'Full Suite', amount: 999950, currency: 'PHP', status: 'Rejected', reference: 'A3', submitted_at: '2026-12-02 04:00:00' }];
    const d = api.ledgerDuplicates(old);
    if (d.length !== 2 || d[0].ids.join() !== '901,902' || d[1].ids.join() !== '903,904') problems.push('old duplicates are not listed right: ' + JSON.stringify(d));
}

// 9) a PayMongo payment with part of it refunded: it stays Verified, and only what was kept counts as revenue
{
    sql.exec(`CREATE TABLE IF NOT EXISTS paymongo_refunds (payment_id TEXT PRIMARY KEY, refunded INTEGER, whole INTEGER)`);
    try { sql.exec(`ALTER TABLE payments ADD COLUMN checkout TEXT`); } catch (e) { /* there */ }
    sql.prepare(`INSERT INTO payments (username, item, item_label, currency, amount, method, reference, status, decided_at, checkout) VALUES ('online1', 'suite', 'Full Suite', 'PHP', 999900, 'PayMongo GCash', 'pay_part1', 'Verified', datetime('now'), 'cs_1')`).run();
    sql.prepare(`INSERT INTO paymongo_refunds VALUES ('pay_part1', 200000, 0)`).run();
    const L9 = await call(master, 'GET', null, '?view=ledger');
    const row9 = L9.body.ledger.find((p) => p.reference === 'pay_part1');
    if (!row9 || row9.refunded_part !== 200000) problems.push('a part refund is not shown on its ledger row: ' + JSON.stringify(row9));
    const before = (await (async () => { const x = sql.prepare(`SELECT SUM(amount) AS n FROM payments WHERE status = 'Verified' AND currency = 'PHP' AND amount > 0`).get(); return x.n; })());
    if (L9.body.summary.all.PHP !== before - 200000) problems.push(`a part refund is still counted as revenue: ledger ${L9.body.summary.all.PHP}, kept ${before - 200000}`);
    sql.prepare(`DELETE FROM payments WHERE reference = 'pay_part1'`).run(); sql.exec(`DELETE FROM paymongo_refunds`);
}

// ---- the independent tally, straight from the table ----
const all = sql.prepare(`SELECT * FROM payments`).all();
const manila = (s) => new Date(new Date(String(s).replace(' ', 'T') + 'Z').getTime() + 8 * 3600e3).toISOString().slice(0, 10);
const today = manila(new Date().toISOString().replace('T', ' ').slice(0, 19));
const want = { all: { PHP: 0, USD: 0 }, today: { PHP: 0, USD: 0 }, pending: 0, refunded: { PHP: 0, USD: 0 }, verifiedCount: 0 };
for (const p of all) {
    if (p.status === 'Verified' && p.amount > 0) { want.all[p.currency] += p.amount; want.verifiedCount++; if (manila(p.decided_at || p.submitted_at) === today) want.today[p.currency] += p.amount; }
    if (p.status === 'Submitted') want.pending++;
    if (p.status === 'Refunded') want.refunded[p.currency] += p.amount;
}
const L = await call(master, 'GET', null, '?view=ledger');
const s = L.body.summary;
const same = (a, b, what) => { if (JSON.stringify(a) !== JSON.stringify(b)) problems.push(`${what}: ledger says ${JSON.stringify(a)}, table says ${JSON.stringify(b)}`); };
same(L.body.ledger.length, all.length, 'rows in the ledger');
same(s.all, want.all, 'total revenue'); same(s.today, want.today, "today's revenue"); same(s.pending, want.pending, 'waiting to verify');
same(s.refunded, want.refunded, 'refunded'); same(s.verifiedCount, want.verifiedCount, 'paid unlocks');
if ((L.body.duplicates || []).length) problems.push('the ledger lists duplicates in a clean week: ' + JSON.stringify(L.body.duplicates));
// each payment once per reference
const byRef = {}; for (const p of all) if (p.reference && p.status !== 'Rejected') (byRef[p.reference] = (byRef[p.reference] || 0) + 1);
for (const [k, n] of Object.entries(byRef)) if (n > 1) problems.push(`reference ${k} is on ${n} live rows`);
// every Verified payment unlocked what it paid for, every Refunded one is locked again (unless paid another way)
for (const p of all) {
    if (!p.item.startsWith('topic:')) continue;
    const a = sql.prepare(`SELECT status FROM trainee_topic_access WHERE trainee_username = ? AND topic_key = ?`).get(p.username, p.item.slice(6));
    const paidElse = all.some((q) => q.id !== p.id && q.username === p.username && q.item === p.item && q.status === 'Verified');
    if (p.status === 'Verified' && (!a || a.status !== 'Approved')) problems.push(`#${p.id} ${p.username} is Verified but ${p.item} is ${a ? a.status : 'not unlocked'}`);
    if (p.status === 'Refunded' && !paidElse && a && a.status === 'Approved') problems.push(`#${p.id} ${p.username} was refunded but ${p.item} is still unlocked`);
}
console.log('Mock ledger:', all.length, 'payments', JSON.stringify(all.map((p) => [p.id, p.username, p.item.slice(0, 12), p.method, p.status, p.amount, p.currency])));
console.log(problems.length ? 'PROBLEMS:\n- ' + problems.join('\n- ') : 'Mock ledger check passed (no lost, doubled or mis-totalled payments).');
process.exit(problems.length ? 1 : 0);
