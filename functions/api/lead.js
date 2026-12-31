// 📨 /api/lead: a Growth funnel's email form (no sign-in). Only with explicit consent (the checkbox); stores the first name, the
// email, the funnel, the traffic source tag and the referral code it came with, and when consent was given. No IP address is
// stored (a per-address limit is kept in this worker's memory only, for a few minutes).
//
// Also the form and the pop-up on the site's own pages (/visit.js): page = the page it was sent from, kind = 'va' (someone who wants
// to train) or 'client' (someone who wants to hire, with an optional note). A client never gets the VA emails: the owner is
// emailed their request at once instead.
//
// POST { email, firstName, consent: true, funnel: <slug>, page?, kind?, note?, src?, ref?, website (a trap field: must be empty) }   JSON, or the plain
//      form post (without JavaScript: answered with a redirect back to the page with ?thanks=1 / ?error=…)
//   → { success } (also for an address already on the list, so the form can't be used to test who signed up)
// Refused: another site's post (403), a body over 2 KB (413), no consent / a bad email (400), too many from one address (429),
// more than DAY_CAP sign-ups today (429). The first email of the sequence goes out at once when email is set up.
import { json, originAllowed } from '../_utils.js';
import { ensureGrowthTables, getSettings, jobStates, cleanSlug, clip, nowIso } from '../_growth.js';
import { cleanSrc } from './funnel.js';
import { cleanPath, pageName } from '../_visitors.js';
import { sendTransactionalEmail } from '../_email.js';
import { notifyAddress } from '../_payment-notify.js';
import { runNurture, nextDue, jobBase } from '../_growth-jobs.js';

