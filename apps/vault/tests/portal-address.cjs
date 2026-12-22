// VAult finds the portal by itself when PORTAL_URL is blank (src/index.js derivedPortal): tvc-vault.<subdomain>.workers.dev →
// https://thevirtualcirclelms.<subdomain>.workers.dev. Any other host (a custom domain, another name, another site) finds nothing.
// Run: node tests/portal-address.cjs   (from apps/vault)
const fs = require('fs');
const s = fs.readFileSync(require('path').join(__dirname, '../src/index.js'), 'utf8');
const a = s.indexOf('export function derivedPortal'), b = s.indexOf('\n}\n', a) + 3;
const worker = /export const PORTAL_WORKER = '([a-z0-9-]+)'/.exec(s)[1];
const derivedPortal = new Function('PORTAL_WORKER', 'return ' + s.slice(a, b).replace('export ', ''))(worker);
let failed = 0;
const check = (ok, what) => { console.log((ok ? 'PASS ' : 'FAIL ') + what); if (!ok) failed++; };
const t = (u) => derivedPortal({ url: u });
check(worker === 'thevirtualcirclelms' && /^name = "thevirtualcirclelms"$/m.test(fs.readFileSync(require('path').join(__dirname, '../../../wrangler.toml'), 'utf8')), 'the portal Worker name matches the portal\'s wrangler.toml');
check(t('https://tvc-vault.thevirtualcircle.workers.dev/?ticket=abc') === 'https://thevirtualcirclelms.thevirtualcircle.workers.dev', 'tvc-vault on workers.dev finds the portal on the same subdomain');
check(t('https://TVC-VAULT.acme.workers.dev/') === 'https://thevirtualcirclelms.acme.workers.dev', 'any account subdomain, any case');
check(t('https://kb.example.com/') === '' && t('https://evil.example/') === '' && t('https://tvc-vault.a.b.workers.dev/') === '' && t('https://other.acme.workers.dev/') === '' && t('not a url') === '', 'anywhere else: nothing (set PORTAL_URL)');
check(/if \(!portalBase\(env\)\) \{ const p = derivedPortal\(request\)/.test(s), 'used only when PORTAL_URL is blank (PORTAL_URL always wins)');
// 🔗 the portal is called through the PORTAL service binding (a fetch to another Worker's workers.dev address on the same account
// is refused by Cloudflare with error 1042), for both the sign-in ticket and the admin password
const w = fs.readFileSync(require('path').join(__dirname, '../wrangler.jsonc'), 'utf8');
check(/"services":\s*\[\s*\{\s*"binding":\s*"PORTAL",\s*"service":\s*"thevirtualcirclelms"/.test(w), 'wrangler.jsonc binds the portal Worker as PORTAL');
check(!/fetch\(portalBase\(env\)/.test(s) && (s.match(/portalFetch\(env, '\/api\/(verify-ticket|login)'/g) || []).length === 2, 'the ticket check and the admin password check both go through portalFetch, none straight to the address');
{
    const a2 = s.indexOf('export function portalFetch'), b2 = s.indexOf('\n}\n', a2) + 3;
    const pf = new Function('portalBase', 'Request', 'fetch', 'return ' + s.slice(a2, b2).replace('export ', ''));
    const seen = [];
    const viaBinding = pf((e) => e.PORTAL_URL, class { constructor(u, i) { this.url = u; this.init = i; } }, () => { seen.push('internet'); });
    viaBinding({ PORTAL_URL: 'https://thevirtualcirclelms.a.workers.dev', PORTAL: { fetch: (rq) => { seen.push('binding ' + rq.url); } } }, '/api/verify-ticket', { method: 'POST' });
    viaBinding({ PORTAL_URL: 'https://p.example' }, '/api/login', {});
    check(seen.join() === 'binding https://thevirtualcirclelms.a.workers.dev/api/verify-ticket,internet', 'with the binding it is used (the URL still names the portal); without one, the address is fetched');
}
check(/Cloudflare error/.test(s) && /PORTAL_UNREACHABLE/.test(s), 'a portal answer that is not JSON (an error page) is reported with its status and Cloudflare error code, not hidden');
process.exit(failed ? 1 : 0);
