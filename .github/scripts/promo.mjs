// 🎁 The launch promo and referrals (functions/_promo.js, functions/api/promo.js, and their hooks in payments.js / paymongo.js).
// Checks: the launch is off until the Master Account starts it; while on, the VA Foundational Suite is free to claim (₱0 in the
// ledger, unlocked), once per trainee, only while slots are left, and paying for it is refused; it ends with the slots or the days.
// Referrals: a trainee's link unlocks only after their first confirmed payment (a free Promo Suite doesn't count; a locked
// member's code is refused). The link gives a new member 50% off their first Suite (the GET price, a direct payment and a PayMongo checkout
// all charge the same); the referral counts only once that payment is verified; 2 paying referrals = 50% off the referrer's next
// Suite, 5 = a free one (claimed, not paid); rewards are used once; own link, loops and links after paying are refused; a refund
// no longer counts. The public banner shows only launch state.
// Run: node --no-warnings .github/scripts/promo.mjs   (from the repository root)
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'promo-'));
const put = (name, text) => { const p = path.join(tmp, name); fs.writeFileSync(p, text); return pathToFileURL(p).href; };
const utilsUrl = put('_utils.mjs', fs.readFileSync('functions/_utils.js', 'utf8'));
const dtUrl = put('_deck-tracks.mjs', fs.readFileSync('functions/_deck-tracks.js', 'utf8'));
const pwUrl = put('_paywall.mjs', fs.readFileSync('functions/_paywall.js', 'utf8').replace("'./_deck-tracks.js'", `'${dtUrl}'`));
const salesUrl = put('_sales.mjs', fs.readFileSync('functions/_sales.js', 'utf8'));
const promoUrl = put('_promo.mjs', fs.readFileSync('functions/_promo.js', 'utf8').replace("'./_sales.js'", `'${salesUrl}'`));
const fix = (t) => t.replace("'../_utils.js'", `'${utilsUrl}'`).replace("'../_paywall.js'", `'${pwUrl}'`).replace("'../_promo.js'", `'${promoUrl}'`).replace("'../_sales.js'", `'${salesUrl}'`);
const notifyUrl = put('_payment-notify.mjs', fs.readFileSync('functions/_payment-notify.js', 'utf8').replace("'./_utils.js'", `'${utilsUrl}'`).replace("'./_email.js'", `'${put('_email-n.mjs', fs.readFileSync('functions/_email.js', 'utf8'))}'`));
const emailUrl = put('_email.mjs', fs.readFileSync('functions/_email.js', 'utf8'));
const payUrl = put('payments.mjs', fix(fs.readFileSync('functions/api/payments.js', 'utf8').replace("'../_facilitated.js'", `'${new URL('../../functions/_facilitated.js', import.meta.url).href}'`)).replace("'../_payment-notify.js'", `'${notifyUrl}'`).replace("'../_email.js'", `'${emailUrl}'`));
put('_programs.js', fs.readFileSync('functions/_programs.js', 'utf8'));   // (_ft-block.js reads the program list from beside it)
const ftbUrl = put('_ft-block.mjs', fs.readFileSync('functions/_ft-block.js', 'utf8').replace("'./_utils.js'", `'${utilsUrl}'`));
const pmUrl = put('paymongo.mjs', fix(fs.readFileSync('functions/api/paymongo.js', 'utf8')).replace("'./payments.js'", `'${payUrl}'`).replace("'../_email.js'", `'${emailUrl}'`).replace("'../_ft-block.js'", `'${ftbUrl}'`));
const prUrl = put('promo-api.mjs', fix(fs.readFileSync('functions/api/promo.js', 'utf8')).replace("'./payments.js'", `'${payUrl}'`));
const pay = await import(payUrl), pm = await import(pmUrl), pr = await import(prUrl), u = await import(utilsUrl);

