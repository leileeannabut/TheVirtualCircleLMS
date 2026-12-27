// 🪪 Finding a trainee's account from the full name another app knows them by (not a routed endpoint). The apps keep one joined
// name, and nobody can tell from "Mary Ann Dela Cruz" where the first name ends, so the whole name is compared, never its parts.
import { sameSecret } from './_utils.js';

// 🔑 Which site is asking: the shared AI_GATEWAY_SECRET, or, for a site without it, a key made from the sign-in secret that every
// site of ours already has (PORTAL_SSO_SECRET). The secret itself is never sent. (apps/casevine/functions/_still.js makes the same)
export async function siteKey(env) {
    const s = String((env && env.PORTAL_SSO_SECRET) || '').trim(); if (!s) return '';
    const enc = new TextEncoder(), k = await crypto.subtle.importKey('raw', enc.encode('site-key:' + s), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    return Array.from(new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode('results-and-status'))), (b) => b.toString(16).padStart(2, '0')).join('');
}
export async function fromOurSite(env, request) {
    const got = String(request.headers.get('X-Gateway-Key') || '').trim();
    for (const want of [String(env.AI_GATEWAY_SECRET || '').trim(), await siteKey(env)]) if (want && sameSecret(got, want)) return true;
    return false;
}
export const plainName = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[.,]/g, ' ').replace(/\s+/g, ' ').trim();
export function namesOf(u) {
    const f = plainName(u.first_name), m = plainName(u.mi), l = plainName(u.last_name), x = plainName(u.suffix), out = [];
    for (const mid of m ? ['', m] : ['']) for (const end of x ? ['', x] : ['']) out.push([f, mid, l, end].filter(Boolean).join(' '));
    return out;
}
// the trainees whose full name this is, in that batch when one is given, newest account first
export async function accountsNamed(db, name, batch = '') {
    const want = plainName(name); if (!want) return [];
    const { results } = await db.prepare(`SELECT * FROM users WHERE user_type IS NULL OR user_type <> 'Admin'`).all();
    return (results || []).filter((u) => (!batch || String(u.batch_id || '').trim().toLowerCase() === String(batch).trim().toLowerCase()) && namesOf(u).includes(want)).sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));
}
// 📊 Practice results filed under "cms:<name>" because the account was not found (before the whole name was compared): put on
// the trainee's account, once. A name two accounts share is left alone. Run by the scheduled tick (_growth-tick.js).
export async function relinkResults(env) {
    let rows = []; try { rows = (await env.TRAINING_DB.prepare(`SELECT DISTINCT username, full_name, json_extract(details, '$.batch') AS batch FROM simulator_results WHERE username LIKE 'cms:%' LIMIT 200`).all()).results || []; } catch (e) { return 0; }
    let n = 0;
    for (const r of rows) {
        const found = await accountsNamed(env.DB, r.full_name, r.batch || '');
        if (found.length !== 1) continue;
        const x = await env.TRAINING_DB.prepare(`UPDATE simulator_results SET username = ? WHERE username = ? AND full_name = ? AND COALESCE(json_extract(details, '$.batch'), '') = ?`).bind(found[0].username, r.username, r.full_name, r.batch || '').run();
        n += (x && x.meta && x.meta.changes) || 0;
    }
    return n;
}
