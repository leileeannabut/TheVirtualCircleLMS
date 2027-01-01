// Shared helpers for Virtual Circle Case Management System Cloudflare Pages Functions.

export function json(data, status = 200, extraHeaders = {}) {
    return new Response(JSON.stringify(data), {
        status,
        headers: { 'Content-Type': 'application/json', ...extraHeaders }
    });
}

/* =====================================================================
   BASE64URL HELPERS
   ===================================================================== */
function toBase64Url(bytes) {
    let str = '';
    bytes.forEach(b => { str += String.fromCharCode(b); });
    return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function fromBase64Url(str) {
    str = str.replace(/-/g, '+').replace(/_/g, '/');
    while (str.length % 4) str += '=';
    const bin = atob(str);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
}
function constantTimeEqual(a, b) {
    if (a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
    return diff === 0;
}
/** Constant-time comparison of two secret STRINGS (never ===, which leaks length/prefix timing).
 *  An empty string matches nothing — a missing header can never equal an unset secret.
 *  The one shared copy: ai-gateway, call-results, email-inbound and attendance-feed all use it. */
export function sameSecret(a, b) {
    const enc = new TextEncoder();
    const x = enc.encode(String(a || '')), y = enc.encode(String(b || ''));
    return x.length > 0 && constantTimeEqual(x, y);
}

/* =====================================================================
   SESSION TOKENS
   Signed (HMAC-SHA256), not encrypted — payload is base64url-visible to
   the client but cannot be forged or altered without env.SESSION_SECRET,
   which only the server holds. This replaces trusting whatever the
   client claims about who's logged in.

   REQUIRES an env.SESSION_SECRET to be set:
     wrangler pages secret put SESSION_SECRET
   (or via the Cloudflare Pages dashboard -> Settings -> Environment
   variables, as an encrypted secret, NOT a plain variable).
   ===================================================================== */
// 🔐 SESSION_SECRET can be short and personal (8-12 characters). Short alone, a signed cookie could be cracked offline,
// so every request signs with SESSION_SECRET + a 256-bit random key the site makes for itself the first time it runs and keeps
// in D1 (system_keys: never shown, exported or backed up). The owner only ever sets the short part. _middleware.js calls this
// first on every request, so every env.SESSION_SECRET reader (sessions, ticket sign-in, Drive token sealing) gets the strong
// value. Changing SESSION_SECRET in Cloudflare still signs everyone out, as before.
let hardenedSecret = null;   // { base, value } for this isolate
export async function hardenSessionSecret(env) {
    const base = env && env.SESSION_SECRET;
    if (!base || !env.DB || env.__sessionSecretHardened) return;
    if (!hardenedSecret || hardenedSecret.base !== base) {
        const kept = await env.DB.prepare(`SELECT value FROM system_keys WHERE name = 'session_key'`).first().catch(() => null);   // (nearly always there)
        if (kept && kept.value) { hardenedSecret = { base, value: base + '|' + kept.value }; env.SESSION_SECRET = hardenedSecret.value; env.__sessionSecretHardened = true; return; }
        await env.DB.prepare(`CREATE TABLE IF NOT EXISTS system_keys (name TEXT PRIMARY KEY, value TEXT NOT NULL, created_at TEXT DEFAULT (datetime('now')))`).run();
        const fresh = Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, '0')).join('');
        // first writer wins (D1 is one database), so every request everywhere ends up with the same key
        await env.DB.prepare(`INSERT OR IGNORE INTO system_keys (name, value) VALUES ('session_key', ?)`).bind(fresh).run();
        const row = await env.DB.prepare(`SELECT value FROM system_keys WHERE name = 'session_key'`).first();
        if (!row || !row.value) throw new Error('The session key could not be created.');
        hardenedSecret = { base, value: base + '|' + row.value };
    }
    env.SESSION_SECRET = hardenedSecret.value;
    env.__sessionSecretHardened = true;
}

async function getHmacKey(secret) {
    if (!secret) throw new Error('SESSION_SECRET is not configured.');
    const enc = new TextEncoder();
    return crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

export async function createSessionToken(payload, secret, ttlSeconds = SESSION_MAX_SECONDS /* 30 days: the 8-hour idle rule ends a session first */) {
    // sid and since: which sign-in this is and when it began, kept when the cookie is renewed, so it can be ended (endSession below)
    const body = { sid: crypto.randomUUID(), since: Date.now(), ...payload, iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + ttlSeconds };
    const encodedBody = toBase64Url(new TextEncoder().encode(JSON.stringify(body)));
    const key = await getHmacKey(secret);
    const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(encodedBody));
    return `${encodedBody}.${toBase64Url(new Uint8Array(sig))}`;
}

export async function verifySessionToken(token, secret) {
    if (!token || typeof token !== 'string' || !token.includes('.')) return null;
    const [encodedBody, encodedSig] = token.split('.');
    if (!encodedBody || !encodedSig) return null;
    try {
        const key = await getHmacKey(secret);
        const expectedSig = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(encodedBody)));
        const providedSig = fromBase64Url(encodedSig);
        if (!constantTimeEqual(expectedSig, providedSig)) return null;
        const payload = JSON.parse(new TextDecoder().decode(fromBase64Url(encodedBody)));
        if (!payload.exp || Math.floor(Date.now() / 1000) > payload.exp) return null;
        return payload;
    } catch (e) {
        return null;
    }
}

export function getCookie(request, name) {
    const header = request.headers.get('Cookie') || '';
    const match = header.split(';').map(c => c.trim()).find(c => c.startsWith(name + '='));
    if (!match) return null;
    try { return decodeURIComponent(match.slice(name.length + 1)); } catch (e) { return null; }   // (a broken cookie is no cookie)
}
// SameSite=None, not Lax, because a course opens a simulator in a frame beside the lesson
// (Case Management's ⧉ Side by side), and that frame is cross-site: the course is on
// …workers.dev, the simulator here on …pages.dev. A Lax cookie is not sent in a cross-site
// frame at all, so the ticket signed the trainee in, the browser dropped the cookie, and the
// frame showed the sign-in page — measured in Chromium: Lax never comes back in the frame,
// None does, while both work in a new tab.
//
// SameSite=None costs the browser's built-in CSRF protection, so requireSession() below now
// refuses an unsafe method from any origin but this site's. That is a stricter rule than Lax
// was, not a looser one: Lax still allowed top-level cross-site GETs to carry the session.
//
// Partitioned (CHIPS) keeps the cookie in a jar per top-level site: the session a frame gets
// from its ticket is the frame's own, and cannot be read by another site that frames us.
// Browsers that do not know the attribute ignore it and keep SameSite=None.
const SESSION_ATTRS = 'HttpOnly; Secure; SameSite=None; Partitioned; Path=/';
export function sessionCookie(token, maxAgeSeconds) {
    return `tvc_session=${token}; ${SESSION_ATTRS}; Max-Age=${maxAgeSeconds}`;
}
export function clearSessionCookie() {
    return `tvc_session=; ${SESSION_ATTRS}; Max-Age=0`;
}

// The origins allowed to make a state-changing call with the session cookie. Every page that
// does so — including a simulator running inside a course's frame — is served from this site,
// so its fetch carries this site's origin; a course or the CMS talks to us with a signed
// ticket, never with this cookie. So the only origin allowed is this site's own (whatever address it is served from).
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
// A browser always sends Origin on a cross-site POST, so an unknown origin is refused. A call
// with no Origin at all is not a browser (the attendance Google Apps Script, uptime checks,
// the test harness); those endpoints carry their own key, so a missing header is let through
// rather than breaking them.
export function originAllowed(request) {
    if (SAFE_METHODS.has(request.method)) return true;
    const origin = request.headers.get('Origin');
    if (!origin) return true;
    try { return origin === new URL(request.url).origin; } catch (e) { return false; }
}

