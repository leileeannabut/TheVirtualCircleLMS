// 🌐 Pay on the website (PayMongo Checkout): GCash, Maya, cards and GrabPay, in pesos. The subscriber pays on PayMongo's
// secure page, which shows only the business name on the PayMongo account (e.g. TVC Learning Suite). The Suite unlocks by
// itself as soon as PayMongo confirms the payment: no reference to type, nothing for the Master Account to verify. The
// payment lands in the Financials ledger as Verified (method "PayMongo · GCash" etc., reference = PayMongo's payment id).
//
// Two ways a payment reaches the portal, both through the ONE function below (settleCheckout), so they always agree and
// a payment is never counted twice:
//   1. the subscriber comes back to /paid.html, which asks POST { action: 'CONFIRM' }: the portal asks PayMongo itself;
//   2. PayMongo's signed webhook, /api/paymongo-webhook (functions/api/paymongo-webhook.js), for someone who closes the tab.
// Nothing the browser says is trusted. The account, the Suite and the amount come from the portal's own checkout row
// (paymongo_checkouts, written at START with the price the server worked out after any promo).
//
// 🔒 The money rules (settleCheckout):
//   • unlocks only for a payment PayMongo reports as paid, in PHP, for exactly the checkout's amount;
//   • one checkout = one payment row = one Suite for one account (unique indexes on payments.checkout and its reference);
//   • a retry or a duplicate changes nothing; a retry after a half-finished run finishes the unlock;
//   • anything that does not add up (amount, currency, a discount already used, a Suite already open or paused, an
//     account that is not active) unlocks NOTHING and lands in Financials → "Waiting to verify" with a note, for the
//     Master Account to Verify or Reject by hand;
//   • a checkout pays only the price the server would still charge today: after a price change, or on a page this portal
//     has closed, the payment is held for the Master Account instead of unlocking at the old price;
//   • a refund reported by PayMongo (recordRefund) locks the Suite again once the whole amount has gone back (part refunds
//     are added up), and is remembered even when it arrives before the paid event, so that event can never unlock it;
//   • a subscriber has one open payment page per Suite (pressing Pay again gives the same page), and a few new ones an hour.
//
//   POST /api/paymongo { action: 'START', item }   a subscriber → { success, url } (open it: PayMongo's checkout page)
//   POST /api/paymongo { action: 'CONFIRM' }       a subscriber → { success, paid: [labels], review: [labels], waiting: n }
//
// Secrets (Cloudflare → Workers & Pages → tvclms → Settings → Variables and Secrets):
//   PAYMONGO_SECRET_KEY      sk_test_… while testing, sk_live_… when live (PayMongo dashboard → Developers → API keys)
//   PAYMONGO_WEBHOOK_SECRET  whsk_… (the webhook's secret key, see SETUP.md)
//   PAYMONGO_METHODS         optional variable: the ways to pay, default gcash,paymaya,card,grab_pay
//   PAYMONGO_ENABLED         set to 1 to offer it (off by default: without it, a key alone does not turn Pay online on)
// Without both, the online option is hidden and checkout works as before (exact amount + code + reference + receipt).
// 📧 With POSTMARK_SERVER_TOKEN and EMAIL_FROM set, the subscriber also gets a short "your Suite is unlocked" email.
import { json, requireSession, logActivity } from '../_utils.js';
import { ensureTables, itemInfo, setAccess, pricesOf, closeCheckouts, stillPaid, onlineEnabled } from './payments.js';
import { offerFor, launchState, promoTag, applyPct, onPaid, onRefund, FRIEND_PCT } from '../_promo.js';
import { sendTransactionalEmail } from '../_email.js';
import { PROGRAM_PREFIX, programUnblock } from '../_ft-block.js';

