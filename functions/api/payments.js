import { salesOf, withSales } from '../_sales.js';
import { json, requireSession, logActivity, isMaster, buildFullName, runAll } from '../_utils.js';
import { ensurePaywallTables, cleanPaymentUrl } from '../_paywall.js';
import { ensurePromoTables, personalPrices, offerFor, launchState, promoTag, applyPct, onPaid, onRefund } from '../_promo.js';
import { notifyOwnerOfPayment, notifyOwnerOfAttempt, money as fmtMoney } from '../_payment-notify.js';
import { sendTransactionalEmail, ensureEmailLog, mailProvider } from '../_email.js';
import { sessionItem, sessionPaid, confirmedLines, SESSION_FEE_PHP } from '../_facilitated.js';

// 🛡 Against fake payments (a made-up reference or an edited receipt screenshot): nothing a subscriber sends can unlock a Suite.
//   • Opening checkout on a way to pay (START) gives that attempt its own payment code (TVC-7K3Q) and its own exact amount: the
//     price plus a few centavos / cents (₱499 → ₱499.37) that no other open attempt has. The subscriber sends exactly that and
//     puts the code in the payment's message. The Master Account checks the money in their OWN GCash / GoTyme / Wise history by
//     that exact amount and code: an edited screenshot cannot put a payment there.
//   • The Master Account is emailed when someone opens checkout (an attempt, at most one per subscriber and Suite every
//     ATTEMPT_EMAIL_MINUTES) and again when they submit.
//   • A submission needs the attempt's code, the reference (GCash 13 digits; GoTyme; Wise transfer number), the account it was
//     sent from and a receipt screenshot (evidence only). A receipt already used on another payment is refused.
//   • A rejected payment flags the account; BLOCK_AFTER rejections stop it paying until the Master Account clears it (CLEAR_FLAG).
//     SUBMITS_PER_DAY submissions and STARTS_PER_DAY attempts per account a day. An attempt expires after INTENT_HOURS.
// 🌐 PayMongo is offered only with PAYMONGO_ENABLED=1 as well as its key (onlineEnabled): it stays off until the business permit.
//
// 💰 /api/payments: the platform's payments and financials. Payment is per Suite (never per lesson / day): a subscriber pays
// for one Suite or the Full Suite straight to the Master Account: GCash, GoTyme or bank transfer (QR) in pesos, Wise or PayPal
// in dollars, then submits the reference / transaction ID here. The Master Account gets an email at once (functions/_payment-notify.js:
// PAYMENTS_NOTIFY_EMAIL, when Postmark is set up) with "Payment received: unlock" and "Not received: reject" links
// (functions/api/payment-decision.js), or checks it in Financials and presses Verify: the Suite unlocks at once and the
// payment counts in the financials. Both run decidePayment below. Subscribers never see the account holder's email, and every
// account is shown as paid to the payee name (default 'TVC Learning Suite'), with its number masked. The one exception is
// Wise: it is a bank transfer, so its account name, number, routing and SWIFT are shown as they are.
//
// Items: 'suite' (the Full Suite: everything), 'topic:<KEY>' (one Suite of lessons and its program) and 'session:<id>' (one
// facilitated session, functions/_facilitated.js: paying confirms it, it unlocks no lesson; 'session' is its price).
// Amounts are whole centavos / cents. A payment is Submitted → Verified (unlocked) | Rejected; a Verified one can be Refunded
// (locked again). The Master Account can also record a payment taken another way (cash, bank) as Verified.
//
// GET                        → payment methods (masked for subscribers, in full for the Master Account), prices, own payments
//                              (a trainee's prices are their own: after their best 🎁 promo offer, functions/_promo.js; listPrices = before it)
// GET ?view=ledger  (Master) → + every payment and the summary (revenue by currency, today / this month / all time, by kind)
// GET ?receipt=<payment id> (Master) → that payment's receipt screenshot (an image)
// POST { action }:
//   START  {item, method}  a subscriber opens checkout on a way to pay → { code, amount, currency, expiresAt } (the same attempt
//          comes back while it is open)
//   SUBMIT {item, method: GCash|GoTyme|Bank transfer|Wise|PayPal, code, reference, sender, receipt (data:image), payerName}   a subscriber
//   VERIFY {id} | REJECT {id, note} | REFUND {id, note}          Master
//   CLEAR_FLAG {username}                                        Master (lets a flagged / blocked account pay again)
//   RECORD {username, item, currency, amount, method, reference, note}   Master (an offline payment, Verified)
//   SET_PRICE {item, php, usd, phpWas, usdWas}  (pesos / dollars; '' clears; *Was = the original price, shown struck
//             through next to a discounted one; left out = unchanged)  Master
//   SET_SETTINGS {gcash: {name, number, qr}, gotyme: {name, number, qr}, bank: {bank, name, number, qr}, wise: {name, email, link, qr},
//                 paypal: {name, email, link, qr}, payeeName, paymentsNote}     Master
export const DEFAULT_PAYEE = 'TVC Learning Suite';
const CURRENCIES = ['PHP', 'USD'];
const METHODS = ['GCash', 'GoTyme', 'Bank transfer', 'Wise', 'PayPal', 'PayMongo', 'Cash', 'Promo', 'Other'];
// the ways a subscriber pays at checkout: the currency each takes and the fields it keeps
const PAY = {
    gcash: { method: 'GCash', currency: 'PHP', fields: ['name', 'number', 'qr'] },
    gotyme: { method: 'GoTyme', currency: 'PHP', fields: ['name', 'number', 'qr'] },
    bank: { method: 'Bank transfer', currency: 'PHP', fields: ['bank', 'name', 'number', 'qr'] },
         wise: { method: 'Wise', currency: 'USD', fields: ['name', 'bank', 'number', 'routing', 'swift', 'email', 'link', 'qr'] },
    paypal: { method: 'PayPal', currency: 'USD', fields: ['name', 'email', 'link', 'qr'] }
};
export const keyOfMethod = (m) => Object.keys(PAY).find((k) => PAY[k].method === m);
const noCache = { 'Cache-Control': 'no-store' };
const QR_MAX = 400000;   // a GCash QR as a data: image, at most ~400 KB
export const INTENT_HOURS = 24;            // a payment code / exact amount works this long
export const SUBMITS_PER_DAY = 3;          // payments one account can submit in 24 hours
export const STARTS_PER_DAY = 10;          // new payment attempts one account can open in 24 hours
export const BLOCK_AFTER = 2;              // rejected payments before an account cannot pay any more (until cleared)
export const ATTEMPT_EMAIL_MINUTES = 30;   // at most one "someone is paying" email per subscriber and Suite in this time
export const RECEIPT_MAX = 1000000;        // a receipt screenshot, at most 1 MB (the page shrinks it first)
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';   // (no 0/O, 1/I/L: read off a phone screen)
// 🌐 PayMongo (functions/api/paymongo.js) is offered only when it is switched on as well as set up
export const onlineEnabled = (env) => !!(env && env.PAYMONGO_SECRET_KEY) && String((env && env.PAYMONGO_ENABLED) || '').trim() === '1';

