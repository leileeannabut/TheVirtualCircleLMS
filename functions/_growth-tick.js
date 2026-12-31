// ⏱ Growth: the Auto Marketer's clock (not a routed endpoint). The jobs
// (_growth-jobs.js runScheduled: each decides for itself whether it is due) are run by a throttled "tick":
//
//   0. The Worker's schedule, every 15 minutes (wrangler.toml [triggers], scripts/worker-entry.js).
//   1. functions/_middleware.js: any request may start one in the background (context.waitUntil), at most once every
//      TICK_MINUTES (env.GROWTH_TICK_MINUTES, default 15). Each Worker isolate also asks the database at most once a minute.
//   2. POST /api/growth/tick with the header X-Growth-Key (functions/api/growth/tick.js): for an outside cron, if one
//      is ever wanted as well. The key is made on the Growth page and shown once.
//   3. The Growth page's "Run now" buttons run one job straight away (they don't use the tick).
//
// Only one tick runs at a time: a row in D1 (growth_tick, strongly consistent) is claimed with one UPDATE that succeeds only when
// no run holds the lock (or its lock has gone stale after LOCK_MINUTES) and the last run is old enough.
import { runScheduled } from './_growth-jobs.js';
import { getSettings, putSetting } from './_growth.js';
import { relinkResults } from './_people.js';

const LOCK_MINUTES = 10;

export const tickMinutes = (env) => { const n = Number(env && env.GROWTH_TICK_MINUTES); return Number.isFinite(n) && n >= 1 ? Math.min(n, 1440) : 15; };

async function ensureTick(db) {
    await db.prepare(`CREATE TABLE IF NOT EXISTS growth_tick (id INTEGER PRIMARY KEY, last_run TEXT, lock_until TEXT, last_by TEXT)`).run();
    await db.prepare(`INSERT OR IGNORE INTO growth_tick (id) VALUES (1)`).run();
}

// Claim the tick: true when this caller may run it now. minMinutes: how long since the last run it must be.
export async function claimTick(db, minMinutes, by) {
    await ensureTick(db);
    const now = new Date(), lock = new Date(now.getTime() + LOCK_MINUTES * 60000).toISOString(), since = new Date(now.getTime() - minMinutes * 60000).toISOString();
    const r = await db.prepare(`UPDATE growth_tick SET lock_until = ?, last_by = ? WHERE id = 1 AND (lock_until IS NULL OR lock_until < ?) AND (last_run IS NULL OR last_run <= ?)`)
        .bind(lock, by, now.toISOString(), since).run();
    return !!(r && r.meta && r.meta.changes);
}
export async function releaseTick(db) {
    await db.prepare(`UPDATE growth_tick SET last_run = ?, lock_until = NULL WHERE id = 1`).bind(new Date().toISOString()).run();
}

// One tick, if it is due and nobody else is running one. → { ran: false, reason } | { ran: true, jobs: [...] }
// origin: the address the visit that started it came in on. The emails link back to the site and are not sent without an address, so
// until one is known (the canonical URL, or an admin opening the Growth page) the first visit's is kept.
export async function maybeTick(env, { by = 'site', minMinutes, origin = '' } = {}) {
    const db = env && env.TRAINING_DB;
    if (!db) return { ran: false, reason: 'no database' };
    if (!(await claimTick(db, minMinutes == null ? tickMinutes(env) : minMinutes, by))) return { ran: false, reason: 'not due, or another run is in progress' };
    try {
        if (/^https:\/\//.test(origin)) {
            const s = await getSettings(db);
            if (!s.canonical_url && !s.seen_origin) await putSetting(db, 'seen_origin', origin);
        }
        await relinkResults(env).catch((e) => console.error('practice results not re-linked', e));   // (practice scores filed under a name instead of an account)
        return { ran: true, jobs: await runScheduled(env) };
    }
    finally { await releaseTick(db).catch(() => {}); }
}
