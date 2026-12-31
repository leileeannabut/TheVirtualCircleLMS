// 📊 GET /api/trainee-usage (admins only): is each trainee actually using the platform, and what are they on now. Read by the
// admin's Program Access page (app.js loadProgramAccess) in the same load as the access list, never one request a person.
// One query a table, all at once, nothing per person:
//   DB.last_active        when they were last here, kept past sign-out (functions/_last-active.js)
//   DB.heartbeats         online now: a beat within HEARTBEAT_GRACE_SECONDS (the row is deleted at sign-out)
//   DB.activity_log       their last sign-in ('login'), for people from before last_active existed
//   TRAINING_DB.lesson_opens        what they opened last (a lesson slug, 'tool:<id>' or 'program:<key>') and how many
//   TRAINING_DB.submissions         work handed in
//   TRAINING_DB.simulator_results   simulator runs. api/kc.js files each Knowledge Check there too: those are not practice, so they are left out
//   TRAINING_DB.kc_attempts         Knowledge Checks taken: the lessons checked, not the tries
// A table not made yet reads as empty; any other failure is named in "unavailable" and the rest is still answered.
// → { success, now, usage: { <username>: { last_active, online, last_seen, last_login, last_open: { slug, at } | null,
//      lessons_opened, tools_opened, programs_opened, submissions, last_submission, sim_runs, checks } }, unavailable: [...] }
import { json, requireSession, HEARTBEAT_GRACE_SECONDS } from '../_utils.js';

// D1 keeps datetime('now') as "YYYY-MM-DD HH:MM:SS" (UTC) and the code's own times as ISO: one form out
const iso = (v) => {
    if (!v) return null;
    const s = String(v).trim();
    const t = Date.parse(/^\d{4}-\d\d-\d\d \d\d:\d\d(:\d\d)?$/.test(s) ? s.replace(' ', 'T') + 'Z' : s);
    return isNaN(t) ? null : new Date(t).toISOString();
};
const latest = (...vals) => vals.map(iso).filter(Boolean).sort().pop() || null;

export async function onRequestGet({ request, env }) {
    const auth = await requireSession(request, env, { adminOnly: true });
    if (!auth.ok) return auth.response;

    const unavailable = [];
    const read = async (db, name, sql) => {
        if (!db) { unavailable.push(name); return []; }
        try { const r = await db.prepare(sql).all(); return (r && r.results) || []; }
        catch (e) {
            if (!/no such table/i.test(String(e && e.message))) { unavailable.push(name); console.error('trainee usage: ' + name, e); }
            return [];
        }
    };
    const d = env.DB, t = env.TRAINING_DB;
    const [active, beats, logins, opens, subs, sims, checks] = await Promise.all([
        read(d, 'last_active', `SELECT username, last_at FROM last_active`),
        read(d, 'heartbeats', `SELECT username, last_seen, CASE WHEN datetime(last_seen) >= datetime('now', '-${Number(HEARTBEAT_GRACE_SECONDS) || 150} seconds') THEN 1 ELSE 0 END AS online FROM heartbeats`),
        read(d, 'activity_log', `SELECT actor_username AS username, MAX(timestamp) AS at FROM activity_log WHERE action = 'login' GROUP BY actor_username`),
        // (one max() in the select: SQLite then takes slug from that very row, the last thing opened)
        read(t, 'lesson_opens', `SELECT username, slug, MAX(COALESCE(last_at, first_at)) AS at,
            SUM(CASE WHEN slug LIKE 'tool:%' THEN 1 ELSE 0 END) AS tools,
            SUM(CASE WHEN slug LIKE 'program:%' THEN 1 ELSE 0 END) AS programs, COUNT(*) AS n
            FROM lesson_opens GROUP BY username`),
        read(t, 'submissions', `SELECT trainee_username AS username, COUNT(*) AS n, MAX(submitted_at) AS at FROM submissions WHERE trainee_username IS NOT NULL GROUP BY trainee_username`),
        read(t, 'simulator_results', `SELECT username, COUNT(*) AS n, MAX(created_at) AS at FROM simulator_results WHERE username IS NOT NULL AND simulator <> 'Knowledge Check' GROUP BY username`),
        read(t, 'kc_attempts', `SELECT username, COUNT(DISTINCT slug) AS n, MAX(created_at) AS at FROM kc_attempts GROUP BY username`)
    ]);

    const usage = {};
    const of = (name) => usage[name] || (usage[name] = { last_active: null, online: false, last_seen: null, last_login: null, last_open: null,
        lessons_opened: 0, tools_opened: 0, programs_opened: 0, submissions: 0, last_submission: null, sim_runs: 0, checks: 0, _kept: null, _practice: null, _check: null });
    for (const r of active) if (r.username) of(r.username)._kept = r.last_at;
    for (const r of beats) if (r.username) { const u = of(r.username); u.last_seen = iso(r.last_seen); u.online = !!Number(r.online); }
    for (const r of logins) if (r.username) of(r.username).last_login = iso(r.at);
    for (const r of opens) {
        if (!r.username) continue;
        const u = of(r.username), n = Number(r.n) || 0, tools = Number(r.tools) || 0, programs = Number(r.programs) || 0;
        u.last_open = r.slug ? { slug: r.slug, at: iso(r.at) } : null;
        u.tools_opened = tools; u.programs_opened = programs; u.lessons_opened = Math.max(0, n - tools - programs);
    }
    for (const r of subs) if (r.username) { const u = of(r.username); u.submissions = Number(r.n) || 0; u.last_submission = iso(r.at); }
    for (const r of sims) if (r.username) { const u = of(r.username); u.sim_runs = Number(r.n) || 0; u._practice = r.at; }
    for (const r of checks) if (r.username) { const u = of(r.username); u.checks = Number(r.n) || 0; u._check = r.at; }
    for (const u of Object.values(usage)) {
        // last here: whichever is latest of everything that shows they were
        u.last_active = latest(u._kept, u.last_seen, u.last_login, u.last_open && u.last_open.at, u.last_submission, u._practice, u._check);
        delete u._kept; delete u._practice; delete u._check;
    }
    return json({ success: true, now: new Date().toISOString(), usage, unavailable });
}