export const PAYMONGO_API = 'https://api.paymongo.com/v1';
const SOURCE = { gcash: 'GCash', paymaya: 'Maya', card: 'Card', grab_pay: 'GrabPay', qrph: 'QR Ph', dob: 'Online banking', billease: 'BillEase' };
const peso = (minor) => '₱' + (Number(minor || 0) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
// a live key never accepts a test payment (a test key left on the live site is the Master Account's to swap, SETUP.md)
export const liveOnly = (env) => String(env.PAYMONGO_SECRET_KEY || '').startsWith('sk_live_');

export const STARTS_PER_HOUR = 12;   // new payment pages one account can open in an hour
const BUSY = 'Online payment could not be reached. Please try again in a moment.';

// paymongo_checkouts: one row per checkout this portal started. status: Open → Paid (unlocked) | Review (paid, but held
// for the Master Account) | Refunded | Expired (closed by this portal: the price changed, or a newer page replaced it).
// payments.checkout: the checkout a PayMongo payment row came from.
// paymongo_refunds: what PayMongo has told us went back, per payment id (kept even when the payment is not on record yet);
// paymongo_refund_parts: each refund once, so part refunds add up and a repeated event is not added twice.
let checkoutOk = false;
export async function ensureCheckoutTable(db) {
    if (checkoutOk) return;
    await ensureTables(db);
    await db.prepare(`CREATE TABLE IF NOT EXISTS paymongo_checkouts (id TEXT PRIMARY KEY, username TEXT NOT NULL, item TEXT NOT NULL,
        amount INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'Open', created_at TEXT DEFAULT (datetime('now')), paid_at TEXT, promo TEXT)`).run();
    for (const q of [`CREATE TABLE IF NOT EXISTS paymongo_refunds (payment_id TEXT PRIMARY KEY, refunded INTEGER NOT NULL DEFAULT 0, whole INTEGER NOT NULL DEFAULT 0, seen_at TEXT DEFAULT (datetime('now')))`,
        `CREATE TABLE IF NOT EXISTS paymongo_refund_parts (refund_id TEXT PRIMARY KEY, payment_id TEXT NOT NULL, amount INTEGER NOT NULL)`]) await db.prepare(q).run();
    for (const q of [`ALTER TABLE paymongo_checkouts ADD COLUMN promo TEXT`, `ALTER TABLE paymongo_checkouts ADD COLUMN url TEXT`, `ALTER TABLE payments ADD COLUMN checkout TEXT`]) {
        try { await db.prepare(q).run(); } catch (e) { /* already there */ }
    }
    // one checkout → one payment row, and one PayMongo payment id → one row: the database itself refuses a second
    for (const q of [`CREATE UNIQUE INDEX IF NOT EXISTS payments_checkout ON payments (checkout) WHERE checkout IS NOT NULL`,
        `CREATE UNIQUE INDEX IF NOT EXISTS payments_checkout_ref ON payments (reference) WHERE checkout IS NOT NULL`]) await db.prepare(q).run();
    checkoutOk = true;
}

export async function paymongo(env, method, path, body) {
    const res = await fetch(PAYMONGO_API + path, {
        method, headers: { Authorization: 'Basic ' + btoa(env.PAYMONGO_SECRET_KEY + ':'), 'Content-Type': 'application/json', Accept: 'application/json' },
        body: body ? JSON.stringify(body) : undefined
    });
    const out = await res.json().catch(() => ({}));
    if (!res.ok) {
        const e = (out.errors && out.errors[0]) || {};
        throw new Error('PayMongo: ' + (e.detail || e.code || res.status));
    }
    return out;
}

// the paid payment of a checkout session, or null
export function paidPayment(session) {
    const pays = (session && session.attributes && session.attributes.payments) || [];
    return pays.find((p) => p && p.attributes && p.attributes.status === 'paid') || null;
}

// What PayMongo's own payment object says has gone back: { total: centavos refunded for sure, any: a refund is on it at all }
export function refundSigns(payment) {
    const a = (payment && payment.attributes) || {};
    let listed = 0, any = false;
    for (const r of Array.isArray(a.refunds) ? a.refunds : []) {
        const ra = (r && r.attributes) || r || {};
        any = true;
        if (ra.status === 'succeeded' && Number(ra.amount) > 0) listed += Number(ra.amount);
    }
    const field = Math.max(Number(a.amount_refunded) || 0, Number(a.refunded_amount) || 0);
    if (field > 0 || a.status === 'refunded' || a.status === 'partially_refunded' || a.refunded === true) any = true;
    return { total: Math.max(listed, field), any };
}

// The price the server would charge today for a checkout's Suite, with the discount it was opened on (0 = no price now).
async function priceNow(db, c) {
    const price = (await pricesOf(db))[c.item], tag = String(c.promo || '');
    if (!(price && price.php)) return 0;
    let pct = 0;
    if (tag === 'friend') pct = FRIEND_PCT;
    else if (tag.startsWith('reward:')) {
        const rw = await db.prepare(`SELECT kind FROM referral_rewards WHERE id = ?`).bind(Number(tag.slice(7)) || 0).first();
        pct = rw && rw.kind === 'free' ? 100 : 50;
    } else if (tag) pct = 100;   // a free offer is claimed, never paid for
    return applyPct(price.php, pct);
}

// What a subscriber already holds of an item: 'open' (unlocked, or covered by the Full Suite), 'paused' (an admin suspended it) or ''.
export async function holds(db, username, item) {
    const isOpen = (r) => !!r && ['approved', 'passed'].includes(String(r.status || '').toLowerCase());
    const suite = await db.prepare(`SELECT status FROM suite_access WHERE trainee_username = ?`).bind(username).first();
    if (item === 'suite') return isOpen(suite) ? 'open' : '';
    const row = await db.prepare(`SELECT status FROM trainee_topic_access WHERE trainee_username = ? AND topic_key = ?`).bind(username, String(item || '').slice(6)).first();
    if (row && String(row.status).startsWith('Suspended')) return 'paused';
    return isOpen(row) || isOpen(suite) ? 'open' : '';
}

// Is the discount a checkout was started with still theirs to use? (Two checkouts can be started on one offer; only the first paid gets it.)
async function promoStillGood(db, c) {
    const tag = String(c.promo || '');
    if (!tag) return true;
    if (await db.prepare(`SELECT 1 FROM payments WHERE username = ? AND promo = ? AND status IN ('Verified', 'Submitted')`).bind(c.username, tag).first()) return false;
    if (tag.startsWith('reward:')) return !!(await db.prepare(`SELECT 1 FROM referral_rewards WHERE id = ? AND username = ? AND used_at IS NULL`).bind(Number(tag.slice(7)) || 0, c.username).first());
    if (tag === 'friend') {
        const ref = await db.prepare(`SELECT 1 FROM referrals WHERE referred = ? AND paid_at IS NULL`).bind(c.username).first();
        const paid = await db.prepare(`SELECT 1 FROM payments WHERE username = ? AND status = 'Verified' AND amount > 0`).bind(c.username).first();
        return !!ref && !paid;
    }
    return false;   // a free offer is claimed, never paid for
}

// 🚫 A paid Suite that is also a program with its own site: take the subscriber off that program's block list (they were
// revoked or refunded before and have now paid). Never in the way of the unlock.
async function courseFollow(env, info, username) {
    try {
        const prefix = info && info.kind === 'topic' ? PROGRAM_PREFIX[info.key] : undefined;
        if (prefix === undefined || !env.COURSE_KV || !env.DB) return;
        const user = await env.DB.prepare(`SELECT username, first_name, mi, last_name, suffix, batch_id FROM users WHERE username = ?`).bind(username).first();
        if (user) await programUnblock(env, prefix, user);
    } catch (e) { /* the course could not be reached: Program Access → Grant does the same by hand */ }
}

// 📧 "Your Suite is unlocked": one short email, only when mail is set up. Never in the way of the unlock.
async function tellByEmail(env, username, label, amount, reference, origin) {
    try {
        if (!env.DB) return;
        const user = await env.DB.prepare(`SELECT email, first_name FROM users WHERE username = ?`).bind(username).first();
        const to = user && String(user.email || '').trim();
        if (!to || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)) return;
        const hi = user.first_name ? 'Hi ' + String(user.first_name).trim() + ',' : 'Hi,';
        await sendTransactionalEmail(env, { to, tag: 'payment-unlock', log: { kind: 'payment-unlock', username, ref: reference }, subject: 'Payment received: ' + label + ' is unlocked',
            text: [hi, '', 'We received your payment of ' + peso(amount) + '. ' + label + ' is now unlocked on your account. There is nothing more to do.', '',
                ...(origin ? ['Open it here: ' + origin + '/programs.html'] : []), 'Payment reference: ' + reference, '', 'Enjoy your training!', 'The Virtual Circle VA Bootcamp'].join('\n') });
    } catch (e) { /* the email is a courtesy: the Suite is already open */ }
}

