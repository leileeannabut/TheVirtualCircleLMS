// 🚀 Growth suite: the shared store (not a routed endpoint). Funnels, SEO / AI-search settings, leads, the Auto Marketer's jobs
// and its log all live in TRAINING_DB, in tables made on first use (ensureGrowthTables). Used by functions/api/growth*.js,
// api/lead.js, api/unsubscribe.js, the public pages (go/, blog/, about.js, robots.txt.js, sitemap.xml.js, llms*.txt.js,
// index.js, start.js) and the scheduler (_growth-jobs.js, run by the throttled tick in _growth-tick.js).
//
// Tables (TRAINING_DB):
//   growth_settings  (key, value JSON, updated_at)                        the SEO and Auto Marketer settings (DEFAULTS below)
//   growth_funnels   (id, slug, title, status draft|published, blocks JSON, seo_title, seo_desc, created/updated/published_at)
//   growth_leads     (id, email, first_name, source, src, ref, status active|registered|paid|unsubscribed|completed,
//                     consent_at, consent_text, seq_step, next_send_at, last_sent_at, created_at, updated_at)   no IP address, ever
//   growth_jobs      (job, enabled, last_run, last_status, last_note)     the Auto Marketer's switches
//   growth_log       (id, job, at, status, note)                          its run log (the last 500 rows are kept)
//   growth_posts     (id, day, network, angle, text, link, status draft|posted, created_at, posted_at)
//   growth_blog      (id, slug, title, description, body, topic, status draft|published, source ai|template|manual, created/updated/published_at)
//   growth_windows   (id, kind launch|referral, code, label, starts_at, ends_at, slots, state scheduled|active|done, created_at)
//   growth_sends     (day, n)                                             nurture emails sent per day (the daily cap)
//   growth_tick      (id 1, last_run, lock_until, last_by)               the tick's lock (_growth-tick.js)
// Secrets this suite makes itself (the IndexNow key, the unsubscribe signing key) are generated on first use and kept in
// COURSE_KV (growth:*), or in growth_settings when there is no KV. They are never in the repository.
import { runAll } from './_utils.js';
import { offers } from './api/funnel.js';
import { noteFor, featuredFirst, SITE_NAME, DEFAULT_DESCRIPTION, DEFAULT_KEYWORDS } from './_growth-facts.js';
import { launchState } from './_promo.js';

