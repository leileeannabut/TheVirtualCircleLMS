// 🏷 A sale on one item (a Suite, or the Full Suite) that ends by itself: payment_settings 'sale:<item>' = {"pct":50,"until":"<ISO time>"}.
// The prices table keeps the regular price; while the sale runs, every reader (checkout, PayMongo, the public offers, the Help Chat)
// gets the sale price with the regular one as the original, struck through. After `until` the regular price is back, with nothing to do.
// The first one is set by topics_seed.sql; the Master Account can end it early in Financials → Suite prices (payments.js STOP_SALE).
export async function salesOf(db, now = Date.now()) {
    const out = {};
    let rows = [];
    try { rows = (await db.prepare(`SELECT key, value FROM payment_settings WHERE key LIKE 'sale:%'`).all()).results || []; } catch (e) { return out; /* no settings yet */ }
    for (const r of rows) {
        try {
            const s = JSON.parse(r.value), ends = Date.parse(s.until);
            if (s.pct > 0 && s.pct < 100 && now < ends) out[r.key.slice(5)] = { pct: s.pct, until: s.until, label: `${s.pct}% off until ${lastDay(ends)}` };
        } catch (e) { /* not a sale */ }
    }
    return out;
}
// the last whole day of the sale, in Manila (a sale until March 1, 00:00 reads "February 28")
const lastDay = (ends) => new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', timeZone: 'Asia/Manila' }).format(new Date(ends - 1000));

// (pesos and dollars are rounded down to a whole one, so 50% off ₱5,999 is ₱2,999)
const cut = (minor, pct) => minor ? Math.floor(minor * (100 - pct) / 10000) * 100 || minor : minor;
export function withSales(prices, sales) {
    const out = { ...prices };
    for (const [item, s] of Object.entries(sales || {})) {
        const p = out[item]; if (!p) continue;
        out[item] = { ...p, php: cut(p.php, s.pct), usd: cut(p.usd, s.pct), phpWas: p.php || null, usdWas: p.usd || null, sale: s };
    }
    return out;
}
