// ✉️ The Circle's emails (not a routed endpoint). Four of them, all through Postmark's marketing stream (functions/_email.js),
// each with a signed one-click unsubscribe link (/api/unsubscribe?m=<member id>&t=<token>):
//   the confirmation sent when someone joins: one signed link to the join page, where a button confirms (so a mail scanner that
//                    opens links confirms nothing), and nothing typed in the form is repeated in it. Until it is confirmed
//                    (confirmed_at) the address gets nothing else from us: whoever typed it may not own it
//   the welcome      sent once the address is confirmed (their invite link, the board, the Radar, the VA community); sent again,
//                    a day apart at most, when someone joins with an address that is already in (a lost invite link)
//   the Job Drop     the verified jobs published since the last Job Drop          } an admin sends these from
//   the Radar        the scam alerts published since the last Radar email         } /community-admin.html → Emails
// A Job Drop / Radar email goes to every member who confirmed their address, has not been declined and has not unsubscribed. What it lists is fixed when
// the send starts (community_sends.items), and it goes out in steps of STEP members a request (the desk repeats the request
// until it is done), so a long list never runs into the Worker's limits and a send that stops half-way carries on where it was.
import { marketingConfigured, sendMarketingEmail, sendMarketingBatch, BATCH_MAX } from './_email.js';
import { unsubToken, esc } from './_growth.js';
import { MIN_RATE_CENTS, COMMUNITY_URL, INSIDER_INVITES, rateLabel, line, clip } from './_community.js';

export const SITE = 'The Virtual Circle';
export const KINDS = { jobs: 'Verified Job Drop', radar: 'Red-Flag Radar' };
export const STEP = BATCH_MAX;            // members a request
export const MAX_ITEMS = 20;              // jobs / alerts in one email
const LOCK_SECONDS = 90;

