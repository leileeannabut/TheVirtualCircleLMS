// 🎁 The launch promo and the referral ecosystem (shared by functions/api/payments.js, paymongo.js and promo.js).
//
//   🚀 Launch: when the Master Account switches it on (Finance → Promo), the first PROMO_SLOTS trainees (default 50) to claim it
//      within PROMO_DAYS (default 5) get the Suite the Master Account picked free. It ends after the days or the slots, whichever is first.
//   🤝 Referrals: a trainee's referral link (/?ref=CODE) unlocks only once they have a confirmed payment (a paid Suite the Master
//      Account verified, or paid online; a free launch or reward Suite doesn't count). Until then they have no link and earn nothing. Someone who joins through it gets 50% off their first Suite
//      (a single Suite or the Full Suite). When they pay, it counts for the one who referred them:
//        2 paying referrals → 50% off their next Suite;  5 → their next Suite free;  then every 5 more → another free Suite.
//      Rewards are for a single Suite (not the Full Suite). One offer per purchase: the best one applies (free > 50%).
//
// Tables (TRAINING_DB, made on first use): promo_claims, referral_codes, referrals, referral_rewards; payments.promo (which offer a
// payment used: 'friend' | 'reward:<id>' | 'launch'); paymongo_checkouts.promo. Settings in payment_settings: promo_start (ISO time,
// '' = off), promo_slots, promo_days.
import { salesOf } from './_sales.js';
// 🚀 the Suite the launch gives away: picked when it is started (payment_settings promo_item), always one that is sold.
// A Suite that is already open to everyone is never offered: "50 free slots" of something free would not be true.
// (the same Suites as FREE_TRACKS in _paywall.js; promo.mjs checks they agree)
export const FREE_ITEMS = ['topic:VA FOUNDATIONS', 'topic:FREE UPSKILL PROGRAMS'];
export const launchable = (item) => /^topic:./.test(String(item || '')) && !FREE_ITEMS.includes(String(item));
export const FRIEND_PCT = 50;
export const HALF_AT = 2, FREE_AT = 5;
const DEF_SLOTS = 50, DEF_DAYS = 5;

let ok = false;
export async function ensurePromoTables(db) {
    if (ok) return;
    const made = [
        `CREATE TABLE IF NOT EXISTS promo_claims (username TEXT PRIMARY KEY, item TEXT NOT NULL, claimed_at TEXT DEFAULT (datetime('now')))`,
        `CREATE TABLE IF NOT EXISTS referral_codes (username TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, created_at TEXT DEFAULT (datetime('now')))`,
        `CREATE TABLE IF NOT EXISTS referrals (referred TEXT PRIMARY KEY, referrer TEXT NOT NULL, joined_at TEXT DEFAULT (datetime('now')), paid_at TEXT, payment_id INTEGER)`,
        `CREATE INDEX IF NOT EXISTS referrals_by ON referrals (referrer)`,
        `CREATE TABLE IF NOT EXISTS referral_rewards (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT NOT NULL, kind TEXT NOT NULL, reason TEXT NOT NULL,
            earned_at TEXT DEFAULT (datetime('now')), used_at TEXT, used_payment_id INTEGER, used_item TEXT, UNIQUE (username, reason))`
    ];
    if (typeof db.batch === 'function') await db.batch(made.map((q) => db.prepare(q)));   // (one trip, not one each)
    else for (const q of made) await db.prepare(q).run();
    for (const [t, c] of [['payments', 'promo'], ['paymongo_checkouts', 'promo']]) {
        try { await db.prepare(`ALTER TABLE ${t} ADD COLUMN ${c} TEXT`).run(); } catch (e) { /* already there, or the table isn't made yet */ }
    }
    ok = true;
}


// 🚀 the launch window: on, when it ends, how many slots are left
export async function launchState(db) {
    // (the five settings in one question)
    const kept = Object.fromEntries(((await db.prepare(`SELECT key, value FROM payment_settings WHERE key IN ('promo_start', 'promo_slots', 'promo_days', 'promo_ends', 'promo_item')`).all()).results || []).map((r) => [r.key, r.value || '']));
    const start = kept.promo_start || '';
    const slots = Math.max(0, parseInt((kept.promo_slots || ''), 10) || DEF_SLOTS);
    const days = Math.max(1, parseInt((kept.promo_days || ''), 10) || DEF_DAYS);
    // (a launch window from the Growth page ends at its own minute: promo_ends)
    const t = Date.parse(start), exact = Date.parse((kept.promo_ends || ''));
    const endsAt = Number.isFinite(t) ? new Date(exact > t ? exact : t + days * 86400000).toISOString() : null;
    const picked = (kept.promo_item || ''), item = launchable(picked) ? picked : null;
    const [named, c] = await Promise.all([item ? db.prepare(`SELECT name FROM topics WHERE key = ?`).bind(item.slice(6)).first().catch(() => null) : null,
        db.prepare(`SELECT COUNT(*) AS n FROM promo_claims WHERE item = ?`).bind(item || '').first()]);
    const claimed = (c && c.n) || 0, left = Math.max(0, slots - claimed);
    const on = !!endsAt && !!named && Date.now() < Date.parse(endsAt) && left > 0;
    return { on, started: !!endsAt, startAt: endsAt ? start : null, endsAt, slots, days, claimed, left, item, name: named ? named.name || item.slice(6) : '' };
}