// 🔑 THE one place a PayMongo payment unlocks a Suite. Both the webhook and the return page (CONFIRM) call it with the
// checkout session PayMongo gave them. → { state, recorded, label }
//   state: 'unlocked' (this call unlocked it) | 'already' (unlocked before: nothing to do) | 'review' (paid, held for the
//          Master Account, nothing unlocked) | 'unpaid' | 'ignored' (not ours, or closed: nothing done)
export async function settleCheckout(env, checkout, session, opts = {}) {
    const payment = paidPayment(session);
    if (!payment) return { state: 'unpaid', recorded: false };
    return settle(env, checkout, payment, { ...opts, session });
}
// (kept for callers that already hold the payment) → true if this call unlocked it
export async function recordPaid(env, checkout, payment) {
    return (await settle(env, checkout, payment, {})).recorded;
}

async function settle(env, checkout, payment, opts) {
    const db = env.TRAINING_DB;
    await ensureCheckoutTable(db);
    // the portal's own row decides who and what this is for: never the caller's copy, never PayMongo's metadata
    const c = await db.prepare(`SELECT * FROM paymongo_checkouts WHERE id = ?`).bind(String((checkout && checkout.id) || '')).first();
    if (!c) return { state: 'ignored', recorded: false };
    const a = (payment && payment.attributes) || {}, ref = String((payment && payment.id) || '');
    if (!ref || a.status !== 'paid') return { state: 'unpaid', recorded: false };
    if (liveOnly(env) && a.livemode === false) return { state: 'ignored', recorded: false };
    const info = await itemInfo(db, c.item), label = info ? info.label : c.item;
    const source = (a.source && a.source.type) || (a.payment_method_used) || '';
    const method = 'PayMongo' + (SOURCE[source] ? ' · ' + SOURCE[source] : '');

    let row = await db.prepare(`SELECT * FROM payments WHERE reference = ?`).bind(ref).first();
    // ↩ money that has gone back unlocks nothing: a refund PayMongo told us about earlier (even before this payment was on
    // record), or one that shows on the payment itself
    const told = await db.prepare(`SELECT refunded, whole FROM paymongo_refunds WHERE payment_id = ?`).bind(ref).first();
    const signs = refundSigns(payment), back = Math.max(told ? Number(told.refunded) || 0 : 0, signs.total);
    if ((told && told.whole) || (back > 0 && back >= Number(a.amount))) {
        if (!row) {
            const shut = await db.prepare(`UPDATE paymongo_checkouts SET status = 'Refunded' WHERE id = ? AND status IN ('Open', 'Expired')`).bind(c.id).run();
            if (shut && shut.meta && shut.meta.changes) await logActivity(db, c.username, null, 'PAYMENT_REFUNDED_BEFORE_UNLOCK', { item: c.item, checkout: c.id, reference: ref });
        }
        return { state: 'ignored', recorded: false, label, refunded: true };
    }
    if (!row) {
        if (c.status !== 'Open' && c.status !== 'Expired') return { state: c.status === 'Paid' ? 'already' : 'ignored', recorded: false, label };
        // does everything add up?
        const why = [], paidAmount = Number(a.amount), currency = String(a.currency || '').toUpperCase();
        if (c.status === 'Expired') why.push('it was paid on a payment page this portal had closed (the price changed, or a newer page replaced it)');
        if (back > 0 || signs.any) why.push('part of it has been refunded in PayMongo');
        const meta = (opts.session && opts.session.attributes && opts.session.attributes.metadata) || null;
        if (opts.session && opts.session.id && String(opts.session.id) !== c.id) why.push('the payment is for another checkout');
        if (meta && ((meta.username && meta.username !== c.username) || (meta.item && meta.item !== c.item))) why.push('the checkout details at PayMongo do not match this portal\'s');
        if (!info) why.push('the Suite no longer exists');
        // (a database that cannot be read right now throws: the webhook answers 500 and PayMongo's retry settles it. Only an
        // account that really is missing or not active sends a payment to the Master Account.)
        if (!env.DB) throw new Error('The accounts database is not connected.');
        const user = await env.DB.prepare(`SELECT status FROM users WHERE username = ?`).bind(c.username).first();
        if (!user || user.status !== 'Approved') why.push('the account is not active');
        if (currency !== 'PHP') why.push('it was paid in ' + (currency || 'an unknown currency') + ', not pesos');
        else if (paidAmount !== Number(c.amount)) why.push('the amount paid (' + peso(paidAmount) + ') is not the price (' + peso(c.amount) + ')');
        else if (info) {
            // the price is the one the server would charge today, not the one frozen when the page was opened
            const due = await priceNow(db, c);
            if (due !== Number(c.amount)) why.push(due ? 'the price has changed since this payment page was opened (it is now ' + peso(due) + ')' : 'the Suite has no peso price now');
        }
        const has = info ? await holds(db, c.username, c.item) : '';
        if (has === 'open') why.push('it is already unlocked (paid twice?)');
        if (has === 'paused') why.push('an admin has suspended their access to it');
        if (!why.length && !(await promoStillGood(db, c))) why.push('its discount was already used on another payment');
        if (!why.length) {
            // one statement, so a webhook and a return visit at the same moment can't both count it, and one discount can't land twice
            await db.prepare(`INSERT OR IGNORE INTO payments (username, item, item_label, currency, amount, method, reference, status, note, decided_at, decided_by, promo, checkout)
                SELECT ?, ?, ?, 'PHP', ?, ?, ?, 'Verified', ?, datetime('now'), 'PayMongo', ?, ?
                WHERE NOT EXISTS (SELECT 1 FROM payments WHERE reference = ?)
                  AND EXISTS (SELECT 1 FROM paymongo_checkouts WHERE id = ? AND status = 'Open')
                  AND (? IS NULL OR NOT EXISTS (SELECT 1 FROM payments WHERE username = ? AND promo = ? AND status IN ('Verified', 'Submitted')))`)
                .bind(c.username, c.item, label, paidAmount, method, ref, 'Paid online (' + c.id + '), unlocked automatically', c.promo || null, c.id, ref, c.id, c.promo || null, c.username, c.promo || null).run();
            row = await db.prepare(`SELECT * FROM payments WHERE reference = ?`).bind(ref).first();
            if (!row && !(await db.prepare(`SELECT 1 FROM payments WHERE checkout = ?`).bind(c.id).first())) why.push('its discount was already used on another payment');
        }
        if (why.length) {
            // paid, but not as agreed: nothing unlocks. It waits in Financials for the Master Account, with the reason.
            const cur = ['PHP', 'USD'].includes(currency) ? currency : 'PHP';
            const ins = await db.prepare(`INSERT OR IGNORE INTO payments (username, item, item_label, currency, amount, method, reference, status, note, promo, checkout)
                SELECT ?, ?, ?, ?, ?, ?, ?, 'Submitted', ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM payments WHERE reference = ?)`)
                .bind(c.username, c.item, label, cur, Number.isFinite(paidAmount) ? Math.round(paidAmount) : 0, method, ref,
                    ('Paid online, NOT unlocked: ' + why.join('; ') + '. Check it in PayMongo, then Verify to unlock, or Reject and refund it there.').slice(0, 300), c.promo || null, c.id, ref).run();
            await db.prepare(`UPDATE paymongo_checkouts SET status = 'Review' WHERE id = ? AND status IN ('Open', 'Expired')`).bind(c.id).run();
            if (ins && ins.meta && ins.meta.changes) await logActivity(db, c.username, null, 'PAYMENT_ONLINE_NEEDS_REVIEW', { item: c.item, checkout: c.id, reference: ref, why });
            return { state: 'review', recorded: false, label, why };
        }
    }
    // a row with this payment id exists: it only ever counts for the checkout it was recorded under
    if (!row || ((row.checkout || '') !== c.id && row.note !== 'Paid online (' + c.id + ')')) return { state: 'ignored', recorded: false, label };
    if (row.status === 'Submitted') return { state: 'review', recorded: false, label };
    if (row.status !== 'Verified') return { state: 'ignored', recorded: false, label };   // rejected or refunded since

    // Finish the unlock. The checkout stays Open until the access is set, so a run that broke half way is finished by the
    // next retry; once it is Paid, a retry touches nothing (an admin's later Revoke or Suspend stays).
    const now = await db.prepare(`SELECT status FROM paymongo_checkouts WHERE id = ?`).bind(c.id).first();
    if (!now || now.status !== 'Open') return { state: 'already', recorded: false, label };
    if (info) await setAccess(db, info, c.username, 'Approved', 'PayMongo (auto: ' + ref + ')');
    await onPaid(db, { id: row.id, username: c.username, item: c.item, amount: row.amount, promo: row.promo });   // 🎁 functions/_promo.js
    const won = await db.prepare(`UPDATE paymongo_checkouts SET status = 'Paid', paid_at = COALESCE(paid_at, datetime('now')) WHERE id = ? AND status = 'Open'`).bind(c.id).run();
    if (!(won && won.meta && won.meta.changes)) return { state: 'already', recorded: false, label };
    await courseFollow(env, info, c.username);
    await logActivity(db, c.username, null, 'PAYMENT_PAID_ONLINE', { item: c.item, amount: row.amount, method, reference: ref, checkout: c.id, unlocked: 'auto' });
    await tellByEmail(env, c.username, label, row.amount, ref, opts.origin || '');
    return { state: 'unlocked', recorded: true, label };
}

