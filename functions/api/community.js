// 🌐 /api/community: The Circle, the free community (members and invites, the verified job board, the Red-Flag Radar and
// founders' role briefs). The store and its rules are in functions/_community.js.
//
// GET  ?view=stats                 → { members, pioneersLeft, jobs, alerts }                              (public)
// GET  ?view=jobs                  → { jobs: [published jobs] }                                           (public)
// GET  ?view=radar                 → { alerts: [published alerts: an admin's summary, never the report] } (public)
// GET  ?view=member&code=CODE      → { member: { firstName, invites, insider, pioneer, status } }         (public: no email)
// GET  ?view=admin                 → everything, for /community-admin.html                                (admins)
//
// POST { action: 'JOIN' | 'BRIEF' | 'REPORT', …, website (a trap field: must be empty) }                  (public)
//      Same guards as /api/lead: this site's pages only, a small body, a per-address limit kept in memory for a few
//      minutes, a daily cap. No IP address is stored. JOIN and BRIEF need the consent box; REPORT may be anonymous.
//      JOIN answers { success, code } for a new member and { success, already: true } for an email that is already in
//      (no code: the form can't be used to look anyone up).
// POST { action: 'FIRM', name, email, company, vas, area, details, consent }   a law firm asking to have its VAs trained
//      (/law-firms.html): kept with the role briefs as "Training: …" (no rate, so it can't become a job), and emailed to the owner. (public)
// POST { action: 'MEMBER_SET' | 'MEMBER_DELETE' | 'BRIEF_SET' | 'BRIEF_DELETE' | 'BRIEF_TO_JOB' | 'JOB_SAVE' | 'JOB_SET'
//                | 'JOB_DELETE' | 'REPORT_SET' | 'REPORT_DELETE', … }                                      (admins)
// POST { action: 'MAIL_TEST', kind: 'jobs' | 'radar', to, subject?, intro? }      one copy to look at        (admins)
// POST { action: 'MAIL_SEND', kind, subject?, intro? } → { done, sent, skipped, left }   the next 500 members; the desk
//      repeats it until done. Joining sends the welcome email (functions/_community-mail.js).                (admins)
import { json, originAllowed, requireSession, logActivity } from '../_utils.js';
import {
    ensureCommunityTables, MIN_RATE_CENTS, FOUNDING_CAP, INSIDER_INVITES, ISLANDS, EXPERIENCE, NICHES, MEMBER_STATUSES, BRIEF_STATUSES,
    JOB_STATUSES, REPORT_KINDS, REPORT_STATUSES, ROLE_TYPES, clip, line, pick, cleanCode, cleanEmail, cleanUrl, cents, newCode,
    inviteCount, refreshInsider, pioneerSpotsUsed, PIONEER_SQL, publicJob, publicAlert,
} from '../_community.js';
import { sendWelcome, sendConfirm, sendAgain, confirmMember, sendOwed, sendTest, sendStep, mailState, cleanSubject, cleanIntro, KINDS } from '../_community-mail.js';
import { marketingConfigured, sendTransactionalEmail } from '../_email.js';
import { notifyAddress } from '../_payment-notify.js';

const MAX_BODY = 8192, DAY_CAP = 1000, PER_ADDR = 6, WINDOW_MS = 10 * 60 * 1000;
const noCache = { 'Cache-Control': 'no-store' };
const recent = new Map();   // address → [times]: memory only, never written anywhere
export const _resetLimits = () => recent.clear();   // (the checks)

function limited(request) {
    const addr = request.headers.get('CF-Connecting-IP') || '';
    if (!addr) return false;
    const now = Date.now(), list = (recent.get(addr) || []).filter((t) => now - t < WINDOW_MS);
    list.push(now); recent.set(addr, list);
    if (recent.size > 5000) for (const k of recent.keys()) { recent.delete(k); if (recent.size < 2500) break; }
    return list.length > PER_ADDR;
}
const ok = (data) => json({ success: true, ...data }, 200, noCache);
const bad = (error, status = 400) => json({ success: false, error }, status, noCache);
const consented = (b) => b.consent === true || b.consent === 'yes' || b.consent === 'on';
const id = (v) => { const n = parseInt(v, 10); return Number.isInteger(n) && n > 0 ? n : 0; };
const changed = (r) => !!(r && r.meta && r.meta.changes);

