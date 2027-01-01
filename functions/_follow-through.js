// 🔔 The sign-up follow-through (not a routed endpoint). People who signed up, are allowed in, and have NOT started yet get a short
// series of friendly emails, sent by themselves, and the same nudge on the course menu when they sign in. No admin work.
//
// WHO: an account in users (env.DB) with status 'Approved' (the only status that is let in: login.js, requireSession), a Trainee
//      (never an Admin, never the Master Account), a usable email, and a password of its own (an account an admin made that still
//      waits for its first password has not signed up yet). Pending, Rejected and Suspended accounts never match; a revoked
//      account has no row. This is right whether a sign-up starts as Pending or is active at once.
// NO PROGRESS YET: none of these holds a row for the username (TRAINING_DB; each table is read on its own, a table that is not
//      made yet counts as empty, any other database error ends the run with nothing sent):  lesson_opens (a lesson, a practice
//      tool, a program or the flash cards was opened: _lesson-opens.js), submissions, simulator_results, calsim_records,
//      gcal_reviews, gcal_drafts, gcal_activity_checks, drafting_drafts, certificates, a program marked Passed.
//      Signing in alone is not progress (a person who signs in and leaves is exactly who this is for); it counts as "came back".
// NOT FOR SUBSCRIBERS: an account that paid, has the Full Suite, or was given access AND has signed in is left out (status 'subscribed'). The
//      emails are about the free lesson, which is the wrong note for a customer, and their course record is kept elsewhere.
// ONE ADDRESS, ONE SEQUENCE: users.email is not unique and never confirmed, so every limit is kept by address too. Only the
//      oldest account on an address is taken in (the others: 'duplicate'); an unsubscribe or a refused address stops every
//      account on that address; an address never gets more than STEPS emails in all, and never two within 20 hours.
// WHEN: 4 emails, each a different note. Email 1 once the account is 2 days old, then 3, 5 and 11 days after the one before
//      (about day 2, 5, 10 and 21). People who signed up before this existed enter on the first runs and start at email 1.
//      After that first backlog, an account that only now became allowed in (approved late, or its first password just set)
//      waits 2 days from that moment, so nobody is told "you have not started" minutes after being let in.
// IT STOPS FOR GOOD when progress is seen, the person subscribes, the person unsubscribes (or unsubscribed from our other emails
//      with that address), the mail service refuses the address, the account is no longer allowed in, or the 4 emails are done.
// SAFETY, kept by the database and not by the code path: before an email goes out its row is claimed in signup_followup_sends,
//      PRIMARY KEY (username, step) so a step can never go twice, and UNIQUE (email, day) so one address never gets two in a
//      day. Two runs at once send once. The claim is marked done (1) only when the mail service said yes; refused is 2. A send
//      that failed gives its claim back and is tried again on a later run (the row goes to the back for an hour; after
//      MAX_FAILS failed tries on runs where other addresses went through, it is stopped). A claim whose run was cut off, or
//      whose send got no answer in time, is never sent again: it stays not done and the admin card shows it as "unconfirmed".
//      Never more than PER_RUN a run and DAILY_CAP a day, and a run stops claiming after BUDGET_MS, so a backlog goes out over days.
// SCHEDULE: the Auto Marketer's job 'followup' (functions/_growth-jobs.js), run first by the site's throttled tick
//      (_growth-tick.js) and by the optional outside cron. It checks at most every MIN_GAP_MINUTES. Its switch is the job's
//      switch on the Growth page.
//
// Tables (TRAINING_DB, made on first use and in schema.sql):
//   signup_followup       (id, username UNIQUE, email, step 0..4 sent so far,
//                          status active|progress|already|subscribed|duplicate|unsubscribed|refused|finished|gone,
//                          enrolled_at, next_at, last_sent_at, checked_at, stopped_at, stop_reason, returned_at, fail_count)
//   signup_followup_sends (username, step, email, day, sent_at, done 0 claimed | 1 sent | 2 refused)
import { marketingConfigured, sendMarketingEmail, GMAIL_LIMIT_NOTE } from './_email.js';
import { ensureGrowthTables, unsubToken, esc } from './_growth.js';
import { ensureLessonOpens, LESSON_OPENS_SQL } from './_lesson-opens.js';
import { DECK_FREE, DECK_TRACKS } from './_deck-tracks.js';

export const SITE = 'The Virtual Circle';
export const GAP_DAYS = [2, 3, 5, 11];      // email 1: days after sign-up; emails 2 to 4: days after the email before
export const STEPS = GAP_DAYS.length;       // the hard cap: 4 emails an account, and 4 an address, ever
export const PER_RUN = 10;                  // emails a run
export const DAILY_CAP = 100;               // emails a day (UTC)
export const ENROL_PER_RUN = 150;           // new people taken into the sequence a run
export const MIN_GAP_MINUTES = 30;          // a scheduled run does nothing if the last one was this recent
export const MAX_FAILS = 3;                 // failed tries (on runs where other addresses went through) before a row is stopped
export const BUDGET_MS = 15000;             // a run claims no new email once it has been going this long (the tick is cut at about 30 s)
export const SEND_TIMEOUT_MS = 8000;        // the longest one send waits for the mail service
const ADDRESS_GAP_HOURS = 20;               // one address never gets two emails closer than this
const RETRY_MINUTES = 60;                   // a row whose send failed goes to the back of the queue for this long
const STALE_CLAIM_MINUTES = 15;             // a claim this old that was never confirmed is taken as sent (never sent twice)
const DAY = 86400000;
export const FREE_TRACK = 'FREE UPSKILL PROGRAMS';
export const FREE_LESSON = 'Articulation Training';
const STATE_KEY = 'followup:state';
const STARTED = new Set(['progress', 'already', 'subscribed']);   // statuses that mean "no nudge, on the site either"

export const FOLLOWUP_TABLES = [
    `CREATE TABLE IF NOT EXISTS signup_followup (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT NOT NULL UNIQUE, email TEXT NOT NULL, step INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'active', enrolled_at TEXT, next_at TEXT, last_sent_at TEXT, checked_at TEXT, stopped_at TEXT, stop_reason TEXT, returned_at TEXT, fail_count INTEGER NOT NULL DEFAULT 0)`,
    `CREATE INDEX IF NOT EXISTS signup_followup_due ON signup_followup (status, next_at)`,
    `CREATE TABLE IF NOT EXISTS signup_followup_sends (username TEXT NOT NULL, step INTEGER NOT NULL, email TEXT NOT NULL, day TEXT NOT NULL, sent_at TEXT NOT NULL, done INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (username, step), UNIQUE (email, day))`,
    `CREATE INDEX IF NOT EXISTS signup_followup_sends_email ON signup_followup_sends (email)`
];
// Columns added after the tables were first made: added to a table that lacks them, safe to repeat.
const FOLLOWUP_COLUMNS = [['signup_followup', 'fail_count', 'INTEGER NOT NULL DEFAULT 0'], ['signup_followup_sends', 'done', 'INTEGER NOT NULL DEFAULT 0']];
let made = false;
export async function ensureFollowUpTables(db) {
    if (made) return;
    await ensureGrowthTables(db);
    for (const q of FOLLOWUP_TABLES.slice(0, 3)) await db.prepare(q).run();
    for (const [table, col, type] of FOLLOWUP_COLUMNS) {
        try { await db.prepare(`SELECT ${col} FROM ${table} LIMIT 1`).first(); }
        catch (e) { try { await db.prepare(`ALTER TABLE ${table} ADD COLUMN ${col} ${type}`).run(); } catch (e2) { /* added meanwhile */ } }
    }
    await db.prepare(FOLLOWUP_TABLES[3]).run();
    await db.prepare(AUTO_DAY_SQL).run();
    await ensureLessonOpens(db);
    made = true;
}
export { LESSON_OPENS_SQL };