// ↩ PayMongo says money went back on a payment. what = { total } (all that has gone back so far, from the payment itself),
// { refundId, part } (one finished refund: they are added up) or {} (the whole payment). It is written down first, whether or
// not the payment is on record here, so a paid event that turns up later cannot unlock it. Once the whole amount is back the
// Suite it unlocked locks again, once. → true if this call locked it
export async function recordRefund(env, paymentId, what = {}) {
    const db = env.TRAINING_DB;
    await ensureCheckoutTable(db);
    const ref = String(paymentId || '');
    if (!ref) return false;
    const num = (v) => (v !== undefined && v !== null && Number.isFinite(Number(v)) && Number(v) >= 0 ? Math.round(Number(v)) : null);
    const part = num(what.part), total = num(what.total);
    if (what.refundId && part !== null) await db.prepare(`INSERT OR IGNORE INTO paymongo_refund_parts (refund_id, payment_id, amount) VALUES (?, ?, ?)`).bind(String(what.refundId), ref, part).run();
    const sum = await db.prepare(`SELECT COALESCE(SUM(amount), 0) AS n FROM paymongo_refund_parts WHERE payment_id = ?`).bind(ref).first();
    const known = (what.refundId && part !== null) || total !== null;
    const before = await db.prepare(`SELECT refunded, whole FROM paymongo_refunds WHERE payment_id = ?`).bind(ref).first();
    const refunded = Math.max(before ? Number(before.refunded) || 0 : 0, Number(sum && sum.n) || 0, total || 0), whole = (before && before.whole) || !known ? 1 : 0;
    await db.prepare(`INSERT INTO paymongo_refunds (payment_id, refunded, whole) VALUES (?, ?, ?)
        ON CONFLICT(payment_id) DO UPDATE SET refunded = MAX(refunded, excluded.refunded), whole = MAX(whole, excluded.whole)`).bind(ref, refunded, whole).run();

    const row = await db.prepare(`SELECT * FROM payments WHERE reference = ? AND (checkout IS NOT NULL OR method LIKE 'PayMongo%')`).bind(ref).first();
    if (!row) return false;   // not on record (yet): remembered above, so settle refuses it
    if (!whole && refunded < Number(row.amount)) {   // only part of it has gone back so far: the Suite stays, the Master Account decides
        if (refunded > (before ? Number(before.refunded) || 0 : 0)) await logActivity(db, row.username, null, 'PAYMENT_PART_REFUNDED_ONLINE', { item: row.item, amount: row.amount, refunded, reference: ref });
        return false;
    }
    if (row.status === 'Submitted' || row.status === 'Rejected') {
        // it was held for the Master Account (or rejected): the money has gone back, so it is closed as Refunded, which Verify cannot reopen
        await db.prepare(`UPDATE payments SET status = 'Refunded', note = 'Refunded in PayMongo before it unlocked anything', decided_at = datetime('now'), decided_by = 'PayMongo refund' WHERE id = ? AND status IN ('Submitted', 'Rejected')`).bind(row.id).run();
        if (row.checkout) await db.prepare(`UPDATE paymongo_checkouts SET status = 'Refunded' WHERE id = ?`).bind(row.checkout).run();
        return false;
    }
    if (row.status !== 'Verified') return false;
    const won = await db.prepare(`UPDATE payments SET status = 'Refunded', note = 'Refunded in PayMongo', decided_at = datetime('now'), decided_by = 'PayMongo refund' WHERE id = ? AND status = 'Verified'`).bind(row.id).run();
    if (!(won && won.meta && won.meta.changes)) return false;
    // the Suite locks again, unless another confirmed payment still pays for it
    const info = await itemInfo(db, row.item), kept = await stillPaid(db, row);
    if (info && !kept) await setAccess(db, info, row.username, 'Revoked', 'PayMongo refund (auto: ' + ref + ')');
    await onRefund(db, row);
    if (row.checkout) await db.prepare(`UPDATE paymongo_checkouts SET status = 'Refunded' WHERE id = ?`).bind(row.checkout).run();
    await logActivity(db, row.username, null, 'PAYMENT_REFUNDED_ONLINE', { item: row.item, amount: row.amount, reference: ref, locked: !kept });
    return !kept;
}

