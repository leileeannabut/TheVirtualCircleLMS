// 💳 Subscriptions. Every lesson is locked until the subscriber has paid for it, at one of three levels:
//   • the Full Suite: every training and every lesson (granted only by the Master Account, in Master Control),
//   • a training: all of that training's lessons (trainee_topic_access Approved, or Passed once finished),
//   • a single lesson: that one lesson (trainee_lesson_access Approved).
// A Suite paid online (PayMongo, functions/api/paymongo.js) unlocks by itself once PayMongo confirms the payment. A payment
// by typed reference is verified by the Master Account (functions/api/payments.js), and the old payment-link path
// ("I've paid") is approved by an admin: neither can be confirmed by a machine. The free tier is a few lessons (a deck with "free": true, listed in
// DECK_FREE by decks/build-index.py), open to every signed-in subscriber; everything else is paid. Admins see all.
import { DECK_TRACKS, DECK_FREE, PACK_LESSONS } from './_deck-tracks.js';

// 🆓 Whole Suites that are free for every signed-in subscriber (tagged Free on the Training Hub, the lesson cards and the landing
// page). Keep in step with decks/build-index.py and programs.html. Other Suites keep their free lesson(s) below.
export const FREE_TRACKS = ['VA FOUNDATIONS', 'FREE UPSKILL PROGRAMS'];
export const FREE_LESSONS = DECK_FREE || [];
const OPEN = ['approved', 'passed'];
const stopped = (row) => !!row && /^suspended/i.test(String(row.status || ''));
const open = (row) => !!row && OPEN.includes(String(row.status || '').toLowerCase());

// The paywall's own tables, made the first time they are needed (an existing database has none of them).
let tablesOk = false;
export async function ensurePaywallTables(db) {
    if (tablesOk) return;
    const made = [
        `CREATE TABLE IF NOT EXISTS suite_access (trainee_username TEXT PRIMARY KEY, status TEXT, requested_at TEXT, decided_at TEXT, decided_by TEXT)`,
        `CREATE TABLE IF NOT EXISTS trainee_lesson_access (trainee_username TEXT, lesson_slug TEXT, status TEXT, requested_at TEXT, decided_at TEXT, decided_by TEXT, PRIMARY KEY (trainee_username, lesson_slug))`,
        `CREATE TABLE IF NOT EXISTS paywall_links (item TEXT PRIMARY KEY, payment_url TEXT, updated_by TEXT, updated_at TEXT)`
    ];
    if (typeof db.batch === 'function') await db.batch(made.map((q) => db.prepare(q)));   // (one trip, not one each)
    else for (const q of made) await db.prepare(q).run();
    tablesOk = true;
}

export async function suiteUnlocked(env, session) {
    if (!session) return false;
    if (session.userType === 'Admin') return true;
    await ensurePaywallTables(env.TRAINING_DB);
    return open(await env.TRAINING_DB.prepare(`SELECT status FROM suite_access WHERE trainee_username = ?`).bind(session.username).first());
}

export async function trackUnlocked(env, session, track) {
    if (!session) return false;
    if (session.userType === 'Admin') return true;
    if (!track || FREE_TRACKS.includes(track)) return true;
    const [full, own] = await Promise.all([suiteUnlocked(env, session), env.TRAINING_DB.prepare(`SELECT status FROM trainee_topic_access WHERE trainee_username = ? AND topic_key = ?`)
        .bind(session.username, track).first()]);
    return open(own) || (full && !stopped(own));   // (a Suite an admin suspended is shut to the Full Suite too, as the Hub says)
}

export async function lessonUnlocked(env, session, slug) {
    if (!session) return false;
    if (FREE_LESSONS.includes(slug)) return true;   // the free tier: open to every signed-in subscriber
    if (await trackUnlocked(env, session, lessonTrack(slug))) return true;
    return open(await env.TRAINING_DB.prepare(`SELECT status FROM trainee_lesson_access WHERE trainee_username = ? AND lesson_slug = ?`)
        .bind(session.username, slug).first());
}

// 🧪 A Skills Lab pack (/simulators/lab-packs/<pack>.json) holds the lesson's practice with its answers, so it opens with its lesson.
// '' for a path that is no pack (the list index.json); a pack nobody listed belongs to no lesson, and stays shut to trainees.
export function packName(path) {
    const m = /^\/simulators\/lab-packs\/(.+)$/i.exec(path);
    return m && !/^index\.json$/i.test(m[1]) ? m[1].toLowerCase().replace(/\.json$/, '') : '';
}
export const packLesson = (pack) => Object.prototype.hasOwnProperty.call(PACK_LESSONS, pack) ? PACK_LESSONS[pack] : '';
export async function packUnlocked(env, session, pack) {
    if (!session) return false;
    if (session.userType === 'Admin') return true;
    const slug = packLesson(pack);
    return !!slug && lessonExists(slug) && lessonUnlocked(env, session, slug);
}
// the chooser's list, each pack a trainee can't open yet marked locked with its Suite (three reads, whatever the number of packs)
export async function markPacks(env, session, packs) {
    if (!session || session.userType === 'Admin') return packs;
    const rows = async (q) => (await env.TRAINING_DB.prepare(q).bind(session.username).all()).results || [];
    const [full, suites, lessons] = await Promise.all([suiteUnlocked(env, session), rows(`SELECT topic_key, status FROM trainee_topic_access WHERE trainee_username = ?`),
        rows(`SELECT lesson_slug, status FROM trainee_lesson_access WHERE trainee_username = ?`)]);
    const tracks = suites.filter(open).map((r) => r.topic_key), shut = suites.filter(stopped).map((r) => r.topic_key);
    const own = lessons.filter(open).map((r) => r.lesson_slug);
    return packs.map((p) => {
        const slug = packLesson(p.pack), track = lessonTrack(slug);
        return slug && lessonExists(slug) && (FREE_LESSONS.includes(slug) || own.includes(slug) || !track || FREE_TRACKS.includes(track) || tracks.includes(track) || (full && !shut.includes(track))) ? p : { ...p, locked: true, suite: track };
    });
}

// /decks/data/<slug>.json, /decks/pptx/<slug>.pptx and /decks/video/<slug>/<name>.mp4 (.vtt, .jpg) are one lesson each: the slug names it ('' for anything else,
// e.g. the lesson list index.json, the player and its styles, which every signed-in subscriber may load).
export function lessonSlug(path) {
    const m = /^\/decks\/(?:data\/([a-z0-9-]+)\.json|pptx\/([a-z0-9-]+)\.pptx|video\/([a-z0-9-]+)\/[a-z0-9-]+\.(?:mp4|vtt|jpg))$/i.exec(path);
    const slug = m ? (m[1] || m[2] || m[3]).toLowerCase() : '';
    return slug && slug !== 'index' ? slug : '';
}
export const lessonTrack = (slug) => Object.prototype.hasOwnProperty.call(DECK_TRACKS, slug) ? DECK_TRACKS[slug] : '';
export const lessonExists = (slug) => Object.prototype.hasOwnProperty.call(DECK_TRACKS, slug);

// Only a plain https address (a Stripe Payment Link, PayPal, ...); '' clears it; null = not allowed.
export function cleanPaymentUrl(v) {
    const t = String(v == null ? '' : v).trim();
    if (!t) return '';
    try { const u = new URL(t); return u.protocol === 'https:' && t.length <= 500 ? u.href : null; } catch (e) { return null; }
}