const sql = new DatabaseSync(':memory:');
const people = ['ann', 'bob', 'cat', 'dan', 'eve', 'fay', 'gus', 'hal', 'ivy', 'jo'];
sql.exec(`CREATE TABLE users (id TEXT, username TEXT, status TEXT, user_type TEXT);
CREATE TABLE heartbeats (username TEXT PRIMARY KEY, full_name TEXT, batch_id TEXT, user_type TEXT, current_case TEXT, last_seen TEXT);
CREATE TABLE site_state (id INTEGER PRIMARY KEY, locked INTEGER, locked_by_batch TEXT, paused INTEGER);
CREATE TABLE activity_log (actor_username TEXT, actor_batch TEXT, action TEXT, details TEXT);
CREATE TABLE topics (key TEXT PRIMARY KEY, name TEXT, sort_order INTEGER, payment_url TEXT);
CREATE TABLE trainee_topic_access (trainee_username TEXT, topic_key TEXT, status TEXT, requested_at TEXT, decided_at TEXT, decided_by TEXT, PRIMARY KEY (trainee_username, topic_key));
CREATE TABLE suite_access (trainee_username TEXT PRIMARY KEY, status TEXT, requested_at TEXT, decided_at TEXT, decided_by TEXT);
INSERT INTO topics VALUES ('VA FOUNDATIONS','VA Foundational Suite',0,NULL), ('CM TRAINING','Case Management Suite',4,NULL), ('LITIGATION','Litigation Suite',5,NULL), ('BOOKKEEPING','Bookkeeping Suite',6,NULL), ('EXEC','Executive Suite',6,NULL);
INSERT INTO users VALUES ${people.map((p, i) => `('${i}','${p}','Approved','Trainee')`).join(',')}, ('99','boss','Approved','Admin');`);
const stmt = (q) => { let a = []; const o = { bind: (...x) => { a = x; return o; }, run: async () => { const r = sql.prepare(q).run(...a); return { meta: { changes: r.changes, last_row_id: Number(r.lastInsertRowid) } }; }, first: async () => sql.prepare(q).get(...a) || null, all: async () => ({ results: sql.prepare(q).all(...a) }) }; return o; };
const env = { DB: { prepare: stmt }, TRAINING_DB: { prepare: stmt }, SESSION_SECRET: 'test-secret' };

let failed = 0;
const check = (ok, what) => { console.log((ok ? 'PASS ' : 'FAIL ') + what); if (!ok) failed++; };
const T = Object.fromEntries(people.map((p) => [p, { username: p, userType: 'Trainee', batchId: 'B1' }]));
const master = { username: u.MASTER_USERNAME, userType: 'Admin', batchId: 'B1' };
for (const s of [...Object.values(T), master]) await u.upsertSessionHeartbeat(env.DB, { username: s.username, fullName: s.username, batchId: 'B1', userType: s.userType });
const call = async (mod, file, who, method, body, query = '', ip = '') => {
    const headers = { Origin: 'https://portal.example', 'Content-Type': 'application/json' };
    if (ip) headers['CF-Connecting-IP'] = ip;
    if (who) headers.Cookie = 'tvc_session=' + await u.createSessionToken({ ...who, fullName: who.username }, env.SESSION_SECRET);
    const request = new Request('https://portal.example/api/' + file + query, { method, headers, body: body ? JSON.stringify(body) : undefined });
    const res = await (method === 'GET' ? mod.onRequestGet : mod.onRequestPost)({ request, env });
    return { status: res.status, body: await res.json() };
};
const access = (who, key) => (sql.prepare(`SELECT status FROM trainee_topic_access WHERE trainee_username = ? AND topic_key = ?`).get(who, key) || {}).status;
const price = async (who, item) => (await call(pay, 'payments', T[who], 'GET')).body.prices[item];
const promo = (who) => call(pr, 'promo', T[who], 'GET');
const LAUNCH = 'topic:BOOKKEEPING', CM = 'topic:CM TRAINING', LIT = 'topic:LITIGATION';
let ref = 1000000000000;
// 🛡 START (this attempt's code and exact amount: the price after the offer, plus a few centavos), then SUBMIT with it
const submit = async (who, item) => {
    const st = await call(pay, 'payments', T[who], 'POST', { action: 'START', item, method: 'GCash' });
    if (st.status !== 200) return st;
    return call(pay, 'payments', T[who], 'POST', { action: 'SUBMIT', item, method: 'GCash', reference: String(++ref), code: st.body.code, sender: '09175550001',
        receipt: 'data:image/png;base64,' + Buffer.from([0x89, 0x50, 0x4e, 0x47, ref & 255, (ref >> 8) & 255, (ref >> 16) & 255]).toString('base64') });
};
// (amount: the price the offer gave, without the centavos that make the attempt's amount its own: those are the intent's base)
const lastPay = () => { const p = sql.prepare(`SELECT * FROM payments ORDER BY id DESC LIMIT 1`).get(); const it = p && p.intent_code && sql.prepare(`SELECT base FROM payment_intents WHERE code = ?`).get(p.intent_code); return it ? { ...p, paid: p.amount, amount: it.base } : p; };
const verify = (id) => call(pay, 'payments', master, 'POST', { action: 'VERIFY', id });