// A table that is not made yet reads as empty. Any other error is thrown: "the database did not answer" must never read as
// "this person has no progress" or "this address never unsubscribed".
const rows = async (stmt) => {
    try { return ((await stmt.all()).results) || []; }
    catch (e) { if (/no such table/i.test(String((e && e.message) || e))) return []; throw e; }
};
const marks = (list) => list.map(() => '?').join(', ');
const chunks = (list, n) => { const out = []; for (let i = 0; i < list.length; i += n) out.push(list.slice(i, i + n)); return out; };
export const low = (s) => String(s == null ? '' : s).trim().toLowerCase();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const cleanEmail = (v) => { const e = low(v); return e.length <= 200 && EMAIL_RE.test(e) ? e : ''; };

/* ------------------------------------------------------------------ who is in */
// One account row → true when it signed up and is allowed in (see WHO above).
export function allowedIn(u) {
    if (!u || !u.username || low(u.username) === 'masterlei') return false;
    if (u.status !== 'Approved') return false;
    if ((u.user_type || 'Trainee') !== 'Trainee') return false;
    if (u.unset) return false;
    return !!cleanEmail(u.email);
}
// Every account that is not an Admin (no password hash is read: only whether it is still the "choose a password" marker).
export async function accounts(env) {
    // (a failed read throws and ends the run: an empty answer would read as "every account was removed")
    return ((await env.DB.prepare(`SELECT id, username, first_name, last_name, batch_id, email, status, user_type, created_at,
        CASE WHEN password LIKE 'set-password:%' THEN 1 ELSE 0 END AS unset FROM users WHERE COALESCE(user_type, 'Trainee') <> 'Admin' ORDER BY id DESC`).all()).results) || [];
}
// users.created_at is UTC text without a zone ('2026-01-02 03:04:05'); a missing or odd date reads as "long ago".
export function signedUpAt(u) {
    const s = String((u && u.created_at) || '').trim();
    const t = Date.parse(s.replace(' ', 'T') + (/Z|[+-]\d\d:?\d\d$/.test(s) ? '' : 'Z'));
    return Number.isFinite(t) ? t : 0;
}

/* ------------------------------------------------------------------ progress, and who is a subscriber */
// (the cheapest and most likely first: nudgeFor asks for it alone before the rest)
export const PROBES = [
    ['lesson_opens', 'username', ''], ['submissions', 'trainee_username', ''], ['simulator_results', 'username', ''], ['calsim_records', 'username', ''],
    ['gcal_reviews', 'username', ''], ['gcal_drafts', 'username', ''], ['gcal_activity_checks', 'username', ''], ['drafting_drafts', 'username', ''],
    ['certificates', 'username', ''], ['trainee_topic_access', 'trainee_username', ` AND lower(status) IN ('passed', 'suspended-passed')`]
];
// Paid, or holding something unlocked (read only: the payments and unlock code is not touched).
const GIVEN = [
    ['trainee_topic_access', 'trainee_username', ` AND lower(status) IN ('approved', 'suspended')`],
    // (not the free lesson that comes with choosing a niche, functions/_niche.js: that is not a purchase)
    ['trainee_lesson_access', 'trainee_username', ` AND lower(status) = 'approved' AND COALESCE(decided_by, '') <> 'free-sample'`]
];
const PAID = [
    ['suite_access', 'trainee_username', ` AND lower(status) IN ('approved', 'passed')`],
    ['payments', 'username', ` AND status = 'Verified' AND amount > 0`]
];
async function matching(db, probes, users) {
    const hit = new Set(), names = [...new Set(users.map((u) => u && u.username).filter(Boolean))];
    for (const part of chunks(names, 90)) {
        await Promise.all(probes.map(async ([table, col, more]) => {
            for (const r of await rows(db.prepare(`SELECT DISTINCT ${col} AS u FROM ${table} WHERE ${col} IN (${marks(part)})${more}`).bind(...part))) hit.add(low(r.u));
        }));
    }
    return hit;
}
// Of these accounts, the usernames (lower case) that have started. → Set
export const withProgress = (env, users) => matching(env.TRAINING_DB, PROBES, users);
// Of these accounts, the usernames (lower case) that paid or hold an unlocked training, Suite or lesson. → Set
// Access an admin gave by hand, with no payment, to someone who has never signed in is not a subscription: nobody told them it was
// open, so they are exactly who the emails are for. Once they sign in, it counts.
export async function subscribers(env, users) {
    const set = await matching(env.TRAINING_DB, PAID, users);
    const given = await matching(env.TRAINING_DB, GIVEN, users.filter((u) => u && !set.has(low(u.username))));
    if (given.size) for (const n of await matching(env.DB, [['last_active', 'username', '']], users.filter((u) => u && given.has(low(u.username))))) set.add(n);
    return set;
}