// ---- the unsubscribe link: signed, so nobody can unsubscribe someone else by guessing. The key is derived once an isolate from
// the Growth suite's own signing secret (one read), then every member's token is worked out here: a 500-member step must not
// cost 500 reads of the secret.
let keyOnce = null;
export const _resetKey = () => { keyOnce = null; };   // (the checks)
function circleKey(env) {
    if (!keyOnce) {
        keyOnce = unsubToken(env, { id: 'circle-key', email: 'the-circle' })
            .then((seed) => crypto.subtle.importKey('raw', new TextEncoder().encode('circle:' + seed), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']))
            .catch((e) => { keyOnce = null; throw e; });
    }
    return keyOnce;
}
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const sign = async (env, what, m) => b64u(await crypto.subtle.sign('HMAC', await circleKey(env), new TextEncoder().encode(what + ':' + m.id + ':' + String(m.email).toLowerCase()))).slice(0, 32);
const same = (want, got) => {
    got = String(got || '');
    if (got.length !== want.length) return false;
    let d = 0; for (let i = 0; i < want.length; i++) d |= want.charCodeAt(i) ^ got.charCodeAt(i);
    return d === 0;
};
export const memberToken = (env, m) => sign(env, 'unsub', m);
// the link in the confirmation email: its own token (an unsubscribe link cannot confirm, and the other way round)
export const confirmUrl = async (env, base, m) => `${base}/join-circle.html?confirm=${m.id}.${await sign(env, 'confirm', m)}`;
export const memberUnsubUrl = async (env, base, m) => `${base}/api/unsubscribe?m=${m.id}&t=${await memberToken(env, m)}`;
export const memberUnsubOk = async (env, m, token) => same(await memberToken(env, m), token);

// ---- the look of an email: plain paragraphs, links clickable, the unsubscribe line under a rule ----------------------
// Only an address this code put in is a link (L): our own pages, the member's invite link, a job's checked apply address. Text
// a person typed (a name, an admin's line, an alert) is never turned into one, and an address quoted in a scam alert is written
// so that a mail app does not make it clickable either (hxxp://).
const L = (url) => `\u0001${url}\u0002`;
const typed = (s) => String(s == null ? '' : s).replace(/[\u0001\u0002]/g, '');
// (a web address, a bare domain such as scam-site.com or bit.ly/x, an email address: each is broken so it stays readable but dead)
export const defang = (s) => typed(s).replace(/\b[a-z][a-z0-9+.-]*:\/\//gi, (m) => (/^https?:/i.test(m) ? 'hxxp' : m.slice(0, -3)) + '[://]')
    .replace(/([\p{L}\p{N}_-])\.(?=\p{Ll}{2,})/gu, '$1[.]').replace(/([\p{L}\p{N}._-])@(?=[\p{L}\p{N}])/gu, '$1[at]');
// Greeted by first name only when it looks like one (letters, spaces, ' - .; "Ma.Theresa" is one, "evil.com" and "call 0917…" are
// not): the welcome goes to an address nobody has confirmed, so it must not carry a stranger's message.
export const hello = (m) => {
    const n = typed(m.first_name).trim();
    return n && n.length <= 40 && /^[\p{L}\p{M}][\p{L}\p{M} .'’-]*$/u.test(n) && !/[\p{L}\p{M}]{3,}\.[\p{L}\p{M}]{2,}/u.test(n) ? n : 'there';
};
const WHY = `You are receiving this because you joined The Circle, the free community of ${SITE}.`;
const WHY_CONFIRM = `You are receiving this because this address was entered in the join form of The Circle, the free community of ${SITE}.`;
export function mailHtml(body, unsub, why = WHY) {
    const paras = esc(body).split(/\n{2,}/).map((p) => `<p style="margin:0 0 14px">${p.replace(/\u0001([^\u0002]*)\u0002/g, '<a href="$1">$1</a>').replace(/\n/g, '<br>')}</p>`).join('');
    return `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.55;color:#16214f;max-width:560px">${paras}
<hr style="border:0;border-top:1px solid #e4e2f0;margin:22px 0 12px"><p style="font-size:12px;color:#6b7394">${why} <a href="${esc(unsub)}">Unsubscribe with one click</a>.</p></div>`;
}
const mailText = (body, unsub, why = WHY) => `${typed(body)}\n\n--\n${why} Unsubscribe: ${unsub}`;
const message = (m, subject, body, unsub, why) => ({ to: m.email, subject, text: mailText(body, unsub, why), html: mailHtml(body, unsub, why), unsubscribeUrl: unsub });
const inviteUrl = (base, m) => `${base}/join-circle.html?ref=${m.code}`;

// ---- the confirmation --------------------------------------------------------------------------------------------------
// Goes to an address nobody has confirmed yet, so it says only what we wrote: no name, nothing from the form.
export function confirmBody(link) {
    return [`Hello,`,
        `Someone joined The Circle, the free community for VAs worldwide, with this email address. If that was you, confirm it here:\n${L(link)}`,
        `Once it is confirmed we send your invite link, the Verified Job Drop and the Red-Flag Radar to this address.`,
        `If it was not you, you can ignore this email: nothing else is sent to this address unless it is confirmed. The link below stops this request from being sent again.`,
        `The Virtual Circle team`].join('\n\n');
}
// Sent once a member (confirm_sent_at); again: asked for once more (a second join with the address, an admin), a day apart at
// least; capped: and CONFIRM_MAX times in all (the public form, so nobody can have an address written to day after day).
// Never throws: joining does not depend on the email going out.
export const CONFIRM_MAX = 3;
export async function sendConfirm(env, base, memberId, { again = false, capped = false } = {}) {
    try {
        if (!marketingConfigured(env) || !base) return { ok: false, error: 'Email is not configured.' };
        const db = env.TRAINING_DB;
        const now = new Date(), before = again ? new Date(now.getTime() - 86400000).toISOString() : '';
        const m = await db.prepare(`SELECT * FROM community_members WHERE id = ? AND status != 'Declined' AND emails_off = 0 AND confirmed_at IS NULL AND (confirm_sent_at IS NULL OR confirm_sent_at < ?) AND confirm_sends < ?`).bind(memberId, before, capped ? CONFIRM_MAX : 1e9).first();
        if (!m) return { ok: false, error: 'Nothing to send.' };
        const claim = await db.prepare(`UPDATE community_members SET confirm_sent_at = ?, confirm_sends = confirm_sends + 1 WHERE id = ? AND confirmed_at IS NULL AND (confirm_sent_at IS NULL OR confirm_sent_at < ?)`).bind(now.toISOString(), m.id, before).run();
        if (!(claim.meta && claim.meta.changes)) return { ok: false, error: 'Already sent.' };
        const unsub = await memberUnsubUrl(env, base, m);
        const r = await sendMarketingEmail(env, { ...message(m, 'Confirm your email for The Circle', confirmBody(await confirmUrl(env, base, m)), unsub, WHY_CONFIRM), tag: 'circle-confirm', log: { kind: 'circle-confirm' } });
        // not sent: as it was. (An address the mail service refuses stays marked as tried, so it is not owed again and again.)
        if (!r.ok && !r.refused) await db.prepare(`UPDATE community_members SET confirm_sent_at = ?, confirm_sends = ? WHERE id = ?`).bind(m.confirm_sent_at || null, m.confirm_sends || 0, m.id).run();
        return r;
    } catch (e) { return { ok: false, error: String(e && e.message) }; }
}
// The button on the join page was pressed with the link's "<member id>.<token>". → { ok, member, first, emailsOn } (member: the
// row, so the page can show their invite link). The first press confirms; a later one is still "ok" and changes nothing.
export async function confirmMember(env, key) {
    const db = env.TRAINING_DB, [idPart, token] = String(key || '').split('.'), id = Number(idPart);
    if (!Number.isInteger(id) || id < 1 || !token) return { ok: false };
    const m = await db.prepare(`SELECT * FROM community_members WHERE id = ?`).bind(id).first();
    if (!m || m.status === 'Declined' || !same(await sign(env, 'confirm', m), token)) return { ok: false };
    const r = await db.prepare(`UPDATE community_members SET confirmed_at = ? WHERE id = ? AND confirmed_at IS NULL`).bind(new Date().toISOString(), m.id).run();
    return { ok: true, member: m, first: !!(r.meta && r.meta.changes), emailsOn: !m.emails_off };
}
// The confirmation for members it is still owed to (they joined while email was not set up, or the send failed): a few a
// request, the desk repeats it. → { ok, error, sent, skipped, left } (skipped: addresses the mail service refuses; the rest still go)
export const OWED_STEP = 20;
const owedSql = `confirmed_at IS NULL AND confirm_sent_at IS NULL AND status != 'Declined' AND emails_off = 0`;
export async function owedCount(db) {
    const r = await db.prepare(`SELECT COUNT(*) AS n FROM community_members WHERE ${owedSql}`).first();
    return (r && r.n) || 0;
}
export async function sendOwed(env, base) {
    const db = env.TRAINING_DB;
    if (!marketingConfigured(env)) return { ok: false, error: 'Email is not set up yet (add the Gmail script in Cloudflare: GMAIL_SCRIPT_URL and GMAIL_SCRIPT_SECRET; or Postmark).' };
    const rows = ((await db.prepare(`SELECT id FROM community_members WHERE ${owedSql} ORDER BY id LIMIT ?`).bind(OWED_STEP).all()).results) || [];
    let sent = 0, skipped = 0;
    for (const row of rows) {
        const r = await sendConfirm(env, base, row.id);
        if (r.ok) sent++;
        else if (r.refused) skipped++;
        else if (r.error !== 'Nothing to send.' && r.error !== 'Already sent.') return { ok: false, error: r.error, sent, skipped, left: await owedCount(db) };
    }
    return { ok: true, sent, skipped, left: await owedCount(db) };
}
// Someone joined with an address that is already in: its owner gets the right email once more (a day apart at most).
export async function sendAgain(env, base, memberId) {
    const m = await env.TRAINING_DB.prepare(`SELECT confirmed_at FROM community_members WHERE id = ?`).bind(memberId).first().catch(() => null);
    if (!m) return { ok: false, error: 'Nothing to send.' };
    return m.confirmed_at ? sendWelcome(env, base, memberId, { again: true }) : sendConfirm(env, base, memberId, { again: true, capped: true });
}

// ---- the welcome ------------------------------------------------------------------------------------------------------
export function welcomeBody(base, m) {
    return [`Hi ${hello(m)},`,
        `Welcome to The Circle, the free community for VAs worldwide.${m.pioneer ? ' You are one of our Founding 50 Pioneers.' : ''}`,
        `Your invite link:\n${L(inviteUrl(base, m))}\nWhen ${INSIDER_INVITES} VA friends join with it, you earn the Circle Insider badge. The same link shows your progress on the device you joined from; keep this email so you always have it.`,
        `Verified jobs (every role pays at least $${MIN_RATE_CENTS / 100} an hour, with no fee to apply):\n${L(base + '/jobs.html')}`,
        `The Red-Flag Radar (scam alerts, and where to report one):\n${L(base + '/red-flags.html')}`,
        `Meet the other VAs in the community:\n${L(COMMUNITY_URL)}`,
        `We never charge VAs a fee. If anyone asks you to pay in our name, report it on the Radar.`,
        `The Virtual Circle team`].join('\n\n');
}
// Sent once a member (welcome_sent_at), and only to a confirmed address. Never throws: joining does not depend on the email going out.
export async function sendWelcome(env, base, memberId, { again = false } = {}) {
    try {
        if (!marketingConfigured(env) || !base) return { ok: false, error: 'Email is not configured.' };
        const db = env.TRAINING_DB;
        // again: someone joined with an address that is already in, so its owner is sent the link once more (a day apart at least)
        const now = new Date(), before = again ? new Date(now.getTime() - 86400000).toISOString() : '';
        const m = await db.prepare(`SELECT * FROM community_members WHERE id = ? AND status != 'Declined' AND emails_off = 0 AND confirmed_at IS NOT NULL AND (welcome_sent_at IS NULL OR welcome_sent_at < ?)`).bind(memberId, before).first();
        if (!m) return { ok: false, error: 'Nothing to send.' };
        // claimed first, so two requests at once cannot both send it
        const claim = await db.prepare(`UPDATE community_members SET welcome_sent_at = ? WHERE id = ? AND (welcome_sent_at IS NULL OR welcome_sent_at < ?)`).bind(now.toISOString(), m.id, before).run();
        if (!(claim.meta && claim.meta.changes)) return { ok: false, error: 'Already sent.' };
        const unsub = await memberUnsubUrl(env, base, m);
        const r = await sendMarketingEmail(env, { ...message(m, 'Welcome to The Circle', welcomeBody(base, m), unsub), tag: 'circle-welcome', log: { kind: 'circle-welcome' } });
        if (!r.ok) await db.prepare(`UPDATE community_members SET welcome_sent_at = ? WHERE id = ?`).bind(m.welcome_sent_at || null, m.id).run();   // not sent: as it was, so it can be sent again
        return r;
    } catch (e) { return { ok: false, error: String(e && e.message) }; }
}

// ---- the Job Drop and the Radar ----------------------------------------------------------------------------------------
// What the next email of a kind would list what is published and has not gone out in one yet (emailed_at), oldest first. An email
// lists MAX_ITEMS at most; the rest wait for the next one.
const TABLE = { jobs: 'community_jobs', radar: 'community_reports' };
const pendingSql = { jobs: `status = 'Published' AND rate_min_cents >= ${MIN_RATE_CENTS} AND emailed_at IS NULL`,
    radar: `status = 'Published' AND public_title != '' AND public_summary != '' AND emailed_at IS NULL` };
export async function pendingItems(db, kind) {
    const r = await db.prepare(`SELECT * FROM ${TABLE[kind]} WHERE ${pendingSql[kind]} ORDER BY published_at, id LIMIT ?`).bind(MAX_ITEMS).all();
    if (kind === 'jobs') return (r.results || []).map((j) => ({ id: j.id, title: j.title, company: j.company || '', rate: rateLabel(j.rate_min_cents, j.rate_max_cents), hours: j.hours || '', applyUrl: /^https?:\/\/[^\s"<>]+$/i.test(j.apply_url || '') ? j.apply_url : '', direct: !!j.direct }));
    return (r.results || []).map((a) => ({ id: a.id, title: a.public_title, summary: a.public_summary, kind: a.kind || 'Other' }));   // only what an admin wrote
}
export async function pendingCount(db, kind) {
    const r = await db.prepare(`SELECT COUNT(*) AS n FROM ${TABLE[kind]} WHERE ${pendingSql[kind]}`).first();
    return (r && r.n) || 0;
}
// at: a time marks them as gone out (only those not marked yet); null puts them back (a send that never started)
const markEmailed = async (db, kind, items, at) => {
    const ids = items.map((x) => Number(x.id)).filter(Number.isInteger);
    if (ids.length) await db.prepare(`UPDATE ${TABLE[kind]} SET emailed_at = ? WHERE id IN (${ids.map(() => '?').join(',')})${at ? ' AND emailed_at IS NULL' : ''}`).bind(at, ...ids).run();
};
// A send that reached nobody is closed as failed and its items go back to "still to send". The items are put back first: if the
// second statement does not happen the send is still under way and can be pressed again, so nothing is lost.
const fail = async (db, kind, send, items, error) => {
    await markEmailed(db, kind, items, null);
    await db.prepare(`UPDATE community_sends SET status = 'Failed', error = ?, lock_until = NULL, finished_at = datetime('now') WHERE id = ?`).bind(error, send.id).run();
};
export const defaultSubject = (kind, items) => kind === 'jobs'
    ? `Verified Job Drop: ${items.length} new role${items.length === 1 ? '' : 's'} at $${MIN_RATE_CENTS / 100} an hour or more`
    : `Red-Flag Radar: ${items.length} new scam alert${items.length === 1 ? '' : 's'}`;
export function digestBody(kind, base, m, intro, items) {
    const parts = [`Hi ${hello(m)},`];
    if (intro) parts.push(typed(intro));
    if (kind === 'jobs') {
        parts.push(`This week's verified jobs. Every role was checked by our team, pays at least $${MIN_RATE_CENTS / 100} an hour and charges no fee to apply.`);
        for (const j of items) parts.push([`${defang(j.title)}${j.company ? ', ' + defang(j.company) : ''}${j.direct ? ' (direct hire)' : ''}`, [j.rate, defang(j.hours)].filter(Boolean).join(' · '), j.applyUrl ? `How to apply: ${L(typed(j.applyUrl))}` : `Details: ${L(base + '/jobs.html')}`].join('\n'));
        parts.push(`The full board:\n${L(base + '/jobs.html')}`);
    } else {
        parts.push(`This week's red flags. Members reported them, our team checked them, and names are left out.`);
        for (const a of items) parts.push(`${defang(a.title)} (${typed(a.kind)})\n${defang(a.summary)}`);
        parts.push(`Seen something that looks wrong? Report it, anonymously if you like:\n${L(base + '/red-flags.html')}`);
    }
    parts.push(`Know a VA who should get this? Your invite link:\n${L(inviteUrl(base, m))}`, `The Virtual Circle team`);
    return parts.join('\n\n');
}
const audienceSql = `status != 'Declined' AND emails_off = 0 AND confirmed_at IS NOT NULL`;
export async function audience(db) {
    const r = await db.prepare(`SELECT COUNT(*) AS n FROM community_members WHERE ${audienceSql}`).first();
    return (r && r.n) || 0;
}
export const cleanSubject = (v) => line(v, 140);
export const cleanIntro = (v) => clip(v, 800);

// One email to one address, to look at before it goes to everyone (addressed as a sample member; its unsubscribe link goes nowhere).
export async function sendTest(env, base, kind, to, subject, intro) {
    const db = env.TRAINING_DB, items = await pendingItems(db, kind);
    if (!items.length) return { ok: false, error: kind === 'jobs' ? 'No jobs have been published since the last Job Drop.' : 'No alerts have been published since the last Radar email.' };
    const sample = { email: to, first_name: 'there', code: 'YOURCODE' };
    return sendMarketingEmail(env, { ...message(sample, '[Test] ' + (subject || defaultSubject(kind, items)), digestBody(kind, base, sample, intro, items), `${base}/community.html`), unsubscribeUrl: undefined, tag: 'circle-test' });
}

// Starts a send (or carries on the one that is under way) and sends the next STEP members. → { ok, error, done, sent, skipped, left, id }
export async function sendStep(env, base, kind, { subject, intro, by }) {
    const db = env.TRAINING_DB;
    if (!marketingConfigured(env)) return { ok: false, error: 'Email is not set up yet (add the Gmail script in Cloudflare: GMAIL_SCRIPT_URL and GMAIL_SCRIPT_SECRET; or Postmark).' };
    let send = await db.prepare(`SELECT * FROM community_sends WHERE kind = ? AND status = 'Sending' ORDER BY id DESC LIMIT 1`).bind(kind).first();
    if (!send) {
        const items = await pendingItems(db, kind);
        if (!items.length) return { ok: false, error: kind === 'jobs' ? 'No jobs have been published since the last Job Drop.' : 'No alerts have been published since the last Radar email.' };
        if (!await audience(db)) return { ok: false, error: 'There are no members to email yet.' };
        // (OR IGNORE: the index allows one 'Sending' row a kind, so of two presses at once only one starts it; the other joins it)
        const made = await db.prepare(`INSERT OR IGNORE INTO community_sends (kind, subject, intro, items, created_by) VALUES (?, ?, ?, ?, ?)`)
            .bind(kind, subject || defaultSubject(kind, items), intro || null, JSON.stringify(items), by || null).run();
        send = await db.prepare(`SELECT * FROM community_sends WHERE kind = ? AND status = 'Sending' ORDER BY id DESC LIMIT 1`).bind(kind).first();
        if (!send) return { ok: false, busy: true, error: 'This email is being sent right now. Give it a moment.' };
    }
    // one request at a time works on a send (a double press, two admins): the lock is taken in one statement and runs out by itself
    const now = new Date(), until = new Date(now.getTime() + LOCK_SECONDS * 1000).toISOString();
    const lock = await db.prepare(`UPDATE community_sends SET lock_until = ? WHERE id = ? AND status = 'Sending' AND (lock_until IS NULL OR lock_until < ?)`).bind(until, send.id, now.toISOString()).run();
    if (!(lock.meta && lock.meta.changes)) return { ok: false, busy: true, error: 'This email is being sent right now. Give it a moment.' };
    send = await db.prepare(`SELECT * FROM community_sends WHERE id = ?`).bind(send.id).first();   // read under the lock: where it really is
    const items = JSON.parse(send.items);
    await markEmailed(db, kind, items, now.toISOString());   // (every step, so a start that was cut short is put right by the next press)
    const members = ((await db.prepare(`SELECT id, email, first_name, code FROM community_members WHERE id > ? AND ${audienceSql} ORDER BY id LIMIT ?`).bind(send.cursor_id, STEP).all()).results) || [];
    let sent = 0, skipped = 0, partial = false;
    if (members.length) {
        const messages = [];
        for (const m of members) messages.push(message(m, send.subject, digestBody(kind, base, m, send.intro, items), await memberUnsubUrl(env, base, m)));
        const r = await sendMarketingBatch(env, messages, 'circle-' + kind);
        // (the Gmail script's day is used up before any went: the send waits where it is; press again tomorrow)
        if (!r.ok && r.quota) {
            await db.prepare(`UPDATE community_sends SET lock_until = NULL, error = ? WHERE id = ?`).bind(r.error, send.id).run();
            return { ok: false, quota: true, error: r.error, id: send.id };
        }
        if (!r.ok) {
            // nothing of this step went out: the send stays where it was and can be pressed again (or is closed as failed if it never started)
            if (send.recipients === 0 && send.cursor_id === 0) await fail(db, kind, send, items, r.error);
            else await db.prepare(`UPDATE community_sends SET lock_until = NULL, error = ? WHERE id = ?`).bind(r.error, send.id).run();
            return { ok: false, error: r.error, id: send.id };
        }
        sent = r.sent; skipped = r.refused.length;
        // (the Gmail script sends a few at a time: the members at the end that were not reached come in the next step)
        if (r.unsent) members.length = members.length - r.unsent;
        partial = !!r.unsent;
    }
    const cursor = members.length ? members[members.length - 1].id : send.cursor_id;
    // the end of the list and not one email was accepted (every address refused): that is not a sent email
    if (members.length < STEP && !partial && send.recipients + sent === 0) {
        const error = 'The mail service accepted none of the addresses, so nothing was sent.';
        await fail(db, kind, send, items, error);
        return { ok: false, error, id: send.id };
    }
    // The step has gone out, so where it got to must be written down: tried three times (every value is absolute, so a repeat
    // changes nothing). If it still cannot be saved the lock is left to run out and the desk is told not to press again blindly.
    let left = 0, saved = false;
    for (let i = 0; i < 3 && !saved; i++) {
        try {
            left = (await db.prepare(`SELECT COUNT(*) AS n FROM community_members WHERE id > ? AND ${audienceSql}`).bind(cursor).first()).n || 0;
            await db.prepare(`UPDATE community_sends SET cursor_id = ?, recipients = ?, skipped = ?, error = NULL, lock_until = NULL,
                status = CASE WHEN ? = 0 THEN 'Sent' ELSE status END, finished_at = CASE WHEN ? = 0 THEN datetime('now') ELSE finished_at END WHERE id = ?`)
                .bind(cursor, send.recipients + sent, send.skipped + skipped, left, left, send.id).run();
            saved = true;
        } catch (e) { /* again */ }
    }
    if (!saved) return { ok: false, error: `${sent} emails went out but the progress could not be saved. Do not press Send again: the same members could get it twice.`, id: send.id };
    return { ok: true, done: left === 0, sent, skipped, left, id: send.id };
}

// For the desk's Emails tab.
export async function mailState(env, db) {
    const out = { configured: marketingConfigured(env), audience: await audience(db), kinds: {} };
    for (const kind of Object.keys(KINDS)) {
        const items = await pendingItems(db, kind);
        const under = await db.prepare(`SELECT id, subject, recipients, error FROM community_sends WHERE kind = ? AND status = 'Sending' ORDER BY id DESC LIMIT 1`).bind(kind).first();
        out.kinds[kind] = { name: KINDS[kind], items, later: Math.max(0, await pendingCount(db, kind) - items.length), subject: defaultSubject(kind, items), underWay: under || null };
    }
    out.sends = ((await db.prepare(`SELECT id, kind, subject, status, recipients, skipped, error, created_by, created_at, finished_at FROM community_sends ORDER BY id DESC LIMIT 20`).all()).results) || [];
    const off = await db.prepare(`SELECT COUNT(*) AS n FROM community_members WHERE emails_off = 1`).first();
    out.unsubscribed = (off && off.n) || 0;
    const wait = await db.prepare(`SELECT COUNT(*) AS n FROM community_members WHERE confirmed_at IS NULL AND status != 'Declined' AND emails_off = 0`).first();
    out.unconfirmed = (wait && wait.n) || 0;
    out.owed = await owedCount(db);   // of those: never sent the confirmation (email was not set up when they joined, or it failed)
    return out;
}