export const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const clip = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim().slice(0, n);
export const slugify = (v) => String(v || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
export const today = () => new Date().toISOString().slice(0, 10);
export const nowIso = () => new Date().toISOString();
// A slug the public URLs may use (/go/<slug>, /blog/<slug>): 2 to 60 of a-z 0-9 -
export const cleanSlug = (v) => { const s = String(v || '').toLowerCase(); return /^[a-z0-9](?:[a-z0-9-]{0,58}[a-z0-9])$/.test(s) ? s : ''; };

let ok = false;
export async function ensureGrowthTables(db) {
    if (ok) return;
    await runAll(db, [
        `CREATE TABLE IF NOT EXISTS growth_settings (key TEXT PRIMARY KEY, value TEXT, updated_at TEXT DEFAULT (datetime('now')))`,
        `CREATE TABLE IF NOT EXISTS growth_funnels (id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT NOT NULL UNIQUE, title TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'draft',
            blocks TEXT NOT NULL DEFAULT '[]', seo_title TEXT, seo_desc TEXT, created_at TEXT DEFAULT (datetime('now')), updated_at TEXT, published_at TEXT)`,
        `CREATE TABLE IF NOT EXISTS growth_leads (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL UNIQUE, first_name TEXT, source TEXT NOT NULL DEFAULT 'site',
            src TEXT, ref TEXT, status TEXT NOT NULL DEFAULT 'active', consent_at TEXT NOT NULL, consent_text TEXT, seq_step INTEGER NOT NULL DEFAULT 0,
            next_send_at TEXT, last_sent_at TEXT, created_at TEXT DEFAULT (datetime('now')), updated_at TEXT)`,
        `CREATE INDEX IF NOT EXISTS growth_leads_due ON growth_leads (status, next_send_at)`,
        `CREATE TABLE IF NOT EXISTS growth_jobs (job TEXT PRIMARY KEY, enabled INTEGER NOT NULL DEFAULT 1, last_run TEXT, last_status TEXT, last_note TEXT)`,
        `CREATE TABLE IF NOT EXISTS growth_log (id INTEGER PRIMARY KEY AUTOINCREMENT, job TEXT NOT NULL, at TEXT DEFAULT (datetime('now')), status TEXT, note TEXT)`,
        `CREATE TABLE IF NOT EXISTS growth_posts (id INTEGER PRIMARY KEY AUTOINCREMENT, day TEXT NOT NULL, network TEXT NOT NULL, angle TEXT, text TEXT NOT NULL,
            link TEXT, status TEXT NOT NULL DEFAULT 'draft', created_at TEXT DEFAULT (datetime('now')), posted_at TEXT)`,
        `CREATE TABLE IF NOT EXISTS growth_blog (id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT NOT NULL UNIQUE, title TEXT NOT NULL, description TEXT, body TEXT NOT NULL,
            topic TEXT, status TEXT NOT NULL DEFAULT 'draft', source TEXT, created_at TEXT DEFAULT (datetime('now')), updated_at TEXT, published_at TEXT)`,
        `CREATE TABLE IF NOT EXISTS growth_windows (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, code TEXT, label TEXT, starts_at TEXT NOT NULL, ends_at TEXT NOT NULL,
            slots INTEGER, state TEXT NOT NULL DEFAULT 'scheduled', created_at TEXT DEFAULT (datetime('now')))`,
        `CREATE TABLE IF NOT EXISTS growth_sends (day TEXT PRIMARY KEY, n INTEGER NOT NULL DEFAULT 0)`
    ]);
    // (added later: who the lead is, va or client; the page they signed up on; what a client wrote; when the owner got in touch)
    try { await db.prepare(`SELECT kind, page, note, contacted_at FROM growth_leads LIMIT 1`).all(); }
    catch (e) { for (const c of [`kind TEXT NOT NULL DEFAULT 'va'`, 'page TEXT', 'note TEXT', 'contacted_at TEXT']) { try { await db.prepare(`ALTER TABLE growth_leads ADD COLUMN ${c}`).run(); } catch (e2) { /* there */ } } }
    ok = true;
}

/* ------------------------------------------------------------------ settings */
export const NURTURE_DEFAULT = {
    days: [0, 2, 5, 9],
    cap: 100,
    templates: [
        { subject: 'Welcome, {{first_name}}: your VA path starts here', body: 'Hi {{first_name}},\n\nThanks for your interest in {{site_name}}. It is a self-paced bootcamp that trains virtual assistants for law firms and busy executives: you learn the real work, practise it on simulators and get instant AI feedback on every activity.\n\nNot sure where to start? Take the 3-question quiz and see the Suite that fits you:\n{{link}}\n\n{{offer}}\n\nSee you inside,\nThe Virtual Circle team' },
        { subject: 'The Suites, and the one that fits you', body: 'Hi {{first_name}},\n\nEvery niche is its own Suite: lessons, story videos and practice activities. A few of them:\n\n{{programs}}\n\nPay per Suite, or unlock every Suite at once with the Full Suite.\n\nFind your fit: {{link}}\n\nThe Virtual Circle team' },
        { subject: 'How the practice works (no waiting for a trainer)', body: 'Hi {{first_name}},\n\nOn {{site_name}} you practise the tools a firm hands its VAs: an email inbox, calendaring, docketing, records requests and e-filing in REALeX, AI mock calls in RING CIRCLE and mock case files in CASE CIRCLE. Every activity gets instant feedback, and every finished Suite earns a certificate with a public code.\n\nStart when you are ready: {{link}}\n\n{{offer}}\n\nThe Virtual Circle team' },
        { subject: '{{first_name}}, ready to start?', body: 'Hi {{first_name}},\n\nThis is our last note in this series. If you would like to become a virtual assistant at your own pace, from home, registration takes a few minutes:\n{{link}}\n\n{{offer}}\n\nWishing you the best,\nThe Virtual Circle team' }
    ]
};
export const DEFAULTS = {
    site_name: SITE_NAME,
    default_title: SITE_NAME + ': self-paced virtual assistant training',
    default_description: DEFAULT_DESCRIPTION,
    keywords: DEFAULT_KEYWORDS,
    canonical_url: '',          // e.g. https://www.yourdomain.com (blank: the address the request came in on)
    google_verification: '',    // the content="…" of Google Search Console's HTML-tag method
    bing_verification: '',      // the content="…" of Bing Webmaster Tools' msvalidate.01 tag
    share_image: '/img/share-card.jpg',   // 1200×630: what Messenger, Facebook, LinkedIn and WhatsApp show when a page's link is pasted
    ai_crawlers: true,          // allow GPTBot, ClaudeBot, PerplexityBot, Google-Extended, … in robots.txt
    indexnow: true,             // ping IndexNow (Bing, Yandex, Seznam, …) when a funnel or article is published
    default_funnel: '',         // the funnel the posts and emails link to (blank: /start, the quiz)
    social_hour: 1,             // UTC hour the daily posts are written (1 = 9 AM Manila)
    social_networks: ['facebook', 'instagram', 'tiktok', 'linkedin', 'x'],
    blog_every_days: 3,
    blog_mode: 'publish',       // 'publish': publish automatically; 'draft': queue for approval
    blog_hour: 2,
    nurture: NURTURE_DEFAULT,
    seen_origin: '',            // the last address the Growth page was opened on (the scheduler's fallback base URL)
    last_tick: ''               // when the jobs were last checked (_growth-tick.js)
};
export const NETWORKS = ['facebook', 'instagram', 'tiktok', 'linkedin', 'x'];

export async function getSettings(db) {
    await ensureGrowthTables(db);
    const rows = (await db.prepare(`SELECT key, value FROM growth_settings`).all()).results || [];
    const out = { ...DEFAULTS };
    for (const r of rows) { if (r.key in DEFAULTS) { try { out[r.key] = JSON.parse(r.value); } catch (e) { /* keep the default */ } } }
    return out;
}
export async function putSetting(db, key, value) {
    await ensureGrowthTables(db);
    await db.prepare(`INSERT INTO growth_settings (key, value, updated_at) VALUES (?, ?, datetime('now'))
        ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`).bind(key, JSON.stringify(value)).run();
}

// The settings a Master may change, cleaned (unknown keys are dropped). → { clean, error }
export function cleanSettings(input) {
    const s = input && typeof input === 'object' ? input : {}, out = {};
    const str = (k, n) => { if (k in s) out[k] = clip(s[k], n); };
    str('site_name', 120); str('default_title', 160); str('default_description', 320); str('keywords', 400);
    // the verification codes: only the token itself (someone may paste the whole <meta> tag)
    for (const k of ['google_verification', 'bing_verification']) {
        if (!(k in s)) continue;
        const v = String(s[k] || '').trim(), m = v.match(/content\s*=\s*["']([^"']+)["']/i);
        out[k] = (m ? m[1] : v).replace(/[^A-Za-z0-9_\-=.:]/g, '').slice(0, 120);
    }
    if ('canonical_url' in s) {
        const v = String(s.canonical_url || '').trim().replace(/\/+$/, '');
        if (v) {
            let u; try { u = new URL(v); } catch (e) { return { error: 'The canonical URL must be a full address, like https://www.yourdomain.com' }; }
            if (u.protocol !== 'https:' || u.pathname !== '/' || u.search || u.hash) return { error: 'The canonical URL must be https:// and the site root only (no path).' };
            out.canonical_url = u.origin;
        } else out.canonical_url = '';
    }
    if ('share_image' in s) {
        const v = String(s.share_image || '').trim();
        if (v && !/^(\/[A-Za-z0-9._\/-]+|https:\/\/[^\s"'<>]+)$/.test(v)) return { error: 'The share image is a path on this site (/img/…) or an https:// address.' };
        out.share_image = v.slice(0, 300);
    }
    for (const k of ['ai_crawlers', 'indexnow']) if (k in s) out[k] = !!s[k];
    if ('default_funnel' in s) out.default_funnel = s.default_funnel ? cleanSlug(s.default_funnel) : '';
    for (const [k, lo, hi] of [['social_hour', 0, 23], ['blog_hour', 0, 23], ['blog_every_days', 1, 60]]) {
        if (!(k in s)) continue;
        const n = parseInt(s[k], 10);
        if (!(n >= lo && n <= hi)) return { error: `${k.replace(/_/g, ' ')} is a number from ${lo} to ${hi}.` };
        out[k] = n;
    }
    if ('blog_mode' in s) out.blog_mode = s.blog_mode === 'publish' ? 'publish' : 'draft';
    if ('social_networks' in s) out.social_networks = (Array.isArray(s.social_networks) ? s.social_networks : []).filter((n) => NETWORKS.includes(n));
    if ('nurture' in s) {
        const n = s.nurture || {}, days = (Array.isArray(n.days) ? n.days : []).map((d) => parseInt(d, 10));
        const tpl = Array.isArray(n.templates) ? n.templates : [];
        if (!days.length || days.length > 8 || days.some((d) => !(d >= 0 && d <= 90))) return { error: 'The email days are 1 to 8 numbers from 0 to 90.' };
        if (tpl.length !== days.length) return { error: 'Every email in the sequence needs its subject and text.' };
        for (let i = 1; i < days.length; i++) if (days[i] < days[i - 1]) return { error: 'The email days go in order (for example 0, 2, 5, 9).' };
        const cap = parseInt(n.cap, 10);
        if (!(cap >= 1 && cap <= 5000)) return { error: 'The daily send cap is a number from 1 to 5000.' };
        const templates = tpl.map((t) => ({ subject: clip(t && t.subject, 160), body: clip(t && t.body, 5000) }));
        if (templates.some((t) => !t.subject || !t.body)) return { error: 'Every email in the sequence needs its subject and text.' };
        out.nurture = { days, cap, templates };
    }
    return { clean: out };
}

// The site's canonical address: the setting, else the address this request came in on, else the last one the Growth page saw.
export function baseUrl(settings, request) {
    if (settings && settings.canonical_url) return settings.canonical_url;
    if (request) { try { return new URL(request.url).origin; } catch (e) { /* no URL */ } }
    return (settings && settings.seen_origin) || '';
}
export const absUrl = (base, path) => /^https?:\/\//.test(path || '') ? path : base + (String(path || '/').startsWith('/') ? path : '/' + path);

/* ------------------------------------------------------------------ programs (the real Suites and prices; the core legal niches first) */
export async function programs(db) {
    let o = { suites: [], full: null };
    try { o = await offers(db); } catch (e) { /* no topics table */ }
    return { full: o.full, suites: featuredFirst(o.suites.map((s) => ({ ...s, ...noteFor(s.key, s.name) }))) };
}
export const peso = (minor) => minor ? '₱' + Math.round(minor / 100).toLocaleString('en-US') : '';

/* ------------------------------------------------------------------ generated secrets (KV, else D1) */
async function secret(env, name, bytes) {
    const kvKey = 'growth:' + name;
    if (env.COURSE_KV) {
        try { const v = await env.COURSE_KV.get(kvKey); if (v) return v; } catch (e) { /* fall back to D1 */ }
    }
    const db = env.TRAINING_DB;
    await ensureGrowthTables(db);
    const row = await db.prepare(`SELECT value FROM growth_settings WHERE key = ?`).bind('secret:' + name).first();
    if (row && row.value) { try { const v = JSON.parse(row.value); if (v) return v; } catch (e) { /* remake */ } }
    const v = Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (b) => b.toString(16).padStart(2, '0')).join('');
    if (env.COURSE_KV) { try { await env.COURSE_KV.put(kvKey, v); return v; } catch (e) { /* D1 instead */ } }
    await db.prepare(`INSERT OR IGNORE INTO growth_settings (key, value) VALUES (?, ?)`).bind('secret:' + name, JSON.stringify(v)).run();
    const again = await db.prepare(`SELECT value FROM growth_settings WHERE key = ?`).bind('secret:' + name).first();
    return JSON.parse(again.value);
}
export const indexNowKey = (env) => secret(env, 'indexnow-key', 16);   // 32 hex characters (IndexNow wants 8 to 128)

/* ------------------------------------------------------------------ the unsubscribe link (signed: nobody can unsubscribe someone else by guessing) */
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export async function unsubToken(env, lead) {
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(await secret(env, 'unsub-key', 32)), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    return b64u(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode('unsub:' + lead.id + ':' + String(lead.email).toLowerCase()))).slice(0, 32);
}
export async function unsubOk(env, lead, token) {
    const want = await unsubToken(env, lead), got = String(token || '');
    if (got.length !== want.length) return false;
    let d = 0; for (let i = 0; i < want.length; i++) d |= want.charCodeAt(i) ^ got.charCodeAt(i);
    return d === 0;
}
export async function unsubUrl(env, base, lead) { return `${base}/api/unsubscribe?l=${lead.id}&t=${await unsubToken(env, lead)}`; }

/* ------------------------------------------------------------------ the log and the jobs' switches */
export const JOBS = ['social', 'nurture', 'blog', 'promo', 'followup', 'learner_mail', 'outreach', 'visitor_digest'];   // (followup: the sign-up follow-through, _follow-through.js; learner_mail: emails for current learners, _learner-mail.js)
export const JOB_DEFAULT_ON = { social: 1, nurture: 1, blog: 1, promo: 1, followup: 1, learner_mail: 1, outreach: 1, visitor_digest: 1 };   // (outreach: law firm emails, _outreach.js; nothing goes out until its mailbox, name and postal address are set)
export async function logRun(db, job, status, note) {
    try {
        await ensureGrowthTables(db);
        await db.prepare(`INSERT INTO growth_log (job, status, note) VALUES (?, ?, ?)`).bind(job, status, clip(note, 600)).run();
        if (JOBS.includes(job)) await db.prepare(`INSERT INTO growth_jobs (job, enabled, last_run, last_status, last_note) VALUES (?, ?, datetime('now'), ?, ?)
            ON CONFLICT(job) DO UPDATE SET last_run = excluded.last_run, last_status = excluded.last_status, last_note = excluded.last_note`).bind(job, JOB_DEFAULT_ON[job], status, clip(note, 600)).run();
        await db.prepare(`DELETE FROM growth_log WHERE id < (SELECT MAX(id) - 500 FROM growth_log)`).run();
    } catch (e) { console.error('growth log failed', e); }
}
export async function jobStates(db) {
    await ensureGrowthTables(db);
    const rows = Object.fromEntries((((await db.prepare(`SELECT * FROM growth_jobs`).all()).results) || []).map((r) => [r.job, r]));
    return JOBS.map((j) => ({ job: j, enabled: rows[j] ? !!rows[j].enabled : !!JOB_DEFAULT_ON[j], lastRun: rows[j] ? rows[j].last_run : null,
        lastStatus: rows[j] ? rows[j].last_status : null, lastNote: rows[j] ? rows[j].last_note : null }));
}

/* ------------------------------------------------------------------ leads: registered / paid, from the accounts and the ledger */
// A lead whose email has an account is 'registered'; one whose account has a confirmed payment with money in it is 'paid'.
// Either stops the nurture emails. (Unsubscribed stays unsubscribed.) → the number of leads that changed
export async function syncLeadStatuses(env, leads) {
    const open = (leads || []).filter((l) => l.status === 'active' || l.status === 'registered' || l.status === 'completed');
    if (!open.length || !env.DB) return 0;
    let changed = 0;
    for (let i = 0; i < open.length; i += 50) {
        const part = open.slice(i, i + 50), emails = part.map((l) => String(l.email).toLowerCase());
        let users = [];
        try { users = (await env.DB.prepare(`SELECT username, lower(email) AS email FROM users WHERE lower(email) IN (${emails.map(() => '?').join(',')})`).bind(...emails).all()).results || []; }
        catch (e) { return changed; }
        if (!users.length) continue;
        let paid = new Set();
        try {
            const names = users.map((u) => u.username);
            paid = new Set((((await env.TRAINING_DB.prepare(`SELECT DISTINCT username FROM payments WHERE status = 'Verified' AND amount > 0 AND method <> 'Promo'
                AND username IN (${names.map(() => '?').join(',')})`).bind(...names).all()).results) || []).map((r) => r.username));
        } catch (e) { /* no payments table yet */ }
        const byEmail = Object.fromEntries(users.map((u) => [u.email, u.username]));
        for (const l of part) {
            const u = byEmail[String(l.email).toLowerCase()];
            if (!u) continue;
            const st = paid.has(u) ? 'paid' : 'registered';
            if (st === l.status) continue;
            await env.TRAINING_DB.prepare(`UPDATE growth_leads SET status = ?, next_send_at = NULL, updated_at = datetime('now') WHERE id = ? AND status <> 'unsubscribed'`).bind(st, l.id).run();
            l.status = st; changed++;
        }
    }
    return changed;
}

/* ------------------------------------------------------------------ IndexNow */
// Tell IndexNow (Bing, Yandex, Seznam, Naver …; Google reads the sitemap instead) about new or changed pages. Only for a public
// https site address (never localhost or a preview), and only while the setting is on. → { ok, status, note }
export async function pingIndexNow(env, settings, base, paths) {
    if (!settings.indexnow) return { ok: false, note: 'IndexNow is switched off.' };
    let host = '';
    try { const u = new URL(base); host = u.hostname; if (u.protocol !== 'https:' || /^(localhost|127\.|0\.0\.0\.0)/.test(host)) throw new Error(); }
    catch (e) { return { ok: false, note: 'No public https site address yet: set the canonical URL.' }; }
    const key = await indexNowKey(env);
    const urlList = [...new Set(paths.map((p) => absUrl(base, p)))].slice(0, 100);
    try {
        const r = await fetch('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' },
            body: JSON.stringify({ host, key, keyLocation: `${base}/indexnow-key.txt`, urlList }) });
        const note = `IndexNow ${r.status} for ${urlList.length} URL(s): ${urlList.slice(0, 3).join(', ')}${urlList.length > 3 ? ' …' : ''}`;
        await logRun(env.TRAINING_DB, 'indexnow', r.ok ? 'ok' : 'error', note);
        return { ok: r.ok, status: r.status, note };
    } catch (e) {
        await logRun(env.TRAINING_DB, 'indexnow', 'error', 'IndexNow could not be reached: ' + e.message);
        return { ok: false, note: e.message };
    }
}

