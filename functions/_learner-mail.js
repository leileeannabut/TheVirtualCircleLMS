// 📬 Learner mail (not a routed endpoint). Automatic emails for CURRENT learners: trainees who have started (any progress
// signal, the same list the sign-up follow-through uses: _follow-through.js PROBES), and the welcome to a new one. No admin work:
//
//   welcome    once an account, the moment a trainee signs up (api/register.js, { only: username }): their username, the free
//              Suites and the way in. One that could not go out then, or an account an admin made, is sent by the next runs,
//              up to WELCOME_HOURS after the sign-up. Nobody who signed up before this first ran (state.welcomeFrom) is written to.
//   milestone  a Suite completed (access Passed, an admin's Mark passed), a certificate issued, work graded or released by an
//              admin (graded_at later than submitted_at; the automatic grade given on hand-in is not an event). One email per
//              event, never twice (the event's key is claimed). Everything one person has waiting goes in ONE email, and grades
//              wait GRADE_SETTLE_MINUTES after the last one so a batch released together arrives together. Only events from
//              the day this first ran (state.milestonesFrom) and at most LOOKBACK_DAYS old count: nothing old is dug up.
//   weekly     once a week, Monday from 9 AM Manila time (sent Monday to Wednesday if a limit held it back), to learners
//              active in the last 14 days: lessons opened, work handed in, scores released and certificates in the week
//              that just ended (Monday to Sunday, Manila), and the next lesson to open. Nothing to report: no email.
//   inactive   a learner with no activity (a sign-in, a page open, a lesson or tool opened, work handed in) for 7 days gets
//              "pick up where you left off" naming their last lesson and its Suite; again at 14 and 30 days; then it stops.
//              New activity resets the clock. A new cycle starts at most once every CYCLE_DAYS (45) days. Someone away
//              longer than MAX_IDLE_DAYS (90) is not written to.
//   announce   a Broadcast & Ping announcement with "Also email to learners" ticked (the default) goes to every approved
//              trainee (learners and those who have not started) who has not turned it off, in batches, once an address.
//
// RULES FOR ALL: only an account the follow-through calls "allowed in" (Approved, a Trainee, never an Admin, a trainer, the
// Master Account, a suspended or revoked account; a password of its own; a usable address). Someone still in the sign-up
// follow-through (no progress yet) gets none of the first three. Unsubscribes are kept everywhere: a per-kind switch and an
// "all" switch (learner_mail_prefs, by account and by address), and any earlier unsubscribe from our other emails. An address
// the mail service refused is never written to again (auto_mail_refused, shared with the follow-through).
// ONE A DAY: one automatic email an address a UTC day, across the follow-through and the first three kinds (announcements
// excepted). The database keeps it: auto_mail_day PRIMARY KEY (email, day) is claimed before anything is sent.
// SAFETY: claim, then send. learner_mail_sends PRIMARY KEY (username, kind, key) means one event, one week or one reminder
// step can never go twice, and two runs at once send once. A failed send gives its claims back (tried again later); a send
// that got no answer in time keeps them (never sent twice). Caps: PER_RUN personal emails a run, DAILY_CAP a day, and the
// follow-through and this together never more than ALL_DAILY_CAP a day; announcements ANNOUNCE_PER_RUN a run (one Postmark
// batch call) and ANNOUNCE_DAILY_CAP a day.
// SCHEDULE: the Auto Marketer's job 'learner_mail' (_growth-jobs.js), run right after the follow-through on the site's tick.
// It checks at most every MIN_GAP_MINUTES. The job's switch is in the Jobs list; one switch a kind is on the Growth page card.
//
// Tables (TRAINING_DB, made on first use and in schema.sql):
//   learner_mail_sends     (username, kind, key, email, day, sent_at, done 0 claimed | 1 sent | 2 refused)  PK (username, kind, key)
//   auto_mail_day          (email, day, username, kind, at)                                    PK (email, day)
//   auto_mail_refused      (email PK, username, at, source)
//   learner_mail_prefs     (username PK, email, off_all, off_inactive, off_weekly, off_milestone, off_announce, updated_at)
//   learner_inactive       (username PK, anchor, step, cycle_at, last_sent_at)
//   learner_announcements  (id, text, by, created_at, state queued|done|expired, sent, done_at)
//   learner_announce_sends (announcement_id, email, username, sent_at, done)                   PK (announcement_id, email)
import { marketingConfigured, sendMarketingEmail, sendMarketingBatch, GMAIL_LIMIT_NOTE } from './_email.js';
import { ensureGrowthTables, unsubToken, esc } from './_growth.js';
import { ensureLessonOpens } from './_lesson-opens.js';
import { accounts, allowedIn, cleanEmail, hello, signedUpAt, PROBES, SITE } from './_follow-through.js';
import { DECK_TRACKS } from './_deck-tracks.js';
import { lessonUnlocked } from './_paywall.js';
import { nicheOf } from './_niche.js';
import { issueFor } from './api/certificates.js';

export const KINDS = ['milestone', 'weekly', 'inactive', 'announce'];   // (the order a run looks at them in)
export const SWITCHES = ['welcome', ...KINDS];   // (each has its own switch; the welcome comes once, so it has no unsubscribe of its own, only "stop all")
export const WELCOME_HOURS = 48;
export const KIND_LABEL = { welcome: 'Welcome email', milestone: 'Milestones', weekly: 'Weekly progress summary', inactive: 'Inactive reminder', announce: 'Announcements' };
const STOP_LABEL = { milestone: 'milestone emails', weekly: 'weekly summaries', inactive: 'reminders when you have been away', announce: 'announcement emails' };
export const INACTIVE_DAYS = [7, 14, 30];
export const CYCLE_DAYS = 45;
export const MAX_IDLE_DAYS = 90;
export const PER_RUN = 10;
export const DAILY_CAP = 150;
export const ALL_DAILY_CAP = 250;
export const ANNOUNCE_PER_RUN = 100;
export const ANNOUNCE_DAILY_CAP = 1000;
export const ANNOUNCE_DAYS = 7;              // an announcement not sent out in this many days is dropped (old news)
export const MIN_GAP_MINUTES = 30;
export const GRADE_SETTLE_MINUTES = 20;
export const LOOKBACK_DAYS = 14;
export const WEEKLY = { weekday: 'Monday', hour: 9, lastDay: 'Wednesday', tz: 'Asia/Manila (UTC+8)' };
export const BUDGET_MS = 10000;
export const SEND_TIMEOUT_MS = 8000;
const MAX_FAILS = 3;
const STALE_CLAIM_MINUTES = 15;
const DAY = 86400000, MANILA = 8 * 3600000;
const STATE_KEY = 'learner_mail:state', KINDS_KEY = 'learner_mail:kinds';

