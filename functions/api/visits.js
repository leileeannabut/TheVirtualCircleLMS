// 👀 /api/visits: how many people visit each page (the client is /visit.js; the numbers and tables: functions/_visitors.js).
//
// POST { path, sid, src }   (no sign-in) → { success }       one page opened by one browser. Bots, administrators and addresses that
//                                                            are not on the list (PAGES) are answered the same and not counted.
// GET  ?days=30             Master       → { today, yesterday, period, previous }    see visitReport()
import { json, requireSession, isMaster, originAllowed, getCookie, verifySessionToken } from '../_utils.js';
import { cleanSid, cleanSrc } from './funnel.js';
import { ensureVisitTables, cleanPath, manilaDay, dayBefore, visitReport } from '../_visitors.js';

const MAX_BODY = 512, DAY_CAP = 50000, VIEW_CAP = 200;   // rows a day at most; views one browser can add to one page in a day
const BOT = /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|monitor|curl|wget|python|node-fetch|axios/i;
const noCache = { 'Cache-Control': 'no-store' };
let full = { day: '', at: 0, yes: false };   // whether today's cap is reached, asked at most once a minute (not on every visit)
export const _reset = () => { full = { day: '', at: 0, yes: false }; };   // (the checks)

export async function onRequestPost({ request, env }) {
    if (!originAllowed(request)) return json({ success: false, error: 'Wrong origin.' }, 403, noCache);
    let b;
    try {
        const t = await request.text();
        if (t.length > MAX_BODY) return json({ success: false, error: 'Too large.' }, 413, noCache);
        b = JSON.parse(t);
    } catch (e) { return json({ success: false, error: 'Invalid request body.' }, 400, noCache); }
    if (!b || typeof b !== 'object') return json({ success: false, error: 'Invalid request body.' }, 400, noCache);
    const path = cleanPath(b.path), sid = cleanSid(b.sid), done = () => json({ success: true }, 200, noCache);
    if (!sid) return json({ success: false, error: 'Invalid id.' }, 400, noCache);
    if (!path || BOT.test(request.headers.get('User-Agent') || '')) return done();
    try {
        const s = await verifySessionToken(getCookie(request, 'tvc_session'), env.SESSION_SECRET);
        if (s && s.userType === 'Admin') return done();   // your own visits are not visitors
    } catch (e) { /* not signed in */ }
    const db = env.TRAINING_DB, day = manilaDay(), c = String((request.cf && request.cf.country) || request.headers.get('CF-IPCountry') || '').toUpperCase();
    try {
        await ensureVisitTables(db);
        if (full.day !== day || Date.now() - full.at > 60000) {
            const n = await db.prepare(`SELECT COUNT(*) AS n FROM page_visits WHERE day = ?`).bind(day).first();
            full = { day, at: Date.now(), yes: !!n && n.n >= DAY_CAP };
        }
        if (full.yes) return done();
        await db.prepare(`INSERT INTO page_visits (day, path, sid, src, country) VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(day, path, sid) DO UPDATE SET views = MIN(views + 1, ${VIEW_CAP})`).bind(day, path, sid, cleanSrc(b.src), /^[A-Z]{2}$/.test(c) && c !== 'XX' ? c : null).run();
        return done();
    } catch (e) { return json({ success: false, error: 'Not saved.' }, 500, noCache); }
}

export async function onRequestGet({ request, env }) {
    const auth = await requireSession(request, env);
    if (!auth.ok) return auth.response;
    if (!isMaster(auth.session)) return json({ success: false, error: 'For the Master Account only.' }, 403, noCache);
    const db = env.TRAINING_DB, days = Math.min(365, Math.max(1, parseInt(new URL(request.url).searchParams.get('days'), 10) || 30));
    const to = manilaDay(), from = dayBefore(to, days - 1), y = dayBefore(to, 1), short = ({ visitors, views, leads }) => ({ visitors, views, leads });
    try {
        const [period, previous, today, yesterday] = await Promise.all([visitReport(db, from, to), visitReport(db, dayBefore(from, days), dayBefore(from, 1)), visitReport(db, to, to), visitReport(db, y, y)]);
        return json({ success: true, days, today: short(today), yesterday: short(yesterday), previous: short(previous), period }, 200, noCache);
    } catch (e) { return json({ success: false, error: e.message }, 500, noCache); }
}