/* ------------------------------------------------------------------ the active offer (posts, emails and funnel banners) */
// The launch promo while it is on, else a referral window that is active now. → { kind, text, code?, endsAt } | null
let promoOk = false;
export async function activeOffer(db) {
    try {
        if (!promoOk) await runAll(db, [`CREATE TABLE IF NOT EXISTS payment_settings (key TEXT PRIMARY KEY, value TEXT, updated_by TEXT, updated_at TEXT)`,
            `CREATE TABLE IF NOT EXISTS promo_claims (username TEXT PRIMARY KEY, item TEXT NOT NULL, claimed_at TEXT DEFAULT (datetime('now')))`]);
        promoOk = true;
        const l = await launchState(db);
        if (l.on) return { kind: 'launch', endsAt: l.endsAt, left: l.left, text: `Launch promo: the ${l.name} is free for the first ${l.slots} trainees (${l.left} slot${l.left === 1 ? '' : 's'} left).` };
    } catch (e) { /* no promo tables yet */ }
    try {
        await ensureGrowthTables(db);
        const w = await db.prepare(`SELECT * FROM growth_windows WHERE kind = 'referral' AND state = 'active' AND starts_at <= ? AND ends_at > ? ORDER BY ends_at LIMIT 1`).bind(nowIso(), nowIso()).first();
        if (w && w.code) return { kind: 'referral', code: w.code, endsAt: w.ends_at, text: w.label || `Use code ${w.code}: 50% off your first Suite.` };
    } catch (e) { /* none */ }
    return null;
}