// 🔒 a paying client: at least one confirmed payment with money in it (free Promo Suites and a facilitated session's fee don't count)
export async function isPaying(db, username) {
    return !!(await db.prepare(`SELECT 1 FROM payments WHERE username = ? AND status = 'Verified' AND amount > 0 AND method <> 'Promo' AND item NOT LIKE 'session:%' LIMIT 1`).bind(username).first());
}

// 🤝 my referral code (made the first time it is asked for): 6 letters and digits, no look-alikes
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export async function codeOf(db, username) {
    const r = await db.prepare(`SELECT code FROM referral_codes WHERE username = ?`).bind(username).first();
    if (r) return r.code;
    for (let i = 0; i < 8; i++) {
        const b = crypto.getRandomValues(new Uint8Array(6)), code = Array.from(b, (x) => ALPHA[x % ALPHA.length]).join('');
        try { await db.prepare(`INSERT INTO referral_codes (username, code) VALUES (?, ?)`).bind(username, code).run(); return code; } catch (e) { /* taken: try another */ }
    }
    throw new Error('Could not make a referral code. Try again.');
}
export const cleanCode = (v) => { const s = String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return /^[A-Z0-9]{6}$/.test(s) ? s : ''; };

// What decides a trainee's offers, read once: whether they took the launch Suite, a reward not used yet (and not already on a payment waiting
// to be confirmed), who referred them, the sales, and whether they have a payment already (a friend's 50% is for their first Suite only).
// (It was read again for every Suite, one question after another: over a hundred of them, and the Hub waited for it.)
async function offerFacts(db, username) {
    const [took, rw, ref] = await Promise.all([db.prepare(`SELECT 1 FROM promo_claims WHERE username = ?`).bind(username).first(),
        db.prepare(`SELECT id, kind FROM referral_rewards r WHERE username = ? AND used_at IS NULL
            AND NOT EXISTS (SELECT 1 FROM payments p WHERE p.username = r.username AND p.status = 'Submitted' AND p.promo = 'reward:' || r.id)
            ORDER BY CASE kind WHEN 'free' THEN 0 ELSE 1 END, id LIMIT 1`).bind(username).first(),
        db.prepare(`SELECT referrer FROM referrals WHERE referred = ? AND paid_at IS NULL`).bind(username).first()]);
    const [sales, paid] = ref ? await Promise.all([salesOf(db),
        db.prepare(`SELECT 1 FROM payments WHERE username = ? AND item NOT LIKE 'session:%' AND (status = 'Verified' AND amount > 0 OR status = 'Submitted' AND promo = 'friend')`).bind(username).first()]) : [{}, null];
    return { took, rw, ref, sales, paid };
}
// The offer on one item (null = none): { kind: 'launch' | 'reward' | 'friend', pct, rewardId?, label }.
function offerOn({ launch, took, rw, ref, sales, paid }, item) {
    if (/^session(:|$)/.test(String(item || ''))) return null;   // (a facilitated session's fee is never discounted)
    if (launch && launch.on && item === launch.item && !took) return { kind: 'launch', pct: 100, label: 'Launch promo: free' };
    if (rw && String(item || '').startsWith('topic:')) return { kind: 'reward', pct: rw.kind === 'free' ? 100 : 50, rewardId: rw.id, label: rw.kind === 'free' ? 'Referral reward: free' : 'Referral reward: 50% off' };
    // (an item already on sale for as much or more keeps its sale price: one offer per purchase, never both)
    const sale = sales[item];
    if (ref && !paid && !(sale && sale.pct >= FRIEND_PCT)) return { kind: 'friend', pct: FRIEND_PCT, label: 'Referral: 50% off your first Suite' };
    return null;
}
export const offerFor = async (db, username, item, launch) => offerOn({ launch, ...await offerFacts(db, username) }, item);
export const promoTag = (o) => !o ? null : o.kind === 'reward' ? 'reward:' + o.rewardId : o.kind;
// an amount after the offer (whole centavos / cents)
export const applyPct = (minor, pct) => minor ? Math.round(minor * (100 - (pct || 0)) / 100) : minor;

