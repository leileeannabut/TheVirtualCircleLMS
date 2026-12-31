// 🟢 Who is really online, and what each trainee did after signing up (not a routed endpoint).
// Every signed-in page reports through /api/heartbeat (presence.js): which page it is on, the step reached there (slide 5 of
// 29), and whether the person is using it (a tap, a key, a scroll or a playing video in the last few minutes, with the tab in
// view). Two tables in TRAINING_DB:
//   person_presence   one row a person: where they are now. state 'active' | 'idle' (open but not used) | 'left' (closed)
//   trainee_visits    one row for each page a trainee opened: when, how long they really used it, how far they got and the
//                     buttons they pressed. Kept VISIT_DAYS. Never what they typed, and nothing from the community chat.
export const PRESENCE_SQL = `CREATE TABLE IF NOT EXISTS person_presence (username TEXT PRIMARY KEY, visit TEXT, state TEXT NOT NULL, page TEXT, label TEXT, step TEXT, device TEXT, since TEXT NOT NULL, seen_at TEXT NOT NULL)`;
export const VISITS_SQL = `CREATE TABLE IF NOT EXISTS trainee_visits (username TEXT NOT NULL, visit TEXT NOT NULL, page TEXT NOT NULL, label TEXT, step TEXT, first_at TEXT NOT NULL, last_at TEXT NOT NULL, secs INTEGER NOT NULL DEFAULT 0, device TEXT, acts TEXT, PRIMARY KEY (username, visit))`;
export const VISIT_DAYS = 180;
export const ONLINE_SECONDS = 100;     // a page in use reports every 30 seconds: three missed in a row is gone
export const IDLE_SECONDS = 150;       // a tab in the background may be slowed to one report a minute

let made = false;
export async function ensurePresence(db) {
    if (made) return;
    await db.prepare(PRESENCE_SQL).run();
    await db.prepare(VISITS_SQL).run();
    await db.prepare(`CREATE INDEX IF NOT EXISTS trainee_visits_at ON trainee_visits (username, first_at)`).run();
    made = true;
}
const clip = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
// only a path of this site, with the few parameters that say which lesson, pack or slide it is
export function cleanPage(v) {
    let u; try { u = new URL(String(v || ''), 'https://x.invalid'); } catch (e) { return ''; }
    if (u.host !== 'x.invalid' || !/^\/[\w\-./%]*$/.test(u.pathname)) return '';
    const q = new URLSearchParams(); for (const k of ['d', 'pack', 's', 'suite', 'scn', 'track']) { const x = u.searchParams.get(k); if (x && /^[\w \-.]{1,80}$/.test(x)) q.set(k, x); }
    return (u.pathname + (q.size ? '?' + q : '')).slice(0, 200);
}
export async function keepPresence(db, session, body) {
    const p = body && body.presence, visit = p && /^[a-z0-9]{8,24}$/i.test(String(p.visit || '')) ? String(p.visit) : '', page = p ? cleanPage(p.page) : '';
    if (!db || !visit || !page) return false;
    await ensurePresence(db);
    const now = new Date().toISOString(), state = ['active', 'idle', 'left'].includes(p.state) ? p.state : 'active';
    const label = clip(p.label, 120), step = clip(p.step, 120), device = p.device === 'Phone' ? 'Phone' : 'Computer';
    // a page that closes says so for itself only: the next page may already have reported
    if (state === 'left') await db.prepare(`UPDATE person_presence SET state = 'left', seen_at = ? WHERE username = ? AND visit = ?`).bind(now, session.username, visit).run();
    // a tab in the background never takes the place of the one being used. A closing page sends 'left' and 'idle' at the same moment, in
    // either order: once it has left, only being used again brings it back
    else await db.prepare(`INSERT INTO person_presence (username, visit, state, page, label, step, device, since, seen_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(username) DO UPDATE SET since = CASE WHEN person_presence.visit = excluded.visit THEN person_presence.since ELSE excluded.since END, visit = excluded.visit, state = excluded.state,
            page = excluded.page, label = excluded.label, step = excluded.step, device = excluded.device, seen_at = excluded.seen_at
        WHERE excluded.state = 'active' OR (person_presence.visit = excluded.visit AND person_presence.state <> 'left') OR (person_presence.visit <> excluded.visit AND (person_presence.state <> 'active' OR person_presence.seen_at < ?))`)
        .bind(session.username, visit, state, page, label, step, device, now, now, new Date(Date.now() - ONLINE_SECONDS * 1000).toISOString()).run();
    if (session.userType !== 'Trainee') return true;
    const secs = Math.max(0, Math.min(86400, Math.round(Number(p.secs) || 0)));
    const acts = page.startsWith('/community-chat') ? [] : (Array.isArray(p.acts) ? p.acts : []).slice(0, 40).map((a) => clip(a, 60)).filter(Boolean);
    // (the time used can't be more than the time since the visit began)
    await db.prepare(`INSERT INTO trainee_visits (username, visit, page, label, step, first_at, last_at, secs, device, acts) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(username, visit) DO UPDATE SET page = excluded.page, label = excluded.label, step = CASE WHEN excluded.step = '' THEN trainee_visits.step ELSE excluded.step END, last_at = excluded.last_at,
            secs = MAX(trainee_visits.secs, MIN(excluded.secs, 60 + CAST((julianday(excluded.last_at) - julianday(trainee_visits.first_at)) * 86400 AS INTEGER))),
            acts = CASE WHEN length(excluded.acts) >= length(COALESCE(trainee_visits.acts, '')) THEN excluded.acts ELSE trainee_visits.acts END`)
        .bind(session.username, visit, page, label, step, now, now, Math.min(secs, 60), device, JSON.stringify(acts)).run();
    if (Math.random() < 0.002) await db.prepare(`DELETE FROM trainee_visits WHERE last_at < ?`).bind(new Date(Date.now() - VISIT_DAYS * 86400000).toISOString()).run();
    return true;
}
// Everyone's place now, with the server's own clock (an admin's wrong clock can't change who is online):
// username → { status: 'online' | 'idle' | 'away', ago, page, label, step, device, since }
export async function presenceNow(db) {
    const out = {};
    let rows = []; try { rows = (await db.prepare(`SELECT * FROM person_presence`).all()).results || []; } catch (e) { return out; }   // (not made yet)
    for (const r of rows) {
        const ago = Math.max(0, Math.round((Date.now() - Date.parse(r.seen_at)) / 1000));
        out[r.username] = { status: r.state === 'active' && ago <= ONLINE_SECONDS ? 'online' : r.state !== 'left' && ago <= IDLE_SECONDS ? 'idle' : 'away', ago, page: r.page, label: r.label, step: r.step, device: r.device, since: r.since };
    }
    return out;
}
