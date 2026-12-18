// 🕒 Last active (not a routed endpoint). The heartbeats table says who is online, but a person's row is deleted when they
// sign out, so it cannot say when someone was last here. This keeps that, one small row a person: last_active (username,
// last_at) in DB, moved forward by every sign-in (api/login.js, api/ticket-login.js) and by the page heartbeat
// (api/heartbeat.js POST). A heartbeat moves it at most once every LAST_ACTIVE_EVERY_MS, so a page open all day costs a
// write every few minutes, not one a beat. Read by the admin's Program Access page (api/trainee-usage.js).
export const LAST_ACTIVE_SQL = `CREATE TABLE IF NOT EXISTS last_active (username TEXT PRIMARY KEY, last_at TEXT NOT NULL)`;
export const LAST_ACTIVE_EVERY_MS = 10 * 60 * 1000;

let made = false;
export async function ensureLastActive(db) {
    if (made) return;
    await db.prepare(LAST_ACTIVE_SQL).run();
    made = true;
}

// force: a sign-in always moves it; a heartbeat only when the time kept is older than LAST_ACTIVE_EVERY_MS.
// Never throws: being here is not worth failing a sign-in or a heartbeat over.
export async function touchLastActive(db, username, { force = false } = {}) {
    if (!db || !username) return false;
    try {
        await ensureLastActive(db);
        const now = new Date();
        const before = force ? now.toISOString() : new Date(now.getTime() - LAST_ACTIVE_EVERY_MS).toISOString();
        const r = await db.prepare(`INSERT INTO last_active (username, last_at) VALUES (?, ?)
            ON CONFLICT(username) DO UPDATE SET last_at = excluded.last_at WHERE last_active.last_at < ?`).bind(username, now.toISOString(), before).run();
        return !!(r && r.meta && r.meta.changes);
    } catch (e) {
        console.error('last active not kept', e);
        return false;
    }
}