let tablesOk = false;
export async function ensureTables(db) {
    await ensurePaywallTables(db);
    if (tablesOk) return;
    await runAll(db, [
        `CREATE TABLE IF NOT EXISTS payments (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT NOT NULL, item TEXT NOT NULL, item_label TEXT, currency TEXT NOT NULL, amount INTEGER NOT NULL, method TEXT, reference TEXT, payer_name TEXT, status TEXT NOT NULL DEFAULT 'Submitted', note TEXT, submitted_at TEXT DEFAULT (datetime('now')), decided_at TEXT, decided_by TEXT)`,
        `CREATE INDEX IF NOT EXISTS payments_ref ON payments (reference)`,
        `CREATE TABLE IF NOT EXISTS prices (item TEXT PRIMARY KEY, php INTEGER, usd INTEGER, php_was INTEGER, usd_was INTEGER, updated_by TEXT, updated_at TEXT)`,
        `CREATE TABLE IF NOT EXISTS payment_settings (key TEXT PRIMARY KEY, value TEXT, updated_by TEXT, updated_at TEXT)`,
        // 🛡 one row per checkout attempt: its code and exact amount (status Open → Used | Expired)
        `CREATE TABLE IF NOT EXISTS payment_intents (code TEXT PRIMARY KEY, username TEXT NOT NULL, item TEXT NOT NULL, method TEXT NOT NULL, currency TEXT NOT NULL, base INTEGER NOT NULL, amount INTEGER NOT NULL, promo TEXT, status TEXT NOT NULL DEFAULT 'Open', payment_id INTEGER, created_at TEXT DEFAULT (datetime('now')), expires_at TEXT NOT NULL, notified_at TEXT)`,
        `CREATE INDEX IF NOT EXISTS payment_intents_user ON payment_intents (username, item, status)`,
        `CREATE TABLE IF NOT EXISTS payment_receipts (payment_id INTEGER PRIMARY KEY, data TEXT NOT NULL, sha TEXT NOT NULL, created_at TEXT DEFAULT (datetime('now')))`,
        `CREATE INDEX IF NOT EXISTS payment_receipts_sha ON payment_receipts (sha)`,
        `CREATE TABLE IF NOT EXISTS payment_flags (username TEXT PRIMARY KEY, rejections INTEGER NOT NULL DEFAULT 0, blocked INTEGER NOT NULL DEFAULT 0, last_reason TEXT, updated_at TEXT, cleared_by TEXT)`
    ]);
    for (const c of ['intent_code TEXT', 'sender_account TEXT', 'receipt_sha TEXT']) { try { await db.prepare(`ALTER TABLE payments ADD COLUMN ${c}`).run(); } catch (e) { /* already there */ } }
    // (a prices table from before the original-price columns)
    for (const c of ['php_was', 'usd_was']) { try { await db.prepare(`ALTER TABLE prices ADD COLUMN ${c} INTEGER`).run(); } catch (e) { /* already there */ } }
    // 🔒 one payment per checkout code, and one live payment per reference: a double-click on Submit, or two people typing the same
    // reference at the same moment, can never make two rows (an old database that already has a duplicate keeps working without
    // the second index, and the ledger lists the duplicate for the Master Account to sort out)
    for (const q of [`CREATE UNIQUE INDEX IF NOT EXISTS payments_intent_once ON payments (intent_code) WHERE intent_code IS NOT NULL`,
        `CREATE UNIQUE INDEX IF NOT EXISTS payments_ref_live ON payments (reference) WHERE reference IS NOT NULL AND status != 'Rejected'`]) { try { await db.prepare(q).run(); } catch (e) { /* duplicates from before: see ledgerDuplicates */ } }
    await ensurePromoTables(db);
    tablesOk = true;
}

// the item a payment is for: its kind, and its name for the ledger ('' = no such item)
export async function itemInfo(db, item) {
    const s = String(item || '');
    if (s === 'suite') return { kind: 'suite', label: 'Full Suite (everything)' };
    if (s.startsWith('topic:')) {
        const key = s.slice(6);
        const t = await db.prepare(`SELECT key, name FROM topics WHERE key = ?`).bind(key).first();
        return t ? { kind: 'topic', key, label: t.name || key } : null;
    }
    if (s === 'session') return { kind: 'fee', label: 'Facilitated session (one hour)' };   // (a price only, never paid for by itself)
    if (s.startsWith('session:')) return sessionItem(db, s);
    return null;
}

// unlock (or lock again) what a payment paid for
export async function setAccess(db, info, username, status, by) {
    if (info.kind === 'fee') return;
    if (info.kind === 'session') return sessionPaid(db, info.id, status === 'Approved', by);
    if (info.kind === 'suite') return db.prepare(`INSERT INTO suite_access (trainee_username, status, requested_at, decided_at, decided_by) VALUES (?, ?, datetime('now'), datetime('now'), ?)
        ON CONFLICT(trainee_username) DO UPDATE SET status = excluded.status, decided_at = excluded.decided_at, decided_by = excluded.decided_by`).bind(username, status, by).run();
    // a Suite of lessons: its program access (the same row Program Access shows); never over a suspension or a completion
    const row = await db.prepare(`SELECT status FROM trainee_topic_access WHERE trainee_username = ? AND topic_key = ?`).bind(username, info.key).first();
    if (row && (String(row.status).startsWith('Suspended') || (row.status === 'Passed' && status === 'Approved'))) return;
    const st = status === 'Revoked' ? 'Denied' : status;
    return db.prepare(`INSERT INTO trainee_topic_access (trainee_username, topic_key, status, requested_at, decided_at, decided_by) VALUES (?, ?, ?, datetime('now'), datetime('now'), ?)
        ON CONFLICT(trainee_username, topic_key) DO UPDATE SET status = excluded.status, decided_at = excluded.decided_at, decided_by = excluded.decided_by`).bind(username, info.key, st, by).run();
}

// What an account already holds of an item: 'open' (nothing to pay for), 'paused' (an admin suspended it) or ''.
export async function holds(db, username, item) {
    const isOpen = (r) => !!r && ['approved', 'passed'].includes(String(r.status || '').toLowerCase());
    const suite = await db.prepare(`SELECT status FROM suite_access WHERE trainee_username = ?`).bind(username).first();
    if (item === 'suite') return isOpen(suite) ? 'open' : '';
    const row = await db.prepare(`SELECT status FROM trainee_topic_access WHERE trainee_username = ? AND topic_key = ?`).bind(username, String(item || '').slice(6)).first();
    if (row && String(row.status).startsWith('Suspended')) return 'paused';
    return isOpen(row) || isOpen(suite) ? 'open' : '';
}

// Is the discount a checkout was started with still theirs to use? (Two checkouts can be started on one offer; only the first paid gets it.)
export async function promoStillGood(db, c) {
    const tag = String(c.promo || '');
    if (!tag) return true;
    if (await db.prepare(`SELECT 1 FROM payments WHERE username = ? AND promo = ? AND status IN ('Verified', 'Submitted')`).bind(c.username, tag).first()) return false;
    if (tag.startsWith('reward:')) return !!(await db.prepare(`SELECT 1 FROM referral_rewards WHERE id = ? AND username = ? AND used_at IS NULL`).bind(Number(tag.slice(7)) || 0, c.username).first());
    if (tag === 'friend') {
        const ref = await db.prepare(`SELECT 1 FROM referrals WHERE referred = ? AND paid_at IS NULL`).bind(c.username).first();
        const paid = await db.prepare(`SELECT 1 FROM payments WHERE username = ? AND status = 'Verified' AND amount > 0 AND item NOT LIKE 'session:%'`).bind(c.username).first();
        return !!ref && !paid;
    }
    return false;   // a free offer is claimed, never paid for
}

// Is this Suite still paid for by another confirmed payment (so refunding `row` must not lock it)? The same Suite paid
// again, or the Full Suite, which covers every Suite.
export async function stillPaid(db, row) {
    const items = row.item === 'suite' || row.item.startsWith('session:') ? [row.item] : [row.item, 'suite'];
    return !!(await db.prepare(`SELECT 1 FROM payments WHERE username = ? AND id != ? AND status = 'Verified' AND item IN (${items.map(() => '?').join(', ')})`).bind(row.username, row.id, ...items).first());
}