/* =====================================================================
   WHO IS THIS, ROUGHLY: helpers for the checks that stand in for the approval step
   ===================================================================== */
// The connection a request comes from, as a key for per-connection limits (register.js, promo.js). An IPv4 address
// is used whole. An IPv6 address is cut to its first four groups (the /64): one home or phone is handed a whole
// /64, so counting single addresses would let one person rotate through millions of them.
export function connectionKey(request) {
    const ip = String(request.headers.get('CF-Connecting-IP') || '').trim().toLowerCase();
    if (!ip) return '';
    if (!ip.includes(':')) return ip;
    const [head, tail] = ip.split('::');
    const a = head ? head.split(':') : [], b = tail ? tail.split(':') : [];
    const groups = ip.includes('::') ? a.concat(Array(Math.max(0, 8 - a.length - b.length)).fill('0'), b) : a;
    return groups.slice(0, 4).map(g => g.replace(/^0+(?=.)/, '')).join(':') + '::/64';
}

// A name with the capitals, accents, spaces and punctuation taken out, so "José Dela-Cruz" and "jose delacruz"
// compare as the same person.
export function nameKey(...parts) {
    return parts.map(v => String(v == null ? '' : v)).join(' ').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
}

// An email address as its mailbox: lower case, a "+tag" dropped, and for Gmail the dots dropped too (Gmail ignores
// them), so name+1@gmail.com and n.a.m.e@gmail.com compare as name@gmail.com.
export function emailKey(email) {
    const e = String(email == null ? '' : email).trim().toLowerCase();
    const at = e.lastIndexOf('@');
    if (at < 1) return e;
    let local = e.slice(0, at).split('+')[0], domain = e.slice(at + 1);
    if (domain === 'googlemail.com') domain = 'gmail.com';
    if (domain === 'gmail.com') local = local.replace(/\./g, '');
    return local + '@' + domain;
}

/**
 * The client beats every 30 s (app.js HEARTBEAT_INTERVAL_MS) and once more when a tab comes back into view. The window
 * must outlast realistic browser behaviour, not just the nominal interval: a backgrounded tab's timers are throttled to
 * once a minute or less, so one throttled beat plus network jitter crossed the old 90 s (exactly 3x the interval) and a
 * trainee who had only switched tabs read as signed out (SESSION_EXPIRED, e.g. on /api/launch from an idle tab).
 * 150 s is 5x the interval: two throttled beats can be late without ending the session, and a closed or crashed tab still
 * reads as gone within a few minutes. (Code inventory 2026-10-16 #8.)
 */
export const HEARTBEAT_GRACE_SECONDS = 150;

/**
 * 🔓 How long a sign-in lasts with nobody using it: 8 hours. Closing the tab or the browser no longer signs anyone out;
 * a session ends after 8 hours with no heartbeat from any of its pages (an open Portal page beats every 30 s), on Log out,
 * or when access is revoked. HEARTBEAT_GRACE_SECONDS above is only for who reads as Online now.
 * SESSION_MAX_SECONDS is the signed token's (and the cookie's) own lifetime: long, so the 8-hour rule is the one that applies.
 */
export const SESSION_IDLE_SECONDS = 8 * 60 * 60;
export const SESSION_MAX_SECONDS = 30 * 24 * 60 * 60;

/**
 * 🔁 The same session in a fresh SESSION_MAX_SECONDS cookie, once its token is more than a day old ('' when it isn't): a
 * sign-in from before the 8-hour rule carried a 12-hour cookie that nothing renewed, so it ran out in the middle of someone's
 * work. A heartbeat and a page load hand it back renewed; the 8-hour idle rule (isSessionHeartbeatAlive) is still what ends it.
 */
export async function renewedSessionCookie(env, session) {
    if (!session || !session.exp) return '';
    if (Number(session.exp) - Math.floor(Date.now() / 1000) >= SESSION_MAX_SECONDS - 24 * 3600) return '';
    const { iat, exp, ...keep } = session;
    keep.sid = sessionId(session); keep.since = sessionSince(session);   // still the same sign-in
    return sessionCookie(await createSessionToken(keep, env.SESSION_SECRET), SESSION_MAX_SECONDS);
}

/* 🚪 A SIGN-IN THAT WAS ENDED STAYS ENDED. The session is a signed cookie, so clearing it from one browser doesn't stop a copy of it:
   logging out records that one sign-in as ended, and a new password or username ends every sign-in the account had before it. Every
   place that reads the cookie asks sessionEnded(). (A row is kept for as long as a cookie can last, then goes.) */
const sessionId = (s) => s.sid ? String(s.sid) : `${s.username}@${s.iat}`;            // (a cookie from before sid existed)
const sessionSince = (s) => Number(s.since) || (Number(s.iat) || 0) * 1000;
async function endSessions(db, key) {
    await db.prepare(`CREATE TABLE IF NOT EXISTS ended_sessions (k TEXT PRIMARY KEY, at INTEGER NOT NULL)`).run();
    await db.prepare(`INSERT INTO ended_sessions (k, at) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET at = excluded.at`).bind(key, Date.now()).run();
    await db.prepare(`DELETE FROM ended_sessions WHERE at < ?`).bind(Date.now() - (SESSION_MAX_SECONDS + 86400) * 1000).run();
}
export const endSession = (db, session) => endSessions(db, 'sid:' + sessionId(session));
export const endUserSessions = (db, username) => endSessions(db, 'user:' + username);
export async function sessionEnded(db, session) {
    try {
        const row = await db.prepare(`SELECT 1 AS ok FROM ended_sessions WHERE k = ? OR (k = ? AND at > ?) LIMIT 1`)
            .bind('sid:' + sessionId(session), 'user:' + session.username, sessionSince(session)).first();
        return !!row;
    } catch (e) {
        if (/no such table/i.test(String(e && e.message))) return false;   // (nobody has been signed out yet)
        throw e;
    }
}

/**
 * True when the user's heartbeats row was touched within SESSION_IDLE_SECONDS (8 hours of no activity ends a session).
 * Sessions without a recent heartbeat are expired even if the signed cookie
 * has not reached its Max-Age yet (tab/browser close, idle timeout, etc.).
 */
export async function isSessionHeartbeatAlive(db, username) {
    const row = await db.prepare(
        `SELECT 1 AS ok FROM heartbeats
         WHERE username = ?
         AND datetime(last_seen) >= datetime('now', ?)`
    ).bind(username, `-${SESSION_IDLE_SECONDS} seconds`).first();
    return !!row;
}

export async function upsertSessionHeartbeat(db, { username, fullName, batchId, userType, currentCase = null }) {
    await db.prepare(
        `INSERT INTO heartbeats (username, full_name, batch_id, user_type, current_case, last_seen)
         VALUES (?, ?, ?, ?, ?, datetime('now'))
         ON CONFLICT(username) DO UPDATE SET
           full_name = excluded.full_name, batch_id = excluded.batch_id,
           user_type = excluded.user_type, current_case = excluded.current_case,
           last_seen = excluded.last_seen`
    ).bind(username, fullName || username, batchId || null, userType || null, currentCase).run();
}