/* ------------------------------------------------------------------ the unsubscribe link (signed with the Growth suite's own key) */
// Signed over the row id and the username, so the link keeps working if the person changes their email address.
const tokenFor = (env, row) => unsubToken(env, { id: 'followup-' + row.id, email: row.username });
export const followUnsubUrl = async (env, base, row) => `${base}/api/unsubscribe?f=${row.id}&t=${await tokenFor(env, row)}`;
// /api/unsubscribe?f=<id>&t=<token> → true when the link was right (and the emails are off from now on, for that ADDRESS:
// every other account that uses it is stopped too)
export async function unsubscribeFollowUp(env, id, token) {
    const db = env.TRAINING_DB;
    await ensureFollowUpTables(db);
    const row = await db.prepare(`SELECT id, username, email, status FROM signup_followup WHERE id = ?`).bind(id).first();
    if (!row) return false;
    const want = await tokenFor(env, row), got = String(token || '');
    if (got.length !== want.length) return false;
    let d = 0; for (let i = 0; i < want.length; i++) d |= want.charCodeAt(i) ^ got.charCodeAt(i);
    if (d !== 0) return false;
    const now = new Date().toISOString();
    await db.prepare(`UPDATE signup_followup SET status = 'unsubscribed', next_at = NULL, stopped_at = ?, stop_reason = 'Unsubscribed with the link' WHERE id = ? AND status <> 'unsubscribed'`).bind(now, row.id).run();
    // the same address on other accounts: by the address on each row, and by the address each account has now (it may have
    // been changed since the row was written)
    let current = '';
    try { const u = env.DB && await env.DB.prepare(`SELECT email FROM users WHERE username = ?`).bind(row.username).first(); current = cleanEmail(u && u.email); } catch (e) { /* the address on the row is enough */ }
    const addrs = [...new Set([cleanEmail(row.email), current].filter(Boolean))];
    if (addrs.length) {
        let names = [];
        try { names = ((await env.DB.prepare(`SELECT username FROM users WHERE lower(trim(email)) IN (${marks(addrs)}) LIMIT 80`).bind(...addrs).all()).results || []).map((r) => r.username); } catch (e) { /* the next run stops them */ }
        await db.prepare(`UPDATE signup_followup SET status = 'unsubscribed', next_at = NULL, stopped_at = ?, stop_reason = 'Unsubscribed on another account with this email address'
            WHERE id <> ? AND status = 'active' AND (lower(email) IN (${marks(addrs)})${names.length ? ` OR username IN (${marks(names)})` : ''})`).bind(now, row.id, ...addrs, ...names).run();
    }
    return true;
}
// Addresses (lower case) that must get nothing more → Map address → [{ username | null, status, reason }]:
// a funnel lead who unsubscribed, a Circle member with emails off, and any follow-through row on that address that was
// unsubscribed or refused (the caller leaves out the person's own row).
async function addressesOff(db, emails) {
    const off = new Map(), put = (e, v) => off.set(e, [...(off.get(e) || []), v]);
    for (const part of chunks([...new Set(emails.filter(Boolean))], 90)) {
        for (const r of await rows(db.prepare(`SELECT lower(email) AS e FROM growth_leads WHERE status = 'unsubscribed' AND lower(email) IN (${marks(part)})`).bind(...part))) put(r.e, { username: null, status: 'unsubscribed', reason: 'Unsubscribed from our other emails' });
        for (const r of await rows(db.prepare(`SELECT lower(email) AS e FROM community_members WHERE emails_off = 1 AND lower(email) IN (${marks(part)})`).bind(...part))) put(r.e, { username: null, status: 'unsubscribed', reason: 'Unsubscribed from our other emails' });
        // (📬 the learner emails: "stop all emails from us", and an address the mail service refused there: _learner-mail.js)
        for (const r of await rows(db.prepare(`SELECT lower(email) AS e FROM learner_mail_prefs WHERE off_all = 1 AND lower(email) IN (${marks(part)})`).bind(...part))) put(r.e, { username: null, status: 'unsubscribed', reason: 'Unsubscribed from our other emails' });
        for (const r of await rows(db.prepare(`SELECT lower(email) AS e FROM auto_mail_refused WHERE lower(email) IN (${marks(part)})`).bind(...part))) put(r.e, { username: null, status: 'refused', reason: 'The mail service refuses this address (seen on another email)' });
        for (const r of await rows(db.prepare(`SELECT lower(email) AS e, username, status FROM signup_followup WHERE status IN ('unsubscribed', 'refused') AND lower(email) IN (${marks(part)})`).bind(...part))) {
            put(r.e, { username: r.username, status: r.status, reason: r.status === 'refused' ? 'The mail service refuses this address (seen on another account)' : 'Unsubscribed on another account with this email address' });
        }
    }
    return off;
}