/* ------------------------------------------------------------------ the outside cron's key (POST /api/growth/tick, X-Growth-Key) */
// Made on the Growth page and shown once: only its SHA-256 is kept (COURSE_KV growth:tick-key-hash, else growth_settings).
const sha256 = async (t) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t))), (b) => b.toString(16).padStart(2, '0')).join('');
async function tickHash(env) {
    if (env.COURSE_KV) { try { const v = await env.COURSE_KV.get('growth:tick-key-hash'); if (v) return v; } catch (e) { /* D1 */ } }
    await ensureGrowthTables(env.TRAINING_DB);
    const r = await env.TRAINING_DB.prepare(`SELECT value FROM growth_settings WHERE key = 'secret:tick-key-hash'`).first();
    try { return r ? JSON.parse(r.value) : ''; } catch (e) { return ''; }
}
export async function makeTickKey(env) {
    const key = 'gt_' + Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) => b.toString(16).padStart(2, '0')).join('');
    const h = await sha256(key);
    let stored = false;
    if (env.COURSE_KV) { try { await env.COURSE_KV.put('growth:tick-key-hash', h); stored = true; } catch (e) { /* D1 */ } }
    await ensureGrowthTables(env.TRAINING_DB);
    // (D1 keeps it too, or an empty value when KV has it, so an older D1 copy can never be used)
    await env.TRAINING_DB.prepare(`INSERT INTO growth_settings (key, value, updated_at) VALUES ('secret:tick-key-hash', ?, datetime('now'))
        ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`).bind(JSON.stringify(stored ? '' : h)).run();
    return key;
}
export const tickKeySet = async (env) => !!(await tickHash(env));
export async function tickKeyOk(env, key) {
    const want = await tickHash(env), got = String(key || '').trim();
    if (!want || !/^gt_[0-9a-f]{48}$/.test(got)) return false;
    const h = await sha256(got);
    let d = 0; for (let i = 0; i < want.length; i++) d |= want.charCodeAt(i) ^ h.charCodeAt(i);
    return d === 0 && h.length === want.length;
}