export const LEARNER_TABLES = [
    `CREATE TABLE IF NOT EXISTS learner_mail_sends (username TEXT NOT NULL, kind TEXT NOT NULL, key TEXT NOT NULL, email TEXT NOT NULL, day TEXT NOT NULL, sent_at TEXT NOT NULL, done INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (username, kind, key))`,
    `CREATE INDEX IF NOT EXISTS learner_mail_sends_day ON learner_mail_sends (day, kind)`,
    `CREATE TABLE IF NOT EXISTS auto_mail_day (email TEXT NOT NULL, day TEXT NOT NULL, username TEXT, kind TEXT, at TEXT, PRIMARY KEY (email, day))`,
    `CREATE TABLE IF NOT EXISTS auto_mail_refused (email TEXT PRIMARY KEY, username TEXT, at TEXT, source TEXT)`,
    `CREATE TABLE IF NOT EXISTS learner_mail_prefs (username TEXT PRIMARY KEY, email TEXT, off_all INTEGER NOT NULL DEFAULT 0, off_inactive INTEGER NOT NULL DEFAULT 0, off_weekly INTEGER NOT NULL DEFAULT 0, off_milestone INTEGER NOT NULL DEFAULT 0, off_announce INTEGER NOT NULL DEFAULT 0, updated_at TEXT)`,
    `CREATE TABLE IF NOT EXISTS learner_inactive (username TEXT PRIMARY KEY, anchor TEXT, step INTEGER NOT NULL DEFAULT 0, cycle_at TEXT, last_sent_at TEXT)`,
    `CREATE TABLE IF NOT EXISTS learner_announcements (id INTEGER PRIMARY KEY AUTOINCREMENT, text TEXT NOT NULL, by TEXT, created_at TEXT NOT NULL, state TEXT NOT NULL DEFAULT 'queued', sent INTEGER NOT NULL DEFAULT 0, done_at TEXT)`,
    `CREATE TABLE IF NOT EXISTS learner_announce_sends (announcement_id INTEGER NOT NULL, email TEXT NOT NULL, username TEXT, sent_at TEXT NOT NULL, done INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (announcement_id, email))`
];
let made = false;
export async function ensureLearnerTables(db) {
    if (made) return;
    await ensureGrowthTables(db);
    for (const q of LEARNER_TABLES) await db.prepare(q).run();
    await ensureLessonOpens(db);
    made = true;
}

/* ------------------------------------------------------------------ small helpers */
const rows = async (stmt) => {
    try { return ((await stmt.all()).results) || []; }
    catch (e) { if (/no such table/i.test(String((e && e.message) || e))) return []; throw e; }
};
const marks = (list) => list.map(() => '?').join(', ');
const low = (s) => String(s == null ? '' : s).trim().toLowerCase();
// D1 keeps datetime('now') as "YYYY-MM-DD HH:MM:SS" (UTC) and the code's own times as ISO: both → ms (0 when missing)
export const ms = (v) => {
    if (!v) return 0;
    const s = String(v).trim();
    const t = Date.parse(/^\d{4}-\d\d-\d\d[ T]\d\d:\d\d(:\d\d(\.\d+)?)?$/.test(s) ? s.replace(' ', 'T') + 'Z' : s);
    return Number.isFinite(t) ? t : 0;
};
const isoOf = (t) => new Date(t).toISOString();
const isDeck = (slug) => !!slug && !/^(tool|program):/.test(slug);
const natural = (a, b) => String(a).localeCompare(String(b), 'en', { numeric: true });
const inTime = (promise, t) => {
    let h;
    return Promise.race([promise, new Promise((res) => { h = setTimeout(() => res({ ok: false, timeout: true, error: 'The mail service did not answer in time.' }), t); })]).finally(() => clearTimeout(h));
};
const fmtDay = (t) => new Date(t + MANILA).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

/* ------------------------------------------------------------------ the week (Manila time) */
// → { key: the Monday (Manila date) that starts the sending window, from, to: the week reported (ms), open: may it be sent now }
export function weekFor(nowMs) {
    const m = new Date(nowMs + MANILA), back = (m.getUTCDay() + 6) % 7;
    const monday = Date.UTC(m.getUTCFullYear(), m.getUTCMonth(), m.getUTCDate() - back) - MANILA;   // Monday 00:00 Manila, in UTC ms
    return { key: new Date(monday + MANILA).toISOString().slice(0, 10), from: monday - 7 * DAY, to: monday,
        open: nowMs >= monday + WEEKLY.hour * 3600000 && nowMs < monday + 3 * DAY };
}

/* ------------------------------------------------------------------ lessons: titles and Suites */
let lessonCache = null;
// → [{ slug, title, track }] from decks/data/index.json (the static asset), else the slugs in _deck-tracks.js
export async function lessons(env, base) {
    if (lessonCache) return lessonCache;
    let list = null;
    try {
        if (env.ASSETS && base) {
            const r = await env.ASSETS.fetch(new Request(base + '/decks/data/index.json'));
            if (r.ok) { const d = await r.json(); if (Array.isArray(d)) list = d.filter((x) => x && x.slug).map((x) => ({ slug: x.slug, title: String(x.title || x.slug), track: x.track || DECK_TRACKS[x.slug] || '', order: Number(x.order) || 0 })); }
        }
    } catch (e) { /* the fallback below */ }
    if (!list) list = Object.keys(DECK_TRACKS).map((slug) => ({ slug, title: slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()), track: DECK_TRACKS[slug] }));
    lessonCache = list;
    return list;
}
async function suiteNames(db) {
    const out = {};
    for (const r of await rows(db.prepare(`SELECT key, name FROM topics`))) out[r.key] = r.name;
    return out;
}
const suiteOf = (names, track) => names[track] || (track ? track.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()).replace(/\s+/g, ' ') + ' Suite' : '');

/* ------------------------------------------------------------------ switches and state */
export async function kindSwitches(db) {
    const on = Object.fromEntries(SWITCHES.map((k) => [k, true]));
    try { const r = await db.prepare(`SELECT value FROM growth_settings WHERE key = ?`).bind(KINDS_KEY).first(); if (r && r.value) Object.assign(on, JSON.parse(r.value)); } catch (e) { /* all on */ }
    for (const k of SWITCHES) on[k] = on[k] !== false;
    return on;
}
export async function setKind(db, kind, on) {
    if (!SWITCHES.includes(kind)) return false;
    await ensureLearnerTables(db);
    const cur = await kindSwitches(db);
    cur[kind] = !!on;
    await db.prepare(`INSERT INTO growth_settings (key, value, updated_at) VALUES (?, ?, datetime('now')) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`).bind(KINDS_KEY, JSON.stringify(cur)).run();
    return true;
}
async function readState(db) {
    try { const r = await db.prepare(`SELECT value FROM growth_settings WHERE key = ?`).bind(STATE_KEY).first(); return r && r.value ? JSON.parse(r.value) : {}; } catch (e) { return {}; }
}
async function writeState(db, state) {
    await db.prepare(`INSERT INTO growth_settings (key, value, updated_at) VALUES (?, ?, datetime('now')) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`)
        .bind(STATE_KEY, JSON.stringify(state)).run();
}

/* ------------------------------------------------------------------ the unsubscribe link */
// Signed over the username (one token for every kind, so the page can offer "stop all" too).
const tokenFor = (env, username) => unsubToken(env, { id: 'learner', email: username });
export const learnerUnsubUrl = async (env, base, username, kind) => `${base}/api/unsubscribe?u=${encodeURIComponent(username)}&k=${kind}&t=${await tokenFor(env, username)}`;
// /api/unsubscribe?u=<username>&k=<kind|all>&t=<token> → { ok, kind } (that kind, or everything, off from now on)
export async function unsubscribeLearner(env, username, kind, token) {
    const db = env.TRAINING_DB, k = kind === 'all' || KINDS.includes(kind) ? kind : 'all';
    if (!username) return { ok: false };
    const want = await tokenFor(env, username), got = String(token || '');
    if (got.length !== want.length) return { ok: false };
    let d = 0; for (let i = 0; i < want.length; i++) d |= want.charCodeAt(i) ^ got.charCodeAt(i);
    if (d !== 0) return { ok: false };
    await ensureLearnerTables(db);
    let email = '';
    try { const u = env.DB && await env.DB.prepare(`SELECT email FROM users WHERE username = ?`).bind(username).first(); email = cleanEmail(u && u.email); } catch (e) { /* by account only */ }
    const col = 'off_' + k;
    await db.prepare(`INSERT INTO learner_mail_prefs (username, email, ${col}, updated_at) VALUES (?, ?, 1, ?)
        ON CONFLICT(username) DO UPDATE SET ${col} = 1, email = COALESCE(excluded.email, learner_mail_prefs.email), updated_at = excluded.updated_at`).bind(username, email || null, new Date().toISOString()).run();
    return { ok: true, kind: k };
}

