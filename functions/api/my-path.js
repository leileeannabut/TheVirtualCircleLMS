// 🧭 Where am I, and what is next? GET /api/my-path[?after=<lesson>] (signed in; reads only the person's own rows).
// → { success, lessons: { <slug>: { opened, best, passed } },        lessons opened, and the best Knowledge Check score
//     card: { kind: 'start'|'continue'|'next'|'task'|'done', slug, title, from, href } | null,   the one thing to do now, for the Training Hub
//     niche: null (never asked) | { track, slug, title, opened, passed, lessons, passedCount, unlocked, task: { title, href, done } | null },
//            ('' as the track: not sure yet)   the work they chose and how far they are (functions/_niche.js)
//     offer: { track, left: [titles], task } | null,   only once they passed the free lesson of a Suite they have not unlocked
//     next: { slug, title, open } | null }                           with ?after=: the lesson that follows that one in its Suite
// Nothing is written. The teaching order is decks/build-index.py's (DECK_ORDER in functions/_deck-tracks.js).
import { json, requireSession } from '../_utils.js';
import { lessonUnlocked, trackUnlocked } from '../_paywall.js';
import { nicheOf, lessonsOf, TASKS } from '../_niche.js';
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
    const isAdmin = auth.session.userType === 'Admin';
    const [opens, checks, mine] = await Promise.all([
        db.prepare(`SELECT slug, COALESCE(last_at, first_at) AS at FROM lesson_opens WHERE username = ? ORDER BY at DESC`).bind(me).all(),
        db.prepare(`SELECT slug, MAX(score) AS best, MAX(passed) AS passed FROM kc_attempts WHERE username = ? GROUP BY slug`).bind(me).all(),
        isAdmin ? null : nicheOf(db, me).catch(() => null)
    ]);
    const lessons = {};
    const at = (slug) => (lessons[slug] = lessons[slug] || { opened: true, best: null, passed: false });
    const read = (opens.results || []).filter((r) => has(DECK_TRACKS, r.slug));
    for (const r of read) at(r.slug);
    for (const r of checks.results || []) if (has(DECK_TRACKS, r.slug)) Object.assign(at(r.slug), { best: Number(r.best), passed: !!r.passed });

    // (each lesson and Suite is asked about once, however many steps below need it)
    const asked = {}, once = (k, go) => asked[k] || (asked[k] = go());
    const open = async (slug) => isAdmin || !!(await once('l:' + slug, () => lessonUnlocked(env, auth.session, slug)));
    // the lesson that follows, in teaching order; `fresh` skips the ones already passed
    const following = (slug, fresh) => { const list = suiteOf(slug), i = list.indexOf(slug); return list.slice(i + 1).find((s) => !fresh || !(lessons[s] && lessons[s].passed)) || null; };

    const after = new URL(request.url).searchParams.get('after') || '';
    let next = null;
    if (has(DECK_TRACKS, after)) { const s = following(after); if (s) next = { slug: s, title: titleOf(s), open: await open(s) }; }

    // 🎯 the work they chose: its free first lesson, one practice task, then the rest of the Suite
    let niche = null, offer = null;
    if (mine && !mine.track) niche = { track: '' };
    else if (mine && has(DECK_TRACKS, mine.slug)) {
        const list = lessonsOf(mine.track), t = TASKS[mine.track], l = lessons[mine.slug];
        // (asked together, with the two lessons the card below may need)
        if (read.length) open(read[0].slug).catch(() => {});
        open(mine.slug).catch(() => {});
        const [done, unlocked] = await Promise.all([t ? db.prepare(`SELECT 1 AS x FROM simulator_results WHERE username = ? AND simulator = ? AND scenario LIKE 'Task %' AND score >= 80 LIMIT 1`).bind(me, t.sim).first().then(Boolean, () => false) : false,   // (no practice saved yet: no table)
            trackUnlocked(env, auth.session, mine.track)]);
        niche = { track: mine.track, slug: mine.slug, title: titleOf(mine.slug), opened: !!l, passed: !!(l && l.passed), lessons: list.length, passedCount: list.filter((s) => lessons[s] && lessons[s].passed).length,
            unlocked, task: t ? { title: t.title, href: `/simulators/${t.page}.html?task=${t.id}`, done } : null };
        if (niche.passed && !niche.unlocked) offer = { track: mine.track, left: list.filter((s) => s !== mine.slug).map(titleOf), task: niche.task };
    }
    const sample = niche && niche.track && !niche.passed && await open(niche.slug) ? niche : null;
    const task = niche && niche.passed && niche.task && !niche.task.done ? niche.task : null;

    let card = null;
    if (!read.length) { const s = sample ? sample.slug : FIRST_LESSON; card = { kind: 'start', slug: s, title: titleOf(s) }; }
    else {
        const last = read[0].slug;
        if (!lessons[last].passed) { if (await open(last)) card = { kind: 'continue', slug: last, title: titleOf(last) }; }
        else if (sample) card = { kind: 'next', slug: sample.slug, title: sample.title, from: titleOf(last) };
        else if (task) card = { kind: 'task', title: task.title, href: task.href, from: titleOf(last) };
        else {
            let n = following(last, true) || suiteOf(last).find((s) => !(lessons[s] && lessons[s].passed));
            // the rest of that Suite is locked: the free Suite goes on
            if (n && !(await open(n))) n = suiteOf(FIRST_LESSON).find((s) => !(lessons[s] && lessons[s].passed)) || null;
            if (n) card = { kind: 'next', slug: n, title: titleOf(n), from: titleOf(last) };
            else card = { kind: 'done', slug: last, title: titleOf(last) };
        }
    }
    return json({ success: true, lessons, card, next, niche, offer }, 200, noStore);
}