// 🌐 Close online payment pages (functions/api/paymongo.js) that must not be paid any more: the price changed, or a newer page
// replaced them. The portal's own row is closed first (a payment that still lands on it is held for the Master Account,
// never unlocked), then PayMongo is asked to expire the page. → how many were closed
export async function closeCheckouts(env, db, rows) {
    let n = 0;
    for (const c of rows || []) {
        const shut = await db.prepare(`UPDATE paymongo_checkouts SET status = 'Expired' WHERE id = ? AND status = 'Open'`).bind(c.id).run();
        if (!(shut && shut.meta && shut.meta.changes)) continue;
        n++;
        if (!env.PAYMONGO_SECRET_KEY) continue;
        try {
            await fetch('https://api.paymongo.com/v1/checkout_sessions/' + encodeURIComponent(c.id) + '/expire',
                { method: 'POST', headers: { Authorization: 'Basic ' + btoa(env.PAYMONGO_SECRET_KEY + ':'), Accept: 'application/json' } });
        } catch (e) { /* PayMongo could not be reached: the row is closed here, which is what decides */ }
    }
    return n;
}

// 🛡 an account's flag: { rejections, blocked } (no row = clean)
export async function flagOf(db, username) {
    const r = await db.prepare(`SELECT rejections, blocked, last_reason, cleared_by FROM payment_flags WHERE username = ?`).bind(username).first();
    return r ? { rejections: Number(r.rejections) || 0, blocked: !!r.blocked, lastReason: r.last_reason || '' } : { rejections: 0, blocked: false, lastReason: '' };
}
// a rejection counts +1 (BLOCK_AFTER of them blocks the account); a rejected payment verified after all takes one back
async function bumpFlag(db, username, delta, reason) {
    await db.prepare(`INSERT INTO payment_flags (username, rejections, blocked, last_reason, updated_at) VALUES (?, 0, 0, NULL, datetime('now')) ON CONFLICT(username) DO NOTHING`).bind(username).run();
    await db.prepare(`UPDATE payment_flags SET rejections = MAX(0, rejections + ?), last_reason = COALESCE(?, last_reason), updated_at = datetime('now') WHERE username = ?`).bind(delta, reason || null, username).run();
    await db.prepare(`UPDATE payment_flags SET blocked = CASE WHEN rejections >= ? THEN 1 ELSE 0 END WHERE username = ?`).bind(BLOCK_AFTER, username).run();
}
export const BLOCKED_MSG = 'Payments from this account are paused because earlier payments could not be found. Please contact us at thevirtualcirclevabootcamp@gmail.com.';

// a receipt screenshot: a PNG, JPG or WebP data: image whose bytes really are that, at most RECEIPT_MAX → { data, sha } | null
export async function readReceipt(v) {
    const m = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(v || ''));
    if (!m) return null;
    let bytes; try { bytes = Uint8Array.from(atob(m[2]), (c) => c.charCodeAt(0)); } catch (e) { return null; }
    if (!bytes.length || bytes.length > RECEIPT_MAX) return null;
    const magic = { png: [0x89, 0x50, 0x4e, 0x47], jpeg: [0xff, 0xd8, 0xff], webp: [0x52, 0x49, 0x46, 0x46] }[m[1]];
    if (!magic.every((b, i) => bytes[i] === b)) return null;
    const sha = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map((b) => b.toString(16).padStart(2, '0')).join('');
    return { data: v, sha };
}
// the account a payment was sent from: a GCash / GoTyme mobile number (09XX…) or GoTyme / bank account number, else a name or
// email (Wise, PayPal, bank) → cleaned text | null
export function cleanSender(method, v) {
    const t = String(v || '').trim().replace(/\s+/g, ' ');
    const d = t.replace(/[\s-]/g, '');
    const mobile = /^(\+?63|0)9\d{9}$/.test(d) ? '0' + d.replace(/^(\+?63|0)/, '') : null;
    if (method === 'GCash') return mobile;
    if (method === 'GoTyme') return mobile || (/^\d{10,16}$/.test(d) ? d : null);
    return t.length >= 3 && t.length <= 80 && !/[<>]/.test(t) ? t : null;
}
const newCode = () => 'TVC-' + Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => CODE_CHARS[b % CODE_CHARS.length]).join('');
// the few centavos / cents that make this attempt's amount its own (1–99, not taken by another open attempt at that price)
async function pickTag(db, currency, base) {
    const { results } = await db.prepare(`SELECT amount FROM payment_intents WHERE status = 'Open' AND currency = ? AND base = ? AND expires_at > datetime('now')`).bind(currency, base).all();
    const used = new Set((results || []).map((r) => Number(r.amount) - base));
    const free = []; for (let t = 1; t <= 99; t++) if (!used.has(t)) free.push(t);
    const pool = free.length ? free : Array.from({ length: 99 }, (_, i) => i + 1);   // (99 open at one price: the code still tells them apart)
    return pool[crypto.getRandomValues(new Uint32Array(1))[0] % pool.length];
}
const expireIntents = (db) => db.prepare(`UPDATE payment_intents SET status = 'Expired' WHERE status = 'Open' AND expires_at <= datetime('now')`).run();

// 📧 the subscriber's own email when the Master Account decides their payment ("unlocked" / "could not be confirmed"). Logged
// in email_log like every automated email; an account with no email address is logged as not sent, with that reason.
export async function tellSubscriber(env, p, status) {
    try {
        const kind = status === 'Verified' ? 'payment-unlock' : status === 'Refunded' ? 'payment-refund' : 'payment-rejected';
        const user = env.DB ? await env.DB.prepare(`SELECT email, first_name FROM users WHERE username = ?`).bind(p.username).first().catch(() => null) : null;
        const to = user && String(user.email || '').trim();
        const label = p.item_label || p.item, ref = 'payment #' + p.id;
        if (!to || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)) {
            if (env.TRAINING_DB) { await ensureEmailLog(env.TRAINING_DB); await env.TRAINING_DB.prepare(`INSERT INTO email_log (kind, to_addr, subject, username, ref, ok, error, provider) VALUES (?, '', ?, ?, ?, 0, 'This account has no email address', ?)`).bind(kind, label, p.username, ref, mailProvider(env) || 'none').run(); }
            return;
        }
        const hi = user.first_name ? 'Hi ' + String(user.first_name).trim() + ',' : 'Hi,';
        if (status === 'Refunded') {
            await sendTransactionalEmail(env, { to, tag: kind, log: { kind, username: p.username, ref }, subject: `Your payment for ${label} was refunded`,
                text: [hi, '', `We refunded your payment of ${fmtMoney(p.amount, p.currency)} by ${p.method}${p.reference ? ` (reference ${p.reference})` : ''} for ${label}.`,
                    ...(String(p.item).startsWith('session:') ? [] : ['', (await holds(env.TRAINING_DB, p.username, p.item)) === 'open' ? 'It stays open on your account.' : 'It is locked on your account again. Your scores and progress are kept.']),
                    '', 'If you did not expect this, reply to this email and we will check.', '', 'The Virtual Circle VA Bootcamp'].join('\n') });
            return;
        }
        // (an admin paused this Suite: the payment is received, but saying "unlocked" would not be true)
        if (status === 'Verified' && !String(p.item).startsWith('session:') && (await holds(env.TRAINING_DB, p.username, p.item)) === 'paused') {
            await sendTransactionalEmail(env, { to, tag: kind, log: { kind, username: p.username, ref }, subject: `Payment received: ${label}`,
                text: [hi, '', `We received your payment of ${fmtMoney(p.amount, p.currency)} for ${label}. Your access to this Suite is paused right now, so it is not open yet.`, '', 'Reply to this email and we will sort it out with you.', '', 'Payment reference: ' + p.reference, '', 'The Virtual Circle VA Bootcamp'].join('\n') });
            return;
        }
        // 🧑‍🏫 a facilitated session: when it is and how to join, instead of "unlocked"
        const ses = String(p.item).startsWith('session:') ? await env.TRAINING_DB.prepare(`SELECT * FROM facilitated_sessions WHERE id = ?`).bind(Number(p.item.slice(8))).first() : null;
        if (ses && status === 'Verified') {
            const on = ses.status === 'Confirmed';
            await sendTransactionalEmail(env, { to, tag: kind, log: { kind, username: p.username, ref }, subject: on ? 'Your facilitated session is confirmed' : 'We received your payment for your session',
                text: [hi, '', `We received your payment of ${fmtMoney(p.amount, p.currency)}.`, '', ...(on ? confirmedLines(ses) : ['The time you chose is no longer open. We will contact you to agree on another weekend time or return your payment.']), '', 'Payment reference: ' + p.reference, '', 'The Virtual Circle VA Bootcamp'].join('\n') });
            return;
        }
        const text = status === 'Verified'
            ? [hi, '', `We received your payment of ${fmtMoney(p.amount, p.currency)}. ${label} is now unlocked on your account. There is nothing more to do.`, '', 'Payment reference: ' + p.reference, '', 'Enjoy your training!', 'The Virtual Circle VA Bootcamp']
            : [hi, '', `We could not find your payment of ${fmtMoney(p.amount, p.currency)} by ${p.method} (reference ${p.reference}) for ${label}, so it was not confirmed and nothing was unlocked.`, '',
               'If you did pay, reply to this email with the receipt and the number you paid from, and we will check again.', '', 'The Virtual Circle VA Bootcamp'];
        await sendTransactionalEmail(env, { to, tag: kind, log: { kind, username: p.username, ref }, subject: status === 'Verified' ? `Payment received: ${label} is unlocked` : `We could not confirm your payment for ${label}`, text: text.join('\n') });
    } catch (e) { /* a courtesy: the decision is already made */ }
}