/* ------------------------------------------------------------------ who may get what */
// usernames (lower case) with any progress: one query a table, nothing per person
async function startedAll(db) {
    const hit = new Set();
    for (const [table, col, more] of PROBES) for (const r of await rows(db.prepare(`SELECT DISTINCT ${col} AS u FROM ${table} WHERE ${col} IS NOT NULL${more}`))) hit.add(low(r.u));
    return hit;
}
// → { byUser: Map lower(username) → Set(kind|'all'), byEmail: Map email → Set(kind|'all') }
async function offLists(db) {
    const byUser = new Map(), byEmail = new Map();
    const put = (m, k, v) => { if (!k) return; if (!m.has(k)) m.set(k, new Set()); m.get(k).add(v); };
    for (const r of await rows(db.prepare(`SELECT username, lower(email) AS e, off_all, off_inactive, off_weekly, off_milestone, off_announce FROM learner_mail_prefs`))) {
        for (const k of ['all', ...KINDS]) if (Number(r['off_' + k])) { put(byUser, low(r.username), k); put(byEmail, r.e, k); }
    }
    for (const r of await rows(db.prepare(`SELECT lower(email) AS e FROM growth_leads WHERE status = 'unsubscribed'`))) put(byEmail, r.e, 'all');
    for (const r of await rows(db.prepare(`SELECT lower(email) AS e FROM community_members WHERE emails_off = 1`))) put(byEmail, r.e, 'all');
    for (const r of await rows(db.prepare(`SELECT lower(email) AS e, username FROM signup_followup WHERE status IN ('unsubscribed', 'refused')`))) { put(byEmail, r.e, 'all'); put(byUser, low(r.username), 'all'); }
    for (const r of await rows(db.prepare(`SELECT lower(email) AS e FROM auto_mail_refused`))) put(byEmail, r.e, 'all');
    return { byUser, byEmail };
}
const isOff = (off, u, email, kind) => {
    const a = off.byUser.get(low(u.username)), b = off.byEmail.get(email);
    return !!((a && (a.has('all') || a.has(kind))) || (b && (b.has('all') || b.has(kind))));
};

// Everything a run needs to know about people, read once. → { all, allowed, learners, off }
async function people(env) {
    const db = env.TRAINING_DB;
    const all = await accounts(env);
    const allowed = all.filter(allowedIn);
    const started = await startedAll(db);
    const inSequence = new Set((await rows(db.prepare(`SELECT username FROM signup_followup WHERE status = 'active'`))).map((r) => low(r.username)));
    const learners = allowed.filter((u) => started.has(low(u.username)) && !inSequence.has(low(u.username)));
    return { all, allowed, learners, off: await offLists(db) };
}

// When each learner was last active (ms): a sign-in or page beat (DB.last_active), a lesson or tool opened, work handed in.
async function lastActivity(env) {
    const out = new Map(), put = (u, t) => { const k = low(u), v = ms(t); if (k && v > (out.get(k) || 0)) out.set(k, v); };
    if (env.DB) for (const r of await rows(env.DB.prepare(`SELECT username, last_at FROM last_active`))) put(r.username, r.last_at);
    for (const r of await rows(env.TRAINING_DB.prepare(`SELECT username, MAX(COALESCE(last_at, first_at)) AS at FROM lesson_opens GROUP BY username`))) put(r.username, r.at);
    for (const r of await rows(env.TRAINING_DB.prepare(`SELECT trainee_username AS username, MAX(submitted_at) AS at FROM submissions WHERE trainee_username IS NOT NULL GROUP BY trainee_username`))) put(r.username, r.at);
    return out;
}

// The last lesson a person opened (a real lesson, not a tool) → { slug, title, suite, track } | null; and the next one to open
async function lastLesson(env, base, username, names) {
    const list = await lessons(env, base);
    const opened = await rows(env.TRAINING_DB.prepare(`SELECT slug, COALESCE(last_at, first_at) AS at FROM lesson_opens WHERE username = ?`).bind(username));
    const decks = opened.filter((r) => isDeck(r.slug)).sort((a, b) => ms(b.at) - ms(a.at));
    if (!decks.length) return { last: null, opened: new Set(opened.map((r) => r.slug)) };
    const l = list.find((x) => x.slug === decks[0].slug) || { slug: decks[0].slug, title: decks[0].slug, track: DECK_TRACKS[decks[0].slug] || '' };
    return { last: { ...l, suite: suiteOf(names, l.track) }, opened: new Set(opened.map((r) => r.slug)) };
}
// The free lesson of the work they chose (_niche.js), while they have not opened it → { title, suite } | null
async function sampleWaiting(env, base, username, names) {
    try {
        const n = await nicheOf(env.TRAINING_DB, username);
        if (!n || !n.slug || await env.TRAINING_DB.prepare(`SELECT 1 AS x FROM lesson_opens WHERE username = ? AND slug = ?`).bind(username, n.slug).first()) return null;
        const l = (await lessons(env, base)).find((x) => x.slug === n.slug);
        return l ? { title: l.title, suite: suiteOf(names, n.track) } : null;
    } catch (e) { return null; }
}
async function nextLesson(env, base, username, names, info) {
    if (!info.last || !info.last.track) return null;
    const list = (await lessons(env, base)).filter((x) => x.track === info.last.track && !info.opened.has(x.slug)).sort((a, b) => (a.order || 0) - (b.order || 0) || natural(a.slug, b.slug));
    const session = { username, userType: 'Trainee' };
    for (const l of list.slice(0, 12)) {
        try { if (await lessonUnlocked(env, session, l.slug)) return { ...l, suite: suiteOf(names, l.track) }; } catch (e) { return null; }
    }
    return null;
}

