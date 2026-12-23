// 🧭 Where am I, and what is next? GET /api/my-path[?after=<lesson>] (signed in; reads only the person's own rows).
// → { success, lessons: { <slug>: { opened, best, passed } },        lessons opened, and the best Knowledge Check score
//     card: { kind: 'start'|'continue'|'next'|'done', slug, title, from } | null,   the one thing to do now, for the Training Hub
//     next: { slug, title, open } | null }                           with ?after=: the lesson that follows that one in its Suite
// Nothing is written. The teaching order is decks/build-index.py's (DECK_ORDER in functions/_deck-tracks.js).
import { json, requireSession } from '../_utils.js';
import { lessonUnlocked } from '../_paywall.js';
import { DECK_TRACKS, DECK_ORDER } from '../_deck-tracks.js';
import { KC_BANK } from '../_kc-bank.js';
import { ensureLessonOpens } from '../_lesson-opens.js';
import { ensureKcTable } from './kc.js';

export const FIRST_LESSON = 'va-foundations-01-welcome-to-the-va-world';
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const titleOf = (slug) => (has(KC_BANK, slug) && KC_BANK[slug].title) || slug.replace(/-/g, ' ');
const suiteOf = (slug) => DECK_ORDER.filter((s) => DECK_TRACKS[s] === DECK_TRACKS[slug]);

export async function onRequestGet({ request, env }) {
    const auth = await requireSession(request, env);
    if (!auth.ok) return auth.response;
    const noStore = { 'Cache-Control': 'no-store' }, me = auth.session.username, db = env.TRAINING_DB;
    if (!db) return json({ success: true, lessons: {}, card: null, next: null }, 200, noStore);
    await ensureLessonOpens(db); await ensureKcTable(db);
    const [opens, checks] = await Promise.all([
        db.prepare(`SELECT slug, COALESCE(last_at, first_at) AS at FROM lesson_opens WHERE username = ? ORDER BY at DESC`).bind(me).all(),
        db.prepare(`SELECT slug, MAX(score) AS best, MAX(passed) AS passed FROM kc_attempts WHERE username = ? GROUP BY slug`).bind(me).all()
    ]);
    const lessons = {};
    const at = (slug) => (lessons[slug] = lessons[slug] || { opened: true, best: null, passed: false });
    const read = (opens.results || []).filter((r) => has(DECK_TRACKS, r.slug));
    for (const r of read) at(r.slug);
    for (const r of checks.results || []) if (has(DECK_TRACKS, r.slug)) Object.assign(at(r.slug), { best: Number(r.best), passed: !!r.passed });

    const isAdmin = auth.session.userType === 'Admin';
    const open = async (slug) => isAdmin || !!(await lessonUnlocked(env, auth.session, slug));
    // the lesson that follows, in teaching order; `fresh` skips the ones already passed
    const following = (slug, fresh) => { const list = suiteOf(slug), i = list.indexOf(slug); return list.slice(i + 1).find((s) => !fresh || !(lessons[s] && lessons[s].passed)) || null; };

    const after = new URL(request.url).searchParams.get('after') || '';
    let next = null;
    if (has(DECK_TRACKS, after)) { const s = following(after); if (s) next = { slug: s, title: titleOf(s), open: await open(s) }; }

    let card = null;
    if (!read.length) card = { kind: 'start', slug: FIRST_LESSON, title: titleOf(FIRST_LESSON) };
    else {
        const last = read[0].slug;
        if (!lessons[last].passed) { if (await open(last)) card = { kind: 'continue', slug: last, title: titleOf(last) }; }
        else {
            const n = following(last, true) || suiteOf(last).find((s) => !(lessons[s] && lessons[s].passed));
            if (n && await open(n)) card = { kind: 'next', slug: n, title: titleOf(n), from: titleOf(last) };
            else if (!n) card = { kind: 'done', slug: last, title: titleOf(last) };
        }
    }
    return json({ success: true, lessons, card, next }, 200, noStore);
}
