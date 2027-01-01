// 🏷 A sale that ends by itself (functions/_sales.js), as topics_seed.sql sets the Full Suite's: 50% off ₱5,999 through February 28, 2027.
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { salesOf, withSales } from '../../functions/_sales.js';
import { offerFor } from '../../functions/_promo.js';
import { offers } from '../../functions/api/funnel.js';
import { pricesOf } from '../../functions/api/payments.js';
const root = new URL('../../', import.meta.url), sql = new DatabaseSync(':memory:');
const db = { prepare(q) { const s = sql.prepare(q); let a = []; const o = { bind: (...x) => { a = x; return o; }, first: async () => s.get(...a) || null, all: async () => ({ results: s.all(...a) }), run: async () => s.run(...a) }; return o; } };
let bad = 0; const check = (ok, m) => { console.log((ok ? 'PASS ' : 'FAIL ') + m); if (!ok) bad++; };
const seed = () => sql.exec(readFileSync(new URL('topics_seed.sql', root), 'utf8').replace(/INSERT INTO/g, 'INSERT OR IGNORE INTO'));
sql.exec(readFileSync(new URL('schema.sql', root), 'utf8')); seed();
const list = await pricesOf(db, { regular: true });
const at = async (t) => withSales(list, await salesOf(db, Date.parse(t))).suite;
let p = await at('2027-02-28T23:59:00+08:00');
check(p.php === 299900 && p.phpWas === 599900 && p.sale.label === '50% off until February 28', 'the last evening: ₱2,999, was ₱5,999, "50% off until February 28"');
p = await at('2027-03-01T00:00:00+08:00');
check(p.php === 599900 && !p.phpWas && !p.sale, 'from March 1 (Manila) it is ₱5,999 again, by itself');
check(list['topic:CM TRAINING'].php === 29900 && list.suite.php === 599900, 'Financials keeps the regular prices');
// (a sale that is always running, so the rest does not depend on today's date)
sql.prepare(`UPDATE payment_settings SET value = ? WHERE key = 'sale:suite'`).run(JSON.stringify({ pct: 50, until: new Date(Date.now() + 86400000).toISOString() }));
check((await pricesOf(db)).suite.php === 299900 && (await pricesOf(db))['topic:CM TRAINING'].php === 29900, 'checkout charges the sale price for the Full Suite only');
const o = await offers(db); check(o.full.php === 299900 && o.full.phpWas === 599900 && !!o.full.sale, 'the public offers show it');
sql.exec(`CREATE TABLE promo_claims (username TEXT, item TEXT); CREATE TABLE referrals (referred TEXT PRIMARY KEY, referrer TEXT, joined_at TEXT, paid_at TEXT, payment_id INTEGER); CREATE TABLE IF NOT EXISTS referral_rewards (id INTEGER, username TEXT, kind TEXT, used_at TEXT); INSERT INTO referrals (referred, referrer) VALUES ('ann','bob');`);
try { sql.exec('ALTER TABLE payments ADD COLUMN promo TEXT'); } catch (e) { /* has it */ }
check((await offerFor(db, 'ann', 'suite', null)) === null, "a friend's 50% never stacks on the sale");
check((await offerFor(db, 'ann', 'topic:CM TRAINING', null))?.pct === 50, '… and still applies to a single Suite');
sql.exec(`DELETE FROM payment_settings WHERE key = 'sale:suite'`); seed();
check((await pricesOf(db)).suite.php === 599900, 'a sale ended early stays ended after the next deploy');
if (bad) process.exit(1); console.log('All sale checks passed.');