/* ------------------------------------------------------------------ the emails */
const WHY = `You are receiving this because you are training with ${SITE}.`;
// → { subject, paras, list, button, link, after }
export function copyFor(kind, data, firstName) {
    const name = hello(firstName), hi = `Hi ${name || 'there'},`, menu = 'Open the course menu';
    const lessonLine = (l) => data.waiting ? `Your free lesson in the ${data.waiting.suite} is open and waiting: ${data.waiting.title}.` : l ? `Your last lesson was ${l.title}${l.suite ? ` in the ${l.suite}` : ''}. It is waiting right where you left it.` : 'Your training is waiting right where you left it.';
    if (kind === 'welcome') {
        return { subject: name ? `${name}, welcome to ${SITE}` : `Welcome to ${SITE}`, paras: [hi,
            `Welcome to ${SITE}! Your account is ready and you can start right away.`,
            `Your username is ${data.username}. Sign in with it and your password.`, 'Here is a good way to begin:'],
            list: ['Watch the five-minute welcome video. It opens when you sign in, and shows you how everything works.',
                'Start with our foundational training, the VA Foundational Suite. The whole Suite is free, and it covers the basics every virtual assistant needs.',
                'Then try the Communication Mastery Suite. It is free too.',
                'Choose the work you want to do. The first lesson of that Suite opens free, so you can try it before you pay.'],
            button: 'Start my first lesson', after: ['There are no batches and no deadlines, so go at your own pace. Even ten minutes today is a good start.', 'Questions? Just reply to this email.'] };
    }
    if (kind === 'inactive') {
        const step = data.step || 1, l = data.last;
        if (step === 1) return { subject: name ? `${name}, pick up where you left off` : 'Pick up where you left off', paras: [hi,
            'It has been about a week since we last saw you, so here is a friendly nudge.', lessonLine(l), 'Even ten minutes today keeps your progress going.'], button: menu };
        if (step === 2) return { subject: 'Your training is waiting for you', paras: [hi,
            'It has been two weeks since your last visit. That is completely fine, life gets busy.', lessonLine(l), 'When you are ready, one short session is all it takes to get back into it.'], button: menu };
        return { subject: name ? `${name}, we saved your place` : 'We saved your place', paras: [hi,
            'It has been about a month since your last visit, and your place is still saved.', lessonLine(l)], button: menu,
            after: ['This is the last reminder we will send for now. Whenever you come back, everything will be here.'] };
    }
    if (kind === 'weekly') {
        const s = data, list = [];
        if (s.lessons) list.push(`Lessons opened: ${s.lessons}`);
        if (s.tools) list.push(`Practice tools opened: ${s.tools}`);
        if (s.handedIn) list.push(`Work handed in: ${s.handedIn}`);
        if (s.scores && s.scores.length) {
            const avg = Math.round(s.scores.reduce((a, x) => a + (Number(x.score) || 0), 0) / s.scores.length);
            list.push(`Scores released: ${s.scores.length} (average ${avg}%)`);
            for (const x of s.scores.slice(0, 5)) list.push(`${x.title}: ${Math.round(Number(x.score) || 0)}%`);
        }
        for (const c of s.certificates || []) list.push(`Certificate earned: ${c}`);
        return { subject: name ? `${name}, your week in training` : 'Your week in training', paras: [hi, `Here is your week at ${SITE} (${s.range}).`], list,
            after: [s.next ? `Next up: ${s.next.title}${s.next.suite ? ` in the ${s.next.suite}` : ''}.` : 'Open the course menu to choose your next lesson.', 'Small steps every week add up. Keep going!'], button: menu };
    }
    if (kind === 'milestone') {
        const suites = data.suites || [], grades = data.grades || [], certs = data.certs || [];
        const paras = [hi], list = [];
        let subject, button = menu, link = null;
        for (const s of suites) {
            paras.push(`Congratulations! You have completed the ${s.suite}. That is a real achievement.`);
            if (s.code) paras.push(`Your certificate is ready. Its code is ${s.code}, and anyone can check it on our site.`);
        }
        for (const c of certs) paras.push(`Your certificate for the ${c.suite} is ready. Its code is ${c.code}, and anyone can check it on our site.`);
        const code = (suites.find((s) => s.code) || certs[0] || {}).code;
        if (code) { button = 'View my certificate'; link = `/certificate.html?code=${encodeURIComponent(code)}`; }
        if (grades.length) {
            paras.push(grades.length === 1 ? 'Your work has been reviewed and your score is in:' : 'Your work has been reviewed and your scores are in:');
            for (const g of grades.slice(0, 10)) list.push(`${g.title}: ${Math.round(Number(g.score) || 0)}%`);
            if (grades.length > 10) list.push(`and ${grades.length - 10} more`);
        }
        if (suites.length) subject = `You completed the ${suites[0].suite}!`;
        else if (certs.length) subject = `Your certificate is ready: ${certs[0].suite}`;
        else subject = grades.length === 1 ? `Your score is in: ${grades[0].title}` : `${grades.length} new scores are in`;
        return { subject, paras, list, button, link, after: ['Well done, and keep going.'] };
    }
    // announce
    return { subject: `News from ${SITE}`, paras: [hi, ...String(data.text || '').split(/\n{2,}/).map((p) => p.trim()).filter(Boolean)], button: menu };
}
// → { subject, text, html }. links: { all, kind } (unsubscribe URLs) or null for a test.
export function render(kind, data, firstName, base, links, { test = false } = {}) {
    const c = copyFor(kind, data, firstName), sign = `${SITE} team`, link = base + (c.link || '/programs.html');
    const why = kind === 'welcome' ? `You are receiving this because an account was made with this address at ${SITE}. If that was not you, you can ignore this email.` : WHY;
    const foot = test ? `${why} (This is a test: a real email carries the person's own one-click unsubscribe links here.)`
        : `${why} ${STOP_LABEL[kind] ? `Stop ${STOP_LABEL[kind]}: ${links.kind} . ` : ''}Stop all emails from us: ${links.all}`;
    const text = [...c.paras, (c.list || []).map((x) => `- ${x}`).join('\n'), `${c.button}: ${link}`, ...(c.after || []), sign].filter(Boolean).join('\n\n') + `\n\n--\n${foot}`;
    const p = (t) => `<p style="margin:0 0 14px">${esc(t).replace(/\n/g, '<br>')}</p>`;
    const html = `<div style="background:#f6f3ff;padding:20px 10px;font-family:Arial,Helvetica,sans-serif">
<div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e4e2f0;border-radius:14px;overflow:hidden">
<div style="background:#0f1b4d;border-bottom:3px solid #f5b915;padding:18px 26px;color:#ffd24d;font-size:18px;font-weight:bold;letter-spacing:.2px">${esc(SITE)}</div>
<div style="padding:24px 26px 10px;font-size:15px;line-height:1.6;color:#16214f">
${c.paras.map(p).join('')}${c.list && c.list.length ? `<ul style="margin:0 0 14px;padding-left:22px">${c.list.map((s) => `<li style="margin:0 0 6px">${esc(s)}</li>`).join('')}</ul>` : ''}
<p style="margin:22px 0"><a href="${esc(link)}" style="display:inline-block;background:#f5b915;color:#0f1b4d;font-weight:bold;text-decoration:none;padding:13px 26px;border-radius:999px">${esc(c.button)}</a></p>
${(c.after || []).map(p).join('')}${p(sign)}
</div>
<div style="padding:12px 26px 20px;border-top:1px solid #e4e2f0;font-size:12px;line-height:1.5;color:#6b7394">${esc(why)} ${test ? 'This is a test: a real email carries the person\'s own one-click unsubscribe links here.'
        : `${STOP_LABEL[kind] ? `<a href="${esc(links.kind)}" style="color:#2545d3">Stop ${esc(STOP_LABEL[kind])}</a> · ` : ''}<a href="${esc(links.all)}" style="color:#2545d3">Stop all emails from us</a>`}</div>
</div></div>`;
    return { subject: c.subject, text, html };
}
// Sample data for the admin's test email (nothing is read from or written to anyone's record).
export const SAMPLE = {
    welcome: { username: 'your_username' },
    inactive: { step: 1, last: { title: 'Case Management Training Part 2: Checking the File', suite: 'Case Management Suite' } },
    weekly: { range: 'Dec 7 to Dec 13', lessons: 3, tools: 1, handedIn: 2, scores: [{ title: 'Client Intake Quiz', score: 90 }, { title: 'Case Notes Activity', score: 85 }],
        certificates: [], next: { title: 'Case Management Training Part 3: Uninsured & Underinsured Claims', suite: 'Case Management Suite' } },
    milestone: { suites: [{ suite: 'Case Management Suite', code: 'TVC-ABCD-2345' }], grades: [{ title: 'Client Intake Quiz', score: 90 }, { title: 'Case Notes Activity', score: 85 }], certs: [] },
    announce: { text: 'New practice activities are now open in the Case Management Suite. Sign in to try them this week.' }
};
export async function sendTest(env, base, to, kind) {
    const addr = cleanEmail(to), k = SWITCHES.includes(kind) ? kind : '';
    if (!k) return { ok: false, error: 'Choose which email to test.' };
    if (!addr) return { ok: false, error: 'Type the email address the test should go to.' };
    if (!marketingConfigured(env)) return { ok: false, error: 'Email is not set up yet (add the Gmail script in Cloudflare: GMAIL_SCRIPT_URL and GMAIL_SCRIPT_SECRET; or Postmark), so no test can be sent.' };
    if (!base) return { ok: false, error: 'No site address yet: set the canonical URL (SEO tab).' };
    let data = SAMPLE[k];
    if (k === 'announce') { try { const r = await env.TRAINING_DB.prepare(`SELECT text FROM learner_announcements ORDER BY id DESC LIMIT 1`).first(); if (r && r.text) data = { text: r.text }; } catch (e) { /* the sample */ } }
    const m = render(k, data, '', base, null, { test: true });
    return sendMarketingEmail(env, { to: addr, subject: '[Test] ' + m.subject, text: m.text, html: m.html, unsubscribeUrl: undefined, tag: 'learner-test' });
}