// prices: ₱299 a Suite (was ₱499), ₱2,999 the Full Suite
for (const it of [LAUNCH, CM, LIT, 'topic:EXEC']) await call(pay, 'payments', master, 'POST', { action: 'SET_PRICE', item: it, php: '299', phpWas: '499' });
await call(pay, 'payments', master, 'POST', { action: 'SET_PRICE', item: 'suite', php: '2999', phpWas: '4999' });
await call(pay, 'payments', master, 'POST', { action: 'SET_SETTINGS', gcash: { name: 'X', number: '09171234567' } });

// ---------- 🚀 launch ----------
let r = await call(pr, 'promo', null, 'GET', null, '?public=1');
check(r.status === 200 && r.body.launch.on === false && !('me' in r.body), 'public: the launch promo is off until started, and nothing personal is shown');
check((await price('ann', LAUNCH)).php === 29900 && !(await price('ann', LAUNCH)).free, 'before the launch, VA Foundations costs ₱299');
r = await call(pr, 'promo', T.ann, 'POST', { action: 'START' });
check(r.status === 403, 'a trainee cannot start the promo');
r = await call(pr, 'promo', master, 'POST', { action: 'START', item: LAUNCH, slots: 3, days: 5 });
check(r.status === 200 && r.body.launch.on && r.body.launch.left === 3, 'the Master Account starts it: 3 slots, 5 days');
r = await call(pr, 'promo', null, 'GET', null, '?public=1');
check(r.body.launch.on && r.body.launch.left === 3 && r.body.launch.slots === 3 && Date.parse(r.body.launch.endsAt) > Date.now() + 4.9 * 86400000, 'public banner: on, 3 left, ends in 5 days');
let p = await price('ann', LAUNCH);
check(p.free === true && p.php === 0 && p.phpWas === 49900 && p.promo.kind === 'launch', 'during the launch, VA Foundations is free (₱499 struck through)');
check((await price('ann', CM)).php === 29900, '… and other Suites keep their price');
r = await submit('ann', LAUNCH);
check(r.status === 409, 'paying for a Suite that is free for you is refused (claim it instead)');
r = await call(pr, 'promo', T.ann, 'POST', { action: 'CLAIM', item: LAUNCH });
check(r.status === 200 && access('ann', 'BOOKKEEPING') === 'Approved', 'ann claims a free slot: VA Foundations unlocks');
check(lastPay().amount === 0 && lastPay().method === 'Promo' && lastPay().status === 'Verified' && lastPay().promo === 'launch', '… a ₱0 Promo line in the ledger');
r = await call(pr, 'promo', T.ann, 'POST', { action: 'CLAIM', item: LAUNCH });
check(r.status === 409, 'one free slot per trainee');
check((await price('ann', LAUNCH)).php === 29900, '… after claiming, the launch price no longer applies to ann');
r = await call(pr, 'promo', T.ann, 'POST', { action: 'CLAIM', item: CM });
check(r.status === 409 && access('ann', 'CM TRAINING') === undefined, 'only VA Foundations is free in the launch');
await call(pr, 'promo', T.bob, 'POST', { action: 'CLAIM', item: LAUNCH });
await call(pr, 'promo', T.cat, 'POST', { action: 'CLAIM', item: LAUNCH });
r = await call(pr, 'promo', null, 'GET', null, '?public=1');
check(r.body.launch.on === false && r.body.launch.left === 0, 'when the 3 slots are taken the launch ends by itself');
r = await call(pr, 'promo', T.dan, 'POST', { action: 'CLAIM', item: LAUNCH });
check(r.status === 409 && /ended|slots/i.test(r.body.error) && access('dan', 'BOOKKEEPING') === undefined, 'a 4th trainee is told the slots are gone');
check((await price('dan', LAUNCH)).php === 29900, '… and sees the normal price again');
// the days: a start 6 days ago has ended
sql.prepare(`UPDATE payment_settings SET value = ? WHERE key = 'promo_start'`).run(new Date(Date.now() - 6 * 86400000).toISOString());
sql.prepare(`UPDATE payment_settings SET value = '50' WHERE key = 'promo_slots'`).run();
r = await call(pr, 'promo', null, 'GET', null, '?public=1');
check(r.body.launch.on === false, 'after the days run out the launch is over, slots or not');
await call(pr, 'promo', master, 'POST', { action: 'STOP' });