// ---------------------------------------------------------------------------------------------------------------- GET
export async function onRequestGet(context) {
    const { request, env } = context;
    const url = new URL(request.url), view = url.searchParams.get('view') || 'stats';
    const db = env.TRAINING_DB;
    try {
        if (view === 'admin') {
            const auth = await requireSession(request, env, { adminOnly: true });
            if (!auth.ok) return auth.response;
            await ensureCommunityTables(db);
            const all = async (sql) => ((await db.prepare(sql).all()).results || []);
            const members = await all(`SELECT m.*, (SELECT COUNT(*) FROM community_members x WHERE x.referred_by = m.code AND x.status != 'Declined') AS invites
                FROM community_members m ORDER BY m.id DESC LIMIT 2000`);
            return ok({
                members, briefs: await all(`SELECT * FROM community_briefs ORDER BY id DESC LIMIT 1000`),
                jobs: await all(`SELECT * FROM community_jobs ORDER BY id DESC LIMIT 1000`),
                reports: await all(`SELECT * FROM community_reports ORDER BY id DESC LIMIT 1000`),
                lists: { MEMBER_STATUSES, BRIEF_STATUSES, JOB_STATUSES, REPORT_STATUSES, REPORT_KINDS, ROLE_TYPES },
                rules: { minRateCents: MIN_RATE_CENTS, foundingCap: FOUNDING_CAP, insiderInvites: INSIDER_INVITES },
                mail: await mailState(env, db),
            });
        }
        await ensureCommunityTables(db);
        if (view === 'jobs') {
            const r = await db.prepare(`SELECT * FROM community_jobs WHERE status = 'Published' AND rate_min_cents >= ? ORDER BY published_at DESC, id DESC LIMIT 200`).bind(MIN_RATE_CENTS).all();
            return ok({ jobs: (r.results || []).map(publicJob), minRate: MIN_RATE_CENTS / 100 });
        }
        if (view === 'radar') {
            const r = await db.prepare(`SELECT * FROM community_reports WHERE status = 'Published' AND public_summary != '' ORDER BY published_at DESC, id DESC LIMIT 200`).all();
            return ok({ alerts: (r.results || []).map(publicAlert) });
        }
        if (view === 'member') {
            const code = cleanCode(url.searchParams.get('code'));
            const m = code.length === 8 ? await db.prepare(`SELECT first_name, code, status, pioneer, insider FROM community_members WHERE code = ? AND status != 'Declined'`).bind(code).first() : null;
            if (!m) return bad('We could not find that invite code.', 404);
            return ok({ member: { firstName: m.first_name, code: m.code, status: m.status, pioneer: !!m.pioneer, insider: !!m.insider, invites: await inviteCount(db, m.code), goal: INSIDER_INVITES } });
        }
        const one = async (sql) => { const r = await db.prepare(sql).first(); return (r && r.n) || 0; };
        return ok({
            members: await one(`SELECT COUNT(*) AS n FROM community_members WHERE status != 'Declined'`),
            pioneersLeft: Math.max(0, FOUNDING_CAP - await pioneerSpotsUsed(db)),
            jobs: await one(`SELECT COUNT(*) AS n FROM community_jobs WHERE status = 'Published'`),
            alerts: await one(`SELECT COUNT(*) AS n FROM community_reports WHERE status = 'Published' AND public_summary != ''`),
        });
    } catch (e) { return bad('Not available just now. Please try again.', 500); }
}

// --------------------------------------------------------------------------------------------------------------- POST
const PUBLIC = { JOIN: join, BRIEF: brief, FIRM: firm, REPORT: report };
const ADMIN = { MEMBER_SET: memberSet, MEMBER_DELETE: del('community_members'), BRIEF_SET: briefSet, BRIEF_DELETE: del('community_briefs'), BRIEF_TO_JOB: briefToJob,
    JOB_SAVE: jobSave, JOB_SET: jobSet, JOB_DELETE: del('community_jobs'), REPORT_SET: reportSet, REPORT_DELETE: del('community_reports'),
    MAIL_TEST: mailTest, MAIL_SEND: mailSend, MEMBER_CONFIRM_SEND: memberConfirmSend, MAIL_CONFIRM_OWED: mailConfirmOwed };