/* 🔐 ONLY @example.com GOOGLE ACCOUNTS. With GOOGLE_CLIENT_ID set (Pages → Settings → Variables and Secrets: the
   Client ID of a Google OAuth "Web application" client whose Authorized JavaScript origins list this site), signing in on
   the Portal takes a Google sign-in as well as the username and password, and only an account of GOOGLE_ALLOWED_DOMAIN
   (example.com when unset) gets through: the Google account a person's Chrome profile is signed in to is what the
   page offers, so someone on a personal profile is told to switch to their @example.com one. The verified address
   rides in the session (gEmail), and every Portal page and API (requireSession, functions/_middleware.js, /api/me) refuses a
   session without one, so every program and tool, which open only from the Portal's /api/launch, are behind it too.
   Without GOOGLE_CLIENT_ID nothing changes (the sign-in is as before): set it once the Google client exists. */
// Where the training programs and shared tools live: COURSE_DOMAIN (Settings → Variables), e.g. "your-subdomain.workers.dev".
// Each address below is written as https://<name>.COURSE_DOMAIN/; with COURSE_DOMAIN unset none of them opens ('').
export const courseUrl = (env, url) => {
    const d = String((env && env.COURSE_DOMAIN) || '').trim().replace(/^https?:\/\//i, '').replace(/^\.+|\/+$/g, '');
    return url && d && /^[a-z0-9.-]+$/i.test(d) ? String(url).replace('COURSE_DOMAIN', d) : '';
};
export const googleDomain = (env) => String((env && env.GOOGLE_ALLOWED_DOMAIN) || 'example.com').trim().toLowerCase().replace(/^@/, '');
export const googleRequired = (env) => !!String((env && env.GOOGLE_CLIENT_ID) || '').trim();
export const emailInDomain = (env, email) => { const e = String(email || '').trim().toLowerCase(); return /^[^\s@]+@[^\s@]+$/.test(e) && e.endsWith('@' + googleDomain(env)); };
// a session is good for this rule: the rule is off, or the session carries a verified address of the domain
export const sessionGoogleOk = (env, session) => !googleRequired(env) || (!!session && emailInDomain(env, session.gEmail));
export const googleWrongAccountMessage = (env, email) => `${email ? `You're signed in to Google as ${email}, which isn't` : "That isn't"} a @${googleDomain(env)} account. Virtual Circle training opens only from your @${googleDomain(env)} account: switch to your @${googleDomain(env)} Chrome profile (or sign in to Google with your @${googleDomain(env)} account) and try again.`;
export const googleNeededMessage = (env) => `Sign in with your @${googleDomain(env)} Google account to continue. If this Chrome profile is a personal one, switch to your @${googleDomain(env)} profile first.`;
// The Google ID token the sign-in page got (Google Identity Services), checked with Google: issued for this site's client,
// not expired, its address verified and of the domain (its hd, the Workspace domain, too). { ok, email } or { ok: false, code, error }.
export async function verifyGoogleCredential(env, credential) {
    const clientId = String(env.GOOGLE_CLIENT_ID || '').trim(), tok = String(credential || '').trim();
    if (!tok) return { ok: false, code: 'GOOGLE_REQUIRED', error: googleNeededMessage(env) };
    let j;
    try {
        const r = await fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(tok));
        if (!r.ok) return { ok: false, code: 'GOOGLE_INVALID', error: 'Your Google sign-in has expired or could not be read. Sign in with Google again.' };
        j = await r.json();
    } catch (e) { return { ok: false, code: 'GOOGLE_UNAVAILABLE', error: "Google didn't answer. Try again in a moment." }; }
    const email = String(j.email || '').trim().toLowerCase();
    if (j.aud !== clientId || !['accounts.google.com', 'https://accounts.google.com'].includes(j.iss) || !(Number(j.exp) * 1000 > Date.now()))
        return { ok: false, code: 'GOOGLE_INVALID', error: 'Your Google sign-in has expired or could not be read. Sign in with Google again.' };
    if (String(j.email_verified) !== 'true' || !emailInDomain(env, email) || String(j.hd || '').trim().toLowerCase() !== googleDomain(env))
        return { ok: false, code: 'GOOGLE_WRONG_ACCOUNT', email, error: googleWrongAccountMessage(env, email) };
    return { ok: true, email };
}

/**
 * Verifies the caller's session cookie. Use this at the top of any
 * endpoint that returns or mutates real data — never trust a
 * username/batchId/userType sent in the request body or query string.
 */
export async function requireSession(request, env, { adminOnly = false } = {}) {
    // CSRF: with SameSite=None the browser will attach this cookie to a cross-site request, so
    // the origin is checked here instead — at the one gate every endpoint that touches real
    // data already goes through.
    if (!originAllowed(request)) {
        return { ok: false, response: json({ success: false, error: 'Request blocked: wrong origin.', code: 'BAD_ORIGIN' }, 403) };
    }
    const token = getCookie(request, 'tvc_session');
    const payload = await verifySessionToken(token, env.SESSION_SECRET);
    if (!payload) {
        return { ok: false, response: json({ success: false, error: 'Not authenticated.', code: 'NOT_AUTHENTICATED' }, 401) };
    }
    // 🔐 only a session signed in with a @example.com Google account (when the rule is on: GOOGLE_CLIENT_ID)
    if (!sessionGoogleOk(env, payload)) {
        return { ok: false, response: json({ success: false, error: googleNeededMessage(env), code: 'GOOGLE_REQUIRED' }, 401) };
    }
    // A site-wide Lock blocks all API access, even for an otherwise-valid
    // session — checked before the heartbeat check below so a heartbeat
    // re-seeded by a login attempted mid-lockout can't slip past it. Only
    // site-state.js's UNLOCK action can clear this, and it bypasses
    // requireSession entirely (see that file) since a locked-out admin has
    // no valid session left to check.
    // (the four questions are asked together, one trip's wait instead of four; each answer is still weighed in this order)
    const asked = [getSiteState(env.DB), isSessionHeartbeatAlive(env.DB, payload.username), sessionEnded(env.DB, payload),
        payload.username === MASTER_USERNAME ? null : env.DB.prepare(`SELECT status FROM users WHERE username = ?`).bind(payload.username).first()];
    asked.forEach((p) => p && p.catch(() => {}));   // (one that fails is thrown where it is weighed, below)
    const state = await asked[0];
    if (state.locked) {
        return { ok: false, response: json({ success: false, error: 'This page has been locked by an administrator.', code: 'SITE_LOCKED' }, 423) };
    }
    if (!(await asked[1]) || await asked[2]) {
        return { ok: false, response: json({ success: false, error: 'Session expired.', code: 'SESSION_EXPIRED' }, 401) };
    }
    // The Master Account logs in normally (login.js) but has no users row by
    // design, so the revocation check below would 401 every one of its calls
    // — and with it site-state.js's LOCK, which only a Master session may
    // reach. Skip it for Master, as me.js and _middleware.js already do.
    if (payload.username !== MASTER_USERNAME) {
        const liveUser = await asked[3];
        if (!liveUser || liveUser.status !== 'Approved') {
            return { ok: false, response: json({ success: false, error: 'Your access has been revoked.', code: 'ACCESS_REVOKED' }, 401) };
        }
    }
    if (adminOnly && payload.userType !== 'Admin') {
        return { ok: false, response: json({ success: false, error: 'Admin access required.' }, 403) };
    }
    return { ok: true, session: payload };
}

// Several statements that need no answer (a feature's CREATE TABLE IF NOT EXISTS list), in ONE trip to the database: each trip can
// take a fifth of a second, so a list run one by one holds up the page.
export async function runAll(db, list) {
    if (!list.length) return;
    if (typeof db.batch === 'function') await db.batch(list.map((q) => db.prepare(q)));
    else for (const q of list) await db.prepare(q).run();
}