const MAX_BODY = 2048, DAY_CAP = 2000, CLIENT_MAILS = 30, PER_ADDR = 5, WINDOW_MS = 10 * 60 * 1000;
const noCache = { 'Cache-Control': 'no-store' };
const recent = new Map();   // address → [times]: memory only, never written anywhere
export const _resetLimits = () => recent.clear();   // (the checks)
export const EMAIL_RE = /^[^\s@<>()",;:]{1,64}@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;

function limited(request) {
    const addr = request.headers.get('CF-Connecting-IP') || '';
    if (!addr) return false;
    const now = Date.now(), list = (recent.get(addr) || []).filter((t) => now - t < WINDOW_MS);
    list.push(now); recent.set(addr, list);
    if (recent.size > 5000) for (const k of recent.keys()) { recent.delete(k); if (recent.size < 2500) break; }
    return list.length > PER_ADDR;
}

export async function onRequestPost(context) {
    const { request, env } = context;
    const isForm = /application\/x-www-form-urlencoded|multipart\/form-data/i.test(request.headers.get('Content-Type') || '');
    let funnel = '';
    const answer = (ok, error, status) => {
        if (!isForm) return json(ok ? { success: true } : { success: false, error }, status, noCache);
        const to = (funnel ? '/go/' + funnel : '/start') + (ok ? '?thanks=1' : '?error=' + encodeURIComponent(error));
        return new Response(null, { status: 303, headers: { Location: to, ...noCache } });
    };
    if (!originAllowed(request)) return json({ success: false, error: 'Wrong origin.' }, 403, noCache);
    if (parseInt(request.headers.get('Content-Length') || '0', 10) > MAX_BODY) return json({ success: false, error: 'Too large.' }, 413, noCache);
    let b;
    try {
        const t = await request.text();
        if (t.length > MAX_BODY) return json({ success: false, error: 'Too large.' }, 413, noCache);
        b = isForm ? Object.fromEntries(new URLSearchParams(t)) : JSON.parse(t);
    } catch (e) { return json({ success: false, error: 'Invalid request body.' }, 400, noCache); }
    if (!b || typeof b !== 'object') return json({ success: false, error: 'Invalid request body.' }, 400, noCache);
    funnel = cleanSlug(b.funnel);
    if (b.website) return answer(true, '', 200);   // a bot filled the trap field: say yes, keep nothing
    if (!(b.consent === true || b.consent === 'yes' || b.consent === 'on')) return answer(false, 'Please tick the box to agree to the emails.', 400);
    const email = String(b.email || '').trim().toLowerCase();
    if (email.length > 254 || !EMAIL_RE.test(email)) return answer(false, 'Please enter a valid email address.', 400);
    const first = clip(String(b.firstName || '').replace(/[<>"{}\\]/g, ''), 60);
    if (!first) return answer(false, 'Please enter your first name.', 400);
    if (limited(request)) return answer(false, 'Too many sign-ups from here just now. Please try again in a few minutes.', 429);
    const db = env.TRAINING_DB;
    try {
        await ensureGrowthTables(db);
        const day = new Date().toISOString().slice(0, 10);
        const c = await db.prepare(`SELECT COUNT(*) AS n FROM growth_leads WHERE substr(created_at, 1, 10) = ?`).bind(day).first();
        if (c && c.n >= DAY_CAP) return answer(false, 'Sign-ups are paused for today. Please try again tomorrow.', 429);
        const source = funnel && await db.prepare(`SELECT 1 FROM growth_funnels WHERE slug = ? AND status = 'published'`).bind(funnel).first() ? funnel : 'site';
        const page = cleanPath(b.page) || null;
        if (b.kind === 'client') {
            const note = clip(b.note, 600) || null;
            // (an address already on the list, e.g. as a VA, is not turned away: its request is kept and its VA emails stop)
            await db.prepare(`INSERT INTO growth_leads (email, first_name, source, src, status, kind, page, note, consent_at, consent_text, updated_at) VALUES (?, ?, ?, ?, 'active', 'client', ?, ?, ?, ?, datetime('now'))
                ON CONFLICT(email) DO UPDATE SET kind = 'client', page = excluded.page, note = COALESCE(excluded.note, note), next_send_at = NULL, contacted_at = NULL, updated_at = datetime('now')`)
                .bind(email, first, source, cleanSrc(b.src), page, note, nowIso(), 'Client form: "Yes, email me about hiring a VA" ticked').run();
            const sent = await db.prepare(`SELECT COUNT(*) AS n FROM growth_leads WHERE kind = 'client' AND substr(updated_at, 1, 10) = ?`).bind(day).first();
            if (context.waitUntil && (!sent || sent.n <= CLIENT_MAILS)) context.waitUntil(sendTransactionalEmail(env, { to: notifyAddress(env), tag: 'client-lead', log: { kind: 'client-lead', ref: page || source },
                subject: `New client lead: ${first}`, text: [`${first} asked about hiring a VA.`, '', `Email: ${email}`, ...(page ? [`Page: ${pageName(page)}`] : []), ...(note ? ['', note] : []), '', 'Reply to them at the email above. All your leads:', new URL(request.url).origin + '/visitors.html#leads'].join('\n') }).catch(() => {}));
            return answer(true, '', 200);
        }
        const settings = await getSettings(db), days = (settings.nurture && settings.nurture.days) || [0];
        const ref = String(b.ref || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
        const r = await db.prepare(`INSERT OR IGNORE INTO growth_leads (email, first_name, source, src, ref, status, consent_at, consent_text, seq_step, next_send_at, page, updated_at)
            VALUES (?, ?, ?, ?, ?, 'active', ?, ?, 0, ?, ?, datetime('now'))`)
            .bind(email, first, source, cleanSrc(b.src), ref.length === 6 ? ref : null, nowIso(), (page ? 'Page' : 'Funnel') + ' form: "Yes, email me about the bootcamp" ticked', nextDue(nowIso(), days, 0), page).run();
        // the first email at once (when email is set up and the nurture job is on)
        if (r.meta && r.meta.changes && context.waitUntil) {
            const on = (await jobStates(db)).find((j) => j.job === 'nurture');
            if (on && on.enabled) context.waitUntil(runNurture(env, settings, await jobBase(env, settings) || new URL(request.url).origin, { onlyLead: r.meta.last_row_id }).catch(() => {}));
        }
        return answer(true, '', 200);
    } catch (e) { return answer(false, 'Not saved. Please try again.', 500); }
}