const DAY_TABLE = { JOIN: 'community_members', BRIEF: 'community_briefs', FIRM: 'community_briefs', REPORT: 'community_reports' };

export async function onRequestPost(context) {
    const { request, env } = context;
    if (!originAllowed(request)) return bad('Wrong origin.', 403);
    if (parseInt(request.headers.get('Content-Length') || '0', 10) > MAX_BODY) return bad('Too large.', 413);
    let b;
    try {
        const t = await request.text();
        if (t.length > MAX_BODY) return bad('Too large.', 413);
        b = JSON.parse(t);
    } catch (e) { return bad('Invalid request body.'); }
    if (!b || typeof b !== 'object' || Array.isArray(b)) return bad('Invalid request body.');
    const action = String(b.action || '').toUpperCase();
    const db = env.TRAINING_DB;

    if (action === 'CONFIRM') {   // the button on the join page, reached from the link in the confirmation email
        if (limited(request)) return bad('Too many from here just now. Please try again in a few minutes.', 429);
        try {
            await ensureCommunityTables(db);
            const r = await confirmMember(env, b.key);
            if (!r.ok) return bad('This confirmation link did not work. Use the link in the newest email from us.', 400);
            const m = r.member;
            // (every press: the welcome goes once a member, so this sends it only if it has not gone yet)
            await mail(context, sendWelcome(env, site(context), m.id));
            return ok({ first: r.first, emailsOn: r.emailsOn, welcome: r.emailsOn && !m.welcome_sent_at && marketingConfigured(env),
                member: { firstName: m.first_name, code: m.code, status: m.status, pioneer: !!m.pioneer, insider: !!m.insider, invites: await inviteCount(db, m.code), goal: INSIDER_INVITES } });
        } catch (e) { return bad('Not saved. Please try again.', 500); }
    }
    if (Object.hasOwn(PUBLIC, action)) {
        if (b.website) return ok(action === 'JOIN' ? { already: true } : {});   // a bot filled the trap field: say yes, keep nothing
        if (limited(request)) return bad('Too many from here just now. Please try again in a few minutes.', 429);
        try {
            await ensureCommunityTables(db);
            const c = await db.prepare(`SELECT COUNT(*) AS n FROM ${DAY_TABLE[action]} WHERE substr(created_at, 1, 10) = ?`).bind(new Date().toISOString().slice(0, 10)).first();
            if (c && c.n >= DAY_CAP) return bad('This form is paused for today. Please try again tomorrow.', 429);
            return await PUBLIC[action](db, b, context);
        } catch (e) { return bad('Not saved. Please try again.', 500); }
    }
    if (Object.hasOwn(ADMIN, action)) {
        const auth = await requireSession(request, env, { adminOnly: true });
        if (!auth.ok) return auth.response;
        try {
            await ensureCommunityTables(db);
            const who = auth.session.username || 'admin';
            const res = await ADMIN[action](db, b, who, context);
            if (res.log) { try { await logActivity(env.DB, who, auth.session.batchId || null, 'COMMUNITY_' + action, res.log); } catch (e) { /* the log never blocks the change */ } }
            return res.response;
        } catch (e) { return bad('Not saved. Please try again.', 500); }
    }
    return bad('Unknown action.');
}