// ---------- 🤝 referrals ----------
// 🔒 locked until a confirmed payment: bob only has a free launch Suite
r = await promo('bob');
check(r.body.me.locked === true && r.body.me.code === null && r.body.me.path === null, 'a free launch Suite does not unlock a referral link');
check(sql.prepare(`SELECT COUNT(*) AS n FROM referral_codes WHERE username = 'bob'`).get().n === 0, '… no code is even made for him');
sql.prepare(`INSERT INTO referral_codes (username, code) VALUES ('ann', 'ANNANN')`).run();
r = await call(pr, 'promo', T.dan, 'POST', { action: 'JOIN', code: 'ANNANN' });
check(r.status === 404 && !sql.prepare(`SELECT 1 FROM referrals WHERE referred = 'dan'`).get(), 'a code of someone without a confirmed payment is refused');
await submit('bob', 'topic:EXEC');
check((await promo('bob')).body.me.locked === true, 'a payment still being confirmed does not unlock it');
await verify(lastPay().id);
r = await promo('bob');
check(r.body.me.locked === false, 'bob\'s payment is confirmed: his referral link unlocks');
const code = r.body.me.code;
check(/^[A-Z2-9]{6}$/.test(code) && r.body.me.path === '/?ref=' + code && r.body.me.paidReferrals === 0, 'bob has a referral link');
check((await promo('bob')).body.me.code === code, '… the same one every time');
r = await call(pr, 'promo', T.bob, 'POST', { action: 'JOIN', code });
check(r.status === 409, 'you cannot use your own link');
r = await call(pr, 'promo', T.dan, 'POST', { action: 'JOIN', code: 'ZZZZZZ' });
check(r.status === 404, 'an unknown code is refused');
r = await call(pr, 'promo', T.dan, 'POST', { action: 'JOIN', code: code.toLowerCase() });
check(r.status === 200, 'dan joins with bob\'s link (any letter case)');
p = await price('dan', CM);
check(p.php === 14950 && p.phpWas === 49900 && p.promo.kind === 'friend', 'dan\'s first Suite is 50% off: ₱149.50');
check((await price('dan', 'suite')).php === 149950, '… the Full Suite too: ₱1,499.50');
check((await price('ivy', CM)).php === 29900, 'someone without a referral pays ₱299');
r = await submit('dan', CM);
check(r.status === 200 && lastPay().amount === 14950 && lastPay().promo === 'friend', 'dan pays ₱149.50 by GCash (the server charges the discount, not the page)');
check((await price('dan', LIT)).php === 29900, 'while it is being confirmed the 50% is not offered twice');
check((await promo('bob')).body.me.paidReferrals === 0 && (await promo('bob')).body.me.joinedReferrals === 1, 'not counted for bob until the payment is verified');
await verify(lastPay().id);
check((await promo('bob')).body.me.paidReferrals === 1, 'verified: bob has 1 paying referral');
check((await promo('dan')).body.me.locked === false, 'dan paid: now his own link is unlocked');
r = await call(pr, 'promo', T.bob, 'POST', { action: 'JOIN', code: (await promo('dan')).body.me.code });
check(r.status === 409, 'no loops: bob cannot join with dan\'s link');
check((await price('dan', LIT)).php === 29900, 'dan\'s 50% was for his first Suite only');
r = await call(pr, 'promo', T.dan, 'POST', { action: 'JOIN', code });
check(r.status === 200 && r.body.already, 'joining again changes nothing');
r = await call(pr, 'promo', T.hal, 'POST', { action: 'JOIN', code });
await call(pay, 'payments', master, 'POST', { action: 'RECORD', username: 'jo', item: CM, currency: 'PHP', amount: '299' });
r = await call(pr, 'promo', T.jo, 'POST', { action: 'JOIN', code });
check(r.status === 409, 'a link is for new members: someone who already paid cannot join with it');

