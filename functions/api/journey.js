// 🧭 /api/journey: what a visitor did on a page, sent by /journey.js while they are on it (what is kept and what is not: functions/_journeys.js).
//
// POST { pv, visit, sid, path, src, phone, member, secs, depth, sections, acts: [[n, t, kind, what], …] }   (no sign-in) → { success }
//      Bots, administrators and addresses not on the list are answered the same and not kept. Sent again with more as the visit goes on.
// GET  ?days=7                 Master → { report }   the steps, what stops people, the pages (journeyReport)
// GET  ?view=visits&days=7&filter=stopped|form|joined   Master → { visits }
// GET  ?view=visit&id=…        Master → { pages }    one visit, step by step
import { json, requireSession, isMaster, originAllowed, getCookie, verifySessionToken } from '../_utils.js';
import { cleanSid, cleanSrc } from './funnel.js';
import { ensureJourneyTables, journeyReport, recentVisits, oneVisit, dropOldJourneys, words, cleanPath, manilaDay, dayBefore, KINDS, MAX_ACTS, KEEP_JOURNEYS } from '../_journeys.js';

const MAX_BODY = 8192, DAY_CAP = 20000, MAX_SECS = 7200;   // pages a day at most
const BOT = /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|monitor|curl|wget|python|node-fetch|axios/i;
const noCache = { 'Cache-Control': 'no-store' };
let full = { day: '', at: 0, yes: false };   // (asked at most once a minute)
export const _reset = () => { full = { day: '', at: 0, yes: false }; };
const int = (v, max) => Math.max(0, Math.min(max, Math.round(Number(v)) || 0));

export async function onRequestPost({ request, env, waitUntil }) {
    if (!originAllowed(request)) return json({ success: false, error: 'Wrong origin.' }, 403, noCache);
    let b;
    try {
        const t = await request.text();   // (sendBeacon sends text/plain)
        if (t.length > MAX_BODY) return json({ success: false, error: 'Too large.' }, 413, noCache);
        b = JSON.parse(t);
    } catch (e) { return json({ success: false, error: 'Invalid request body.' }, 400, noCache); }
    if (!b || typeof b !== 'object') return json({ success: false, error: 'Invalid request body.' }, 400, noCache);
    const sid = cleanSid(b.sid), visit = cleanSid(b.visit), pv = cleanSid(b.pv), path = cleanPath(b.path), done = () => json({ success: true }, 200, noCache);
    if (!sid || !visit || !pv) return json({ success: false, error: 'Invalid id.' }, 400, noCache);
    if (!path || BOT.test(request.headers.get('User-Agent') || '')) return done();
    let member = b.member ? 1 : 0;
    try { const s = await verifySessionToken(getCookie(request, 'tvc_session'), env.SESSION_SECRET); if (s && s.userType === 'Admin') return done(); if (s) member = 1; } catch (e) { /* not signed in */ }
    const db = env.TRAINING_DB, day = manilaDay(), c = String((request.cf && request.cf.country) || request.headers.get('CF-IPCountry') || '').toUpperCase();
    // signed in: only the step they reached (a lesson opened), never what they press
    const acts = (Array.isArray(b.acts) ? b.acts : []).slice(0, MAX_ACTS).filter((a) => Array.isArray(a) && KINDS.includes(a[2]) && (!member || a[2] === 'lesson') && Number.isInteger(a[0]) && a[0] >= 0 && a[0] < MAX_ACTS)
        .map(([n, t, kind, what]) => ({ n, t: int(t, MAX_SECS), kind, what: words(what, kind === 'error' ? 160 : 80) }));
    const lastOf = (k) => { const l = acts.filter((a) => a.kind === k).pop(); return l ? l.what : null; };
    try {
        await ensureJourneyTables(db);
        if (full.day !== day || Date.now() - full.at > 60000) {
            const n = await db.prepare(`SELECT COUNT(*) AS n FROM visitor_pages WHERE day = ?`).bind(day).first();
            if (full.day !== day) { const p = dropOldJourneys(db).catch(() => {}); if (waitUntil) waitUntil(p); else await p; }   // (once a day: the old ones go)
            full = { day, at: Date.now(), yes: !!n && n.n >= DAY_CAP };
        }
        if (full.yes) return done();
        // (a page belongs to the browser that opened it: another id cannot write over it)
        const r = await db.prepare(`INSERT INTO visitor_pages (pv, visit, sid, day, at, seen, path, src, device, country, member, secs, depth, section, sections, field, tried, err, press, lesson)
            VALUES (?, ?, ?, ?, datetime('now', ?), datetime('now'), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(pv) DO UPDATE SET seen = excluded.seen, secs = MAX(secs, excluded.secs), depth = MAX(depth, excluded.depth), section = COALESCE(excluded.section, section), sections = MAX(sections, excluded.sections),
                field = COALESCE(excluded.field, field), tried = MAX(tried, excluded.tried), err = COALESCE(excluded.err, err), press = COALESCE(excluded.press, press), lesson = MAX(lesson, excluded.lesson) WHERE sid = excluded.sid`)
            .bind(pv, visit, sid, day, `-${int(b.secs, MAX_SECS)} seconds`, path, cleanSrc(b.src), b.phone ? 'Phone' : 'Computer', /^[A-Z]{2}$/.test(c) && c !== 'XX' ? c : null, member, int(b.secs, MAX_SECS), int(b.depth, 100),
                lastOf('section'), int(b.sections, 100), lastOf('field'), acts.some((a) => a.kind === 'send') ? 1 : 0, lastOf('error'), lastOf('press'), acts.some((a) => a.kind === 'lesson') ? 1 : 0).run();
        if (r.meta && r.meta.changes && acts.length) await db.batch(acts.map((a) => db.prepare(`INSERT OR IGNORE INTO visitor_acts (pv, n, t, kind, what) VALUES (?, ?, ?, ?, ?)`).bind(pv, a.n, a.t, a.kind, a.what)));
        return done();
    } catch (e) { return json({ success: false, error: 'Not saved.' }, 500, noCache); }
}

export async function onRequestGet({ request, env }) {
    const auth = await requireSession(request, env);
    if (!auth.ok) return auth.response;
    if (!isMaster(auth.session)) return json({ success: false, error: 'For the Master Account only.' }, 403, noCache);
    const q = new URL(request.url).searchParams, db = env.TRAINING_DB, days = Math.min(KEEP_JOURNEYS, Math.max(1, parseInt(q.get('days'), 10) || 7)), to = manilaDay(), from = dayBefore(to, days - 1);
    try {
        if (q.get('view') === 'visit') { const id = cleanSid(q.get('id')); return id ? json({ success: true, pages: await oneVisit(db, id) }, 200, noCache) : json({ success: false, error: 'Invalid id.' }, 400, noCache); }
        if (q.get('view') === 'visits') return json({ success: true, days, visits: await recentVisits(db, from, to, q.get('filter') || '') }, 200, noCache);
        return json({ success: true, days, report: await journeyReport(db, from, to) }, 200, noCache);
    } catch (e) { return json({ success: false, error: e.message }, 500, noCache); }
}