// ---- public ----------------------------------------------------------------------------------------------------------
// An email goes out after the answer (waitUntil), so joining never waits for it or fails with it.
function mail(context, p) {
    if (context.waitUntil) context.waitUntil(p); else return p;
}
const site = (context) => new URL(context.request.url).origin;
async function join(db, b, context) {
    if (!consented(b)) return bad('Please tick the box to agree before you join.');
    const email = cleanEmail(b.email);
    if (!email) return bad('Please enter a valid email address.');
    const first = line(b.firstName, 60);
    if (!first) return bad('Please enter your first name.');
    const island = pick(b.island, ISLANDS);
    if (!island) return bad('Please choose where you are based.');
    const experience = pick(b.experience, EXPERIENCE);
    if (!experience) return bad('Please choose your experience level.');
    const niche = pick(b.niche, NICHES) || line(b.niche, 60);
    const there = await db.prepare(`SELECT id FROM community_members WHERE email = ?`).bind(email).first();
    if (there) { await mail(context, sendAgain(context.env, site(context), there.id)); return ok({ already: true }); }   // the confirmation, or their invite link, again by email (once a day at most)

    let ref = cleanCode(b.ref);
    if (ref.length !== 8 || !await db.prepare(`SELECT 1 FROM community_members WHERE code = ? AND status != 'Declined'`).bind(ref).first()) ref = '';
    let code = '', r = null;
    for (let i = 0; i < 5 && !changed(r); i++) {   // a taken code (very unlikely) just draws again
        code = newCode();
        r = await db.prepare(`INSERT OR IGNORE INTO community_members (code, email, first_name, last_name, niche, island, experience, frustration, referred_by, pioneer, consent_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ${PIONEER_SQL}, ?, datetime('now'))`)   // (the badge is decided in the same statement as the insert)
            .bind(code, email, first, line(b.lastName, 60) || null, niche || null, island, experience, clip(b.frustration, 500) || null, ref || null, new Date().toISOString()).run();
        if (!changed(r) && await db.prepare(`SELECT 1 FROM community_members WHERE email = ?`).bind(email).first()) return ok({ already: true });
    }
    if (!changed(r)) return bad('Not saved. Please try again.', 500);
    if (ref) await refreshInsider(db, ref);
    const mine = await db.prepare(`SELECT id, pioneer FROM community_members WHERE code = ?`).bind(code).first();
    // the address is not theirs until they press the link we send to it: only then do the welcome and the other emails go there
    if (mine) await mail(context, sendConfirm(context.env, site(context), mine.id));
    return ok({ code, firstName: first, pioneer: !!(mine && mine.pioneer), goal: INSIDER_INVITES, confirm: marketingConfigured(context.env) });
}

async function brief(db, b) {
    if (!consented(b)) return bad('Please tick the box to agree before you send this.');
    const email = cleanEmail(b.email);
    if (!email) return bad('Please enter a valid email address.');
    const name = line(b.name, 80), role = line(b.roleTitle, 120);
    if (!name) return bad('Please enter your name.');
    if (!role) return bad('Please enter the role you are hiring for.');
    const min = cents(b.rateMin), max = cents(b.rateMax);
    if (min == null) return bad('Please enter the hourly rate you plan to pay.');
    if (min < MIN_RATE_CENTS) return bad(`Roles in The Circle pay at least $${MIN_RATE_CENTS / 100} an hour.`);
    if (max != null && max < min) return bad('The top of the rate range is lower than the bottom.');
    const hours = parseInt(b.hoursPerWeek, 10);
    await db.prepare(`INSERT INTO community_briefs (name, email, company, website, role_title, responsibilities, hours_per_week, tools, rate_min_cents, rate_max_cents, timezone, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`)
        .bind(name, email, line(b.company, 120) || null, cleanUrl(b.companyUrl) || null, role, clip(b.responsibilities, 2000) || null,
            Number.isInteger(hours) && hours > 0 && hours <= 80 ? hours : null, line(b.tools, 300) || null, min, max, line(b.timezone, 60) || null).run();
    return ok({});
}