// a second paying referral (online, PayMongo) → bob earns 50% off his next Suite
env.PAYMONGO_SECRET_KEY = 'sk_test'; env.PAYMONGO_ENABLED = '1';
let created = null;
globalThis.fetch = async (url, init = {}) => { created = JSON.parse(init.body); return new Response(JSON.stringify({ data: { id: 'cs_1', attributes: { checkout_url: 'https://pay/cs_1' } } }), { status: 200 }); };
r = await call(pm, 'paymongo', T.hal, 'POST', { action: 'START', item: CM });
check(r.status === 200 && created.data.attributes.line_items[0].amount === 14950, 'hal (referred) starts an online checkout for ₱149.50');
const ck = sql.prepare(`SELECT * FROM paymongo_checkouts WHERE id = 'cs_1'`).get();
await pm.settleCheckout(env, ck, { id: 'cs_1', attributes: { payments: [{ id: 'pay_1', attributes: { amount: 14950, currency: 'PHP', status: 'paid' } }] } });
r = await promo('bob');
check(r.body.me.paidReferrals === 2 && r.body.me.rewards.length === 1 && r.body.me.rewards[0].kind === 'half', 'paid online: bob has 2 paying referrals and a 50% reward');
p = await price('bob', CM);
check(p.php === 14950 && p.promo.kind === 'reward', 'bob\'s next Suite is 50% off');
check((await price('bob', 'suite')).php === 299900, 'rewards are for a single Suite, not the Full Suite');
r = await submit('bob', CM);
check(lastPay().amount === 14950 && /^reward:/.test(lastPay().promo), 'bob pays ₱149.50 with his reward');
check((await price('bob', LIT)).php === 29900, 'a reward on a payment being confirmed is not offered again');
await verify(lastPay().id);
check((await promo('bob')).body.me.rewards[0].used_at, 'verified: the reward is used');

// 5 paying referrals → a free Suite
for (const who of ['eve', 'fay', 'gus']) { await call(pr, 'promo', T[who], 'POST', { action: 'JOIN', code }); await submit(who, LIT); await verify(lastPay().id); }
r = await promo('bob');
check(r.body.me.paidReferrals === 5 && r.body.me.rewards.some((x) => x.kind === 'free' && !x.used_at) && r.body.me.next.at === 10, '5 paying referrals: a free Suite (next at 10)');
p = await price('bob', LIT);
check(p.free && p.php === 0 && p.promo.kind === 'reward', 'bob\'s next Suite shows as free');
r = await submit('bob', LIT);
check(r.status === 409, '… it is claimed, not paid for');
r = await call(pr, 'promo', T.bob, 'POST', { action: 'CLAIM', item: LIT });
check(r.status === 200 && access('bob', 'LITIGATION') === 'Approved' && lastPay().amount === 0 && lastPay().method === 'Promo', 'bob claims Litigation free: unlocked, ₱0 in the ledger');
r = await call(pr, 'promo', T.bob, 'POST', { action: 'CLAIM', item: CM });
check(r.status === 409, 'the free reward is used once');
check((await price('bob', CM)).php === 29900, 'no reward left: normal price');

// a refunded referral no longer counts (rewards already earned stay)
const gus = sql.prepare(`SELECT id FROM payments WHERE username = 'gus' AND status = 'Verified'`).get();
await call(pay, 'payments', master, 'POST', { action: 'REFUND', id: gus.id, note: 'test' });
check((await promo('bob')).body.me.paidReferrals === 4, 'a refund takes that referral off bob\'s count');

// the admin view
r = await call(pr, 'promo', T.bob, 'GET', null, '?view=admin');
check(r.status === 403, 'the promo report is for the Master Account only');
r = await call(pr, 'promo', master, 'GET', null, '?view=admin');
check(r.status === 200 && r.body.admin.claims.length === 3 && r.body.admin.referrals.length === 5 && r.body.admin.rewards.length === 2, 'the Master Account sees the claims, referrals and rewards');
r = await call(pr, 'promo', null, 'GET');
check(r.status === 401, 'signed out, only the public banner is available');

