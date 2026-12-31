// 🌐 The Circle (the free community): the shared store (not a routed endpoint). Members and their invites, founders'
// role briefs, the verified job board and the Red-Flag Radar all live in TRAINING_DB, in tables made on first use
// (ensureCommunityTables). Used by functions/api/community.js; the pages are /community.html, /join-circle.html,
// /jobs.html, /red-flags.html, /hire.html and (admins) /community-admin.html.
//
// Tables (TRAINING_DB):
//   community_members (id, code UNIQUE (their invite code), email UNIQUE, first_name, last_name, niche, island, experience,
//                      frustration, referred_by (another member's code), status Pending|Approved|Declined, pioneer 0|1
//                      (Founding 50 Pioneer), insider 0|1 (Circle Insider: 3 invites joined), consent_at, admin_note,
//                      created_at, updated_at, updated_by, emails_off 0|1 (unsubscribed), welcome_sent_at)   no IP address, ever
//   community_sends   (id, kind jobs|radar, subject, intro, items (JSON: what the email lists, fixed when the send starts),
//                      status Sending|Sent|Failed, cursor_id (the last member reached), recipients, skipped, error,
//                      lock_until, created_by, created_at, finished_at)       one row per Job Drop / Radar email (the mail
//                      itself is functions/_community-mail.js)
//   community_briefs  (id, name, email, company, website, role_title, responsibilities, hours_per_week, tools,
//                      rate_min_cents, rate_max_cents, timezone, status New|Reviewing|Posted|Matched|Closed, admin_note, …)
//   community_jobs    (id, title, company, role_type, description, rate_min_cents, rate_max_cents, hours, apply_url,
//                      source, brief_id, direct 0|1, status Draft|Published|Closed, verified_by, published_at, …)
//                      a job is never published under MIN_RATE_CENTS an hour (the Circle's $5.00 floor)
//   community_reports (id, kind, subject, platform, details, evidence_url, reporter_email, status New|Published|Dismissed,
//                      public_title, public_summary (what the Radar shows: written by an admin, names left out),
//                      published_at, admin_note, …)      the report itself (subject, details, reporter) is never public

export const MIN_RATE_CENTS = 500;        // $5.00 an hour: nothing lower goes on the board
export const FOUNDING_CAP = 50;           // Founding 50 Pioneers
export const INSIDER_INVITES = 3;         // "Invite 3 VA BFFs" → Circle Insider
export const COMMUNITY_URL = 'https://thevirtualcircle.pages.dev';   // The Virtual Circle VA community (the members' own site): The Circle opens it
export const ISLANDS = ['Asia-Pacific', 'Europe', 'Middle East', 'Africa', 'North America', 'Latin America and Caribbean'];   // where a member is based (the column keeps its first name, island)
export const EXPERIENCE = ['Just starting', 'Under 1 year', '1 to 3 years', 'Over 3 years'];
export const NICHES = ['General admin', 'Executive assistant', 'Legal support', 'Social media', 'Bookkeeping', 'Customer support', 'E-commerce', 'Tech and automation', 'Other'];
export const MEMBER_STATUSES = ['Pending', 'Approved', 'Declined'];
export const BRIEF_STATUSES = ['New', 'Reviewing', 'Posted', 'Matched', 'Closed'];
export const JOB_STATUSES = ['Draft', 'Published', 'Closed'];
export const REPORT_KINDS = ['Client', 'Agency', 'Job post', 'Recruiter message', 'Other'];
export const REPORT_STATUSES = ['New', 'Published', 'Dismissed'];
export const ROLE_TYPES = ['Executive assistant', 'General admin', 'Legal support', 'Social media', 'Bookkeeping', 'Customer support', 'Tech and automation', 'Other'];