export const FIRM_AREAS = ['Personal injury', 'Immigration', 'Litigation', 'Family law', 'Estate planning', 'Real estate law', 'Intellectual property', 'Mass tort', 'Lemon law', 'Other'];
async function firm(db, b, context) {
    if (!consented(b)) return bad('Please tick the box to agree before you send this.');
    const email = cleanEmail(b.email), name = line(b.name, 80), company = line(b.company, 120), area = pick(b.area, FIRM_AREAS), vas = parseInt(b.vas, 10);
    if (!email) return bad('Please enter a valid email address.');
    if (!name) return bad('Please enter your name.');
    if (!company) return bad('Please enter the name of your law firm.');
    if (!area) return bad('Please choose a practice area.');
    if (!(vas >= 1 && vas <= 500)) return bad('Please enter how many VAs need training.');
    const url = cleanUrl(b.companyUrl) || null, details = clip(b.details, 2000) || null, what = `Training: ${vas} VA${vas === 1 ? '' : 's'}, ${area}`;
    await db.prepare(`INSERT INTO community_briefs (name, email, company, website, role_title, responsibilities, updated_at) VALUES (?, ?, ?, ?, ?, ?, datetime('now'))`)
        .bind(name, email, company, url, what, details).run();
    await mail(context, sendTransactionalEmail(context.env, { to: notifyAddress(context.env), tag: 'firm-request', log: { kind: 'firm-request', ref: company }, subject: `Law firm request: ${company} (${what.slice(10)})`,
        text: [`${name} from ${company} asked about training.`, '', what, `Email: ${email}`, ...(url ? [`Website: ${url}`] : []), ...(details ? ['', details] : []), '', 'Reply to them at the email above. The request is also in Community, Role briefs:', site(context) + '/community-admin.html'].join('\n') }).catch(() => {}));
    return ok({});
}

async function report(db, b) {
    const details = clip(b.details, 3000);
    if (details.length < 20) return bad('Please tell us what happened (a few sentences).');
    await db.prepare(`INSERT INTO community_reports (kind, subject, platform, details, evidence_url, reporter_email, updated_at) VALUES (?, ?, ?, ?, ?, ?, datetime('now'))`)
        .bind(pick(b.kind, REPORT_KINDS) || 'Other', line(b.subject, 160) || null, line(b.platform, 80) || null, details, cleanUrl(b.evidenceUrl) || null, cleanEmail(b.email) || null).run();
    return ok({});
}

// ---- admins ----------------------------------------------------------------------------------------------------------
const done = (data, log) => ({ response: ok(data || {}), log });
const fail = (error, status) => ({ response: bad(error, status) });
const note = (b) => (b.note === undefined ? undefined : clip(b.note, 1000) || null);

function del(table) {
    return async (db, b) => {
        const rid = id(b.id);
        if (!rid) return fail('Which one?');
        const r = await db.prepare(`DELETE FROM ${table} WHERE id = ?`).bind(rid).run();
        return changed(r) ? done({}, `${table} #${rid} deleted`) : fail('Not found.', 404);
    };
}
// status and/or admin note on one row of a table
async function setRow(db, table, rid, sets, who) {
    const cols = Object.keys(sets).filter((k) => sets[k] !== undefined);
    if (!cols.length) return false;
    const r = await db.prepare(`UPDATE ${table} SET ${cols.map((c) => c + ' = ?').join(', ')}, updated_at = datetime('now'), updated_by = ? WHERE id = ?`)
        .bind(...cols.map((c) => sets[c]), who, rid).run();
    return changed(r);
}