/* ------------------------------------------------------------------ announcements: queued by /api/announcement */
export async function queueAnnouncement(env, text, by) {
    const db = env.TRAINING_DB, clean = String(text || '').trim().slice(0, 500);
    if (!db || !clean) return { queued: false };
    await ensureLearnerTables(db);
    // (the same words posted again within 10 minutes, e.g. a double click, are not sent twice)
    const recent = await db.prepare(`SELECT id FROM learner_announcements WHERE text = ? AND created_at > ? LIMIT 1`).bind(clean, new Date(Date.now() - 600000).toISOString()).first();
    if (recent) return { queued: false, duplicate: true, id: recent.id };
    const r = await db.prepare(`INSERT INTO learner_announcements (text, by, created_at, state) VALUES (?, ?, ?, 'queued')`).bind(clean, by || null, new Date().toISOString()).run();
    return { queued: true, id: r.meta && r.meta.last_row_id };
}

/* ------------------------------------------------------------------ the run */
// One run. → { status ok|skipped|error, note, changed, sent: { kind: n } }
// manual: "Run now" (no MIN_GAP_MINUTES wait). now, budgetMs, sendTimeoutMs: for the checks.
// only: a username that just signed up: their welcome and nothing else, outside the schedule (its state is left alone).
export async function runLearnerMail(env, base, { manual = false, only = '', now = new Date(), budgetMs = BUDGET_MS, sendTimeoutMs = SEND_TIMEOUT_MS } = {}) {
    const db = env.TRAINING_DB, began = Date.now();
    if (!db || !env.DB) return { status: 'skipped', note: 'No database.' };
    await ensureLearnerTables(db);
    const nowMs = now.getTime(), iso = now.toISOString(), day = iso.slice(0, 10);
    const before = await readState(db);
    if (!manual && !only && before.at && nowMs - Date.parse(before.at) < MIN_GAP_MINUTES * 60000) return { status: 'ok', note: 'Checked a short while ago.', changed: 0 };
    const state = { ...before, at: iso, by: manual ? 'run now' : 'schedule', fails: before.fails || {} };
    if (!state.milestonesFrom) state.milestonesFrom = iso;   // (milestones from before this first ran are never sent)
    if (!state.welcomeFrom) state.welcomeFrom = iso.slice(0, 19) + 'Z';   // (nor a welcome to anyone who signed up before it; sign-up times are kept to the second)
    const on = await kindSwitches(db);
    const sent = Object.fromEntries(SWITCHES.map((k) => [k, 0]));
    if (only) {
        const job = await db.prepare(`SELECT enabled FROM growth_jobs WHERE job = 'learner_mail'`).first().catch(() => null);
        if (!on.welcome || (job && !job.enabled) || !marketingConfigured(env) || !base) return { status: 'skipped', note: 'The welcome email is off, or email is not set up.', changed: 0, sent };
    }
    const finish = async (status, note, changed = 0) => {
        state.status = status; state.note = note;
        if (SWITCHES.some((k) => sent[k])) state.lastSentAt = iso;
        if (!only) await writeState(db, state).catch(() => {});
        return { status, note, changed, sent };
    };
    // announcements older than ANNOUNCE_DAYS are dropped whatever else happens (old news)
    await db.prepare(`UPDATE learner_announcements SET state = 'expired', done_at = ? WHERE state = 'queued' AND created_at < ?`).bind(iso, isoOf(nowMs - ANNOUNCE_DAYS * DAY)).run();
    if (!marketingConfigured(env)) {
        const q = ((await db.prepare(`SELECT COUNT(*) AS n FROM learner_announcements WHERE state = 'queued'`).first()) || {}).n || 0;
        return finish('skipped', `Email is not set up yet (add the Gmail script in Cloudflare: GMAIL_SCRIPT_URL and GMAIL_SCRIPT_SECRET; or Postmark), so nothing was sent.${q ? ` ${q} announcement(s) wait and go out once it is (within ${ANNOUNCE_DAYS} days of posting).` : ''}`);
    }
    if (!base) return finish('skipped', 'No site address yet: set the canonical URL (SEO tab) or open the Growth page once, so the emails can link back.');
    if (!SWITCHES.some((k) => on[k])) return finish('ok', 'Every kind of learner email is switched off.');

    const P = await people(env);
    const names = await suiteNames(db);
    const halt = { failed: '', stop: false, quota: false };   // (quota: the Gmail script's day is used up: the rest wait, not an error)
    const notes = [];

    /* ---- personal emails: milestone, weekly, inactive (one a person a day, shared with the follow-through) */
    const learnerToday = ((await db.prepare(`SELECT COUNT(*) AS n FROM (SELECT DISTINCT username, kind, sent_at FROM learner_mail_sends WHERE day = ? AND done <> 2)`).bind(day).first()) || {}).n || 0;
    const allToday = ((await db.prepare(`SELECT COUNT(*) AS n FROM auto_mail_day WHERE day = ?`).bind(day).first()) || {}).n || 0;
    let room = Math.max(0, Math.min(PER_RUN, DAILY_CAP - learnerToday, ALL_DAILY_CAP - allToday));
    const capped = room <= 0;
    const stale = isoOf(nowMs - STALE_CLAIM_MINUTES * 60000);
    const done = new Set();   // people emailed (or tried) this run
    let inARow = 0, own = 0, unsure = 0, refusedN = 0;
    const timeUp = () => Date.now() - began > budgetMs;
    let actCache = null;
    const activity = async () => actCache || (actCache = await lastActivity(env));

    // claim the day and the keys, send, and record. build(keys) → message. → 'sent' | 'busy' | 'taken' | 'refused' | 'failed' | 'timeout'
    const deliver = async (u, kind, keys, build) => {
        const email = cleanEmail(u.email);
        const d = await db.prepare(`INSERT OR IGNORE INTO auto_mail_day (email, day, username, kind, at) VALUES (?, ?, ?, ?, ?)`).bind(email, day, u.username, kind, iso).run();
        if (!(d.meta && d.meta.changes)) return 'busy';
        const got = [];
        for (const k of keys) {
            const c = await db.prepare(`INSERT OR IGNORE INTO learner_mail_sends (username, kind, key, email, day, sent_at, done) VALUES (?, ?, ?, ?, ?, ?, 0)`).bind(u.username, kind, k, email, day, iso).run();
            if (c.meta && c.meta.changes) got.push(k);
        }
        const release = async () => {
            for (const k of got) await db.prepare(`DELETE FROM learner_mail_sends WHERE username = ? AND kind = ? AND key = ? AND sent_at = ? AND done = 0`).bind(u.username, kind, k, iso).run();
            await db.prepare(`DELETE FROM auto_mail_day WHERE email = ? AND day = ? AND at = ? AND kind = ?`).bind(email, day, iso, kind).run();
        };
        if (!got.length) { await release(); return 'taken'; }
        const mark = async (v) => { for (const k of got) await db.prepare(`UPDATE learner_mail_sends SET done = ? WHERE username = ? AND kind = ? AND key = ?`).bind(v, u.username, kind, k).run(); };
        let m;
        try { m = await build(got); } catch (e) { await release(); throw e; }
        if (!m) { await release(); return 'taken'; }
        const links = { kind: await learnerUnsubUrl(env, base, u.username, kind), all: await learnerUnsubUrl(env, base, u.username, 'all') };
        const msg = render(kind, m, u.first_name, base, links);
        const r = await inTime(sendMarketingEmail(env, { to: email, subject: msg.subject, text: msg.text, html: msg.html, unsubscribeUrl: links.all, tag: 'learner-' + kind, log: { kind: 'learner-' + kind, username: u.username, ref: got.join(', ').slice(0, 80) } }), sendTimeoutMs);
        if (r.ok) { await mark(1); delete state.fails[u.username]; return 'sent'; }
        if (r.refused) {
            await mark(2);
            await db.prepare(`INSERT OR IGNORE INTO auto_mail_refused (email, username, at, source) VALUES (?, ?, ?, ?)`).bind(email, u.username, iso, 'learner-' + kind).run();
            return 'refused';
        }
        if (r.quota) { await release(); halt.quota = true; halt.stop = true; return 'quota'; }   // (nothing went out: tomorrow)
        halt.failed = r.error || 'The email could not be sent.';
        if (r.timeout) return 'timeout';   // (it may have gone out: the claims stay, never sent twice)
        await release();
        return 'failed';
    };
    const outcome = (u, kind, res) => {
        done.add(low(u.username));
        if (res === 'sent') { sent[kind]++; room--; inARow = 0; return; }
        if (res === 'refused') { refusedN++; inARow = 0; P.off.byEmail.set(cleanEmail(u.email), new Set(['all'])); return; }
        if (res === 'timeout') { halt.stop = true; return; }
        if (res === 'failed') {
            state.fails[u.username] = (state.fails[u.username] || 0) + 1;
            if (++inARow >= 2) halt.stop = true;
        }
    };
    const may = (u, kind) => !done.has(low(u.username)) && !isOff(P.off, u, cleanEmail(u.email), kind) && (state.fails[u.username] || 0) < MAX_FAILS;
    const going = () => room > 0 && !halt.stop && !timeUp();

    // 0. the welcome: accounts of the last WELCOME_HOURS that have not had it (only: the one that just signed up)
    if (on.welcome && !capped) {
        const fresh = P.allowed.filter((u) => (only ? u.username === only : signedUpAt(u) >= Date.parse(state.welcomeFrom) && nowMs - signedUpAt(u) < WELCOME_HOURS * 3600000) && may(u, 'welcome'));
        if (fresh.length) {
            const had = new Set((await rows(db.prepare(`SELECT username FROM learner_mail_sends WHERE kind = 'welcome' AND day >= ?`).bind(isoOf(nowMs - (WELCOME_HOURS + 24) * 3600000).slice(0, 10)))).map((r) => low(r.username)));
            for (const u of fresh.reverse()) {   // (oldest first)
                if (!going()) break;
                if (!had.has(low(u.username))) outcome(u, 'welcome', await deliver(u, 'welcome', ['signup'], async () => ({ username: u.username })));
            }
        }
    }
    if (only) return finish(halt.failed ? 'error' : 'ok', halt.failed || (sent.welcome ? 'The welcome email was sent.' : 'No welcome email was due.'), sent.welcome);

    // 1. milestones
    if (on.milestone && !capped) {
        const since = isoOf(Math.max(Date.parse(state.milestonesFrom), nowMs - LOOKBACK_DAYS * DAY));
        const learnerBy = new Map(P.learners.map((u) => [low(u.username), u]));
        const ev = new Map();   // lower(username) → { u, suites: [], grades: [], certs: [], latestGrade }
        const of = (name) => { const k = low(name), u = learnerBy.get(k); if (!u) return null; if (!ev.has(k)) ev.set(k, { u, suites: [], grades: [], certs: [], latestGrade: 0, first: Infinity }); return ev.get(k); };
        const passed = await rows(db.prepare(`SELECT a.trainee_username AS u, a.topic_key AS k, a.decided_at AS at, t.name FROM trainee_topic_access a LEFT JOIN topics t ON t.key = a.topic_key
            WHERE lower(a.status) = 'passed' AND datetime(a.decided_at) >= datetime(?)`).bind(since));
        for (const r of passed) { const e = of(r.u); if (e) { e.suites.push({ key: 'suite:' + r.k, topic: r.k, suite: r.name || suiteOf(names, r.k) }); e.first = Math.min(e.first, ms(r.at)); } }
        const graded = await rows(db.prepare(`SELECT id, trainee_username AS u, activity_title AS title, score, graded_at AS at FROM submissions
            WHERE status = 'Graded' AND graded_at IS NOT NULL AND datetime(graded_at) >= datetime(?) AND datetime(graded_at) > datetime(submitted_at)`).bind(since));
        for (const r of graded) { const e = of(r.u); if (e) { e.grades.push({ key: 'grade:' + r.id, title: r.title || 'Activity', score: r.score }); e.latestGrade = Math.max(e.latestGrade, ms(r.at)); e.first = Math.min(e.first, ms(r.at)); } }
        const certs = await rows(db.prepare(`SELECT code, username AS u, suite_name, topic_key, issued_at AS at FROM certificates WHERE datetime(issued_at) >= datetime(?)`).bind(since));
        for (const r of certs) { const e = of(r.u); if (e) { e.certs.push({ key: 'cert:' + r.code, code: r.code, topic: r.topic_key, suite: r.suite_name || suiteOf(names, r.topic_key) }); e.first = Math.min(e.first, ms(r.at)); } }
        // what was sent (or claimed) already is not news
        const list = [...ev.values()].filter((e) => may(e.u, 'milestone'));
        if (list.length) {
            const claimed = new Set();
            for (let i = 0; i < list.length; i += 90) {
                const part = list.slice(i, i + 90).map((e) => e.u.username);
                for (const r of await rows(db.prepare(`SELECT username, key FROM learner_mail_sends WHERE kind = 'milestone' AND username IN (${marks(part)})`).bind(...part))) claimed.add(low(r.username) + '|' + r.key);
            }
            for (const e of list) {
                const fresh = (x) => !claimed.has(low(e.u.username) + '|' + x.key);
                // (a certificate whose Suite was already announced was in that email)
                e.certs = e.certs.filter((c) => fresh(c) && !claimed.has(low(e.u.username) + '|suite:' + c.topic));
                e.suites = e.suites.filter(fresh); e.grades = e.grades.filter(fresh);
            }
        }
        const ready = list.filter((e) => (e.suites.length || e.grades.length || e.certs.length)
            && !(e.grades.length && nowMs - e.latestGrade < GRADE_SETTLE_MINUTES * 60000)).sort((a, b) => a.first - b.first);
        const waiting = list.filter((e) => e.grades.length && nowMs - e.latestGrade < GRADE_SETTLE_MINUTES * 60000).length;
        if (waiting) notes.push(`${waiting} learner(s) have grades just released: their email waits ${GRADE_SETTLE_MINUTES} minutes so a batch goes together`);
        for (const e of ready) {
            if (!going()) break;
            // a Suite just passed gets its certificate now (api/certificates.js issues it the first time anyone asks)
            if (e.suites.length) {
                try {
                    const mine = await issueFor(env, e.u.username);
                    for (const s of e.suites) { const c = mine.find((x) => x.suiteKey === s.topic); if (c) { s.code = c.code; s.certKey = 'cert:' + c.code; } }
                } catch (err) { /* the email still goes, without the code */ }
            }
            const covered = (c) => e.suites.some((x) => x.topic === c.topic);
            const keys = [...new Set([...e.suites.map((x) => x.key), ...e.suites.map((x) => x.certKey).filter(Boolean), ...e.certs.map((c) => c.key), ...e.grades.map((g) => g.key)])];
            const res = await deliver(e.u, 'milestone', keys, async (got) => {
                const has = new Set(got);
                const m = { suites: e.suites.filter((x) => has.has(x.key)), certs: e.certs.filter((c) => !covered(c) && has.has(c.key)), grades: e.grades.filter((g) => has.has(g.key)) };
                return m.suites.length || m.certs.length || m.grades.length ? m : null;
            });
            outcome(e.u, 'milestone', res);
        }
    }

    // 2. the weekly summary
    const wk = weekFor(nowMs);
    if (on.weekly && !capped && wk.open && going()) {
        const act = await activity();
        const from = isoOf(wk.from), to = isoOf(wk.to);
        const opens = await rows(db.prepare(`SELECT username, slug FROM lesson_opens WHERE (first_at >= ? AND first_at < ?) OR (last_at >= ? AND last_at < ?)`).bind(from, to, from, to));
        const handed = await rows(db.prepare(`SELECT trainee_username AS u, COUNT(*) AS n FROM submissions WHERE datetime(submitted_at) >= datetime(?) AND datetime(submitted_at) < datetime(?) GROUP BY trainee_username`).bind(from, to));
        const scores = await rows(db.prepare(`SELECT trainee_username AS u, activity_title AS title, score FROM submissions WHERE status = 'Graded' AND score IS NOT NULL AND datetime(graded_at) >= datetime(?) AND datetime(graded_at) < datetime(?) ORDER BY graded_at`).bind(from, to));
        const certs = await rows(db.prepare(`SELECT username AS u, suite_name FROM certificates WHERE datetime(issued_at) >= datetime(?) AND datetime(issued_at) < datetime(?)`).bind(from, to));
        const sum = new Map(), of = (n) => { const k = low(n); if (!sum.has(k)) sum.set(k, { lessons: 0, tools: 0, handedIn: 0, scores: [], certificates: [] }); return sum.get(k); };
        for (const r of opens) { if (isDeck(r.slug)) of(r.username).lessons++; else of(r.username).tools++; }
        for (const r of handed) of(r.u).handedIn += Number(r.n) || 0;
        for (const r of scores) of(r.u).scores.push({ title: r.title || 'Activity', score: r.score });
        for (const r of certs) of(r.u).certificates.push(r.suite_name || 'a Suite');
        const sentWeek = new Set((await rows(db.prepare(`SELECT username FROM learner_mail_sends WHERE kind = 'weekly' AND key = ?`).bind(wk.key))).map((r) => low(r.username)));
        const range = `${fmtDay(wk.from)} to ${fmtDay(wk.to - 1)}`;
        let empty = 0;
        for (const u of P.learners) {
            if (!going()) break;
            const k = low(u.username);
            if (sentWeek.has(k) || !may(u, 'weekly')) continue;
            const s = sum.get(k);
            const recent = (act.get(k) || 0) >= wk.to - 14 * DAY;
            // nothing to report this week: no email (and someone not seen in 14 days hears only about scores released to them)
            if (!s || !(s.lessons || s.tools || s.handedIn || s.scores.length || s.certificates.length) || !(recent || s.scores.length)) { empty++; continue; }
            const res = await deliver(u, 'weekly', [wk.key], async () => {
                const info = await lastLesson(env, base, u.username, names);
                return { ...s, range, next: await nextLesson(env, base, u.username, names, info) };
            });
            outcome(u, 'weekly', res);
        }
        if (empty) state.weeklySkipped = { week: wk.key, n: empty };
    }

    // 3. the inactive reminder
    if (on.inactive && !capped && going()) {
        const act = await activity();
        const st = new Map((await rows(db.prepare(`SELECT * FROM learner_inactive`))).map((r) => [low(r.username), r]));
        for (const u of P.learners) {
            if (!going()) break;
            const k = low(u.username), L = act.get(k) || 0;
            if (!L || !may(u, 'inactive')) continue;
            const idle = (nowMs - L) / DAY;
            if (idle < INACTIVE_DAYS[0] || idle > MAX_IDLE_DAYS) continue;
            const anchor = isoOf(L);
            let s = st.get(k) || { username: u.username, anchor: null, step: 0, cycle_at: null };
            if (s.anchor !== anchor) s = { ...s, anchor, step: 0 };   // new activity since: the clock starts again
            let want = 0; INACTIVE_DAYS.forEach((d, i) => { if (idle >= d) want = i + 1; });
            if (want <= s.step) continue;
            if (s.step === 0 && s.cycle_at && nowMs - ms(s.cycle_at) < CYCLE_DAYS * DAY) continue;   // (one cycle every 45 days at most)
            const key = `${anchor}#${want}`;
            const save = (step, at) => db.prepare(`INSERT INTO learner_inactive (username, anchor, step, cycle_at, last_sent_at) VALUES (?, ?, ?, ?, ?)
                ON CONFLICT(username) DO UPDATE SET anchor = excluded.anchor, step = excluded.step, cycle_at = excluded.cycle_at, last_sent_at = excluded.last_sent_at`)
                .bind(u.username, anchor, step, s.step === 0 ? at : s.cycle_at, at).run();
            // claimed already (another run, or one that was cut off): taken as sent once it is old, never sent twice
            const mine = await db.prepare(`SELECT sent_at, done FROM learner_mail_sends WHERE username = ? AND kind = 'inactive' AND key = ?`).bind(u.username, key).first();
            if (mine) { if (mine.done === 1 || mine.done === 2 || mine.sent_at < stale) { await save(want, mine.sent_at); if (mine.done === 0) unsure++; } continue; }
            const res = await deliver(u, 'inactive', [key], async () => ({ step: want, last: (await lastLesson(env, base, u.username, names)).last, waiting: await sampleWaiting(env, base, u.username, names) }));
            // (a send with no answer keeps its claim and is never sent again; once the claim is old it is taken as sent, above)
            if (res === 'sent' || res === 'refused') await save(want, iso);
            outcome(u, 'inactive', res);
        }
    }

    /* ---- 4. announcements: batches, once an address, not one-a-day */
    let annNote = '';
    if (on.announce && !halt.stop) {
        const queued = await rows(db.prepare(`SELECT * FROM learner_announcements WHERE state = 'queued' ORDER BY id`));
        const annToday = ((await db.prepare(`SELECT COUNT(*) AS n FROM learner_announce_sends WHERE sent_at >= ? AND done <> 2`).bind(day).first()) || {}).n || 0;
        let aroom = Math.max(0, Math.min(ANNOUNCE_PER_RUN, ANNOUNCE_DAILY_CAP - annToday));
        // (oldest account first: one address, one email)
        const byAddr = new Map();
        for (const u of [...P.allowed].reverse()) { const e = cleanEmail(u.email); if (!byAddr.has(e)) byAddr.set(e, u); }
        for (const a of queued) {
            if (aroom <= 0 || halt.stop || timeUp()) break;
            const have = new Set((await rows(db.prepare(`SELECT email FROM learner_announce_sends WHERE announcement_id = ?`).bind(a.id))).map((r) => r.email));
            const todo = [...byAddr.entries()].filter(([e, u]) => !have.has(e) && !isOff(P.off, u, e, 'announce'));
            if (!todo.length) { await db.prepare(`UPDATE learner_announcements SET state = 'done', done_at = ? WHERE id = ? AND state = 'queued'`).bind(iso, a.id).run(); continue; }
            const claimed = [];
            for (const [e, u] of todo.slice(0, aroom)) {
                const c = await db.prepare(`INSERT OR IGNORE INTO learner_announce_sends (announcement_id, email, username, sent_at, done) VALUES (?, ?, ?, ?, 0)`).bind(a.id, e, u.username, iso).run();
                if (c.meta && c.meta.changes) claimed.push([e, u]);
            }
            if (!claimed.length) continue;
            const msgs = [];
            for (const [e, u] of claimed) {
                const links = { kind: await learnerUnsubUrl(env, base, u.username, 'announce'), all: await learnerUnsubUrl(env, base, u.username, 'all') };
                const m = render('announce', { text: a.text }, u.first_name, base, links);
                msgs.push({ to: e, subject: m.subject, text: m.text, html: m.html, unsubscribeUrl: links.all });
            }
            const r = await inTime(sendMarketingBatch(env, msgs, 'learner-announce'), sendTimeoutMs * 2);
            if (r.ok) {
                const bad = new Set(r.refused || []);
                // (the Gmail script sends a few at a time: the ones at the end that did not go are given back for the next run)
                const unsent = r.unsent || 0, went = claimed.length - unsent;
                for (const [e] of claimed.slice(went)) await db.prepare(`DELETE FROM learner_announce_sends WHERE announcement_id = ? AND email = ? AND sent_at = ? AND done = 0`).bind(a.id, e, iso).run();
                for (let i = 0; i < went; i++) {
                    const [e, u] = claimed[i];
                    await db.prepare(`UPDATE learner_announce_sends SET done = ? WHERE announcement_id = ? AND email = ?`).bind(bad.has(i) ? 2 : 1, a.id, e).run();
                    if (bad.has(i)) { refusedN++; await db.prepare(`INSERT OR IGNORE INTO auto_mail_refused (email, username, at, source) VALUES (?, ?, ?, 'learner-announce')`).bind(e, u.username, iso).run(); P.off.byEmail.set(e, new Set(['all'])); }
                }
                const n = went - bad.size;
                sent.announce += n; aroom -= went;
                await db.prepare(`UPDATE learner_announcements SET sent = sent + ? WHERE id = ?`).bind(n, a.id).run();
                if (unsent) { annNote = ` ${todo.length - went} more announcement email(s) go out on the next runs.`; aroom = 0; }
                else if (todo.length <= claimed.length) await db.prepare(`UPDATE learner_announcements SET state = 'done', done_at = ? WHERE id = ? AND state = 'queued'`).bind(iso, a.id).run();
                else annNote = ` ${todo.length - claimed.length} more announcement email(s) go out on the next runs.`;
            } else if (r.quota) {
                await db.prepare(`DELETE FROM learner_announce_sends WHERE announcement_id = ? AND sent_at = ? AND done = 0`).bind(a.id, iso).run();
                halt.quota = true; halt.stop = true;
            } else {
                halt.failed = r.error || 'The announcement could not be sent.';
                if (!r.timeout) await db.prepare(`DELETE FROM learner_announce_sends WHERE announcement_id = ? AND sent_at = ? AND done = 0`).bind(a.id, iso).run();
                halt.stop = true;
            }
        }
    }

    // a person whose sends failed MAX_FAILS times on runs where others went through is stopped, like a refused address
    const total = SWITCHES.reduce((a, k) => a + sent[k], 0);
    for (const [name, n] of Object.entries(state.fails)) {
        if (n >= MAX_FAILS && total) {
            const u = P.allowed.find((x) => x.username === name);
            if (u) await db.prepare(`INSERT OR IGNORE INTO auto_mail_refused (email, username, at, source) VALUES (?, ?, ?, 'failed')`).bind(cleanEmail(u.email), name, iso).run();
            delete state.fails[name]; own++;
        }
    }
    if (halt.failed && !halt.stop && total) halt.failed = '';   // (one address's own trouble while the rest went through)
    const bits = SWITCHES.filter((k) => sent[k]).map((k) => `${KIND_LABEL[k].toLowerCase()}: ${sent[k]}`);
    const off = SWITCHES.filter((k) => !on[k]).map((k) => KIND_LABEL[k].toLowerCase());
    let note = (total ? `${total} email(s) sent (${bits.join(', ')}).` : 'No learner emails due.')
        + (refusedN ? ` ${refusedN} address(es) refused and never written to again.` : '') + (own ? ` ${own} address(es) stopped after ${MAX_FAILS} failed tries.` : '')
        + (unsure ? ` ${unsure} earlier email(s) could not be confirmed and were not sent again.` : '')
        + (capped ? ` Today's limit is reached (${DAILY_CAP} learner emails, ${ALL_DAILY_CAP} automatic emails in all); the rest go tomorrow.` : '')
        + (halt.quota ? ' ' + GMAIL_LIMIT_NOTE : '') + (notes.length ? ' ' + notes.join('; ') + '.' : '') + annNote + (off.length ? ` Switched off: ${off.join(', ')}.` : '');
    if (halt.failed) return finish('error', `${total} email(s) sent, then stopped on an error and will try again later: ${halt.failed}`, total);
    return finish('ok', note.trim(), total + refusedN + unsure);
}