/* ------------------------------------------------------------------ the four emails */
// Greeted by first name only when it looks like a name (the address was typed at sign-up and never confirmed).
export function hello(firstName) {
    const n = String(firstName == null ? '' : firstName).trim();
    return n && n.length <= 40 && /^[\p{L}\p{M}][\p{L}\p{M} .'’-]*$/u.test(n) && !/[\p{L}\p{M}]{3,}\.[\p{L}\p{M}]{2,}/u.test(n) ? n : '';
}
// step 1..4 → { subject, paras: [text], steps: [text] | null, button }
export function emailCopy(step, firstName) {
    const name = hello(firstName), hi = `Hi ${name || 'there'},`;
    if (step === 1) return {
        subject: name ? `${name}, your free foundational training is open` : 'Your free foundational training is open',
        paras: [hi,
            `Thank you for signing up with ${SITE}. Your account is ready, and our foundational training is now open to you as a full free Suite: the VA Foundational Suite. Every lesson in it is free, from your first day as a VA to getting paid as a freelancer.`,
            `The Communication Mastery Suite is free too. When you sign in, a five-minute video shows you how everything works.`,
            `You can also choose the work you want to do, such as immigration, customer support, medical offices or lemon law, and try the first lesson of that Suite free.`],
        button: 'Start my free Suite',
        after: [`If you have already started, well done, and you can ignore this note.`]
    };
    if (step === 2) return {
        subject: 'Start in five minutes: three small steps',
        paras: [hi, `Getting started takes about five minutes. Here is all you need to do:`],
        steps: ['Sign in with the username and password you chose when you signed up. The welcome video shows you around, or you can skip it.',
            'Tell the Front Desk what kind of work you want to do. The first lesson of that Suite opens free.',
            'Press "Start lesson 1". The whole VA Foundational Suite is free, and you can read it or listen to it at your own pace.'],
        button: 'Go to the course menu',
        after: [`You can stop at any slide and come back later. There is no deadline and no test at the door.`, `If you have already started, you can ignore this note.`]
    };
    if (step === 3) return {
        subject: 'What you get from training with us',
        paras: [hi,
            `A quick note on what is inside ${SITE}, in case it helps you decide where to begin.`,
            `You learn the real work of a virtual assistant, and then you practise it on the same kinds of tools a firm hands its VAs: an email inbox, calendars, mock calls and case files. Every practice activity gets feedback, and every Suite you finish earns a certificate.`,
            `The best first step is the VA Foundational Suite, our foundational training. The whole Suite is free: the lessons, the practice and the checks. Start with lesson 1 and see how it feels before you choose anything else.`],
        button: 'Start the free Suite',
        after: [`If you have already started, you can ignore this note.`]
    };
    return {
        subject: name ? `${name}, a last note from us` : 'A last note from us',
        paras: [hi,
            `This is the last reminder we will send about getting started, so you will not hear about it from us again.`,
            `Your account stays open, and our foundational training, the VA Foundational Suite, is open to you free. Whenever the time is right for you, sign in and it will be there.`],
        button: 'Open the course menu',
        after: [`We wish you the very best on your VA journey.`]
    };
}
const WHY = `You are receiving this because you signed up for an account at ${SITE}.`;
export function emailParts(step, firstName, link, unsub, { test = false } = {}) {
    const c = emailCopy(step, firstName), sign = `${SITE} team`;
    const list = c.steps ? c.steps.map((s, i) => `${i + 1}. ${s}`).join('\n') : '';
    const foot = test ? `${WHY} (This is a test: a real email carries the person's own one-click unsubscribe link here.)` : `${WHY} Unsubscribe: ${unsub}`;
    const text = [...c.paras, list, `${c.button}: ${link}`, ...(c.after || []), sign].filter(Boolean).join('\n\n') + `\n\n--\n${foot}`;
    const p = (t) => `<p style="margin:0 0 14px">${esc(t)}</p>`;
    const html = `<div style="background:#f6f3ff;padding:20px 10px;font-family:Arial,Helvetica,sans-serif">
<div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e4e2f0;border-radius:14px;overflow:hidden">
<div style="background:#0f1b4d;border-bottom:3px solid #f5b915;padding:18px 26px;color:#ffd24d;font-size:18px;font-weight:bold;letter-spacing:.2px">${esc(SITE)}</div>
<div style="padding:24px 26px 10px;font-size:15px;line-height:1.6;color:#16214f">
${c.paras.map(p).join('')}${c.steps ? `<ol style="margin:0 0 14px;padding-left:22px">${c.steps.map((s) => `<li style="margin:0 0 6px">${esc(s)}</li>`).join('')}</ol>` : ''}
<p style="margin:22px 0"><a href="${esc(link)}" style="display:inline-block;background:#f5b915;color:#0f1b4d;font-weight:bold;text-decoration:none;padding:13px 26px;border-radius:999px">${esc(c.button)}</a></p>
${(c.after || []).map(p).join('')}${p(sign)}
</div>
<div style="padding:12px 26px 20px;border-top:1px solid #e4e2f0;font-size:12px;line-height:1.5;color:#6b7394">${esc(WHY)} ${test ? 'This is a test: a real email carries the person\'s own one-click unsubscribe link here.' : `<a href="${esc(unsub)}" style="color:#2545d3">Unsubscribe with one click</a>.`}</div>
</div></div>`;
    return { subject: c.subject, text, html };
}
// One email to the address the admin typed, to look at. Nothing is recorded and no account is touched.
export async function sendTest(env, base, to, step) {
    const addr = cleanEmail(to), n = Math.min(STEPS, Math.max(1, parseInt(step, 10) || 1));
    if (!addr) return { ok: false, error: 'Type the email address the test should go to.' };
    if (!marketingConfigured(env)) return { ok: false, error: 'Email is not set up yet (add the Gmail script in Cloudflare: GMAIL_SCRIPT_URL and GMAIL_SCRIPT_SECRET; or Postmark), so no test can be sent.' };
    if (!base) return { ok: false, error: 'No site address yet: set the canonical URL (SEO tab).' };
    const m = emailParts(n, '', `${base}/programs.html`, '', { test: true });
    return sendMarketingEmail(env, { to: addr, subject: '[Test] ' + m.subject, text: m.text, html: m.html, unsubscribeUrl: undefined, tag: 'followup-test' });
}

/* ------------------------------------------------------------------ the run */
// (kept in growth_settings under the job's own key; _learner-mail.js keeps its own the same way)
export async function readState(db, key = STATE_KEY) {
    try { const r = await db.prepare(`SELECT value FROM growth_settings WHERE key = ?`).bind(key).first(); return r && r.value ? JSON.parse(r.value) : {}; } catch (e) { return {}; }
}
export async function writeState(db, state, key = STATE_KEY) {
    await db.prepare(`INSERT INTO growth_settings (key, value, updated_at) VALUES (?, ?, datetime('now')) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`)
        .bind(key, JSON.stringify(state)).run();
}
const stop = (db, row, status, reason, now, back) => db.prepare(`UPDATE signup_followup SET status = ?, next_at = NULL, stopped_at = ?, stop_reason = ?, checked_at = ?,
    returned_at = CASE WHEN ? = 1 AND last_sent_at IS NOT NULL AND returned_at IS NULL THEN ? ELSE returned_at END WHERE id = ? AND status = 'active'`).bind(status, now, reason, now, back ? 1 : 0, now, row.id).run();
const afterSend = (db, row, step, at, nowMs) => {
    const last = step >= STEPS, next = last ? null : new Date(nowMs + GAP_DAYS[step] * DAY).toISOString();
    return db.prepare(`UPDATE signup_followup SET step = ?, last_sent_at = ?, next_at = ?, fail_count = 0, status = CASE WHEN ? = 1 THEN 'finished' ELSE status END,
        stopped_at = CASE WHEN ? = 1 THEN ? ELSE stopped_at END, stop_reason = CASE WHEN ? = 1 THEN 'All ${STEPS} emails sent' ELSE stop_reason END WHERE id = ? AND step < ?`)
        .bind(step, at, next, last ? 1 : 0, last ? 1 : 0, at, last ? 1 : 0, row.id, step).run();
};
const unclaim = async (db, row, step, iso) => {
    await db.prepare(`DELETE FROM signup_followup_sends WHERE username = ? AND step = ? AND sent_at = ? AND done = 0`).bind(row.username, step, iso).run();
    await db.prepare(`DELETE FROM auto_mail_day WHERE username = ? AND at = ? AND kind = ?`).bind(row.username, iso, 'followup-' + step).run();
};
// 📬 One automatic email an address a day, shared with the learner emails (_learner-mail.js): the day is claimed in
// auto_mail_day (PRIMARY KEY (email, day)) too. → false when that address already had one today (this one waits).
export const AUTO_DAY_SQL = `CREATE TABLE IF NOT EXISTS auto_mail_day (email TEXT NOT NULL, day TEXT NOT NULL, username TEXT, kind TEXT, at TEXT, PRIMARY KEY (email, day))`;
const claimDay = async (db, row, step, email, day, iso) => {
    const r = await db.prepare(`INSERT OR IGNORE INTO auto_mail_day (email, day, username, kind, at) VALUES (?, ?, ?, ?, ?)`).bind(email, day, row.username, 'followup-' + step, iso).run();
    return !!(r.meta && r.meta.changes);
};
// The shared mail helper has no time limit of its own. A send that got no answer in time may still have gone out, so it is
// never treated as "not sent": its claim stays (see SAFETY above).
const inTime = (promise, ms) => {
    let t;
    return Promise.race([promise, new Promise((res) => { t = setTimeout(() => res({ ok: false, timeout: true, error: 'The mail service did not answer in time.' }), ms); })]).finally(() => clearTimeout(t));
};

// One run. → { status ok|skipped|error, note, changed, sent, stopped, enrolled, waiting }
// manual: "Run now" on the Growth page (no MIN_GAP_MINUTES wait). now, budgetMs, sendTimeoutMs: for the checks.
export async function runFollowThrough(env, base, { manual = false, now = new Date(), budgetMs = BUDGET_MS, sendTimeoutMs = SEND_TIMEOUT_MS } = {}) {
    const db = env.TRAINING_DB, began = Date.now();
    if (!db || !env.DB) return { status: 'skipped', note: 'No database.' };
    await ensureFollowUpTables(db);
    const nowMs = now.getTime(), iso = now.toISOString(), day = iso.slice(0, 10);
    const before = await readState(db);
    if (!manual && before.at && nowMs - Date.parse(before.at) < MIN_GAP_MINUTES * 60000) return { status: 'ok', note: 'Checked a short while ago.', changed: 0 };

    // 1. new people come in (newest sign-ups first; a backlog over several runs). Someone who has already started, a
    //    subscriber, and a second account on an address are written down as such and never enter the sequence.
    const all = await accounts(env), byName = new Map(all.map((u) => [u.username, u]));
    const have = new Set((((await db.prepare(`SELECT username FROM signup_followup`).all()).results) || []).map((r) => r.username));
    const owner = new Map();   // address → the oldest allowed-in account that uses it (all is newest first)
    for (const u of all) if (allowedIn(u)) owner.set(cleanEmail(u.email), u.username);
    const candidates = all.filter((u) => allowedIn(u) && !have.has(u.username)), fresh = candidates.slice(0, ENROL_PER_RUN);
    // (the first backlog starts now; after it, an account older than the last run has only just become allowed in: it waits 2 days from now)
    const backlog = !before.backlogDone, prev = before.at ? Date.parse(before.at) : 0;
    const firstAt = (u) => { const born = signedUpAt(u); return new Date(!backlog && born < prev ? nowMs + GAP_DAYS[0] * DAY : Math.max(nowMs, born + GAP_DAYS[0] * DAY)).toISOString(); };
    const begun = fresh.length ? await withProgress(env, fresh) : new Set();
    const paying = fresh.length ? await subscribers(env, fresh.filter((u) => !begun.has(low(u.username)))) : new Set();
    let enrolled = 0;
    const aside = { already: 0, subscribed: 0, duplicate: 0 };
    const place = (u) => {
        const n = low(u.username), email = cleanEmail(u.email);
        if (begun.has(n)) return { status: 'already', reason: 'Had already started' };
        if (paying.has(n)) return { status: 'subscribed', reason: 'Subscribed' };
        if (owner.get(email) !== u.username) return { status: 'duplicate', reason: 'Another account uses this email address' };
        return { status: 'active', reason: null };
    };
    for (const part of chunks(fresh, 12)) {
        const placed = part.map((u) => ({ u, ...place(u) }));
        const r = await db.prepare(`INSERT OR IGNORE INTO signup_followup (username, email, step, status, enrolled_at, next_at, stopped_at, stop_reason) VALUES ${part.map(() => `(?, ?, 0, ?, ?, ?, ?, ?)`).join(', ')}`)
            .bind(...placed.flatMap(({ u, status, reason }) => [u.username, cleanEmail(u.email), status, iso, status === 'active' ? firstAt(u) : null, status === 'active' ? null : iso, reason])).run();
        if (r.meta && r.meta.changes) for (const { status } of placed) { if (status === 'active') enrolled++; else aside[status]++; }
    }
    const backlogDone = !!before.backlogDone || candidates.length <= ENROL_PER_RUN;

    // (written down as a subscriber before, for access given by hand, but they have never signed in: they come in after all)
    const aside0 = (await rows(db.prepare(`SELECT * FROM signup_followup WHERE status = 'subscribed' AND step = 0 AND last_sent_at IS NULL ORDER BY checked_at IS NOT NULL, checked_at, id LIMIT 30`))).filter((r) => allowedIn(byName.get(r.username)));
    if (aside0.length) {
        const who = aside0.map((r) => byName.get(r.username)), busy = await withProgress(env, who), pays = await subscribers(env, who);
        for (const r of aside0) {
            const n = low(r.username), back = !busy.has(n) && !pays.has(n) && owner.get(cleanEmail(byName.get(r.username).email)) === r.username;
            await db.prepare(back ? `UPDATE signup_followup SET status = 'active', next_at = ?, stopped_at = NULL, stop_reason = NULL WHERE id = ? AND status = 'subscribed'`
                : `UPDATE signup_followup SET checked_at = ? WHERE id = ?`).bind(iso, r.id).run();
            if (back) enrolled++;
        }
    }

    // 2. who to look at this run: everyone whose next email is due, and the people not looked at for the longest
    const due = await rows(db.prepare(`SELECT * FROM signup_followup WHERE status = 'active' AND next_at IS NOT NULL AND next_at <= ? ORDER BY next_at, id LIMIT ?`).bind(iso, PER_RUN * 3));
    const seen = new Set(due.map((r) => r.id));
    const others = (await rows(db.prepare(`SELECT * FROM signup_followup WHERE status = 'active' ORDER BY checked_at IS NOT NULL, checked_at, id LIMIT 30`))).filter((r) => !seen.has(r.id));
    const look = [...due, ...others];
    const stopped = { progress: 0, subscribed: 0, gone: 0, unsubscribed: 0, refused: 0, finished: 0 };
    let sent = 0, failed = '', unsure = 0, own = 0;

    // 3. they stop: the account is no longer allowed in, they started, they subscribed, or the address said no
    const live = [];
    for (const r of look) {
        const u = byName.get(r.username);
        if (allowedIn(u)) { live.push(r); continue; }
        await stop(db, r, 'gone', u ? (u.status === 'Approved' ? 'No usable email address' : `Account is ${u.status || 'not active'}`) : 'Account removed', iso, false);
        stopped.gone++;
    }
    const people = live.map((r) => byName.get(r.username));
    const started = await withProgress(env, people);
    const paid = await subscribers(env, people.filter((u) => !started.has(low(u.username))));
    const off = await addressesOff(db, people.map((u) => cleanEmail(u.email)));
    const ready = [];
    for (const r of live) {
        const u = byName.get(r.username), email = cleanEmail(u.email);
        // (the address on the row follows the account's: the address-wide rules read it)
        if (email !== r.email) await db.prepare(`UPDATE signup_followup SET email = ? WHERE id = ?`).bind(email, r.id).run();
        if (started.has(low(r.username))) { await stop(db, r, 'progress', 'Started the training', iso, true); stopped.progress++; continue; }
        if (paid.has(low(r.username))) { await stop(db, r, 'subscribed', 'Subscribed', iso, true); stopped.subscribed++; continue; }
        const no = (off.get(email) || []).find((o) => o.username !== r.username);
        if (no) { await stop(db, r, no.status, no.reason, iso, false); stopped[no.status]++; continue; }
        if (r.step >= STEPS) { await stop(db, r, 'finished', `All ${STEPS} emails sent`, iso, false); stopped.finished++; continue; }
        if (seen.has(r.id)) ready.push({ row: r, user: u, email });
    }
    if (look.length) {
        for (const part of chunks(look.map((r) => r.id), 90)) await db.prepare(`UPDATE signup_followup SET checked_at = ? WHERE id IN (${marks(part)})`).bind(iso, ...part).run();
    }

    // 4. the emails
    const configured = marketingConfigured(env);
    let capNote = '', gmailFull = false;
    if (configured && base && ready.length) {
        // (a refused address does not use up the day's limit)
        const today = await db.prepare(`SELECT COUNT(*) AS n FROM signup_followup_sends WHERE day = ? AND done <> 2`).bind(day).first();
        let room = Math.min(PER_RUN, Math.max(0, DAILY_CAP - ((today && today.n) || 0)));
        if (!room) capNote = ` Today's limit of ${DAILY_CAP} emails is reached; the rest go tomorrow.`;
        const stale = new Date(nowMs - STALE_CLAIM_MINUTES * 60000).toISOString(), recent = new Date(nowMs - ADDRESS_GAP_HOURS * 3600000).toISOString();
        const broke = [];   // rows whose send failed this run
        let inARow = 0, halted = false;
        for (const { row, user, email } of ready) {
            if (room <= 0) break;
            if (Date.now() - began > budgetMs) { capNote += ' The run reached its time limit; the rest go out on the next runs.'; break; }
            const step = row.step + 1;
            // this very email is claimed already (by another run, or by a run that never finished)
            const mine = await db.prepare(`SELECT sent_at, done FROM signup_followup_sends WHERE username = ? AND step = ?`).bind(row.username, step).first();
            if (mine) {
                if (mine.done === 2) { await stop(db, row, 'refused', 'The mail service refuses this address', iso, false); stopped.refused++; }
                else if (mine.done === 1) await afterSend(db, row, step, mine.sent_at, Date.parse(mine.sent_at));
                // never confirmed (the run was cut off, or the mail service gave no answer): taken as sent after a while, so the
                // person moves on and is never sent the same email twice. The admin card counts it as unconfirmed.
                else if (mine.sent_at < stale) { await afterSend(db, row, step, mine.sent_at, Date.parse(mine.sent_at)); unsure++; }
                continue;
            }
            // what this address has had so far, from any account
            const a = await db.prepare(`SELECT COUNT(*) AS n, MAX(CASE WHEN username <> ? THEN sent_at END) AS other FROM signup_followup_sends WHERE email = ?`).bind(row.username, email).first() || {};
            if ((a.n || 0) >= STEPS) { await stop(db, row, 'finished', `This address has had ${STEPS} emails already`, iso, false); stopped.finished++; continue; }
            if (a.other && a.other > recent) {   // another account on this address was emailed less than 20 hours ago: this one waits
                await db.prepare(`UPDATE signup_followup SET next_at = ? WHERE id = ? AND status = 'active'`).bind(new Date(Date.parse(a.other) + ADDRESS_GAP_HOURS * 3600000).toISOString(), row.id).run();
                continue;
            }
            // the claim: one row a (username, step), one a (email, day). Nobody else can send this one now.
            const claim = await db.prepare(`INSERT OR IGNORE INTO signup_followup_sends (username, step, email, day, sent_at, done) VALUES (?, ?, ?, ?, ?, 0)`).bind(row.username, step, email, day, iso).run();
            if (!(claim.meta && claim.meta.changes)) continue;   // (another run has it, or this address had one today)
            // (a learner email went to this address today: this one goes on a later day)
            if (!(await claimDay(db, row, step, email, day, iso))) { await unclaim(db, row, step, iso); continue; }
            // (the row as it is now: another run may have stopped or moved it since it was read)
            const cur = await db.prepare(`SELECT step, status FROM signup_followup WHERE id = ?`).bind(row.id).first();
            if (!cur || cur.status !== 'active' || cur.step !== row.step) { await unclaim(db, row, step, iso); continue; }
            const unsub = await followUnsubUrl(env, base, row);
            const m = emailParts(step, user.first_name, `${base}/programs.html`, unsub);
            const r = await inTime(sendMarketingEmail(env, { to: email, subject: m.subject, text: m.text, html: m.html, unsubscribeUrl: unsub, tag: 'followup-' + step, log: { kind: 'followup-' + step, username: row.username, ref: `email ${step} of ${STEPS}` } }), sendTimeoutMs);
            if (r.ok) {
                await db.prepare(`UPDATE signup_followup_sends SET done = 1 WHERE username = ? AND step = ?`).bind(row.username, step).run();
                await afterSend(db, row, step, iso, nowMs);
                sent++; room--; inARow = 0; if (step >= STEPS) stopped.finished++;
                continue;
            }
            if (r.refused) {   // (the claim stays, marked refused: never tried again, and not counted as sent)
                await db.prepare(`UPDATE signup_followup_sends SET done = 2 WHERE username = ? AND step = ?`).bind(row.username, step).run();
                await stop(db, row, 'refused', 'The mail service refuses this address', iso, false); stopped.refused++; inARow = 0;
                continue;
            }
            // (the Gmail script's day is used up: nothing went out, the claim goes back, and the rest wait for tomorrow; not an error)
            if (r.quota) { await unclaim(db, row, step, iso); gmailFull = true; break; }
            failed = r.error || 'The email could not be sent.';
            if (r.timeout) { halted = true; break; }   // (it may have gone out: the claim stays, and the run ends here)
            // not sent: the claim goes back so a later run tries again. One failure may be this address's own trouble, so the
            // next person is still tried; two in a row is the mail service or the set-up, and the run stops.
            await unclaim(db, row, step, iso);
            broke.push(row);
            if (++inARow >= 2) { halted = true; break; }
        }
        // a row that failed goes to the back for a while, so it cannot hold up everyone behind it. When other addresses went
        // through on this run the trouble is its own: counted, and after MAX_FAILS such tries it is stopped.
        const later = new Date(nowMs + RETRY_MINUTES * 60000).toISOString();
        for (const row of broke) {
            if (sent && (row.fail_count || 0) + 1 >= MAX_FAILS) { await stop(db, row, 'refused', `The email could not be sent after ${MAX_FAILS} tries`, iso, false); stopped.refused++; continue; }
            await db.prepare(`UPDATE signup_followup SET next_at = ?, fail_count = fail_count + ? WHERE id = ? AND status = 'active'`).bind(later, sent ? 1 : 0, row.id).run();
        }
        // (one address's own trouble while the others went through is noted, and is not a failed run)
        if (!halted && sent) { own = broke.length; failed = ''; }
    }

    const waiting = ((await db.prepare(`SELECT COUNT(*) AS n FROM signup_followup WHERE status = 'active' AND next_at IS NOT NULL AND next_at <= ?`).bind(iso).first()) || {}).n || 0;
    const nStopped = stopped.progress + stopped.subscribed + stopped.gone + stopped.unsubscribed + stopped.refused;
    let status = 'ok', note;
    if (failed) { status = 'error'; note = `${sent} email(s) sent, then stopped on an error and will try again later: ${failed}`; }
    else if (!configured) { status = 'skipped'; note = `Email is not set up yet (add the Gmail script in Cloudflare: GMAIL_SCRIPT_URL and GMAIL_SCRIPT_SECRET; or Postmark), so nothing was sent. ${waiting} sign-up(s) with no progress are waiting and get the emails once it is.`; }
    else if (!base) { status = 'skipped'; note = 'No site address yet: set the canonical URL (SEO tab) or open the Growth page once, so the emails can link back.'; }
    else {
        const bits = [`${sent} email(s) sent`];
        if (enrolled) bits.push(`${enrolled} new sign-up(s) taken in`);
        if (stopped.progress) bits.push(`${stopped.progress} stopped (they started)`);
        if (stopped.subscribed) bits.push(`${stopped.subscribed} stopped (they subscribed)`);
        if (stopped.unsubscribed) bits.push(`${stopped.unsubscribed} stopped (unsubscribed)`);
        if (stopped.refused) bits.push(`${stopped.refused} address(es) refused`);
        if (stopped.gone) bits.push(`${stopped.gone} stopped (account not active)`);
        if (own) bits.push(`${own} could not be sent and will be tried again`);
        if (unsure) bits.push(`${unsure} earlier email(s) could not be confirmed and were not sent again`);
        note = (sent || enrolled || nStopped || unsure ? bits.join(', ') + '.' : 'No emails due.') + (waiting && sent ? ` ${waiting} more are due and go out on the next runs.` : '') + capNote + (gmailFull ? ' ' + GMAIL_LIMIT_NOTE : '');
    }
    await writeState(db, { at: iso, by: manual ? 'run now' : 'schedule', status, note, lastSentAt: sent ? iso : before.lastSentAt || null, backlogDone }).catch(() => {});
    return { status, note, changed: sent + enrolled + nStopped + unsure, sent, stopped, enrolled, aside, waiting };
}

/* ------------------------------------------------------------------ one person, by hand (the Growth page, Master Account) */
// The admin sends one person their next email now, without waiting for its date. The same rules as a run: only someone still in the
// sequence who has not started, subscribed or said no; each email once; one automatic email an address a day.
//   how 'compose': nothing is sent or recorded → { to, subject, text, step }, for the admin to send from their own Gmail
//   how 'send':    goes out through the site's mail service, and is recorded
//   how 'mark':    the admin sent it from their own Gmail: recorded as sent, so the site does not send it again
export async function oneByHand(env, base, username, how, { step: asked = 0, now = new Date() } = {}) {
    const db = env.TRAINING_DB, iso = now.toISOString(), day = iso.slice(0, 10), no = (error) => ({ ok: false, error });
    await ensureFollowUpTables(db);
    const row = await db.prepare(`SELECT * FROM signup_followup WHERE username = ?`).bind(String(username || '')).first();
    if (!row) return no('That person is not in the follow-through.');
    if (row.status !== 'active' || row.step >= STEPS) return no('That person gets no more of these emails.');
    const user = (await accounts(env)).find((u) => u.username === row.username), email = user ? cleanEmail(user.email) : '', step = row.step + 1;
    if (!allowedIn(user)) return no('That account is not active, or has no usable email address.');
    if ((await withProgress(env, [user])).size) return no('They have started the training, so they need no reminder.');
    if ((await subscribers(env, [user])).size) return no('They have subscribed, so they need no reminder.');
    if (((await addressesOff(db, [email])).get(email) || []).some((o) => o.username !== row.username)) return no('That address has unsubscribed or cannot receive our email.');
    if (!base) return no('No site address yet: set the canonical URL (SEO tab).');
    if (asked && Number(asked) !== step) return no('That email is already recorded. Refresh the list.');
    const had = await db.prepare(`SELECT COUNT(*) AS n FROM signup_followup_sends WHERE email = ?`).bind(email).first();
    if (((had && had.n) || 0) >= STEPS) return no(`This address has had ${STEPS} emails already.`);
    // checked before the text is handed over too, so an email is never sent from Gmail that may have gone out, or that could not be recorded
    const been = await rows(db.prepare(`SELECT username, step, day FROM signup_followup_sends WHERE email = ? AND (day = ? OR (username = ? AND step = ?))`).bind(email, day, row.username, step));
    if (been.some((x) => x.username === row.username && x.step === step)) return no('This email was already sent, or may have gone out. It is not sent twice.');
    if (been.length) return no('This address already had one of these emails today. Try again tomorrow.');
    const unsub = await followUnsubUrl(env, base, row), m = emailParts(step, user.first_name, `${base}/programs.html`, unsub);
    if (how === 'compose') return { ok: true, to: email, subject: m.subject, text: m.text, step };
    if (how === 'send' && !marketingConfigured(env)) return no('Email is not set up yet. Use Open in Gmail instead.');
    // the claim, as in a run: nobody else can send this one now
    const claim = await db.prepare(`INSERT OR IGNORE INTO signup_followup_sends (username, step, email, day, sent_at, done) VALUES (?, ?, ?, ?, ?, 0)`).bind(row.username, step, email, day, iso).run();
    if (!(claim.meta && claim.meta.changes)) return no('This address already had one of these emails today, or it is being sent now. Try again tomorrow.');
    if (!(await claimDay(db, row, step, email, day, iso)) && how === 'send') { await unclaim(db, row, step, iso); return no('This address already had an automatic email today. Try again tomorrow.'); }
    if (how === 'send') {
        const r = await inTime(sendMarketingEmail(env, { to: email, subject: m.subject, text: m.text, html: m.html, unsubscribeUrl: unsub, tag: 'followup-' + step, log: { kind: 'followup-' + step, username: row.username, ref: `email ${step} of ${STEPS}, sent by hand` } }), SEND_TIMEOUT_MS * 2);
        if (r.timeout) return no('The mail service gave no answer, so it may have gone out. It will not be sent again.');   // (the claim stays, as in a run)
        if (r.refused) {
            await db.prepare(`UPDATE signup_followup_sends SET done = 2 WHERE username = ? AND step = ?`).bind(row.username, step).run();
            await stop(db, row, 'refused', 'The mail service refuses this address', iso, false);
            return no('The mail service refuses this address.');
        }
        if (!r.ok) { await unclaim(db, row, step, iso); return no((r.quota ? GMAIL_LIMIT_NOTE : r.error || 'The email could not be sent.') + ' You can use Open in Gmail instead.'); }
    }
    await db.prepare(`UPDATE signup_followup_sends SET done = 1 WHERE username = ? AND step = ?`).bind(row.username, step).run();
    await afterSend(db, row, step, iso, now.getTime());
    return { ok: true, to: email, step };
}

/* ------------------------------------------------------------------ the signed-in person's own nudge (the course menu) */
// → { show, track, lesson, slugs, key } : show is true only for a trainee who is allowed in, has not started and is not a
// subscriber. Opening the course menu after an email also counts as "came back". Kept cheap, since the course menu asks:
// one read for someone the sequence already knows has started, two for anyone who has opened a lesson; the full look only
// for a person who may really see the strip. Any trouble answers show: false.
export async function nudgeFor(env, session) {
    const no = { show: false };
    try {
        if (!session || session.userType !== 'Trainee' || !session.username || !env.TRAINING_DB || !env.DB) return no;
        const db = env.TRAINING_DB, name = session.username, now = new Date().toISOString();
        const row = (await rows(db.prepare(`SELECT id, status, last_sent_at, returned_at FROM signup_followup WHERE username = ?`).bind(name)))[0] || null;
        if (row && row.last_sent_at && !row.returned_at) await db.prepare(`UPDATE signup_followup SET returned_at = ? WHERE id = ? AND returned_at IS NULL`).bind(now, row.id).run();
        if (row && STARTED.has(row.status)) return no;
        const halt = async (status, reason) => { if (row && row.status === 'active') await db.prepare(`UPDATE signup_followup SET status = ?, next_at = NULL, stopped_at = ?, stop_reason = ? WHERE id = ? AND status = 'active'`).bind(status, now, reason, row.id).run(); return no; };
        if ((await rows(db.prepare(`SELECT 1 AS x FROM lesson_opens WHERE username = ? LIMIT 1`).bind(name))).length) return halt('progress', 'Started the training');
        const u = await env.DB.prepare(`SELECT username, status, user_type FROM users WHERE username = ?`).bind(name).first();
        if (!u || u.status !== 'Approved' || (u.user_type || 'Trainee') !== 'Trainee') return no;
        if ((await matching(db, PROBES.slice(1), [u])).size) return halt('progress', 'Started the training');
        if ((await subscribers(env, [u])).size) return halt('subscribed', 'Subscribed');
        return { show: true, track: FREE_TRACK, lesson: FREE_LESSON, slugs: (DECK_FREE || []).filter(x => DECK_TRACKS[x] === FREE_TRACK), key: u.username };
    } catch (e) { return { show: false, unsure: true }; }   // (unsure: the page asks again next time)
}

/* ------------------------------------------------------------------ the admin's summary (read only) */
// 👤 everyone the follow-up has seen, one row a person, newest first: where they are in it, each email (sent, refused, not
// confirmed) and why it stopped. q: part of a username or email. → [{ username, email, status, step, enrolledAt, nextAt,
// lastSentAt, returnedAt, stoppedAt, stopReason, failCount, sends: [{ step, at, state: 'sent'|'refused'|'unconfirmed'|'sending' }] }]
export async function people(env, { q = '', status = '', limit = 300 } = {}) {
    const db = env.TRAINING_DB;
    await ensureFollowUpTables(db);
    const like = '%' + low(q).replace(/[%_]/g, '') + '%', st = /^[a-z]{2,20}$/.test(status) ? status : '';
    const n = Math.max(1, Math.min(1000, parseInt(limit, 10) || 300));
    const list = await rows(db.prepare(`SELECT * FROM signup_followup WHERE (LOWER(username) LIKE ? OR LOWER(email) LIKE ?) AND (? = '' OR status = ?)
        ORDER BY COALESCE(last_sent_at, enrolled_at) DESC, id DESC LIMIT ?`).bind(like, like, st, st, n));
    const sends = {};
    for (const part of chunks(list.map((r) => r.username), 80)) {
        if (!part.length) continue;
        for (const x of await rows(db.prepare(`SELECT username, step, sent_at, done FROM signup_followup_sends WHERE username IN (${marks(part)}) ORDER BY step`).bind(...part))) (sends[x.username] = sends[x.username] || []).push(x);
    }
    const stale = new Date(Date.now() - STALE_CLAIM_MINUTES * 60000).toISOString();
    return list.map((r) => ({ username: r.username, email: r.email, status: r.status, step: r.step, enrolledAt: r.enrolled_at, nextAt: r.status === 'active' ? r.next_at : null,
        lastSentAt: r.last_sent_at, returnedAt: r.returned_at, stoppedAt: r.stopped_at, stopReason: r.stop_reason, failCount: r.fail_count || 0,
        sends: (sends[r.username] || []).map((x) => ({ step: x.step, at: x.sent_at, state: x.done === 1 ? 'sent' : x.done === 2 ? 'refused' : x.sent_at < stale ? 'unconfirmed' : 'sending' })) }));
}
export async function summary(env) {
    const db = env.TRAINING_DB;
    await ensureFollowUpTables(db);
    const by = Object.fromEntries((await rows(db.prepare(`SELECT status, COUNT(*) AS n FROM signup_followup GROUP BY status`))).map((r) => [r.status, r.n]));
    // (only emails the mail service accepted count as sent)
    const steps = Object.fromEntries((await rows(db.prepare(`SELECT step, COUNT(*) AS n FROM signup_followup_sends WHERE done = 1 GROUP BY step`))).map((r) => [r.step, r.n]));
    const one = async (q, ...a) => ((await db.prepare(q).bind(...a).first()) || {}).n || 0;
    const now = new Date().toISOString();
    const job = await db.prepare(`SELECT enabled FROM growth_jobs WHERE job = 'followup'`).first().catch(() => null);
    const state = await readState(db);
    // the site's clock (_growth-tick.js): when it last ran the jobs and what started it ('site': a visit; 'cron': the outside cron)
    const tick = await db.prepare(`SELECT last_run, last_by FROM growth_tick WHERE id = 1`).first().catch(() => null);
    return {
        clock: { at: (tick && tick.last_run) || null, by: (tick && tick.last_by) || null },
        on: job ? !!job.enabled : true,
        email: marketingConfigured(env),
        active: by.active || 0,
        notYetEmailed: await one(`SELECT COUNT(*) AS n FROM signup_followup WHERE status = 'active' AND step = 0`),
        dueNow: await one(`SELECT COUNT(*) AS n FROM signup_followup WHERE status = 'active' AND next_at IS NOT NULL AND next_at <= ?`, now),
        sentByStep: Array.from({ length: STEPS }, (x, i) => steps[i + 1] || 0),
        sentToday: await one(`SELECT COUNT(*) AS n FROM signup_followup_sends WHERE day = ? AND done = 1`, now.slice(0, 10)),
        // claimed, never confirmed and not tried again (a run that was cut off, or no answer from the mail service in time)
        unconfirmed: await one(`SELECT COUNT(*) AS n FROM signup_followup_sends WHERE done = 0 AND sent_at < ?`, new Date(Date.now() - STALE_CLAIM_MINUTES * 60000).toISOString()),
        emailed: await one(`SELECT COUNT(*) AS n FROM signup_followup WHERE last_sent_at IS NOT NULL`),
        cameBack: await one(`SELECT COUNT(*) AS n FROM signup_followup WHERE returned_at IS NOT NULL`),
        startedAfter: await one(`SELECT COUNT(*) AS n FROM signup_followup WHERE status = 'progress' AND last_sent_at IS NOT NULL`),
        stopped: { progress: by.progress || 0, subscribed: await one(`SELECT COUNT(*) AS n FROM signup_followup WHERE status = 'subscribed' AND enrolled_at <> stopped_at`),
            unsubscribed: by.unsubscribed || 0, finished: by.finished || 0, refused: by.refused || 0, gone: by.gone || 0 },
        // never in the sequence: they had started, were subscribers, or were a second account on an address when first seen
        never: { already: by.already || 0, subscribed: await one(`SELECT COUNT(*) AS n FROM signup_followup WHERE status = 'subscribed' AND enrolled_at = stopped_at`), duplicate: by.duplicate || 0 },
        limits: { perRun: PER_RUN, perDay: DAILY_CAP, steps: STEPS, gapDays: GAP_DAYS, everyMinutes: MIN_GAP_MINUTES },
        last: { at: state.at || null, by: state.by || null, status: state.status || null, note: state.note || null, lastSentAt: state.lastSentAt || null }
    };
}