// The confirmation email once more, for a member who has not confirmed (a day apart at most).
async function memberConfirmSend(db, b, who, context) {
    const rid = id(b.id);
    if (!rid) return fail('Invalid member.');
    const m = await db.prepare(`SELECT confirmed_at, emails_off, status FROM community_members WHERE id = ?`).bind(rid).first();
    if (!m) return fail('Not found.', 404);
    if (m.confirmed_at) return fail('This member has already confirmed their email.');
    if (m.emails_off || m.status === 'Declined') return fail('This member is not sent emails (declined or unsubscribed).');
    const r = await sendConfirm(context.env, site(context), rid, { again: true });
    if (!r.ok) return fail(r.error === 'Nothing to send.' || r.error === 'Already sent.' ? 'The confirmation email went to this member in the last day. Try again tomorrow.' : r.error);
    return done({}, `confirmation email again to member #${rid}`);
}
// The confirmation email for members it is still owed to, a few a request (the desk repeats it until none is left).
async function mailConfirmOwed(db, b, who, context) {
    const r = await sendOwed(context.env, site(context));
    if (!r.ok) return fail(r.error);
    return done({ sent: r.sent, skipped: r.skipped, left: r.left, done: r.left === 0 || r.sent + r.skipped === 0 }, r.sent ? `confirmation email to ${r.sent} member(s) it was owed to` : '');
}
async function memberSet(db, b, who) {
    const rid = id(b.id), status = b.status === undefined ? undefined : pick(b.status, MEMBER_STATUSES);
    if (!rid || status === '') return fail('Invalid member or status.');
    if (status === undefined && b.note === undefined) return fail('Nothing to change.');
    const m = await db.prepare(`SELECT code, referred_by FROM community_members WHERE id = ?`).bind(rid).first();
    if (!m) return fail('Not found.', 404);
    await setRow(db, 'community_members', rid, { status, admin_note: note(b) }, who);
    if (m.referred_by) await refreshInsider(db, m.referred_by);   // approving a declined sign-up can complete someone's three
    return done({}, `member #${rid}${status ? ' → ' + status : ''}`);
}
async function briefSet(db, b, who) {
    const rid = id(b.id), status = b.status === undefined ? undefined : pick(b.status, BRIEF_STATUSES);
    if (!rid || status === '') return fail('Invalid brief or status.');
    if (status === undefined && b.note === undefined) return fail('Nothing to change.');
    return await setRow(db, 'community_briefs', rid, { status, admin_note: note(b) }, who) ? done({}, `brief #${rid}${status ? ' → ' + status : ''}`) : fail('Not found.', 404);
}
// A founder's brief becomes a draft job (an admin checks it, then publishes it).
async function briefToJob(db, b, who) {
    const rid = id(b.id);
    const br = rid && await db.prepare(`SELECT * FROM community_briefs WHERE id = ?`).bind(rid).first();
    if (!br) return fail('Not found.', 404);
    if (br.rate_min_cents == null || br.rate_min_cents < MIN_RATE_CENTS) return fail(`This brief pays under $${MIN_RATE_CENTS / 100} an hour, so it can't go on the board.`);
    const made = await db.prepare(`SELECT id FROM community_jobs WHERE brief_id = ?`).bind(rid).first();
    if (made) return fail('This brief already has a job on the Jobs tab.', 409);
    const r = await db.prepare(`INSERT INTO community_jobs (title, company, description, rate_min_cents, rate_max_cents, hours, source, brief_id, direct, status, updated_at, updated_by)
        VALUES (?, ?, ?, ?, ?, ?, 'Founder brief', ?, 1, 'Draft', datetime('now'), ?)`)
        .bind(br.role_title, br.company || null, [br.responsibilities, br.tools ? 'Tools: ' + br.tools : '', br.timezone ? 'Time zone: ' + br.timezone : ''].filter(Boolean).join('\n\n') || null,
            br.rate_min_cents, br.rate_max_cents, br.hours_per_week ? br.hours_per_week + ' hours a week' : null, rid, who).run();
    if (br.status === 'New' || br.status === 'Reviewing') await setRow(db, 'community_briefs', rid, { status: 'Posted' }, who);
    return done({ jobId: r.meta && r.meta.last_row_id }, `brief #${rid} → draft job`);
}

