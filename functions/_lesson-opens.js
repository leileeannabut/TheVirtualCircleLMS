// 📖 Lesson opens (not a routed endpoint). The first time a trainee is served a lesson (functions/_middleware.js, the lesson
// gate), one row is kept: lesson_opens (username, slug, first_at) in TRAINING_DB. The same row is kept the first time they
// open a practice tool or a program (api/launch.js: slug 'tool:<id>' or 'program:<key>') or the flash cards ('tool:flashcards'). Nothing else recorded that a lesson was read,
// and the free tier is one lesson, so without this a new sign-up who read it would still look like "no progress yet" to the
// sign-up follow-through (functions/_follow-through.js). It runs in the background and never holds the lesson up.
// (No imports on purpose: the middleware loads this file only when a lesson is served.)
// 🕒 Every later open moves last_at (the admin's Program Access page shows it as "Now training on", api/trainee-usage.js), but at
// most once every LAST_OPEN_EVERY_MS for one person and lesson, so reloading a lesson costs nothing more. A row kept before
// last_at existed has none: it reads as first_at until the next open fills it in.
export const LESSON_OPENS_SQL = `CREATE TABLE IF NOT EXISTS lesson_opens (username TEXT NOT NULL, slug TEXT NOT NULL, first_at TEXT NOT NULL, last_at TEXT, PRIMARY KEY (username, slug))`;
export const LAST_OPEN_EVERY_MS = 10 * 60 * 1000;

let made = false;
export async function ensureLessonOpens(db) {
    if (made) return;
    await db.prepare(LESSON_OPENS_SQL).run();
    // a table made before last_at existed gets it here (once a worker; adding it twice is refused and ignored)
    try { await db.prepare(`ALTER TABLE lesson_opens ADD COLUMN last_at TEXT`).run(); }
    catch (e) { if (!/duplicate column/i.test(String(e && e.message))) throw e; }
    made = true;
}

// → true when this was the first time this person opened this lesson
export async function recordLessonOpen(env, username, slug) {
    const db = env && env.TRAINING_DB;
    if (!db || !username || !slug) return false;
    await ensureLessonOpens(db);
    const now = new Date().toISOString();
    const r = await db.prepare(`INSERT OR IGNORE INTO lesson_opens (username, slug, first_at, last_at) VALUES (?, ?, ?, ?)`).bind(username, slug, now, now).run();
    if (!(r && r.meta && r.meta.changes)) {
        // opened before: only the time of this open, and only when the one kept is more than LAST_OPEN_EVERY_MS old
        const before = new Date(Date.now() - LAST_OPEN_EVERY_MS).toISOString();
        await db.prepare(`UPDATE lesson_opens SET last_at = ? WHERE username = ? AND slug = ? AND (last_at IS NULL OR last_at < ?)`).bind(now, username, slug, before).run();
        return false;
    }
    // They started: the follow-through emails stop at once (and a person who was emailed "came back").
    try {
        await db.prepare(`UPDATE signup_followup SET status = 'progress', stopped_at = ?, stop_reason = ?, next_at = NULL,
            returned_at = CASE WHEN last_sent_at IS NOT NULL AND returned_at IS NULL THEN ? ELSE returned_at END WHERE username = ? AND status = 'active'`).bind(now, /^tool:/.test(slug) ? 'Opened a practice tool' : /^program:/.test(slug) ? 'Opened a program' : 'Opened a lesson', now, username).run();
        await db.prepare(`UPDATE signup_followup SET returned_at = ? WHERE username = ? AND last_sent_at IS NOT NULL AND returned_at IS NULL`).bind(now, username).run();
    } catch (e) { /* the follow-through has not run yet: no table, nothing to stop */ }
    return true;
}