export async function getSiteState(db) {
    const row = await db.prepare(`SELECT locked, locked_by_batch, paused FROM site_state WHERE id = 1`).first();
    return {
        locked: !!(row && row.locked),
        lockedBy: row ? row.locked_by_batch : null,
        paused: !!(row && row.paused)
    };
}

/* =====================================================================
   MASTER ACCOUNT
   ===================================================================== */
export const MASTER_USERNAME = 'MASTERLEI';

/** True if this session belongs to the one, un-revokable Master Account. */
export function isMaster(session) {
    return !!session && session.username === MASTER_USERNAME;
}

/**
 * Verifies Master Account credentials. The Master Account logs in normally
 * through the Admin Portal (login.js builds its session without a users
 * row), and these credentials are re-confirmed for Lock (a "sudo"-style
 * extra step) and checked directly for Unlock, which runs without a
 * session. Checked against env.MASTER_ADMIN_PASSWORD (a Cloudflare Pages
 * secret), never against the users table — the Master Account has no row
 * there, which is why requireSession, heartbeat.js, me.js and
 * _middleware.js all skip the users-table status check for it.
 */
export function verifyMasterCredentials(env, username, password) {
    if (username !== MASTER_USERNAME) return false;
    const want = normalizePassword(env.MASTER_ADMIN_PASSWORD);
    if (!want) {
        console.error('MASTER_ADMIN_PASSWORD is not configured — refusing master credential check.');
        return false;
    }
    const given = normalizePassword(password);
    return !!given && constantTimeEqual(new TextEncoder().encode(given), new TextEncoder().encode(want));
}

/**
 * The admin password is compared as a person types it, on every Virtual Circle platform: without spaces or line breaks around it, quotes
 * pasted around the whole password, invisible characters (zero-width spaces, soft hyphens) or curly quotes and long dashes. A
 * secret pasted into Cloudflare with any of these works from a saved (autofilled) password but could never be typed.
 */
export function normalizePassword(v) {
    const t = String(v == null ? '' : v).normalize('NFKC').replace(/[\u00AD\u180E\u200B-\u200F\u2028-\u202F\u205F-\u206F\uFEFF]/g, '')
        .replace(/[\u2018\u2019\u201A\u201B\u2032]/g, "'").replace(/[\u201C\u201D\u201E\u201F\u2033]/g, '"').replace(/[\u2010-\u2015\u2212]/g, '-').trim();
    const q = t.match(/^(["'`])([\s\S]*)\1$/);
    return q ? q[2].trim() : t;
}

/**
 * Builds a person's display name from their users-table row fields.
 */
export function buildFullName(user) {
    if (!user) return '';
    return [user.first_name, user.mi ? user.mi.replace(/\.$/, '') + '.' : '', user.last_name].filter(Boolean).join(' ')
        + (user.suffix ? ', ' + user.suffix : '');
}

/* =====================================================================
   PASSWORD HASHING (PBKDF2-SHA256 via Web Crypto)
   ===================================================================== */
async function pbkdf2(password, saltBytes, iterations) {
    const enc = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: saltBytes, iterations, hash: 'SHA-256' }, keyMaterial, 256);
    return new Uint8Array(bits);
}

export async function hashPassword(password) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iterations = 100000;
    const hashBytes = await pbkdf2(password, salt, iterations);
    return `pbkdf2:${iterations}:${toBase64Url(salt)}:${toBase64Url(hashBytes)}`;
}

export async function verifyPassword(password, stored) {
    if (!stored || needsNewPassword(stored)) return false;   // the no-password-yet marker is never a password
    if (!stored.startsWith('pbkdf2:')) {
        return stored === password;
    }
    const parts = stored.split(':');
    if (parts.length !== 4) return false;
    const [, iterStr, saltB64, hashB64] = parts;
    const iterations = parseInt(iterStr, 10);
    const salt = fromBase64Url(saltB64);
    const expected = fromBase64Url(hashB64);
    const actual = await pbkdf2(password, salt, iterations);
    return constantTimeEqual(actual, expected);
}

export function isLegacyPlaintext(stored) {
    return !!stored && !stored.startsWith('pbkdf2:') && !needsNewPassword(stored);
}

/**
 * An account made with no password yet (the trainers' accounts) holds this marker in its password column, which
 * can't be NULL. Signing in with the username asks them to choose a password (api/login.js -> SET_PASSWORD,
 * api/set-password.js). Never compared as a password: login checks for it before verifyPassword.
 */
export const SET_PASSWORD_MARK = 'set-password:';
export function needsNewPassword(stored) {
    return typeof stored === 'string' && stored.startsWith(SET_PASSWORD_MARK);
}

export async function upgradePasswordHash(db, userId, plainPassword) {
    try {
        const newHash = await hashPassword(plainPassword);
        await db.prepare(`UPDATE users SET password = ? WHERE id = ?`).bind(newHash, userId).run();
    } catch (e) {
        console.error('password upgrade failed', e);
    }
}

/* =====================================================================
   SIGN-IN THROTTLE
   Ten wrong passwords for one username from one connection in 10 minutes, then a wait. Per username AND connection,
   so a whole office signing in from one address is never held up by one person's typos.
   ===================================================================== */
const LOGIN_FAIL_LIMIT = 10;
const loginKey = (request, username) => String(username || '').toLowerCase().slice(0, 80) + '|' + (request.headers.get('CF-Connecting-IP') || 'local');
const loginBucket = () => Math.floor(Date.now() / 600000);
async function ensureLoginTable(db) {
    await db.prepare(`CREATE TABLE IF NOT EXISTS login_failures (k TEXT NOT NULL, bucket INTEGER NOT NULL, hits INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (k, bucket))`).run();
}
export async function loginBlocked(db, request, username) {
    try {
        await ensureLoginTable(db);
        const row = await db.prepare(`SELECT COALESCE(SUM(hits), 0) AS n FROM login_failures WHERE k = ? AND bucket >= ?`).bind(loginKey(request, username), loginBucket() - 1).first();
        return !!(row && row.n >= LOGIN_FAIL_LIMIT);
    } catch (e) {
        return false;   // never lock people out because the counter failed
    }
}
export async function loginFailed(db, request, username) {
    try {
        await ensureLoginTable(db);
        const b = loginBucket();
        await db.prepare(`INSERT INTO login_failures (k, bucket, hits) VALUES (?, ?, 1) ON CONFLICT(k, bucket) DO UPDATE SET hits = hits + 1`).bind(loginKey(request, username), b).run();
        if (Math.random() < 0.05) await db.prepare(`DELETE FROM login_failures WHERE bucket < ?`).bind(b - 2).run();
    } catch (e) { /* best effort */ }
}

/* =====================================================================
   THE ADMINISTRATORS' PRIVATE DOOR  (the setting ADMIN_DOOR)
   ---------------------------------------------------------------------
   The administrator sign-in is linked from no public page. ADMIN_DOOR turns that from "hidden" into "locked":

     ADMIN_DOOR not set  The administrator sign-in works at its usual address, as it always has. Nobody can be
                         locked out by a deploy. System Management shows the owner a reminder to set it.
     ADMIN_DOOR set      Every way of STARTING an administrator session answers like a page that does not exist,
                         or like a wrong password, unless the browser came in through the door address
                         /door/<the word>. That address sets a short cookie (below) and shows the sign-in.
                         Someone already signed in as an administrator is not affected, and signing out needs
                         no door.

   The door word is never stored anywhere by this site, never logged, and never put in the cookie. The cookie is
   an expiry time and a keyed hash of (the word + that time), so it cannot be made without the word, a copy
   stops working after DOOR_COOKIE_SECONDS, and every cookie stops working the moment ADMIN_DOOR is changed.

   A value that could not be typed as one part of an address (a space, / ? # % and so on) or is too short to be
   worth anything (under DOOR_MIN_LENGTH characters, or fewer than DOOR_MIN_DIFFERENT different ones) is NOT used:
   the door stays open (state 'invalid') and the reminder says why. A bad value must
   never be able to lock the owner out.
   ===================================================================== */
