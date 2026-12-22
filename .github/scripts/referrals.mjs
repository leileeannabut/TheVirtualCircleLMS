// 🤝 "Got a referral?" (functions/api/referrals.js) next to the friend-referral promo (functions/_promo.js).
// Both live in TRAINING_DB. The promo already owns a table called `referrals` (referred, referrer, ...); the CV referrals
// once used the same name, so on a database where the promo came first the admin page failed with
// "no such column: id". Checks: with the promo's table in place, a referral can be sent, listed, updated, its CV
// downloaded and deleted, and the promo's own rows are left untouched.
// Run: node --no-warnings .github/scripts/referrals.mjs   (from the repository root)
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'referrals-'));
const put = (name, text) => { const p = path.join(tmp, name); fs.writeFileSync(p, text); return pathToFileURL(p).href; };
const utilsUrl = put('_utils.mjs', fs.readFileSync('functions/_utils.js', 'utf8'));
const salesUrl = put('_sales.mjs', fs.readFileSync('functions/_sales.js', 'utf8'));
const promoUrl = put('_promo.mjs', fs.readFileSync('functions/_promo.js', 'utf8').replace("'./_sales.js'", `'${salesUrl}'`));
const refUrl = put('referrals.mjs', fs.readFileSync('functions/api/referrals.js', 'utf8').replace("'../_utils.js'", `'${utilsUrl}'`));
const api = await import(refUrl), u = await import(utilsUrl), promo = await import(promoUrl);

const sql = new DatabaseSync(':memory:');
sql.exec(`CREATE TABLE users (id TEXT, username TEXT, status TEXT, user_type TEXT);
CREATE TABLE heartbeats (username TEXT PRIMARY KEY, full_name TEXT, batch_id TEXT, user_type TEXT, current_case TEXT, last_seen TEXT);
CREATE TABLE site_state (id INTEGER PRIMARY KEY, locked INTEGER, locked_by_batch TEXT, paused INTEGER);
CREATE TABLE activity_log (actor_username TEXT, actor_batch TEXT, action TEXT, details TEXT);
INSERT INTO users VALUES ('1','boss','Approved','Admin');
INSERT INTO heartbeats VALUES ('boss','Boss','B1','Admin',NULL,datetime('now'));`);
const stmt = (q) => { let a = []; const o = { bind: (...x) => { a = x.map((v) => (v instanceof Uint8Array ? Buffer.from(v) : v)); return o; }, run: async () => { const r = sql.prepare(q).run(...a); return { meta: { changes: r.changes, last_row_id: Number(r.lastInsertRowid) } }; }, first: async () => sql.prepare(q).get(...a) || null, all: async () => ({ results: sql.prepare(q).all(...a) }) }; return o; };
const db = { prepare: stmt, batch: async (list) => { const out = []; for (const s of list) out.push(await s.run()); return out; } };
const env = { DB: db, TRAINING_DB: db, SESSION_SECRET: 'test-secret' };

let failed = 0;
const check = (ok, what) => { console.log((ok ? 'PASS ' : 'FAIL ') + what); if (!ok) failed++; };

// The promo's tables first, as on the live site, with one friend referral in them.
await promo.ensurePromoTables(db);
sql.exec(`INSERT INTO referrals (referred, referrer) VALUES ('newbie', 'ann')`);

const ORIGIN = 'https://portal.example';
const admin = async () => 'tvc_session=' + await u.createSessionToken({ username: 'boss', fullName: 'Boss', userType: 'Admin', batchId: 'B1' }, env.SESSION_SECRET);
const req = async (method, query = '', body, extra = {}) => {
    const headers = { Origin: ORIGIN, Cookie: await admin(), ...extra };
    if (body && !(body instanceof FormData)) headers['Content-Type'] = 'application/json';
    const request = new Request(ORIGIN + '/api/referrals' + query, { method, headers, body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined });
    const fn = { GET: api.onRequestGet, POST: api.onRequestPost, PATCH: api.onRequestPatch, DELETE: api.onRequestDelete }[method];
    return fn({ request, env });
};

let r = await req('GET');
let b = await r.json();
check(r.status === 200 && b.success && Array.isArray(b.referrals) && b.referrals.length === 0, 'the admin list loads with the promo table already in place (was "no such column: id")');

const form = new FormData();
for (const [k, v] of Object.entries({ name: 'Rita Cruz', email: 'rita@example.com', phone: '09171234567', referrer_name: 'Ann', role: 'VA', consent: 'yes' })) form.set(k, v);
form.set('cv', new File([new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31])], 'rita.pdf', { type: 'application/pdf' }));
r = await api.onRequestPost({ request: new Request(ORIGIN + '/api/referrals', { method: 'POST', headers: { Origin: ORIGIN, 'CF-Connecting-IP': '203.0.113.9' }, body: form }), env });
b = await r.json();
check(r.status === 200 && b.success, 'a referral with a CV can be sent from the home page' + (b.success ? '' : ' (' + b.error + ')'));

r = await req('GET'); b = await r.json();
const row = (b.referrals || [])[0];
check(row && row.name === 'Rita Cruz' && row.status === 'New', 'it appears in the admin list');

if (row) {
    r = await req('GET', '?cv=' + row.id);
    check(r.status === 200 && (await r.arrayBuffer()).byteLength === 6, 'its CV downloads');
    r = await req('PATCH', '', { id: row.id, status: 'Contacted', note: 'called' }); b = await r.json();
    check(b.success && sql.prepare('SELECT status FROM candidate_referrals WHERE id = ?').get(row.id).status === 'Contacted', 'its status can be updated');
    r = await req('DELETE', '?id=' + row.id); b = await r.json();
    check(b.success && !sql.prepare('SELECT 1 FROM candidate_referrals WHERE id = ?').get(row.id) && !sql.prepare('SELECT 1 FROM candidate_referral_files WHERE referral_id = ?').get(row.id), 'it can be deleted with its CV');
}

const friend = sql.prepare(`SELECT referrer FROM referrals WHERE referred = 'newbie'`).get();
check(friend && friend.referrer === 'ann', "the promo's friend referral is untouched");

if (failed) { console.log(`\n${failed} referral check(s) failed.`); process.exit(1); }
console.log('\nAll referral checks passed.');