export const EMAIL_RE = /^[^\s@<>()",;:]{1,64}@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;

let ready = null;   // per isolate: the CREATE TABLEs run once
export const _resetReady = () => { ready = null; };   // (the checks)
export function ensureCommunityTables(db) {
    if (!ready) ready = make(db).catch((e) => { ready = null; throw e; });
    return ready;
}
async function make(db) {
    const stmts = [
        `CREATE TABLE IF NOT EXISTS community_members (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT NOT NULL UNIQUE, email TEXT NOT NULL UNIQUE,
            first_name TEXT NOT NULL, last_name TEXT, niche TEXT, island TEXT, experience TEXT, frustration TEXT, referred_by TEXT,
            status TEXT NOT NULL DEFAULT 'Pending', pioneer INTEGER NOT NULL DEFAULT 0, insider INTEGER NOT NULL DEFAULT 0,
            consent_at TEXT, admin_note TEXT, created_at TEXT DEFAULT (datetime('now')), updated_at TEXT, updated_by TEXT)`,
        `CREATE INDEX IF NOT EXISTS community_members_ref ON community_members (referred_by)`,
        `CREATE TABLE IF NOT EXISTS community_briefs (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT NOT NULL, company TEXT,
            website TEXT, role_title TEXT NOT NULL, responsibilities TEXT, hours_per_week INTEGER, tools TEXT,
            rate_min_cents INTEGER, rate_max_cents INTEGER, timezone TEXT, status TEXT NOT NULL DEFAULT 'New', admin_note TEXT,
            created_at TEXT DEFAULT (datetime('now')), updated_at TEXT, updated_by TEXT)`,
        `CREATE TABLE IF NOT EXISTS community_jobs (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, company TEXT, role_type TEXT,
            description TEXT, rate_min_cents INTEGER NOT NULL, rate_max_cents INTEGER, hours TEXT, apply_url TEXT, source TEXT,
            brief_id INTEGER, direct INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'Draft', verified_by TEXT, published_at TEXT,
            created_at TEXT DEFAULT (datetime('now')), updated_at TEXT, updated_by TEXT)`,
        `CREATE TABLE IF NOT EXISTS community_reports (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT, subject TEXT, platform TEXT, details TEXT NOT NULL,
            evidence_url TEXT, reporter_email TEXT, status TEXT NOT NULL DEFAULT 'New', public_title TEXT, public_summary TEXT, published_at TEXT,
            admin_note TEXT, created_at TEXT DEFAULT (datetime('now')), updated_at TEXT, updated_by TEXT)`,
        `CREATE TABLE IF NOT EXISTS community_sends (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, subject TEXT NOT NULL, intro TEXT, items TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'Sending', cursor_id INTEGER NOT NULL DEFAULT 0, recipients INTEGER NOT NULL DEFAULT 0, skipped INTEGER NOT NULL DEFAULT 0,
            error TEXT, lock_until TEXT, created_by TEXT, created_at TEXT DEFAULT (datetime('now')), finished_at TEXT)`,
    ];
    for (const s of stmts) await db.prepare(s).run();
    // columns added after the first release: an existing table gets them here (a column that is already there is left alone)
    // (two Workers starting at once can both try: the one that comes second finds the column there, which is fine)
    const added = { community_members: [['emails_off', 'INTEGER NOT NULL DEFAULT 0'], ['welcome_sent_at', 'TEXT'], ['confirmed_at', 'TEXT'], ['confirm_sent_at', 'TEXT'], ['confirm_sends', 'INTEGER NOT NULL DEFAULT 0']],
        community_jobs: [['emailed_at', 'TEXT']], community_reports: [['emailed_at', 'TEXT']] };   // emailed_at: went out in a Job Drop / Radar email
    for (const table of Object.keys(added)) {
        const have = new Set((((await db.prepare(`PRAGMA table_info(${table})`).all()).results) || []).map((c) => c.name));
        for (const [name, type] of added[table]) {
            if (have.has(name)) continue;
            // Whoever was a member before the confirm-your-email step joined under the rules of that time: they count as
            // confirmed. Only people who join from now on are asked to confirm. This runs before the last of the new columns
            // is added, so if it fails the column is still missing and the next start does it again.
            if (name === 'confirm_sends') await db.prepare(`UPDATE community_members SET confirmed_at = COALESCE(created_at, datetime('now')) WHERE confirmed_at IS NULL AND confirm_sent_at IS NULL`).run();
            try { await db.prepare(`ALTER TABLE ${table} ADD COLUMN ${name} ${type}`).run(); }
            catch (e) { if (!/duplicate column/i.test(String(e && e.message))) throw e; continue; }
        }
    }
    // A welcome without a confirmation can only come from the earlier rules (a copy of the old version still answering while the
    // new one goes live): that member counts as confirmed too.
    await db.prepare(`UPDATE community_members SET confirmed_at = COALESCE(welcome_sent_at, created_at, datetime('now')) WHERE confirmed_at IS NULL AND confirm_sent_at IS NULL AND welcome_sent_at IS NOT NULL`).run();
    // one email of a kind under way at a time: two presses at once cannot start two
    await db.prepare(`CREATE UNIQUE INDEX IF NOT EXISTS community_sends_one ON community_sends (kind) WHERE status = 'Sending'`).run();
}

// ---- cleaning what people type --------------------------------------------------------------------------------------
export const clip = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim().slice(0, n);
export const line = (v, n) => clip(v, n).replace(/[<>"{}\\\r\n]/g, ' ').replace(/\s+/g, ' ').trim();   // one line, no markup
export const pick = (v, list) => { const s = String(v == null ? '' : v).trim(); return list.includes(s) ? s : ''; };
export const cleanCode = (v) => String(v == null ? '' : v).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
export const cleanEmail = (v) => { const e = String(v == null ? '' : v).trim().toLowerCase(); return e.length <= 254 && EMAIL_RE.test(e) ? e : ''; };
// An http(s) address on a real host, or ''. (No javascript:, data:, credentials or bare IPs to click on.)
export function cleanUrl(v) {
    const s = clip(v, 300);
    if (!s) return '';
    try {
        const u = new URL(/^https?:\/\//i.test(s) ? s : 'https://' + s);
        if (!/^https?:$/.test(u.protocol) || u.username || u.password || !/\.[a-z]{2,}$/i.test(u.hostname)) return '';
        return u.href.slice(0, 300);
    } catch (e) { return ''; }
}
// Dollars an hour as typed ("8", "$8.50", 8) → cents, or null.
export function cents(v) {
    if (v == null || v === '') return null;
    const n = Number(String(v).replace(/[$,\s]/g, ''));
    return Number.isFinite(n) && n >= 0 && n <= 1000 ? Math.round(n * 100) : null;
}
export const dollars = (c) => (c == null ? '' : '$' + (c / 100).toFixed(c % 100 ? 2 : 0));
export function rateLabel(min, max) {
    if (min == null) return '';
    return max != null && max > min ? `${dollars(min)} to ${dollars(max)} an hour` : `${dollars(min)} an hour`;
}

// An invite code nobody has yet: 8 of A-Z and 2-9 (no 0/O/1/I to misread).
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function newCode() {
    const b = crypto.getRandomValues(new Uint8Array(8));
    return Array.from(b, (x) => ALPHABET[x % ALPHABET.length]).join('');
}

// How many people joined with this member's code (a declined sign-up doesn't count).
export async function inviteCount(db, code) {
    if (!code) return 0;
    const r = await db.prepare(`SELECT COUNT(*) AS n FROM community_members WHERE referred_by = ? AND status != 'Declined'`).bind(code).first();
    return (r && r.n) || 0;
}
// Circle Insider: set once the member's invites reach INSIDER_INVITES (never taken away again).
export async function refreshInsider(db, code) {
    if (!code) return false;
    if (await inviteCount(db, code) < INSIDER_INVITES) return false;
    const r = await db.prepare(`UPDATE community_members SET insider = 1, updated_at = datetime('now') WHERE code = ? AND insider = 0`).bind(code).run();
    return !!(r.meta && r.meta.changes);
}
// Founding 50 Pioneers are the first FOUNDING_CAP people to join, by join order (the member's id): the spots used are
// the highest id given so far, so removing a member never hands a Pioneer badge to someone who joined much later.
export const PIONEER_SQL = `(SELECT CASE WHEN COALESCE(MAX(id), 0) < ${FOUNDING_CAP} THEN 1 ELSE 0 END FROM community_members)`;
export async function pioneerSpotsUsed(db) {
    const r = await db.prepare(`SELECT COALESCE(MAX(id), 0) AS n FROM community_members`).first();
    return Math.min(FOUNDING_CAP, (r && r.n) || 0);
}

// What the public may see of a job / a Radar alert (the board and the Radar read only these). An alert carries the
// admin's title and summary and the kind (one of REPORT_KINDS): nothing the reporter typed, not even where they saw it.
export const publicJob = (j) => ({ id: j.id, title: j.title, company: j.company || '', roleType: j.role_type || '', description: j.description || '',
    rate: rateLabel(j.rate_min_cents, j.rate_max_cents), hours: j.hours || '', applyUrl: j.apply_url || '', direct: !!j.direct, publishedAt: j.published_at });
export const publicAlert = (r) => ({ id: r.id, kind: r.kind || 'Other', title: r.public_title || '', summary: r.public_summary || '', publishedAt: r.published_at });
