// ✅ /api/kc: every lesson's Knowledge Check, graded on the server and saved to the learner's record.
// The questions and their answers live in decks/kc/<slug>.json, built into functions/_kc-bank.js by decks/build-index.py.
// /decks/kc/* is kept off the web (_redirects), and the answers never leave this Function, so reading the lesson's files
// cannot reveal them.
//
// GET  ?slug=<lesson>                 → { title, pass, total, questions: [{ id, q, options: [{ id, text }] }] (questions and
//                                        options in a new order each time), mine: { attempts, best, last, passed } }
// POST { slug, answers: { <qid>: <optionId> } }
//                                     → { score, passed, correct, total, review: [{ id, q, chosen, chosenText, answer, answerText,
//                                        right, why }], mine }
// Only someone who may open the lesson (its Suite unlocked, or the free tier; admins always) can take its check. A trainee's
// attempt is saved: kc_attempts (every attempt, for their history and best score), simulator_results (simulator
// "Knowledge Check", so it shows with their other scores) and, for a lesson in a course with its own store (FT, CM, PD, EA),
// that course's store. An admin's attempt is graded and shown, never saved. KC_DAILY_LIMIT attempts a lesson a day.
import { json, requireSession, logActivity } from '../_utils.js';
import { lessonUnlocked } from '../_paywall.js';
import { DECK_TRACKS } from '../_deck-tracks.js';
import { KC_BANK } from '../_kc-bank.js';
import { recordLessonOpen } from '../_lesson-opens.js';
import { ensureSimResultsTable } from './call-results.js';
import { toCourseFor } from './sim-results.js';
import { issueFor } from './certificates.js';

export const KC_DAILY_LIMIT = 20;
export const DEFAULT_PASS = 80;
// the course whose own store a lesson's score also goes to (sim-results.js COURSES)
export const TRACK_PROGRAM = { 'STANDARD TRAINING': 'FT', 'CM TRAINING': 'CM', 'EA  PA TRAINING-OUTSOURCED MANP': 'EA', 'PROPERTY DAMAGE': 'PD' };
const noCache = { 'Cache-Control': 'no-store' };
const slugOk = (s) => /^[a-z0-9-]{1,120}$/.test(String(s || ''));

let tableOk = false;
export async function ensureKcTable(db) {
    if (tableOk) return;
    await db.prepare(`CREATE TABLE IF NOT EXISTS kc_attempts (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT NOT NULL, slug TEXT NOT NULL, score INTEGER NOT NULL, correct INTEGER NOT NULL, total INTEGER NOT NULL, passed INTEGER NOT NULL, answers TEXT, created_at TEXT DEFAULT (datetime('now')))`).run();
    await db.prepare(`CREATE INDEX IF NOT EXISTS kc_attempts_user ON kc_attempts (username, slug)`).run();
    tableOk = true;
}

// a fresh order every time (crypto, so it can't be predicted)
function shuffled(list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
}
export function bankOf(slug) {
    const b = slugOk(slug) && Object.prototype.hasOwnProperty.call(KC_BANK, slug) ? KC_BANK[slug] : null;
    return b && Array.isArray(b.questions) && b.questions.length ? b : null;
}
async function mineOf(db, username, slug) {
    const [r, last] = await Promise.all([db.prepare(`SELECT COUNT(*) AS attempts, MAX(score) AS best, MAX(passed) AS passed FROM kc_attempts WHERE username = ? AND slug = ?`).bind(username, slug).first(),
        db.prepare(`SELECT score, passed, created_at FROM kc_attempts WHERE username = ? AND slug = ? ORDER BY id DESC LIMIT 1`).bind(username, slug).first()]);
    return { attempts: Number(r && r.attempts) || 0, best: r && r.best != null ? Number(r.best) : null, passed: !!(r && r.passed), last: last || null };
}
// → { session, bank } | { response }
async function gate(request, env, slug) {
    const auth = await requireSession(request, env);
    if (!auth.ok) return { response: auth.response };
    const bank = bankOf(slug);
    if (!bank) return { response: json({ success: false, error: 'This lesson has no Knowledge Check.' }, 404, noCache) };
    if (auth.session.userType !== 'Admin' && !(await lessonUnlocked(env, auth.session, slug)))
        return { response: json({ success: false, error: 'This lesson is locked. Unlock its Suite first.', locked: true }, 403, noCache) };
    return { session: auth.session, bank };
}