export const DOOR_COOKIE = 'tvc_door';
export const DOOR_COOKIE_SECONDS = 60 * 60;        // one hour to sign in after coming through the door
export const DOOR_MIN_LENGTH = 20;
export const DOOR_MIN_DIFFERENT = 8;              // at least this many different characters, so 'aaaa...' is refused
const DOOR_RE = /^[A-Za-z0-9._~-]{20,128}$/;      // letters, numbers and . _ ~ - only: safe in an address as typed
const ADMIN_SIGN_IN = '/admin-login.html';

// 'unset' | 'invalid' | 'set'  (only 'set' locks anything)
export function doorState(env) {
    const v = String((env && env.ADMIN_DOOR) ?? '').trim();
    if (!v) return 'unset';
    return DOOR_RE.test(v) && new Set(v.toLowerCase()).size >= DOOR_MIN_DIFFERENT ? 'set' : 'invalid';
}
const doorWord = (env) => (doorState(env) === 'set' ? String(env.ADMIN_DOOR).trim() : '');

async function doorSig(env, word, exp) {
    const enc = new TextEncoder();
    // keyed with the site's signing secret when there is one, so the cookie also dies with SESSION_SECRET
    const key = await crypto.subtle.importKey('raw', enc.encode('admin-door|' + String((env && env.SESSION_SECRET) || '')), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(word + '\n' + exp)));
    return Array.from(mac, (b) => b.toString(16).padStart(2, '0')).join('');
}
export async function doorCookie(env) {
    const exp = Math.floor(Date.now() / 1000) + DOOR_COOKIE_SECONDS;
    // SameSite=Lax, not Strict: the door address is opened from a bookmark, an email or a chat, and a Strict cookie
    // would not be sent on the redirect that follows.
    return `${DOOR_COOKIE}=${exp}.${await doorSig(env, doorWord(env), exp)}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${DOOR_COOKIE_SECONDS}`;
}
async function hasDoorCookie(request, env) {
    const word = doorWord(env);
    if (!word) return false;
    let raw = '';
    try { raw = getCookie(request, DOOR_COOKIE) || ''; } catch (e) { raw = ''; }
    const m = /^(\d{1,12})\.([0-9a-f]{64})$/.exec(raw);
    if (!m || Number(m[1]) <= Math.floor(Date.now() / 1000)) return false;
    return sameSecret(m[2], await doorSig(env, word, m[1]));
}
// May this browser start an administrator session? Always yes while no door is set.
export async function doorOpen(request, env) {
    if (doorState(env) !== 'set') return true;
    try { return await hasDoorCookie(request, env); } catch (e) { return false; }
}

/* ---------------------------------------------------------------------
   ATTEMPT LIMITS (they share the sign-in throttle's table, login_failures: 10-minute buckets, the current and
   the one before are counted)
   --------------------------------------------------------------------- */
// Every try is counted BEFORE the word or password is looked at, in one statement that adds 1 and gives back the
// new count (attemptTake). So tries sent all at once each get their own number, and only the first ones up to the
// limit are ever compared. A try that turns out right is given back (attemptGiveBack), so the owner's own sign-ins
// never use up their tries.
const doorBucket = () => Math.floor(Date.now() / 600000);
async function attemptTake(db, k) {
    await ensureLoginTable(db);
    const b = doorBucket();
    const row = await db.prepare(`INSERT INTO login_failures (k, bucket, hits) VALUES (?, ?, 1) ON CONFLICT(k, bucket) DO UPDATE SET hits = hits + 1 RETURNING hits`).bind(k, b).first();
    const before = await db.prepare(`SELECT COALESCE(SUM(hits), 0) AS n FROM login_failures WHERE k = ? AND bucket = ?`).bind(k, b - 1).first();
    return Number((row && row.hits) || 0) + Number((before && before.n) || 0);
}
async function attemptGiveBack(db, k) {
    await db.prepare(`UPDATE login_failures SET hits = MAX(hits - 1, 0) WHERE k = ? AND bucket = ?`).bind(k, doorBucket()).run();
}

// Tries at an ADMINISTRATOR account (the administrator sign-in, a trainee-form try that names an administrator
// account, and Unlock, which checks the same Master password):
//   - per connection, whatever usernames were tried: ADMIN_CONNECTION_LIMIT, then that connection waits;
//   - per account, whatever connections tried it: NO refusal, only an alert in the activity log at
//     ADMIN_ACCOUNT_ALERT wrong tries. A refusal per account would let a stranger on other connections keep the
//     owner out of their own account (the Master username is fixed), and the owner must never be locked out.
// These are on top of the older limit of 10 per username and connection (loginBlocked above).
// Tries from a browser that has NOT come through the door are counted on their own ('out'), apart from tries from
// a browser that has ('in'), so once ADMIN_DOOR is set a stranger's wrong passwords never use up the tries of the
// owner's door browser, even on the same connection.
export const ADMIN_CONNECTION_LIMIT = 20;
export const ADMIN_ACCOUNT_ALERT = 30;
export async function adminAttempts(request, env, username) {
    const db = env.DB;
    const open = await doorOpen(request, env);
    const side = open ? 'in' : 'out';
    const name = String(username || '').trim().toLowerCase().slice(0, 80);
    const conn = `admin-conn|${side}|${connectionKey(request) || 'local'}`;
    const acct = `admin-acct|${name}`;
    let taken = false;
    return {
        open,
        // Count this try; false when this connection has used up its tries (then answer without checking anything).
        async take() {
            try { const n = await attemptTake(db, conn); taken = true; return n <= ADMIN_CONNECTION_LIMIT; }
            catch (e) { return true; }   // never lock people out because the counter failed
        },
        // The try was right: give it back.
        async giveBack() {
            if (!taken) return;
            taken = false;
            try { await attemptGiveBack(db, conn); } catch (e) { /* best effort */ }
        },
        // The try was wrong: note it against the account, for the alert only.
        async failed() {
            try {
                const n = await attemptTake(db, acct);
                if (n === ADMIN_ACCOUNT_ALERT) await logActivity(db, 'SYSTEM', null, 'admin-sign-in-alert', { username: name, wrongTries: n, minutes: 20, note: 'Many wrong passwords for this administrator account from different connections. If this keeps happening, set ADMIN_DOOR (HANDOVER-SETUP.md, The private door).' });
            } catch (e) { /* best effort */ }
        }
    };
}

/* ---------------------------------------------------------------------
   "THERE IS NO SUCH PAGE"
   --------------------------------------------------------------------- */
// The answer this site gives for an address that does not exist, fetched from the site's own files so it is the
// real thing (same status, same headers, same body), never a hand-written page that would give the door away.
// Asked with the visitor's own method, so a POST or PUT gets what a POST or PUT to any unknown address gets.
export async function missingPage(request, env) {
    try {
        if (env && env.ASSETS && typeof env.ASSETS.fetch === 'function') {
            const u = new URL(request.url);
            u.pathname = '/no-such-page'; u.search = '';
            const headers = new Headers(request.headers);
            headers.delete('content-length'); headers.delete('transfer-encoding');
            return await env.ASSETS.fetch(new Request(u.toString(), { method: request.method || 'GET', headers }));
        }
    } catch (e) { /* the plain answer below */ }
    return new Response('Not found', { status: 404, headers: { 'Content-Type': 'text/plain; charset=UTF-8' } });
}