export async function onRequestPost({ request, env }) {
    const auth = await requireSession(request, env);
    if (!auth.ok) return auth.response;
    const me = auth.session, db = env.TRAINING_DB;
    if (!env.PAYMONGO_SECRET_KEY) return json({ success: false, error: 'Online payment is not set up yet. Please use GCash or bank transfer.' }, 503);
    let body; try { body = await request.json(); } catch (e) { return json({ success: false, error: 'Bad request.' }, 400); }
    try {
        await ensureTables(db);
        await ensureCheckoutTable(db);

        if (body.action === 'START') {
            // 🌐 off until PAYMONGO_ENABLED=1 (no business permit yet): a key left in Cloudflare does not open new payment pages.
            // (CONFIRM and the webhook still settle a payment already made on a page opened while it was on.)
            if (!onlineEnabled(env)) return json({ success: false, error: 'Online payment is not available right now. Please pay by GCash, GoTyme or Wise.' }, 503);
            if (me.userType !== 'Trainee') return json({ success: false, error: 'Only subscribers pay for Suites.' }, 403);
            const info = await itemInfo(db, body.item);
            if (!info || info.kind === 'fee' || info.kind === 'session') return json({ success: false, error: 'Payment is per Suite: choose a Suite or the Full Suite.' }, 404);
            // nothing to pay for: already open, paused by an admin, or a payment for it is being checked by hand
            const has = await holds(db, me.username, body.item);
            if (has === 'open') return json({ success: false, error: 'This Suite is already open for you. There is nothing to pay.' }, 409);
            if (has === 'paused') return json({ success: false, error: 'Your access to this Suite is paused. Please contact us before paying.' }, 409);
            if (await db.prepare(`SELECT id FROM payments WHERE username = ? AND item = ? AND status = 'Submitted'`).bind(me.username, body.item).first())
                return json({ success: false, error: 'Your payment for this Suite is already being checked. There is no need to pay again.' }, 409);
            const price = (await pricesOf(db))[body.item];
            if (!(price && price.php)) return json({ success: false, error: 'This Suite has no peso price yet. Please contact us.' }, 400);
            // 🎁 their best offer (functions/_promo.js); a free one is claimed on /api/promo, not paid for
            const offer = await offerFor(db, me.username, body.item, await launchState(db));
            if (offer && offer.pct >= 100) return json({ success: false, error: 'This Suite is free for you: claim it instead of paying.' }, 409);
            const amount = applyPct(price.php, offer ? offer.pct : 0), promo = promoTag(offer);
            if (amount < 2000) return json({ success: false, error: 'Online payment needs a price of at least ₱20.' }, 400);
            const origin = new URL(request.url).origin;
            // One open payment page per Suite. The same price and discount: the same page again (after asking PayMongo that it
            // is still good, and settling it if it was paid meanwhile). Anything else: the old page is closed.
            const mineOpen = (await db.prepare(`SELECT * FROM paymongo_checkouts WHERE username = ? AND item = ? AND status = 'Open' ORDER BY created_at DESC, rowid DESC`).bind(me.username, body.item).all()).results || [];
            let again = null;
            for (const o of mineOpen) {
                if (!again && o.url && Number(o.amount) === amount && (o.promo || null) === (promo || null)) {
                    let s = null; try { s = (await paymongo(env, 'GET', '/checkout_sessions/' + encodeURIComponent(o.id))).data; } catch (e) { s = null; }
                    if (s && paidPayment(s)) {
                        const out = await settleCheckout(env, o, s, { origin });
                        return json({ success: false, paid: out.state === 'unlocked' || out.state === 'already', error: out.state === 'unlocked' || out.state === 'already'
                            ? 'Your payment for this Suite has arrived and it is unlocked. There is nothing more to pay.' : 'Your payment for this Suite has arrived and is being checked. There is no need to pay again.' }, 409);
                    }
                    if (s && s.attributes && s.attributes.status === 'active') { again = o; continue; }
                }
                await closeCheckouts(env, db, [o]);
            }
            if (again) return json({ success: true, url: again.url, reused: true });
            const lately = await db.prepare(`SELECT COUNT(*) AS n FROM paymongo_checkouts WHERE username = ? AND created_at > datetime('now', '-1 hour')`).bind(me.username).first();
            if (lately && lately.n >= STARTS_PER_HOUR) return json({ success: false, error: 'You have opened several payment pages in the last hour. Please use one you already have, or try again later.' }, 429);
            const methods = String(env.PAYMONGO_METHODS || 'gcash,paymaya,card,grab_pay').split(',').map((s) => s.trim()).filter(Boolean);
            const out = await paymongo(env, 'POST', '/checkout_sessions', { data: { attributes: {
                line_items: [{ currency: 'PHP', amount, name: info.label, quantity: 1 }],
                payment_method_types: methods,
                description: 'The Virtual Circle VA Bootcamp: ' + info.label,
                send_email_receipt: false, show_description: true, show_line_items: true,
                success_url: origin + '/paid.html', cancel_url: origin + '/programs.html',
                metadata: { username: me.username, item: body.item }
            } } });
            const id = out && out.data && out.data.id, url = out && out.data && out.data.attributes && out.data.attributes.checkout_url;
            if (!id || !url) throw new Error('PayMongo did not return a checkout page.');
            await db.prepare(`INSERT INTO paymongo_checkouts (id, username, item, amount, promo, url) VALUES (?, ?, ?, ?, ?, ?)`).bind(id, me.username, body.item, amount, promo, url).run();
            await logActivity(db, me.username, me.batchId, 'PAYMENT_CHECKOUT_STARTED', { item: body.item, amount, checkout: id });
            return json({ success: true, url });
        }

        if (body.action === 'CONFIRM') {
            // ask PayMongo about this subscriber's own open checkouts, and settle the paid ones
            // (every one of them, and the pages this portal closed too: a payment made on an older page must not be missed)
            const { results } = await db.prepare(`SELECT * FROM paymongo_checkouts WHERE username = ? AND status IN ('Open', 'Expired') AND created_at > datetime('now', '-2 days') ORDER BY created_at DESC, rowid DESC LIMIT 40`).bind(me.username).all();
            const origin = new URL(request.url).origin;
            let waiting = 0;
            for (const c of results || []) {
                let s = null; try { s = await paymongo(env, 'GET', '/checkout_sessions/' + encodeURIComponent(c.id)); } catch (e) { waiting++; continue; }
                const out = await settleCheckout(env, c, s && s.data, { origin });
                if (out.state === 'unpaid' && c.status === 'Open') waiting++;
            }
            // what the page says comes from what is on record (so the webhook getting there first reads the same)
            const recent = (await db.prepare(`SELECT c.item AS item, p.status AS status FROM paymongo_checkouts c JOIN payments p ON p.checkout = c.id
                WHERE c.username = ? AND c.status IN ('Paid', 'Review') AND p.status IN ('Verified', 'Submitted') AND p.submitted_at > datetime('now', '-1 day') ORDER BY p.id DESC LIMIT 10`).bind(me.username).all()).results || [];
            const paid = [], review = [];
            for (const c of recent) {
                const info = await itemInfo(db, c.item), label = info ? info.label : c.item;
                if (c.status === 'Submitted') { if (!review.includes(label)) review.push(label); continue; }   // held for the Master Account
                if ((await holds(db, me.username, c.item)) === 'open' && !paid.includes(label)) paid.push(label);
            }
            return json({ success: true, paid, review, waiting });
        }

        return json({ success: false, error: 'Unknown action.' }, 400);
    } catch (e) {
        // the subscriber gets one plain line; what went wrong (PayMongo's or the database's own words) stays on the server
        try { await logActivity(db, me.username, me.batchId, 'PAYMENT_ONLINE_ERROR', { action: String(body.action || '').slice(0, 20), error: String((e && e.message) || e).slice(0, 200) }); } catch (e2) { /* the log is a courtesy */ }
        return json({ success: false, error: BUSY }, 502);
    }
}