// ✅ THE one way a payment is verified, rejected or refunded: the Master Account's buttons in Financials (VERIFY / REJECT /
// REFUND below) and the email links (functions/api/payment-decision.js, decided by 'MASTERLEI (email link)') both come here.
// Verify unlocks what it paid for and counts its referral; a refund locks it again unless another confirmed payment still pays
// for it. The status changes only if it is still what it was read as, so two decisions at once can never both run.
// → { ok, status } | { ok: false, error }
export async function decidePayment(env, p, action, { by, actor, batch, note, via } = {}) {
    const db = env.TRAINING_DB;
    const want = { VERIFY: ['Submitted', 'Rejected'], REJECT: ['Submitted'], REFUND: ['Verified'] }[action];
    if (!want) return { ok: false, error: 'Unknown action.' };
    const verb = action === 'VERIFY' ? 'verified' : action === 'REJECT' ? 'rejected' : 'refunded';
    if (!want.includes(p.status)) return { ok: false, error: `A ${p.status} payment can't be ${verb}.` };
    const status = { VERIFY: 'Verified', REJECT: 'Rejected', REFUND: 'Refunded' }[action];
    const clean = String(note || '').trim().slice(0, 300) || null;
    let won;
    try { won = await db.prepare(`UPDATE payments SET status = ?, note = COALESCE(?, note), decided_at = datetime('now'), decided_by = ? WHERE id = ? AND status = ?`).bind(status, clean, by, p.id, p.status).run(); }
    catch (e) { if (/UNIQUE/i.test(String(e && e.message))) return { ok: false, error: 'Another payment already uses this reference number, so this one stays rejected.' }; throw e; }
    if (won && won.meta && won.meta.changes === 0) return { ok: false, error: `This payment was already decided. It can't be ${verb} now.` };
    const info = await itemInfo(db, p.item);
    if (info && action === 'VERIFY') await setAccess(db, info, p.username, 'Approved', by);
    // (a refund locks the Suite again, unless another confirmed payment still pays for it)
    if (info && action === 'REFUND' && !(await stillPaid(db, p))) await setAccess(db, info, p.username, 'Revoked', by);
    if (action === 'VERIFY' && !(info && info.kind === 'session')) await onPaid(db, p);     // 🎁 its referral counts, its reward is used
    // 🛡 a rejection flags the account (BLOCK_AFTER of them stop it paying); a rejected payment verified after all is taken back
    if (action === 'REJECT') await bumpFlag(db, p.username, 1, clean || 'Payment not found');
    if (action === 'VERIFY' && p.status === 'Rejected') await bumpFlag(db, p.username, -1, null);
    if (action === 'REFUND') await onRefund(db, p);
    await tellSubscriber(env, { ...p, status }, status);
    const paused = action === 'VERIFY' && info && info.kind === 'topic' && (await holds(db, p.username, p.item)) === 'paused';
    await logActivity(db, actor, batch, 'PAYMENT_' + status.toUpperCase(), { id: p.id, username: p.username, item: p.item, currency: p.currency, amount: p.amount, ...(via ? { via, decidedBy: by } : {}) });
    return { ok: true, status, ...(paused ? { warning: 'This Suite is suspended for this trainee, so it is still locked. Restore it in Program Access, or refund the payment.' } : {}) };
}