/* ---------------------------------------------------------------------
   THE DOOR ADDRESS  /door/<the word>
   --------------------------------------------------------------------- */
// Wrong words: DOOR_TRY_LIMIT per connection in the window, then even the right word is refused from that
// connection until the window passes. Per connection only, so a stranger's wrong words never block the owner
// somewhere else. Every refusal (wrong word, no door set, too many tries) is the same missing-page answer.
// Across the whole site, DOOR_SITE_ALERT wrong words in the window writes one alert to the activity log (an alert
// only, never a refusal: a site-wide refusal would let a stranger shut the owner's door).
export const DOOR_TRY_LIMIT = 10;
export const DOOR_SITE_ALERT = 200;
async function sameDigest(a, b) {
    const enc = new TextEncoder();
    const [x, y] = await Promise.all([a, b].map(async (v) => new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(String(v || ''))))));
    return constantTimeEqual(x, y);
}
export const isDoorPath = (path) => /^\/door(\/|$)/i.test(path);
export async function doorKnock(request, env, path) {
    const m = /^\/door\/([^\/]+)\/?$/i.exec(path);
    const typed = m ? m[1] : '';
    const word = doorWord(env);
    const k = `door|${connectionKey(request) || 'local'}`;
    // counted first (see attemptTake), so knocks sent all at once cannot all slip under the limit
    let tries = 0;
    try { tries = await attemptTake(env.DB, k); } catch (e) { tries = 0; }
    // (compared in constant time: both are hashed first, so the comparison is always of two 32-byte values and does
    // not even show the length of the word; against a stand-in when no door is set, so every branch does the same work)
    const right = (await sameDigest(typed, word || 'no-door-is-set-on-this-site')) && !!word && !!typed;
    if (right && tries <= DOOR_TRY_LIMIT) {
        try { await attemptGiveBack(env.DB, k); } catch (e) { /* best effort */ }
        // On to the plain sign-in address, so the word is not in the address of the page that loads fonts and
        // scripts from other sites. Nothing about this is written to the activity log.
        return new Response(null, { status: 302, headers: { Location: ADMIN_SIGN_IN, 'Set-Cookie': await doorCookie(env),
            'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex' } });
    }
    if (!right) {
        try {
            const all = await attemptTake(env.DB, 'door|whole-site');
            if (all === DOOR_SITE_ALERT) await logActivity(env.DB, 'SYSTEM', null, 'door-guessing-alert', { wrongWords: all, minutes: 20, note: 'Many wrong door addresses were tried. Your door still works. If this keeps happening, choose a new ADMIN_DOOR (HANDOVER-SETUP.md, The private door).' });
        } catch (e) { /* best effort */ }
    }
    return missingPage(request, env);
}

/* =====================================================================
   BATCH ID / CREDENTIAL HELPERS
   ===================================================================== */
// The bootcamp is self-paced: no page shows, asks for or filters by a batch any more. batch_id is kept as internal
// plumbing (the SSO ticket's b, the programs' records, the drive folders), filled when the account is let in
// (approvedAccountState below: at sign-up, or on Approve for an older registration) by nextBatchId from the
// trainee's sign-up date (stored as training_start_date), so it is stable and nobody types it.
// History: a new account's Batch ID: B + MMDDYY of the batch's start date (an Admin's: the day the account was made), e.g.
// B100526 for 5 October 2026. It's the batch's, shared by everyone in it: there's no trainee number any more (Batch
// IDs given out before as B<DDMMYYYY>-TVC<TYPE>-<NNN> keep it in storage, since the programs know those trainees by
// it; the pages show them without it, app.js batchLabel). db is no longer needed (the batch_id_counter table that
// numbered them isn't used), kept for the callers.
// What's typed or stored for a Batch ID, in its one form: B + the date the batch started as MMDDYY. Any
// capitals, spaces or dashes, the B left off, a four-digit year, or the older long forms B09102026 and
// B09102026-TVCTRAINEE-001 all read as that one form, and a Batch ID given out before as B + DDMMYY reads
// the same as before. '' when it isn't a real date. The same rule on every Virtual Circle platform (canonicalBatch in
// the CMS's functions/_utils.js, and in each course's index.html and worker.js).
const batchRealDay = (mm, dd, yy) => { const d = new Date(Date.UTC(2000 + yy, mm - 1, dd)); return mm >= 1 && mm <= 12 && dd >= 1 && d.getUTCMonth() === mm - 1; };
export function canonicalBatch(raw) {
    const v = String(raw || '').toUpperCase().replace(/[\s\-]/g, '');
    const m = /^B?(\d{2})(\d{2})(\d{4}|\d{2})(?:TVC[A-Z]*\d+)?$/.exec(v);
    if (!m) return '';
    const yy = m[3].slice(-2);
    if (!batchRealDay(+m[1], +m[2], +yy) && !batchRealDay(+m[2], +m[1], +yy)) return '';
    return `B${m[1]}${m[2]}${yy}`;
}

/* =====================================================================
   NEW ACCOUNTS ARE LET IN STRAIGHT AWAY (no approval step)
   ===================================================================== */
// A trainee who signs up is let in at once: no administrator has to approve the account first.
// ON unless AUTO_APPROVE_REGISTRATIONS (Cloudflare Pages -> Settings -> Variables) is set to off / false / 0 / no,
// so the old "wait for approval" behaviour can be brought back without a code change.
export const autoApproveRegistrations = (env) =>
    !/^(off|false|0|no|disabled)$/i.test(String((env && env.AUTO_APPROVE_REGISTRATIONS) ?? '').trim());

// THE ONE PLACE that says what an approved account holds, so a sign-up that is let in at once (register.js), an
// account a trainer makes (create-user.js) and an administrator pressing Approve on an older registration
// (update-status.js) can never drift apart: status 'Approved' (what requireSession checks) and, for a trainee, the
// internal batch value B + MMDDYY of their start of training. A batch value the account already has is kept. An
// Admin / Trainer is in no batch and gets none.
export async function approvedAccountState(db, { userType, trainingStartDate, batchId } = {}) {
    let batch = batchId || null;
    if (!batch && userType !== 'Admin') batch = await nextBatchId(db, userType, trainingStartDate);
    return { status: 'Approved', batchId: batch };
}

// What a brand-new account is stored with.
//   selfRegistered: true  -> the public registration page. Only a Trainee is let in at once (and only while the
//                            switch above is on). Anyone can type "Admin" into a public form, so an Admin / Trainer
//                            sign-up is NEVER let in by itself: it waits as 'Pending' for an administrator.
//   selfRegistered: false -> a signed-in administrator made the account in Master Control, which is already an
//                            administrator's decision, so it is live at once.
//   hold: true            -> keep it 'Pending' whatever the rest says (register.js, when sign-ups look like a flood).
export async function newAccountState(env, db, { userType, trainingStartDate, selfRegistered = true, hold = false } = {}) {
    const letIn = !hold && (selfRegistered ? (userType === 'Trainee' && autoApproveRegistrations(env)) : true);
    if (!letIn) return { status: 'Pending', batchId: null };
    return approvedAccountState(db, { userType, trainingStartDate, batchId: null });
}

