// 🔐 A short, personal SESSION_SECRET is strengthened with the site's own random key (functions/_utils.js hardenSessionSecret):
// the key is made once and kept, every request ends up signing with the same strong value, and a cookie can't be checked
// (or forged) with the short secret alone.
import { hardenSessionSecret, createSessionToken, verifySessionToken } from '../../functions/_utils.js';
const rows = new Map();
const DB = { prepare: (sql) => ({ bind: (...a) => ({ run: async () => run(sql, a), first: async () => first(sql) }), run: async () => run(sql, []), first: async () => first(sql) }) };
function run(sql, a) { if (/INSERT OR IGNORE INTO system_keys/.test(sql) && !rows.has('session_key')) rows.set('session_key', a[0]); return {}; }
function first(sql) { return /FROM system_keys/.test(sql) && rows.has('session_key') ? { value: rows.get('session_key') } : null; }
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };

const short = 'Lei2026!';
const a = { DB, SESSION_SECRET: short }, b = { DB, SESSION_SECRET: short };
await hardenSessionSecret(a); await hardenSessionSecret(b);
ok(a.SESSION_SECRET !== short && a.SESSION_SECRET.startsWith(short + '|'), 'the short secret is extended with the site key');
ok(/^[0-9a-f]{64}$/.test(rows.get('session_key') || ''), 'the site key is 256 random bits, kept in system_keys');
ok(a.SESSION_SECRET === b.SESSION_SECRET, 'every request gets the same strong value');
const before = a.SESSION_SECRET; await hardenSessionSecret(a);
ok(a.SESSION_SECRET === before, 'running it twice on one env changes nothing');
const tok = await createSessionToken({ username: 'MASTERLEI', userType: 'Admin' }, a.SESSION_SECRET);
ok(!!(await verifySessionToken(tok, a.SESSION_SECRET)), 'a session signed with the strong value verifies');
ok(!(await verifySessionToken(tok, short)), "the short secret alone can't verify (or forge) a session");
const none = { DB }; await hardenSessionSecret(none);
ok(none.SESSION_SECRET === undefined, 'no SESSION_SECRET: left unset (login says so)');
if (failed) { console.log(failed + ' failed'); process.exit(1); }
console.log('All session-key checks passed.');