// one discount, one payment: two online checkouts started on the same offer cannot both be honoured at the discount
let seq = 100;
globalThis.fetch = async (url, init = {}) => { created = JSON.parse(init.body); const id = 'cs_' + (++seq); return new Response(JSON.stringify({ data: { id, attributes: { checkout_url: 'https://pay/' + id } } }), { status: 200 }); };
const paidSession = (id, amount) => ({ id, attributes: { payments: [{ id: 'pay_' + id, attributes: { amount, currency: 'PHP', status: 'paid' } }] } });
check((await price('gus', CM)).php === 14950 && (await price('gus', LIT)).php === 14950, 'gus (refunded, so a first-Suite 50% again) sees it on either Suite');
r = await call(pm, 'paymongo', T.gus, 'POST', { action: 'START', item: CM }); const gus1 = 'cs_' + seq;
r = await call(pm, 'paymongo', T.gus, 'POST', { action: 'START', item: LIT }); const gus2 = 'cs_' + seq;
check(sql.prepare(`SELECT COUNT(*) AS n FROM paymongo_checkouts WHERE username = 'gus' AND amount = 14950 AND promo = 'friend'`).get().n === 2, 'and can open two checkouts at the discount');
const ckRow = (id) => sql.prepare(`SELECT * FROM paymongo_checkouts WHERE id = ?`).get(id);
let o1 = await pm.settleCheckout(env, ckRow(gus1), paidSession(gus1, 14950));
let o2 = await pm.settleCheckout(env, ckRow(gus2), paidSession(gus2, 14950));
check(o1.state === 'unlocked' && access('gus', 'CM TRAINING') === 'Approved', 'the first one paid gets the discount and unlocks');
check(o2.state === 'review' && access('gus', 'LITIGATION') !== 'Approved' && sql.prepare(`SELECT status, note FROM payments WHERE reference = ?`).get('pay_' + gus2).status === 'Submitted'
    && /discount was already used/.test(sql.prepare(`SELECT note FROM payments WHERE reference = ?`).get('pay_' + gus2).note), 'the second is under-paid: nothing unlocks, and it waits for the Master Account with the reason');
check((await promo('bob')).body.me.paidReferrals === 5, 'and the referral counts once');

// the same by typed reference: three checkouts opened at the friend price, and only the first one sent keeps it
{
    sql.exec(`INSERT INTO referrals (referred, referrer) VALUES ('ivy', 'bob'); DELETE FROM payment_receipts;`);
    const items = [CM, LIT, 'topic:EXEC'], codes = [];
    for (const item of items) codes.push(await call(pay, 'payments', T.ivy, 'POST', { action: 'START', item, method: 'GCash' }));
    check(codes.every((c) => c.status === 200 && c.body.base === 14950), 'ivy (referred) opens three checkouts at half price');
    const png = (n) => 'data:image/png;base64,' + Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 77, n]).toString('base64');
    const send = (i) => call(pay, 'payments', T.ivy, 'POST', { action: 'SUBMIT', item: items[i], method: 'GCash', code: codes[i].body.code, sender: '0917 555 0009', receipt: png(i), reference: '700900000000' + i });
    const s1 = await send(0), s2 = await send(1), s3 = await send(2);
    check(s1.status === 200 && s2.status === 409 && s3.status === 409 && /already used on another Suite/.test(s2.body.error), 'only the first is taken; the others are told the discount is used');
    const again = await call(pay, 'payments', T.ivy, 'POST', { action: 'START', item: LIT, method: 'GCash' });
    check(again.status === 200 && again.body.base === 29900, '… and a new checkout shows the regular price');
}
// 🚀 the launch gives away a paid Suite only
{
    const { FREE_TRACKS } = await import('../../functions/_paywall.js'), pm2 = await import('../../functions/_promo.js');
    check(pm2.FREE_ITEMS.join() === FREE_TRACKS.map((t) => 'topic:' + t).join(), 'the free Suites the promo knows are the ones the paywall opens to everyone');
    for (const item of [undefined, 'topic:VA FOUNDATIONS', 'topic:FREE UPSKILL PROGRAMS', 'topic:NOPE', 'suite']) {
        const x = await call(pr, 'promo', master, 'POST', { action: 'START', item, slots: 5, days: 5 });
        check(x.status === 400, `the launch promo cannot start for ${item || 'no Suite'}`);
    }
}