// (`prices` may still be on its way: the three are read at the same time)
// The prices one trainee sees and pays: each item's price after their best offer; the list price shows struck through.
export async function personalPrices(db, username, prices) {
    const [list, launch, mine] = await Promise.all([prices, launchState(db), offerFacts(db, username)]), facts = { launch, ...mine }, out = {};
    for (const [item, p] of Object.entries(list || {})) {
        const o = offerOn(facts, item);
        if (!o) { out[item] = p; continue; }
        out[item] = { ...p, php: applyPct(p.php, o.pct), usd: applyPct(p.usd, o.pct), phpWas: p.phpWas || p.php, usdWas: p.usdWas || p.usd,
            promo: { kind: o.kind, pct: o.pct, label: o.label }, free: o.pct >= 100 };
    }
    // the launch Suite is free during the launch even with no price set
    if (launch.on && !out[launch.item]) { const o = offerOn(facts, launch.item); if (o) out[launch.item] = { php: 0, usd: 0, promo: { kind: o.kind, pct: 100, label: o.label }, free: true }; }
    return out;
}

// A payment was verified (by the Master Account, or paid online): use its reward, count the referral, award the referrer.
export async function onPaid(db, payment) {
    await ensurePromoTables(db);
    const tag = String(payment.promo || '');
    if (tag.startsWith('reward:')) await db.prepare(`UPDATE referral_rewards SET used_at = datetime('now'), used_payment_id = ?, used_item = ? WHERE id = ? AND used_at IS NULL`)
        .bind(payment.id || null, payment.item, Number(tag.slice(7)) || 0).run();
    if (!(payment.amount > 0)) return;   // only paying clients count
    await award(db, payment.username);   // their own link is unlocked now: anything their paying referrals earned comes due
    const ref = await db.prepare(`SELECT referrer FROM referrals WHERE referred = ? AND paid_at IS NULL`).bind(payment.username).first();
    if (!ref) return;
    await db.prepare(`UPDATE referrals SET paid_at = datetime('now'), payment_id = ? WHERE referred = ? AND paid_at IS NULL`).bind(payment.id || null, payment.username).run();
    await award(db, ref.referrer);
}
// the rewards a referrer has earned for their paying referrals (each milestone once; only while the referrer is a paying client)
export async function award(db, referrer) {
    if (!(await isPaying(db, referrer))) return 0;
    const c = await db.prepare(`SELECT COUNT(*) AS n FROM referrals WHERE referrer = ? AND paid_at IS NOT NULL`).bind(referrer).first(), n = (c && c.n) || 0;
    const due = [];
    if (n >= HALF_AT) due.push(['half', 'paid:' + HALF_AT]);
    for (let m = FREE_AT; m <= n; m += FREE_AT) due.push(['free', 'paid:' + m]);
    for (const [kind, reason] of due) await db.prepare(`INSERT OR IGNORE INTO referral_rewards (username, kind, reason) VALUES (?, ?, ?)`).bind(referrer, kind, reason).run();
    return n;
}
// A verified payment refunded: it no longer counts as a paying referral (rewards already earned stay), and a reward it used comes back.
export async function onRefund(db, payment) {
    await ensurePromoTables(db);
    await db.prepare(`UPDATE referrals SET paid_at = NULL, payment_id = NULL WHERE payment_id = ?`).bind(payment.id).run();
    const tag = String(payment.promo || '');
    if (tag.startsWith('reward:')) await db.prepare(`UPDATE referral_rewards SET used_at = NULL, used_payment_id = NULL, used_item = NULL WHERE id = ? AND used_payment_id = ?`).bind(Number(tag.slice(7)) || 0, payment.id).run();
}

// next milestone for a referrer: how many more paying referrals until the next reward
export function nextMilestone(n) {
    if (n < HALF_AT) return { at: HALF_AT, reward: '50% off your next Suite', more: HALF_AT - n };
    const at = Math.ceil((n + 1) / FREE_AT) * FREE_AT;
    return { at, reward: 'your next Suite free', more: at - n };
}

// 🗓 The Growth suite's promo windows (functions/_growth-jobs.js) switch the launch promo on and off on a schedule, the same
// settings Finance → Promo's Start / Stop write (functions/api/promo.js). on: the window counts from now, for `days`.
export async function setLaunch(db, on, { slots, days, item, endsAt } = {}, by = 'Growth') {
    await db.prepare(`CREATE TABLE IF NOT EXISTS payment_settings (key TEXT PRIMARY KEY, value TEXT, updated_by TEXT, updated_at TEXT)`).run();
    const rows = [['promo_start', on ? new Date().toISOString() : '']];
    if (on) { rows.push(['promo_ends', endsAt || '']); if (item) rows.push(['promo_item', item]); }
    if (on && slots >= 1 && slots <= 10000) rows.push(['promo_slots', String(Math.floor(slots))]);
    if (on && days >= 1 && days <= 365) rows.push(['promo_days', String(Math.floor(days))]);
    for (const [key, val] of rows) await db.prepare(`INSERT INTO payment_settings (key, value, updated_by, updated_at) VALUES (?, ?, ?, datetime('now'))
        ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_by = excluded.updated_by, updated_at = excluded.updated_at`).bind(key, val, by).run();
}