function jobFields(b) {
    const title = line(b.title, 120);
    if (!title) return { error: 'Please enter the job title.' };
    const min = cents(b.rateMin), max = cents(b.rateMax);
    if (min == null) return { error: 'Please enter the hourly rate.' };
    if (min < MIN_RATE_CENTS) return { error: `Jobs on the board pay at least $${MIN_RATE_CENTS / 100} an hour.` };
    if (max != null && max < min) return { error: 'The top of the rate range is lower than the bottom.' };
    const apply = clip(b.applyUrl, 300), applyUrl = cleanUrl(apply);
    if (apply && !applyUrl) return { error: 'The apply link is not a valid web address.' };
    return { v: { title, company: line(b.company, 120) || null, role_type: pick(b.roleType, ROLE_TYPES) || null, description: clip(b.description, 4000) || null,
        rate_min_cents: min, rate_max_cents: max, hours: line(b.hours, 80) || null, apply_url: applyUrl || null, source: line(b.source, 120) || null, direct: b.direct ? 1 : 0 } };
}
async function jobSave(db, b, who) {
    const f = jobFields(b);
    if (f.error) return fail(f.error);
    const v = f.v, rid = id(b.id), cols = Object.keys(v);
    if (rid) {
        const r = await db.prepare(`UPDATE community_jobs SET ${cols.map((c) => c + ' = ?').join(', ')}, updated_at = datetime('now'), updated_by = ? WHERE id = ?`).bind(...cols.map((c) => v[c]), who, rid).run();
        return changed(r) ? done({ id: rid }, `job #${rid} edited`) : fail('Not found.', 404);
    }
    const r = await db.prepare(`INSERT INTO community_jobs (${cols.join(', ')}, status, updated_at, updated_by) VALUES (${cols.map(() => '?').join(', ')}, 'Draft', datetime('now'), ?)`).bind(...cols.map((c) => v[c]), who).run();
    return done({ id: r.meta && r.meta.last_row_id }, `job "${v.title}" added`);
}
async function jobSet(db, b, who) {
    const rid = id(b.id), status = pick(b.status, JOB_STATUSES);
    if (!rid || !status) return fail('Invalid job or status.');
    const j = await db.prepare(`SELECT rate_min_cents, published_at FROM community_jobs WHERE id = ?`).bind(rid).first();
    if (!j) return fail('Not found.', 404);
    if (status === 'Published' && !(j.rate_min_cents >= MIN_RATE_CENTS)) return fail(`Jobs on the board pay at least $${MIN_RATE_CENTS / 100} an hour.`);
    const sets = { status };
    if (status === 'Published') { sets.verified_by = who; if (!j.published_at) sets.published_at = new Date().toISOString(); }
    await setRow(db, 'community_jobs', rid, sets, who);
    return done({}, `job #${rid} → ${status}`);
}
async function reportSet(db, b, who) {
    const rid = id(b.id), status = b.status === undefined ? undefined : pick(b.status, REPORT_STATUSES);
    if (!rid || status === '') return fail('Invalid report or status.');
    const r = await db.prepare(`SELECT status, public_title, public_summary, published_at FROM community_reports WHERE id = ?`).bind(rid).first();
    if (!r) return fail('Not found.', 404);
    const sets = { status, admin_note: note(b) };
    if (b.publicTitle !== undefined) sets.public_title = line(b.publicTitle, 140) || null;
    if (b.publicSummary !== undefined) sets.public_summary = clip(b.publicSummary, 1500) || null;
    if ((status || r.status) === 'Published') {   // also when only the text of a live alert is edited
        const title = sets.public_title !== undefined ? sets.public_title : r.public_title, summary = sets.public_summary !== undefined ? sets.public_summary : r.public_summary;
        if (!title || !summary) return fail('Write the alert title and the public summary first. The Radar shows only those, never the report itself.');
        if (!r.published_at) sets.published_at = new Date().toISOString();
    }
    await setRow(db, 'community_reports', rid, sets, who);
    return done({}, `report #${rid}${status ? ' → ' + status : ''}`);
}

// ---- the emails (admins) ----------------------------------------------------------------------------------------------
const mailKind = (b) => (Object.hasOwn(KINDS, String(b.kind)) ? String(b.kind) : '');
async function mailTest(db, b, who, context) {
    const kind = mailKind(b), to = cleanEmail(b.to);
    if (!kind) return fail('Which email?');
    if (!to) return fail('Enter the address to send the test to.');
    const r = await sendTest(context.env, new URL(context.request.url).origin, kind, to, cleanSubject(b.subject), cleanIntro(b.intro));
    return r.ok ? done({}, `test ${kind} email sent`) : fail(r.error, 400);
}
async function mailSend(db, b, who, context) {
    const kind = mailKind(b);
    if (!kind) return fail('Which email?');
    const r = await sendStep(context.env, new URL(context.request.url).origin, kind, { subject: cleanSubject(b.subject), intro: cleanIntro(b.intro), by: who });
    if (!r.ok) return fail(r.error, r.busy ? 409 : 400);
    return done({ done: r.done, sent: r.sent, skipped: r.skipped, left: r.left }, `${kind} email: ${r.sent} sent${r.skipped ? ', ' + r.skipped + ' refused' : ''}${r.done ? ' (finished)' : ', ' + r.left + ' to go'}`);
}