// the page side: the scripts are on the pages that need them
const has = (f, t) => fs.readFileSync(f, 'utf8').includes(t);
check(has('index.html', '/promo.js') && has('index.html', 'vp-banner'), 'the landing page has the launch banner');
check(has('programs.html', '/promo.js') && has('programs.html', 'tp-refer') && has('programs.html', 'VCPromo.join'), 'the Suites page has Refer & earn and joins referrals');
check(has('registration.html', '/promo.js') && has('trainee-login.html', '/promo.js'), 'sign-up and sign-in keep a ?ref= link');
check(has('checkout.js', 'renderFree') && has('finance-admin.js', 'promoTab'), 'checkout claims free Suites; Financials has the Promo tab');

// 🧍 One free launch slot per connection a day: anyone can make a trainee account now (no approval step), so one person
// signing up again and again must not take a slot each time.
{
    sql.exec(`DELETE FROM promo_claims; DELETE FROM payments WHERE method = 'Promo'; DELETE FROM trainee_topic_access;`);
    await call(pr, 'promo', master, 'POST', { action: 'START', item: LAUNCH, slots: 10, days: 5 });
    const claim = (who, ip) => call(pr, 'promo', T[who], 'POST', { action: 'CLAIM', item: LAUNCH }, '', ip);
    const slots = () => sql.prepare(`SELECT COUNT(*) AS n FROM promo_claims`).get().n;
    let a = await claim('eve', '198.51.100.7');
    check(a.status === 200 && slots() === 1 && access('eve', 'BOOKKEEPING') === 'Approved', 'launch: the first account on a connection claims its free slot');
    a = await claim('fay', '198.51.100.7');
    check(a.status === 429 && a.body.code === 'ONE_PER_CONNECTION' && slots() === 1 && !access('fay', 'BOOKKEEPING'), 'launch: a second account from the same connection cannot claim a slot that day');
    check(!/—/.test(a.body.error || '') && /connection/.test(a.body.error || ''), 'launch: the refusal says why, in plain words');
    a = await claim('fay', '198.51.100.8');
    check(a.status === 200 && slots() === 2, 'launch: the same trainee claims from their own connection');
    a = await claim('gus', '2001:db8:1:2:aaaa::1'); const b6 = await claim('hal', '2001:db8:1:2:bbbb::9');
    check(a.status === 200 && b6.status === 429 && slots() === 3, 'launch: addresses in one IPv6 /64 are one connection');
    sql.exec(`UPDATE promo_claim_connections SET day = date('now', '-1 day') WHERE ip = '198.51.100.7'`);
    a = await claim('ivy', '198.51.100.7');
    check(a.status === 200 && slots() === 4, 'launch: the next day the connection can claim again');
    // a claim that does not get a slot gives the connection's place back
    await call(pr, 'promo', master, 'POST', { action: 'START', item: LAUNCH, slots: 4, days: 5 });
    a = await claim('jo', '198.51.100.9');
    check(a.status === 409 && !sql.prepare(`SELECT 1 AS ok FROM promo_claim_connections WHERE username = 'jo'`).get(), 'launch: a claim with no slot left does not use up the connection');
}

// ⏱ One trainee's prices take a handful of questions however many Suites there are. (It was two or three for every Suite, one after another:
// over a hundred, and the Training Hub waited four seconds for it every time.)
{
    const P = await import(promoUrl); let n = 0;
    const row = () => ({ bind: row, first: async () => { n++; return null; }, all: async () => { n++; return { results: [] }; } });
    const many = Object.fromEntries(Array.from({ length: 50 }, (_, i) => ['topic:S' + i, { php: 39900, usd: 700 }]));
    const got = await P.personalPrices({ prepare: row }, 'ann', many);
    check(Object.keys(got).length === 50 && n <= 8, `one trainee's prices for 50 Suites take ${n} questions`);
}

console.log(failed ? `\n${failed} check(s) FAILED` : '\nAll promo checks passed.');
process.exit(failed ? 1 : 0);