export async function nextBatchId(db, userType, referenceDate) {
    const d = referenceDate ? new Date(referenceDate) : new Date();
    const when = isNaN(d) ? new Date() : d;
    const p = (n) => String(n).padStart(2, '0');
    return `B${p(when.getUTCMonth() + 1)}${p(when.getUTCDate())}${String(when.getUTCFullYear()).slice(-2)}`;
}

/* =====================================================================
   PERMANENT REVOCATION / TOMBSTONE
   ===================================================================== */
export async function tombstoneUser(db, user, deletedByUsername) {
    const fullName = [user.first_name, user.mi, user.last_name].filter(Boolean).join(' ');
    await db.prepare(
        `INSERT INTO deleted_users (username, user_type, batch_id, email, full_name, deleted_by, deleted_at)
         VALUES (?, ?, ?, ?, ?, ?, datetime('now'))`
    ).bind(user.username, user.user_type, user.batch_id || null, user.email || null, fullName, deletedByUsername || null).run();
}

// (any capitalisation: a retired jsmith can't come back as JSmith)
export async function isUsernameTombstoned(db, username) {
    const row = await db.prepare(`SELECT 1 AS ok FROM deleted_users WHERE lower(username) = lower(?) LIMIT 1`).bind(username).first();
    return !!row;
}
// A username someone gave up when theirs was changed (update-user.js) is kept for them: anyone else who took it could be mistaken for
// them wherever the old name is still written. They themselves can have it back.
export async function retireUsername(db, username, userId) {
    await db.prepare(`CREATE TABLE IF NOT EXISTS retired_usernames (username TEXT PRIMARY KEY, user_id TEXT NOT NULL, at TEXT DEFAULT (datetime('now')))`).run();
    await db.prepare(`INSERT INTO retired_usernames (username, user_id) VALUES (?, ?) ON CONFLICT(username) DO UPDATE SET user_id = excluded.user_id`).bind(String(username).toLowerCase(), String(userId)).run();
}
async function usernameRetired(db, username, exceptId) {
    try { return !!(await db.prepare(`SELECT 1 AS ok FROM retired_usernames WHERE username = ? AND user_id != ?`).bind(String(username).toLowerCase(), String(exceptId == null ? '' : exceptId)).first()); }
    catch (e) { if (/no such table/i.test(String(e && e.message))) return false; throw e; }
}

/* Usernames are matched without regard to capitals (the users table's own collation isn't relied on, and isn't changed):
   the account whose username is exactly what was typed, else the one account that matches it in any capitalisation.
   Two accounts that differ only in capitals (made before this rule) and neither typed exactly: { ambiguous: true }, and the
   sign-in is refused with AMBIGUOUS_USERNAME_MESSAGE rather than guessing between them. */
export const AMBIGUOUS_USERNAME_MESSAGE = 'More than one account has this username with different capital letters. Type it exactly as it was registered (capitals included), or ask your trainer to tell the accounts apart.';
export async function findUserByUsername(db, username) {
    const name = String(username == null ? '' : username);
    if (!name) return { user: null };
    const exact = await db.prepare(`SELECT * FROM users WHERE username = ?`).bind(name).first();
    if (exact) return { user: exact };
    const { results } = await db.prepare(`SELECT * FROM users WHERE lower(username) = lower(?) LIMIT 2`).bind(name).all();
    const rows = results || [];
    return rows.length > 1 ? { user: null, ambiguous: true } : { user: rows[0] || null };
}
// Is a username (any capitalisation) taken by another account than exceptId?
export async function usernameTaken(db, username, exceptId = null) {
    const row = exceptId == null
        ? await db.prepare(`SELECT id FROM users WHERE lower(username) = lower(?) LIMIT 1`).bind(username).first()
        : await db.prepare(`SELECT id FROM users WHERE lower(username) = lower(?) AND id != ? LIMIT 1`).bind(username, exceptId).first();
    return !!row || await usernameRetired(db, username, exceptId);
}

/* =====================================================================
   ACTIVITY LOGGING
   ===================================================================== */

/**
 * Existing general activity logger — writes to whichever DB is passed.
 * Used by login.js, register.js, and admin access controls (writes to env.DB).
 */
export async function logActivity(db, actorUsername, actorBatch, action, details) {
    try {
        await db.prepare(
            `INSERT INTO activity_log (actor_username, actor_batch, action, details) VALUES (?, ?, ?, ?)`
        ).bind(actorUsername || null, actorBatch || null, action, details ? JSON.stringify(details) : null).run();
    } catch (e) {
        console.error('activity log failed', e);
    }
}

/**
 * AI-Assisted Review (Gemini) — generates trainee-facing commentary + a
 * Key to Correction, and admin-facing commentary + insights + a grading
 * suggestion, for a single submission. Called two ways: automatically
 * right after a trainee submits (see submissions.js, fired via
 * context.waitUntil so it doesn't add latency to their submit response),
 * and on-demand from functions/api/ai-review.js when an admin wants to
 * regenerate it.
 *
 * Uses env.GEMINI_API_KEY1 if set (grading's own key, so it doesn't compete with the
 * simulators, which use GEMINI_API_KEY), otherwise env.GEMINI_API_KEY.
 * Requires one of them (a Cloudflare Pages secret) to do anything —
 * silently no-ops without it, so the rest of the app works normally even
 * before that's configured.
 *
 * Model name is deliberately read from env.GEMINI_MODEL with a fallback,
 * not hardcoded bare — Google has deprecated/retired Gemini model IDs
 * several times within a single year (2.0 Flash retired, 2.5 Flash pulled
 * ahead of its own posted deprecation date), so this needs to be
 * update-able without a code change if the default one below stops
 * working. Check https://ai.google.dev/gemini-api/docs/models for the
 * current list if this starts failing.
 */