// '' clears; null = not a price
function toMinor(v) {
    const t = String(v == null ? '' : v).replace(/[₱$,\s]/g, '');
    if (!t) return '';
    if (!/^\d{1,7}(\.\d{1,2})?$/.test(t)) return null;
    return Math.round(parseFloat(t) * 100);
}
// a GCash reference is 13 digits (spaces allowed when typed); a GoTyme reference is 8–30 letters and digits with at least
// 6 digits (spaces and dashes allowed when typed, dropped); a bank, Wise or PayPal reference is 6–40 letters, digits and dashes
export function cleanReference(method, v) {
    const t = String(v || '').trim();
    if (method === 'GCash') { const d = t.replace(/\s+/g, ''); return /^\d{13}$/.test(d) ? d : null; }
    if (method === 'GoTyme') { const g = t.replace(/[\s-]+/g, ''); return /^[A-Za-z0-9]{8,30}$/.test(g) && (g.match(/\d/g) || []).length >= 6 ? g.toUpperCase() : null; }
    // Wise: its transfer number (#123456789, kept as the digits); a transfer sent into Wise from a bank keeps that bank's reference
    if (method === 'Wise') { const w = t.replace(/[\s#]+/g, ''); if (/^\d{7,12}$/.test(w)) return w; }
    const c = t.replace(/\s+/g, '');
    return /^[A-Za-z0-9#-]{6,40}$/.test(c) ? c.toUpperCase() : null;
}
// what a subscriber sees of an account number: GCash's own style, e.g. "0917 ••• •567"
export function maskNumber(v) {
    const d = String(v || '').replace(/\s+/g, '');
    if (!d) return '';
    if (d.length <= 4) return '•'.repeat(d.length);
    return d.slice(0, Math.min(4, d.length - 4)) + ' ••• •' + d.slice(-3);
}

async function settingsOf(db, full) {
    const { results } = await db.prepare(`SELECT key, value FROM payment_settings`).all();
    const m = Object.fromEntries((results || []).map((r) => [r.key, r.value || '']));
    const methods = {}, payeeName = m.payee_name || DEFAULT_PAYEE;
    for (const [k, def] of Object.entries(PAY)) {
        const v = Object.fromEntries(def.fields.map((f) => [f, m[k + '_' + f] || '']));
        const ready = !!(v.qr || v.link || v.number);
        if (full) { methods[k] = { ...v, method: def.method, currency: def.currency, ready }; continue; }
        if (!ready) continue;   // a subscriber sees only the ways set up: paid to the payee name, number masked, no email
                      methods[k] = { method: def.method, currency: def.currency, qr: v.qr, link: v.link, bank: v.bank,
            name: k === 'wise' && v.name ? v.name : payeeName,
            number: k === 'wise' ? v.number : maskNumber(v.number),
            routing: k === 'wise' ? v.routing : '', swift: k === 'wise' ? v.swift : '' };
    }
    return { methods, payeeName, paymentsNote: m.payments_note || '' };
}
// what each item costs right now (a running sale included, functions/_sales.js); regular: the prices as Financials sets them
export async function pricesOf(db, { regular } = {}) {
    const [{ results }, sales] = await Promise.all([db.prepare(`SELECT * FROM prices`).all(), regular ? null : salesOf(db)]);
    // an original price shows only when it is above the price (a discount)
    const was = (now, before) => before && now && before > now ? before : null;
    const list = Object.fromEntries((results || []).map((r) => [r.item, { php: r.php, usd: r.usd, phpWas: was(r.php, r.php_was), usdWas: was(r.usd, r.usd_was) }]));
    if (!list.session) list.session = { php: SESSION_FEE_PHP, usd: null, phpWas: null, usdWas: null };   // (the facilitated session's fee)
    return regular ? list : withSales(list, sales);
}

// 📒 the day a stored UTC time falls on in Manila ('2026-12-18 17:30:00' → '2026-12-19'): the business runs on Manila time, so
// "today" and "this month" are Manila's (they used to be UTC's: a payment before 8 AM Manila counted on the day before)
export function manilaDay(stored) {
    const d = stored ? new Date(String(stored).replace(' ', 'T') + (/[zZ]|[+-]\d\d:?\d\d$/.test(String(stored)) ? '' : 'Z')) : new Date();
    return isNaN(d) ? '' : new Date(d.getTime() + 8 * 3600 * 1000).toISOString().slice(0, 10);
}
// 🔁 payments that look like the same money twice: one reference on more than one live row, or one person paying for the same
// Suite more than once within a day (a double-click from before the one-code-one-payment lock). → [{ why, ids: [..] }]
export function ledgerDuplicates(rows) {
    const out = [], live = rows.filter((p) => p.status !== 'Rejected');
    const group = (key) => { const g = {}; for (const p of live) { const k = key(p); if (k) (g[k] = g[k] || []).push(p); } return Object.values(g).filter((x) => x.length > 1); };
    for (const g of group((p) => p.reference && String(p.reference).toUpperCase())) out.push({ why: `Reference ${g[0].reference} is on ${g.length} payments`, ids: g.map((p) => p.id) });
    const seen = new Set(out.flatMap((d) => d.ids));
    for (const g of group((p) => (Number(p.amount) > 0 ? `${p.username}|${p.item}|${manilaDay(p.submitted_at)}` : ''))) {
        if (g.every((p) => seen.has(p.id))) continue;
        out.push({ why: `${g[0].username} paid for ${g[0].item_label || g[0].item} ${g.length} times on ${manilaDay(g[0].submitted_at)} (Manila)`, ids: g.map((p) => p.id) });
    }
    return out;
}
export function summarize(rows, now = new Date()) {
    const today = manilaDay(now.toISOString()), month = today.slice(0, 7);
    const zero = () => ({ PHP: 0, USD: 0 });
    const s = { all: zero(), month: zero(), today: zero(), refunded: zero(), rejected: zero(), pending: 0, pendingAmount: zero(), verifiedCount: 0, freeCount: 0, rejectedCount: 0, byKind: { suite: zero(), topic: zero(), session: zero() }, byMethod: {}, byMonth: {} };
    for (const p of rows) {
        const c = CURRENCIES.includes(p.currency) ? p.currency : 'PHP';
        let amt = Number(p.amount) || 0;
        if (p.status === 'Submitted') { s.pending++; s.pendingAmount[c] += amt; continue; }
        if (p.status === 'Refunded') { s.refunded[c] += amt; continue; }
        if (p.status === 'Rejected') { s.rejectedCount++; s.rejected[c] += amt; continue; }
        if (p.status !== 'Verified') continue;
        // a free (🎁 Promo, ₱0) unlock is not a sale: it is counted apart, never as a paid unlock
        if (!amt) { s.freeCount++; continue; }
        const day = manilaDay(p.decided_at || p.submitted_at);
        const back = Math.min(Number(p.refunded_part) || 0, amt);
        if (back) { s.refunded[c] += back; amt -= back; }
        s.verifiedCount++; s.all[c] += amt;
        if (day.slice(0, 7) === month) s.month[c] += amt;
        if (day === today) s.today[c] += amt;
        const kind = p.item === 'suite' ? 'suite' : String(p.item).startsWith('session:') ? 'session' : 'topic';
        s.byKind[kind][c] += amt;
        const mth = p.method || 'Other';
        (s.byMethod[mth] = s.byMethod[mth] || { count: 0, ...zero() }); s.byMethod[mth].count++; s.byMethod[mth][c] += amt;
        const m = day.slice(0, 7) || 'unknown';
        (s.byMonth[m] = s.byMonth[m] || zero())[c] += amt;
    }
    return s;
}

export async function onRequestGet({ request, env }) {
    const auth = await requireSession(request, env);
    if (!auth.ok) return auth.response;
    const db = env.TRAINING_DB, me = auth.session;
    try {
        await ensureTables(db);
        // 🧾 a payment's receipt screenshot: the Master Account's only
        const rid = new URL(request.url).searchParams.get('receipt');
        if (rid !== null) {
            if (!isMaster(me)) return json({ success: false, error: 'Receipts are for the Master Account only.' }, 403, noCache);
            const rc = await db.prepare(`SELECT data FROM payment_receipts WHERE payment_id = ?`).bind(Number(rid) || 0).first();
            const m = rc && /^data:(image\/(?:png|jpeg|webp));base64,(.+)$/.exec(rc.data);
            if (!m) return json({ success: false, error: 'No receipt for this payment.' }, 404, noCache);
            return new Response(Uint8Array.from(atob(m[2]), (c) => c.charCodeAt(0)), { headers: { 'Content-Type': m[1], 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'" } });
        }
        const asked = pricesOf(db, { regular: isMaster(me) });
        const [settings, prices, own, mine] = await Promise.all([settingsOf(db, isMaster(me)), asked, me.userType === 'Trainee' ? personalPrices(db, me.username, asked) : asked,
            db.prepare(`SELECT id, item, item_label, currency, amount, method, reference, status, note, submitted_at, decided_at FROM payments WHERE username = ? ORDER BY id DESC LIMIT 100`).bind(me.username).all()]);
        settings.online = onlineEnabled(env);   // 🌐 pay on the website through PayMongo (functions/api/paymongo.js): off until switched on
        const out = { success: true, master: isMaster(me), settings, prices: own, listPrices: prices, mine: mine.results || [] };
        const ledger = new URL(request.url).searchParams.get('view') === 'ledger';
        if (ledger && !isMaster(me)) return json({ success: false, error: 'The financials are for the Master Account only.' }, 403, noCache);
        if (isMaster(me) && !ledger) out.sales = await salesOf(db);
        if (ledger) {
            // (asked together: one trip's wait, not five)
            const [sales, { results }, back, rc, fl] = await Promise.all([salesOf(db), db.prepare(`SELECT * FROM payments ORDER BY id DESC LIMIT 5000`).all(),
                db.prepare(`SELECT payment_id, refunded FROM paymongo_refunds WHERE refunded > 0`).all().catch(() => ({ results: [] })),   // (PayMongo never used: no refunds table)
                db.prepare(`SELECT payment_id FROM payment_receipts`).all(), db.prepare(`SELECT * FROM payment_flags WHERE rejections > 0 OR blocked = 1`).all()]);
            out.sales = sales;
            out.ledger = results || [];
            // ↩ money that went back on an online payment that is still Verified (a part refund in PayMongo): shown on its row and
            // taken off the revenue, so the totals are what was really kept
            {
                const by = Object.fromEntries((back.results || []).map((x) => [String(x.payment_id), Number(x.refunded) || 0]));
                for (const p of out.ledger) if (p.reference && (p.checkout || /^PayMongo/.test(p.method || '')) && by[p.reference]) p.refunded_part = Math.min(by[p.reference], Number(p.amount) || 0);
            }
            out.summary = summarize(out.ledger);
            out.duplicates = ledgerDuplicates(out.ledger);
            out.receipts = (rc.results || []).map((r) => r.payment_id);
            out.flags = Object.fromEntries((fl.results || []).map((f) => [f.username, { rejections: f.rejections, blocked: !!f.blocked, lastReason: f.last_reason || '' }]));
        }
        return json(out, 200, noCache);
    } catch (e) { return json({ success: false, error: e.message }, 500, noCache); }
}

export async function onRequestPost(context) {
    const { request, env } = context;
    const auth = await requireSession(request, env);
    if (!auth.ok) return auth.response;
    const db = env.TRAINING_DB, me = auth.session;
    let body; try { body = await request.json(); } catch (e) { return json({ success: false, error: 'Invalid request body.' }, 400); }
    const action = String(body.action || '');
    const log = (what, details) => logActivity(db, me.username, me.batchId, what, details);
    try {
        await ensureTables(db);

        // 🛡 shared by START and SUBMIT: who may pay for what, by which way, at what amount → { info, mk, currency, list, offer } | { response }
        const payable = async () => {
            if (me.userType !== 'Trainee') return { response: json({ success: false, error: 'Only subscribers pay for Suites.' }, 403) };
            const info = await itemInfo(db, body.item);
            if (!info || info.kind === 'fee' || (info.kind === 'session' && info.username !== me.username)) return { response: json({ success: false, error: 'Payment is per Suite: choose a Suite or the Full Suite.' }, 404) };
            if (info.kind === 'session' && info.status !== 'Accepted') return { response: json({ success: false, error: info.status === 'Confirmed' ? 'This session is already paid for.' : info.status === 'Requested' ? 'We have not accepted this session yet. We will email you when you can pay.' : 'This session is closed. Please request another time.' }, 409) };
            // nothing to pay for: already open, or paused by an admin (paying would not open it)
            const has = info.kind === 'session' ? '' : await holds(db, me.username, body.item);
            if (has === 'open') return { response: json({ success: false, error: 'This Suite is already open for you. There is nothing to pay.' }, 409) };
            if (has === 'paused') return { response: json({ success: false, error: 'Your access to this Suite is paused. Please contact us before paying.' }, 409) };
            const mk = keyOfMethod(body.method), ways = (await settingsOf(db, true)).methods;
            if (!mk || !ways[mk].ready) return { response: json({ success: false, error: 'Choose one of the payment methods shown.' }, 400) };
            const flag = await flagOf(db, me.username);
            if (flag.blocked) return { response: json({ success: false, error: BLOCKED_MSG, code: 'payments-blocked' }, 403) };
            const currency = PAY[mk].currency;
            const price = (await pricesOf(db))[info.kind === 'session' ? 'session' : body.item];
            const list = price && price[currency.toLowerCase()];
            if (!list) return { response: json({ success: false, error: 'This Suite has no ' + (currency === 'PHP' ? 'peso' : 'dollar') + ' price yet. Please contact us.' }, 400) };
            // 🎁 their best offer (functions/_promo.js); a free one is claimed on /api/promo, not paid for
            const offer = await offerFor(db, me.username, body.item, await launchState(db));
            if (offer && offer.pct >= 100) return { response: json({ success: false, error: 'This Suite is free for you: claim it instead of paying.' }, 409) };
            const open = await db.prepare(`SELECT id FROM payments WHERE username = ? AND item = ? AND status = 'Submitted'`).bind(me.username, body.item).first();
            if (open) return { response: json({ success: false, error: 'Your payment for this Suite is already being confirmed.' }, 409) };
            return { info, mk, currency, list, offer, flag };
        };
        const whoIs = async () => {
            const user = env.DB ? await env.DB.prepare(`SELECT first_name, mi, last_name, suffix FROM users WHERE username = ?`).bind(me.username).first().catch(() => null) : null;
            return { username: me.username, fullName: buildFullName(user) || me.fullName };
        };
        const later = (job) => { const t = job().catch(() => {}); if (typeof context.waitUntil === 'function') context.waitUntil(t); else return t; };

        // 🛡 START: a subscriber picks a way to pay → this attempt's own code and exact amount (the same one while it is open)
        if (action === 'START') {
            const ok = await payable();
            if (ok.response) return ok.response;
            await expireIntents(db);
            const base = applyPct(ok.list, ok.offer ? ok.offer.pct : 0), promo = promoTag(ok.offer), method = PAY[ok.mk].method;
            let it = await db.prepare(`SELECT * FROM payment_intents WHERE username = ? AND item = ? AND method = ? AND status = 'Open' AND base = ? AND (promo IS ? OR promo = ?) ORDER BY created_at DESC LIMIT 1`)
                .bind(me.username, body.item, method, base, promo, promo).first();
            if (!it) {
                const made = await db.prepare(`SELECT COUNT(*) AS n FROM payment_intents WHERE username = ? AND created_at > datetime('now', '-1 day')`).bind(me.username).first();
                if (made && made.n >= STARTS_PER_DAY) return json({ success: false, error: 'Too many payment attempts today. Please finish the one you started, or try again tomorrow.' }, 429);
                const amount = base + await pickTag(db, ok.currency, base);
                for (let i = 0; i < 5 && !it; i++) {
                    const code = newCode();
                    const r = await db.prepare(`INSERT OR IGNORE INTO payment_intents (code, username, item, method, currency, base, amount, promo, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now', ?))`)
                        .bind(code, me.username, body.item, method, ok.currency, base, amount, promo, '+' + INTENT_HOURS + ' hours').run();
                    if (r && r.meta && r.meta.changes) it = await db.prepare(`SELECT * FROM payment_intents WHERE code = ?`).bind(code).first();
                }
                if (!it) return json({ success: false, error: 'Please try again.' }, 500);
                await log('PAYMENT_ATTEMPT', { item: body.item, method, currency: ok.currency, amount: it.amount, code: it.code });
            }
            // 📧 "someone is paying": at most one per subscriber and Suite every ATTEMPT_EMAIL_MINUTES, except a flagged account's new
            // attempt, which always tells the Master Account
            const recent = await db.prepare(`SELECT 1 FROM payment_intents WHERE username = ? AND item = ? AND notified_at > datetime('now', ?)`).bind(me.username, body.item, '-' + ATTEMPT_EMAIL_MINUTES + ' minutes').first();
            if (!recent || (ok.flag.rejections && !it.notified_at)) {
                await db.prepare(`UPDATE payment_intents SET notified_at = datetime('now') WHERE code = ?`).bind(it.code).run();
                const row = it, label = ok.info.label, flag = ok.flag, origin = new URL(request.url).origin;
                const w = later(async () => notifyOwnerOfAttempt(env, origin, { ...row, item_label: label }, await whoIs(), flag));
                if (w) await w;
            }
            return json({ success: true, code: it.code, amount: it.amount, currency: it.currency, base: it.base, method, expiresAt: it.expires_at });
        }

        if (action === 'SUBMIT') {
            const ok = await payable();
            if (ok.response) return ok.response;
            const { info, mk } = ok, method = PAY[mk].method;
            await expireIntents(db);
            const code = String(body.code || '').trim().toUpperCase();
            const it = /^TVC-[A-Z0-9]{4}$/.test(code) ? await db.prepare(`SELECT * FROM payment_intents WHERE code = ?`).bind(code).first() : null;
            if (!it || it.username !== me.username || it.item !== body.item || it.method !== method)
                return json({ success: false, error: 'Start again from the payment button: this payment code is not yours or not for this Suite.' }, 400);
            if (it.status !== 'Open') return json({ success: false, error: it.status === 'Expired' ? `This payment code expired (codes last ${INTENT_HOURS} hours). Close this and press the payment button again for a new one.` : 'This payment code was already used.' }, 409);
            // one discount, one payment: of several checkouts opened on the same offer, only the first one sent gets it
            const spent = 'The discount on this payment code was already used on another Suite, so nothing was sent. If you already paid this amount, please contact us. Otherwise close this and press the payment button again for the current price.';
            if (!(await promoStillGood(db, it))) {
                await db.prepare(`UPDATE payment_intents SET status = 'Expired' WHERE code = ? AND status = 'Open'`).bind(it.code).run();
                return json({ success: false, error: spent }, 409);
            }
            const reference = cleanReference(method, body.reference);
            if (!reference) return json({ success: false, error: mk === 'gcash' ? 'Type the 13-digit GCash reference number from your receipt.'
                : mk === 'gotyme' ? 'Type the GoTyme reference number from your receipt (8 to 30 letters and digits).'
                : mk === 'wise' ? 'Type the Wise transfer number from your receipt (e.g. #123456789).' : 'Type the reference or transaction ID from your receipt.' }, 400);
            const sender = cleanSender(method, body.sender);
            if (!sender) return json({ success: false, error: mk === 'gcash' ? 'Type the GCash number you paid from (09XX XXX XXXX).'
                : mk === 'gotyme' ? 'Type the GoTyme mobile or account number you paid from.' : 'Type the name or email of the account you paid from.' }, 400);
            const receipt = await readReceipt(body.receipt);
            if (!receipt) return json({ success: false, error: 'Add a screenshot of your receipt (PNG or JPG, under 1 MB).' }, 400);
            const dup = await db.prepare(`SELECT id FROM payments WHERE reference = ? AND status != 'Rejected'`).bind(reference).first();
            if (dup) return json({ success: false, error: 'That reference number was already used. Check your receipt, or contact us.' }, 409);
            const sameReceipt = await db.prepare(`SELECT r.payment_id, p.username, p.status FROM payment_receipts r JOIN payments p ON p.id = r.payment_id WHERE r.sha = ?`).bind(receipt.sha).all();
            const reused = (sameReceipt.results || []);
            if (reused.some((x) => x.status !== 'Rejected')) return json({ success: false, error: 'That receipt was already sent for another payment. Add the receipt of this payment.' }, 409);
            const sent = await db.prepare(`SELECT COUNT(*) AS n FROM payments WHERE username = ? AND intent_code IS NOT NULL AND submitted_at > datetime('now', '-1 day')`).bind(me.username).first();
            if (sent && sent.n >= SUBMITS_PER_DAY) return json({ success: false, error: 'Too many payments submitted today. Please contact us if you need help.' }, 429);
            const payer = String(body.payerName || '').trim().slice(0, 80);
            // 🔒 the code is claimed first, in one step: of two Submits at once (a double-click), only one gets past this line
            const claim = await db.prepare(`UPDATE payment_intents SET status = 'Used' WHERE code = ? AND status = 'Open'`).bind(it.code).run();
            if (!(claim && claim.meta && claim.meta.changes)) return json({ success: false, error: 'This payment was already sent. Check My payments: it is being confirmed.' }, 409);
            let r;
            try {
                r = await db.prepare(`INSERT INTO payments (username, item, item_label, currency, amount, method, reference, payer_name, status, promo, intent_code, sender_account, receipt_sha) SELECT ?, ?, ?, ?, ?, ?, ?, ?, 'Submitted', ?, ?, ?, ?
                    WHERE ? IS NULL OR NOT EXISTS (SELECT 1 FROM payments WHERE username = ? AND promo = ? AND status IN ('Verified', 'Submitted'))`)
                    .bind(me.username, body.item, info.label, it.currency, it.amount, method, reference, payer, it.promo || null, it.code, sender, receipt.sha, it.promo || null, me.username, it.promo || null).run();
            } catch (e) {
                // (someone else's payment took this reference a moment ago: the code is given back so this one can be corrected)
                await db.prepare(`UPDATE payment_intents SET status = 'Open' WHERE code = ? AND status = 'Used' AND payment_id IS NULL`).bind(it.code).run();
                if (/UNIQUE/i.test(String(e && e.message))) return json({ success: false, error: 'That reference number was already used. Check your receipt, or contact us.' }, 409);
                throw e;
            }
            if (!(r && r.meta && r.meta.changes)) return json({ success: false, error: spent }, 409);   // (two sent in the same moment)
            const id = r && r.meta && r.meta.last_row_id;
            await db.prepare(`INSERT OR REPLACE INTO payment_receipts (payment_id, data, sha) VALUES (?, ?, ?)`).bind(id, receipt.data, receipt.sha).run();
            await db.prepare(`UPDATE payment_intents SET payment_id = ? WHERE code = ?`).bind(id, it.code).run();
            // (the other open attempts for this Suite are spent: one payment at a time)
            await db.prepare(`UPDATE payment_intents SET status = 'Expired' WHERE username = ? AND item = ? AND status = 'Open'`).bind(me.username, body.item).run();
            await log('PAYMENT_SUBMITTED', { item: body.item, method, currency: it.currency, amount: it.amount, reference, code: it.code, promo: it.promo });
            // 📧 tell the Master Account at once (functions/_payment-notify.js); never in the way of the submission
            const flag = ok.flag, origin = new URL(request.url).origin, reusedBy = reused.map((x) => x.username);
            const w = later(async () => {
                const row = await db.prepare(`SELECT * FROM payments WHERE id = ?`).bind(id).first();
                if (row) await notifyOwnerOfPayment(env, origin, row, await whoIs(), { flag, reusedBy });
            });
            if (w) await w;
            return json({ success: true, id, status: 'Submitted', checking: true });
        }

        if (!isMaster(me)) return json({ success: false, error: 'Only the Master Account manages payments.' }, 403);

        if (action === 'CLEAR_FLAG') {
            const username = String(body.username || '').trim();
            await db.prepare(`UPDATE payment_flags SET rejections = 0, blocked = 0, cleared_by = ?, updated_at = datetime('now') WHERE username = ?`).bind(me.username, username).run();
            await log('PAYMENT_FLAG_CLEARED', { username });
            return json({ success: true });
        }

        // 🧹 stale attempts: opened, never paid (Expired), removed from the monitor; nothing that was paid is touched
        if (action === 'CLEAR_STALE') {
            await expireIntents(db);
            const r = await db.prepare(`DELETE FROM payment_intents WHERE status = 'Expired'`).run();
            await log('PAYMENT_ATTEMPTS_CLEARED', { removed: (r && r.meta && r.meta.changes) || 0 });
            return json({ success: true, removed: (r && r.meta && r.meta.changes) || 0 });
        }


        if (action === 'VERIFY' || action === 'REJECT' || action === 'REFUND') {
            const p = await db.prepare(`SELECT * FROM payments WHERE id = ?`).bind(Number(body.id) || 0).first();
            if (!p) return json({ success: false, error: 'No such payment.' }, 404);
            const out = await decidePayment(env, p, action, { by: me.username, actor: me.username, batch: me.batchId, note: body.note });
            if (!out.ok) return json({ success: false, error: out.error }, 409);
            return json({ success: true, status: out.status, ...(out.warning ? { warning: out.warning } : {}) });
        }

        if (action === 'RECORD') {
            const username = String(body.username || '').trim();
            const user = await env.DB.prepare(`SELECT username FROM users WHERE username = ?`).bind(username).first();
            if (!user) return json({ success: false, error: 'Unknown subscriber.' }, 404);
            const info = await itemInfo(db, body.item);
            if (!info || info.kind === 'fee' || (info.kind === 'session' && info.username !== username)) return json({ success: false, error: 'Unknown item.' }, 404);
            const currency = String(body.currency || '').toUpperCase();
            if (!CURRENCIES.includes(currency)) return json({ success: false, error: 'Choose pesos or dollars.' }, 400);
            const amount = toMinor(body.amount);
            if (!amount) return json({ success: false, error: 'Type the amount paid.' }, 400);
            const method = METHODS.includes(body.method) ? body.method : 'Other';
            // (cleaned as checkout cleans it, so the same reference typed either way is caught as a duplicate)
            const typed = String(body.reference || '').trim().slice(0, 60);
            const reference = typed ? (cleanReference(method, typed) || typed.replace(/\s+/g, '').toUpperCase()) : null;
            if (reference && await db.prepare(`SELECT id FROM payments WHERE reference = ? AND status != 'Rejected'`).bind(reference).first())
                return json({ success: false, error: 'That reference number was already used.' }, 409);
            // (pressed twice: the same payment, with no reference to tell the two apart, is taken once)
            if (!reference && await db.prepare(`SELECT 1 FROM payments WHERE username = ? AND item = ? AND currency = ? AND amount = ? AND status = 'Verified' AND reference IS NULL AND decided_at > datetime('now', '-10 minutes')`).bind(username, body.item, currency, amount).first())
                return json({ success: false, error: 'This payment was recorded a moment ago. If it really is a second one, type its reference number.' }, 409);
            let ins;
            try {
                ins = await db.prepare(`INSERT INTO payments (username, item, item_label, currency, amount, method, reference, status, note, decided_at, decided_by) VALUES (?, ?, ?, ?, ?, ?, ?, 'Verified', ?, datetime('now'), ?)`)
                    .bind(username, body.item, info.label, currency, amount, method, reference, String(body.note || '').trim().slice(0, 300) || null, me.username).run();
            } catch (e) { if (/UNIQUE/i.test(String(e && e.message))) return json({ success: false, error: 'That reference number was already used.' }, 409); throw e; }
            await setAccess(db, info, username, 'Approved', me.username);
            if (info.kind !== 'session') await onPaid(db, { id: ins && ins.meta && ins.meta.last_row_id, username, item: body.item, amount, promo: null });   // a referred client paying offline counts too
            await log('PAYMENT_RECORDED', { username, item: body.item, currency, amount, method });
            return json({ success: true });
        }

        if (action === 'SET_PRICE') {
            if (!(await itemInfo(db, body.item))) return json({ success: false, error: 'Unknown item.' }, 404);
            const php = toMinor(body.php), usd = toMinor(body.usd);
            const old = (await db.prepare(`SELECT php, php_was, usd_was FROM prices WHERE item = ?`).bind(body.item).first()) || {};
            const phpWas = body.phpWas === undefined ? (old.php_was || '') : toMinor(body.phpWas), usdWas = body.usdWas === undefined ? (old.usd_was || '') : toMinor(body.usdWas);
            if (php === null || usd === null || phpWas === null || usdWas === null) return json({ success: false, error: 'A price is a number, like 1500 or 29.99.' }, 400);
            if (php === '' && usd === '') await db.prepare(`DELETE FROM prices WHERE item = ?`).bind(body.item).run();
            else await db.prepare(`INSERT INTO prices (item, php, usd, php_was, usd_was, updated_by, updated_at) VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
                ON CONFLICT(item) DO UPDATE SET php = excluded.php, usd = excluded.usd, php_was = excluded.php_was, usd_was = excluded.usd_was, updated_by = excluded.updated_by, updated_at = excluded.updated_at`)
                .bind(body.item, php || null, usd || null, phpWas || null, usdWas || null, me.username).run();
            // 🌐 a new peso price: the online payment pages opened at the old one are closed, so nobody pays yesterday's price
            let closed = 0;
            if ((old.php || null) !== (php || null)) {
                try { closed = await closeCheckouts(env, db, (await db.prepare(`SELECT id FROM paymongo_checkouts WHERE item = ? AND status = 'Open'`).bind(body.item).all()).results); } catch (e) { /* no online payments yet */ }
            }
            await log('PRICE_SET', { item: body.item, php, usd, phpWas, usdWas, closedCheckouts: closed });
            const p = (await pricesOf(db, { regular: true }))[body.item] || { php: null, usd: null, phpWas: null, usdWas: null };
            return json({ success: true, ...p });
        }

        // 🏷 end a running sale now: the regular price is back, and the online payment pages opened at the sale price are closed
        if (action === 'STOP_SALE') {
            await db.prepare(`DELETE FROM payment_settings WHERE key = ?`).bind('sale:' + String(body.item || '')).run();
            try { await closeCheckouts(env, db, (await db.prepare(`SELECT id FROM paymongo_checkouts WHERE item = ? AND status = 'Open'`).bind(body.item).all()).results); } catch (e) { /* no online payments yet */ }
            await log('SALE_STOPPED', { item: body.item });
            return json({ success: true });
        }

        if (action === 'SET_SETTINGS') {
            const rows = [];
            for (const [k, def] of Object.entries(PAY)) {
                const v = body[k];
                if (!v || typeof v !== 'object') continue;
                for (const f of def.fields) {
                    if (v[f] === undefined) continue;
                    let val = String(v[f] == null ? '' : v[f]).trim();
                    if (f === 'name' || f === 'bank') val = val.slice(0, 80);
                    if (f === 'number') {
                        val = val.replace(/[\s-]/g, '');
                        if (val && k === 'gcash' && !/^(\+?63|0)9\d{9}$/.test(val)) return json({ success: false, error: 'A GCash number looks like 09XX XXX XXXX.' }, 400);
                        if (val && k === 'gotyme' && !/^\d{10,16}$/.test(val)) return json({ success: false, error: 'A GoTyme account number is 10 to 16 digits.' }, 400);
                        if (val && k === 'bank' && !/^\d{6,20}$/.test(val)) return json({ success: false, error: 'A bank account number is 6 to 20 digits.' }, 400);
                                                if (val && k === 'wise' && !/^\d{4,20}$/.test(val)) return json({ success: false, error: 'A Wise account number is 4 to 20 digits.' }, 400);
                    }
                    if (f === 'email' && val && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(val)) return json({ success: false, error: 'That email address does not look right.' }, 400);
                                        if (f === 'routing') { val = val.replace(/[\s-]/g, ''); if (val && !/^\d{9}$/.test(val)) return json({ success: false, error: 'A routing number is 9 digits.' }, 400); }
                    if (f === 'swift') { val = val.replace(/\s+/g, '').toUpperCase(); if (val && !/^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(val)) return json({ success: false, error: 'A SWIFT / BIC code is 8 or 11 letters and digits.' }, 400); }
                    if (f === 'link') { val = cleanPaymentUrl(val); if (val === null) return json({ success: false, error: 'A payment link must be a full https:// address.' }, 400); }
                    if (f === 'qr' && val && (!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(val) || val.length > QR_MAX)) return json({ success: false, error: 'A QR must be a PNG, JPG or WebP image under 300 KB.' }, 400);
                    rows.push([k + '_' + f, val]);
                }
            }
            if (body.payeeName !== undefined) rows.push(['payee_name', String(body.payeeName || '').trim().replace(/\s+/g, ' ').slice(0, 80)]);
            if (body.paymentsNote !== undefined) rows.push(['payments_note', String(body.paymentsNote || '').trim().slice(0, 300)]);
            for (const [key, val] of rows) await db.prepare(`INSERT INTO payment_settings (key, value, updated_by, updated_at) VALUES (?, ?, ?, datetime('now'))
                ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_by = excluded.updated_by, updated_at = excluded.updated_at`).bind(key, val, me.username).run();
            await log('PAYMENT_SETTINGS_SET', { changed: rows.map(([k]) => k) });
            return json({ success: true, settings: await settingsOf(db, true) });
        }

        return json({ success: false, error: 'Unknown action.' }, 400);
    } catch (e) { return json({ success: false, error: e.message }, 500); }
}
