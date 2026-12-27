// 🚪 May this trainee still come in? The Portal is asked again at most every 5 minutes for each trainee (its /api/account-status,
// with siteKey below), so revoking or suspending someone there signs them out here too. Only a clear "no" does:
// with no secret, or no answer, they stay in.
import { portalBase } from './_site.js';
// 🔑 The key this site shows the Portal: AI_GATEWAY_SECRET when it is set, or one made from the sign-in secret both already have
// (the Portal's functions/_people.js siteKey makes the same). '' when there is neither.
export async function siteKey(env) {
    const own = String((env && env.AI_GATEWAY_SECRET) || '').trim(); if (own) return own;
    const s = String((env && env.PORTAL_SSO_SECRET) || '').trim(); if (!s) return '';
    const enc = new TextEncoder(), k = await crypto.subtle.importKey('raw', enc.encode('site-key:' + s), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    return Array.from(new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode('results-and-status'))), (b) => b.toString(16).padStart(2, '0')).join('');
}
const seen = new Map(), AGAIN_MS = 5 * 60 * 1000;
export async function stillAllowed(env, name, batch, fresh = false) {
    const key = await siteKey(env), id = name + '|' + (batch || '');
    if (!key || !portalBase(env) || !name) return true;
    const had = seen.get(id); if (!fresh && had && Date.now() - had.at < AGAIN_MS) return had.ok;
    let ok = true;
    try {
        const r = await fetch(portalBase(env) + '/api/account-status', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Gateway-Key': key }, body: JSON.stringify({ name, batch: batch || '' }), signal: AbortSignal.timeout(4000) });
        const j = await r.json().catch(() => null); ok = !(j && j.success && j.ok === false);
    } catch (e) { ok = had ? had.ok : true; }
    if (seen.size > 5000) seen.clear();
    seen.set(id, { ok, at: Date.now() });
    return ok;
}