export async function onRequestGet({ request, env }) {
    const slug = new URL(request.url).searchParams.get('slug') || '';
    try {
        const g = await gate(request, env, slug);
        if (g.response) return g.response;
        await ensureKcTable(env.TRAINING_DB);
        // (its questions seen is the lesson used, for the one free lesson: _niche.js)
        const trainee = g.session.userType === 'Trainee';
        const [mine] = await Promise.all([trainee ? mineOf(env.TRAINING_DB, g.session.username, slug) : null, trainee ? recordLessonOpen(env, g.session.username, slug).catch(() => false) : null]);
        const questions = shuffled(g.bank.questions).map((q) => ({ id: q.id, q: q.q, options: shuffled(q.options.map((text, i) => ({ id: i, text }))) }));
        return json({ success: true, slug, title: g.bank.title || '', pass: g.bank.pass || DEFAULT_PASS, total: questions.length, questions,
            mine, admin: g.session.userType === 'Admin' }, 200, noCache);
    } catch (e) { return json({ success: false, error: e.message }, 500, noCache); }
}

export async function onRequestPost({ request, env }) {
    let body; try { body = await request.json(); } catch (e) { return json({ success: false, error: 'Invalid request body.' }, 400); }
    const slug = String(body.slug || '');
    try {
        const g = await gate(request, env, slug);
        if (g.response) return g.response;
        const db = env.TRAINING_DB, me = g.session, bank = g.bank;
        await ensureKcTable(db);
        const answers = body.answers && typeof body.answers === 'object' ? body.answers : {};
        const missing = bank.questions.filter((q) => !Object.prototype.hasOwnProperty.call(answers, q.id));
        if (missing.length) return json({ success: false, error: `Answer every question first (${missing.length} left).` }, 400);
        const trainee = me.userType === 'Trainee';
        if (trainee) {
            const today = await db.prepare(`SELECT COUNT(*) AS n FROM kc_attempts WHERE username = ? AND slug = ? AND created_at > datetime('now', '-1 day')`).bind(me.username, slug).first();
            if (today && today.n >= KC_DAILY_LIMIT) return json({ success: false, error: 'That is a lot of attempts today. Review the lesson and try again tomorrow.' }, 429);
        }
        const review = bank.questions.map((q) => {
            const chosen = Number(answers[q.id]);
            const ok = Number.isInteger(chosen) && chosen === q.answer;
            return { id: q.id, q: q.q, chosen: Number.isInteger(chosen) ? chosen : null, chosenText: Number.isInteger(chosen) && q.options[chosen] != null ? q.options[chosen] : '',
                answer: q.answer, answerText: q.options[q.answer], right: ok, why: q.why || '' };
        });
        const correct = review.filter((r) => r.right).length, total = review.length;
        const score = Math.round(correct / total * 100), pass = bank.pass || DEFAULT_PASS, passed = score >= pass;
        let mine = null, certificate = null;
        if (trainee) {
            await db.prepare(`INSERT INTO kc_attempts (username, slug, score, correct, total, passed, answers) VALUES (?, ?, ?, ?, ?, ?, ?)`)
                .bind(me.username, slug, score, correct, total, passed ? 1 : 0, JSON.stringify(Object.fromEntries(review.map((r) => [r.id, r.chosen])))).run();
            // with the learner's other scores (simulator_results), and in their course's own store when the lesson has one
            const title = bank.title || slug, summary = `${correct}/${total} correct · ${passed ? 'passed' : 'not yet passed'} (pass mark ${pass}%)`;
            try {
                await ensureSimResultsTable(db);
                await db.prepare(`INSERT INTO simulator_results (username, full_name, simulator, scenario, score, summary, details, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
                    .bind(me.username, me.fullName || me.username, 'Knowledge Check', title.slice(0, 160), score, summary, JSON.stringify({ slug, correct, total, pass, passed }), new Date().toISOString()).run();
            } catch (e) { /* the attempt itself is kept in kc_attempts */ }
            const program = TRACK_PROGRAM[DECK_TRACKS[slug]];
            if (program) { try { await toCourseFor(env, me.username, program, { simulator: 'Knowledge Check', scenario: title.slice(0, 160), score, at: new Date().toISOString() }); } catch (e) { /* the course store is a courtesy */ } }
            await logActivity(db, me.username, me.batchId, 'KNOWLEDGE_CHECK', { slug, score, passed });
            mine = await mineOf(db, me.username, slug);
            // 🎓 the last check of the Suite: its certificate is issued now (certificates.js; its email goes with the learner mail)
            if (passed) { try { certificate = (await issueFor(env, me.username)).find((c) => c.suiteKey === DECK_TRACKS[slug]) || null; } catch (e) { /* it is issued the next time their certificates are asked for */ } }
        }
        return json({ success: true, slug, score, passed, pass, correct, total, review, mine, certificate, saved: trainee }, 200, noCache);
    } catch (e) { return json({ success: false, error: e.message }, 500, noCache); }
}