/* ------------------------------------------------------------------ the admin's summary (read only) */
export async function summary(env) {
    const db = env.TRAINING_DB;
    await ensureLearnerTables(db);
    const day = new Date().toISOString().slice(0, 10);
    const count = async (q, ...a) => ((await db.prepare(q).bind(...a).first()) || {}).n || 0;
    // (an email is one claim time for one person: a milestone email may carry several events)
    const emails = async (kind, more = '', ...a) => count(`SELECT COUNT(*) AS n FROM (SELECT DISTINCT username, sent_at FROM learner_mail_sends WHERE kind = ? AND done = 1${more})`, kind, ...a);
    const on = await kindSwitches(db);
    const job = await db.prepare(`SELECT enabled FROM growth_jobs WHERE job = 'learner_mail'`).first().catch(() => null);
    const state = await readState(db);
    const kinds = {};
    for (const k of SWITCHES) {
        if (k === 'announce') kinds[k] = { on: on[k], sent: await count(`SELECT COUNT(*) AS n FROM learner_announce_sends WHERE done = 1`), today: await count(`SELECT COUNT(*) AS n FROM learner_announce_sends WHERE done = 1 AND sent_at >= ?`, day) };
        else kinds[k] = { on: on[k], sent: await emails(k), today: await emails(k, ' AND day = ?', day) };
    }
    kinds.announce.queued = await count(`SELECT COUNT(*) AS n FROM learner_announcements WHERE state = 'queued'`);
    kinds.announce.posts = await count(`SELECT COUNT(*) AS n FROM learner_announcements`);
    const prefs = await db.prepare(`SELECT SUM(off_all) AS a, SUM(off_inactive) AS i, SUM(off_weekly) AS w, SUM(off_milestone) AS m, SUM(off_announce) AS n FROM learner_mail_prefs`).first().catch(() => null) || {};
    return {
        on: job ? !!job.enabled : true,
        email: marketingConfigured(env),
        kinds,
        unsubscribed: { all: prefs.a || 0, inactive: prefs.i || 0, weekly: prefs.w || 0, milestone: prefs.m || 0, announce: prefs.n || 0 },
        refused: await count(`SELECT COUNT(*) AS n FROM auto_mail_refused`),
        unconfirmed: await count(`SELECT COUNT(*) AS n FROM learner_mail_sends WHERE done = 0 AND sent_at < ?`, isoOf(Date.now() - STALE_CLAIM_MINUTES * 60000)),
        sentToday: await count(`SELECT COUNT(*) AS n FROM auto_mail_day WHERE day = ?`, day),
        limits: { perRun: PER_RUN, perDay: DAILY_CAP, allPerDay: ALL_DAILY_CAP, announcePerRun: ANNOUNCE_PER_RUN, announcePerDay: ANNOUNCE_DAILY_CAP, everyMinutes: MIN_GAP_MINUTES },
        schedule: { weekly: `${WEEKLY.weekday}s from ${WEEKLY.hour} AM Manila time (sent by ${WEEKLY.lastDay} if a limit held it back)`, inactive: INACTIVE_DAYS, cycleDays: CYCLE_DAYS, maxIdleDays: MAX_IDLE_DAYS },
        last: { at: state.at || null, by: state.by || null, status: state.status || null, note: state.note || null, lastSentAt: state.lastSentAt || null }
    };
}