export async function generateAiReview(env, { submissionId, activityTitle, questions, answers, notes }) {
    // Grading's own key first; if it's rate-limited (429) or rejected, the main key takes the request.
    // Claude (ANTHROPIC_API_KEY, functions/_ai-gateway.js callClaude) reviews first; the Gemini keys below only when it can't.
    const keys = [env.GEMINI_API_KEY1, env.GEMINI_API_KEY].filter((k, i, a) => k && a.indexOf(k) === i);
    const claude = !!String(env.ANTHROPIC_API_KEY || '').trim();
    // Cloudflare Workers AI (the AI binding, free, no key) is the last backup when Claude and Gemini can't review.
    const workers = !!(env.AI && typeof env.AI.run === 'function') && !/^(off|false|0|no)$/i.test(String(env.WORKERS_AI || '').trim());
    const backup = async (prompt) => {
        if (!workers) return '';
        const { callWorkersAi } = await import('./_ai-gateway.js');
        const w = await callWorkersAi(env, { messages: [{ role: 'user', text: prompt }], json: true, maxTokens: 3000 });
        if (!w.ok) console.error('generateAiReview: Workers AI failed too:', w.status, w.error);
        return w.ok ? w.text : '';
    };
    if (!keys.length && !claude && !workers) {
        console.error('generateAiReview: neither ANTHROPIC_API_KEY nor GEMINI_API_KEY is configured — skipping.');
        return { ok: false, error: 'AI review is not configured yet (missing ANTHROPIC_API_KEY or GEMINI_API_KEY).' };
    }
    // Grading starts on the Flash models for quality (GEMINI_MODEL first if set), then Flash-Lite:
    // on the free tier each model has its own quota (Flash 20 a day, Flash-Lite about 500).
    const models = [env.GEMINI_MODEL, 'gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3.5-flash', 'gemini-3.5-flash-lite'].filter((v, i, a) => v && a.indexOf(v) === i);

    try {
        const answerByQ = new Map((answers || []).map(a => [a.questionId, a.response]));
        let questionBlock;
        if (Array.isArray(questions) && questions.length > 0) {
            questionBlock = questions.map((q, i) => {
                const given = answerByQ.get(q.id);
                const scenarioLine = q.scenario ? `Scenario: ${q.scenario}\n` : '';
                const answerKeyLine = q.type !== 'essay' ? `Correct answer: ${q.correctAnswer || ''}` : '(This is an open-ended/essay question — there is no single correct answer.)';
                return `Q${i + 1}: ${q.prompt}\n${scenarioLine}Trainee's answer: ${given !== undefined ? given : '(no response given)'}\n${answerKeyLine}`;
            }).join('\n\n');
        } else {
            questionBlock = `This activity has no structured questions — the trainee submitted the following free-form response:\n${notes || '(no response given)'}`;
        }

        const prompt = `You are an expert reviewer for a legal case-management trainee onboarding program at a legal support company. Review this trainee's submission for the activity "${activityTitle}".

${questionBlock}

Respond ONLY with a JSON object matching this exact shape, with no other text before or after it:
{
  "traineeCommentary": "A supportive, plain-language paragraph (3-5 sentences) written directly to the trainee about their overall performance — professional but encouraging.",
  "keyToCorrection": "For each question the trainee got wrong or left blank, briefly explain the correct answer and the reasoning behind it so they can learn from it. If everything was correct, briefly reinforce why their answers were right.",
  "adminCommentary": "A more technical, detailed assessment for the admin reviewer — what the trainee demonstrated, and where their understanding was weaker.",
  "insights": "Any pattern worth flagging — a recurring misunderstanding, a notable strength, or a suggestion for what this trainee might need extra support with.",
  "gradingSuggestion": "A short rationale for what score you'd suggest and why.",
  "suggestedScore": 0
}
"suggestedScore" must be a plain number from 0 to 100.`;

        let rawText = '', claudeError = '';
        if (claude) {
            // (loaded here, not imported at the top: the checks load this file on its own)
            const { callClaude } = await import('./_ai-gateway.js');
            const c = await callClaude(env, { messages: [{ role: 'user', text: prompt }], json: true, maxTokens: 3000, grading: true });
            if (c.ok) rawText = c.text;
            else { claudeError = c.error; console.error('generateAiReview: Claude failed, Gemini takes over:', c.status, c.error); }
        }
        if (!rawText && !keys.length) rawText = await backup(prompt);
        if (!rawText && !keys.length) return { ok: false, error: claudeError ? 'AI review failed (Claude: ' + claudeError + ').' : 'AI review failed.' };

        let res = { ok: true }, errText = '', model = models[0];
        if (!rawText) keyLoop:
        for (const apiKey of keys) {
            let limited = false, badKey = false;
            for (model of models) {
                res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
                    body: JSON.stringify({
                        contents: [{ parts: [{ text: prompt }] }],
                        generationConfig: { responseMimeType: 'application/json' }
                    })
                });
                if (res.ok) break keyLoop;
                errText = await res.text().catch(() => '');
                if (res.status === 429) limited = true;
                if (res.status === 400 && /API key/i.test(errText)) { badKey = true; break; }
                if (![404, 429, 500, 503].includes(res.status)) break keyLoop;   // e.g. a bad request: another model or key won't help
            }
            if (!(limited || badKey)) break;   // only a limit or a bad key is worth the next key
        }

        if (!res.ok) { rawText = await backup(prompt); if (rawText) res = { ok: true }; }
        if (!res.ok) {
            console.error('generateAiReview: Gemini API error', res.status, errText);
            return { ok: false, error: res.status === 429
                ? 'AI generation limit reached. Try again in a minute.'
                : `Gemini API error (${res.status}). The configured model may need updating — see https://ai.google.dev/gemini-api/docs/models.` };
        }

        const data = rawText ? null : await res.json();
        if (!rawText) rawText = data && data.candidates && data.candidates[0] && data.candidates[0].content &&
            data.candidates[0].content.parts && data.candidates[0].content.parts[0] && data.candidates[0].content.parts[0].text;
        if (!rawText) {
            console.error('generateAiReview: no usable content in Gemini response', JSON.stringify(data));
            return { ok: false, error: 'Gemini returned no usable content.' };
        }

        let parsed;
        try {
            parsed = JSON.parse(rawText);
        } catch (e) {
            console.error('generateAiReview: failed to parse Gemini JSON response', rawText);
            return { ok: false, error: 'Could not parse the AI response.' };
        }

        parsed.generatedAt = new Date().toISOString();

        await env.TRAINING_DB.prepare(`UPDATE submissions SET ai_review = ? WHERE id = ?`)
            .bind(JSON.stringify(parsed), submissionId).run();

        return { ok: true, review: parsed };
    } catch (err) {
        console.error('generateAiReview failed:', err);
        return { ok: false, error: err.message };
    }
}

// A JSON array stored as text (a question list, a trainee's answers): anything else reads as an empty list.
export function parseJsonList(raw) {
    if (!raw) return [];
    try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
        return [];
    }
}

// base64url of bytes (tickets and signatures).
export function b64url(bytes) {
    return toBase64Url(new Uint8Array(bytes));
}

/* A grade, as a percentage. An all-objective submission graded before 2026-11-19 was stored in raw points (score = auto_score,
   ten one-point questions all right = 10); it reads as its percentage of the activity's points. Anything else (a grade a trainer
   gave, an activity with an essay, an activity since deleted) is as stored. The stored rows are not rewritten. */
export function gradeAsPercent(sub, questions) {
    if (!sub || sub.status !== 'Graded' || sub.score == null || sub.auto_score == null || Number(sub.score) !== Number(sub.auto_score)) return sub ? sub.score : null;
    if (!Array.isArray(questions) || !questions.length || questions.some(q => q && q.type === 'essay')) return sub.score;
    const total = questions.reduce((n, q) => n + ((q && q.points) || 1), 0);
    return total > 0 ? Math.round((100 * Number(sub.score)) / total) : sub.score;
}

// The Master Account, signed in: { me }; anyone else: { res }, the answer to send back.
export async function requireMaster(request, env) {
    const auth = await requireSession(request, env);
    if (!auth.ok) return { res: auth.response };
    if (!isMaster(auth.session)) return { res: json({ success: false, error: 'For the Master Account only.' }, 403, { 'Cache-Control': 'no-store' }) };
    return { me: auth.session };
}
// At most `per` tries from one address in `windowMs`. Memory only, never written anywhere. .reset() is for the checks.
export function addressLimit(per, windowMs) {
    const recent = new Map();   // address → [times]
    const limited = (request) => {
        const addr = request.headers.get('CF-Connecting-IP') || '';
        if (!addr) return false;
        const now = Date.now(), list = (recent.get(addr) || []).filter((t) => now - t < windowMs);
        list.push(now); recent.set(addr, list);
        if (recent.size > 5000) for (const k of recent.keys()) { recent.delete(k); if (recent.size < 2500) break; }
        return list.length > per;
    };
    limited.reset = () => recent.clear();
    return limited;
}
// Did a write change a row? (a database that doesn't say counts as yes)
export const rowsChanged = (r) => { const n = r && r.meta && r.meta.changes != null ? r.meta.changes : r && r.changes; return n == null || n > 0; };
// A branch preview's address (it shares the live data, so it must not write).
export const isPreviewHost = (host) => /\.pages\.dev$/.test(host) && host.split('.').length > 3;
