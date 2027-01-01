// 🎓 The Training Hub's own learners for Grades & Progress and Progress & Feedback (functions/api/program-progress.js,
// ?program=hub). They learn on the Hub itself, so nothing about them is in the courses' KV: their record is the account
// (users), the lessons they opened (lesson_opens) and their Knowledge Checks (kc_attempts, best score a lesson).
// A row has the same shape as a course trainee's, with a "day" for each lesson they opened.
import { KC_BANK } from './_kc-bank.js';
import { personKeyOf } from './api/call-results.js';

export const HUB = { id: 'hub', label: 'Training Hub', days: 0, unit: 'opened lessons passed' };
const iso = (t) => { const s = String(t || ''); if (!s) return null; return /Z|[+-]\d\d:?\d\d$/.test(s) ? s : s.replace(' ', 'T') + 'Z'; };
const titleOf = (slug) => (Object.prototype.hasOwnProperty.call(KC_BANK, slug) && KC_BANK[slug].title) || slug.replace(/-/g, ' ');
export const avg = (xs) => xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null;

export async function hubTrainees(env) {
    const all = async (db, q) => { try { return (await db.prepare(q).all()).results || []; } catch (e) { return []; } };   // (a table not made yet: nobody has done that)
    const [users, opens, checks] = await Promise.all([
        env.DB.prepare(`SELECT username, first_name, last_name, batch_id, status, created_at FROM users WHERE user_type = 'Trainee'`).all().then((r) => r.results || []),
        all(env.TRAINING_DB, `SELECT username, slug, first_at, last_at FROM lesson_opens`),
        all(env.TRAINING_DB, `SELECT username, slug, MAX(score) AS best, MAX(passed) AS passed, COUNT(*) AS n, MAX(created_at) AS at FROM kc_attempts GROUP BY username, slug`)
    ]);
    const by = new Map(), of = (u) => { if (!by.has(u)) by.set(u, {}); return by.get(u); };
    const row = (u, slug) => { const m = of(u); return m[slug] || (m[slug] = { at: null, first: null, best: null, passed: false }); };
    for (const o of opens) { const r = row(o.username, o.slug); r.first = iso(o.first_at); r.at = iso(o.last_at || o.first_at); }
    for (const c of checks) { const r = row(c.username, c.slug), at = iso(c.at); r.best = Number(c.best); r.passed = !!c.passed; if (!r.at || at > r.at) r.at = at; if (!r.first) r.first = at; }
    return users.map((u) => {
        const name = [u.first_name, u.last_name].filter(Boolean).join(' ') || u.username, mine = by.get(u.username) || {};
        const list = Object.entries(mine).sort((a, b) => String(a[1].first || '').localeCompare(String(b[1].first || '')));
        const days = {};
        list.forEach(([slug, x], i) => { days[i + 1] = { label: titleOf(slug), done: x.passed, score: x.best, task: null, takeaway: null }; });
        return {
            program: HUB.id, id: u.username, name, personKey: personKeyOf(name, u.batch_id || ''), batch: String(u.batch_id || ''),
            status: ['Approved', 'Pending', 'Rejected'].includes(u.status) ? u.status : String(u.status || 'Pending'),
            registeredAt: iso(u.created_at), lastActive: list.map(([, x]) => x.at).filter(Boolean).sort().pop() || null,
            daysDone: list.filter(([, x]) => x.passed).length, daysTotal: list.length, unit: HUB.unit,
            kcAvg: avg(list.map(([, x]) => x.best).filter((v) => v != null)),
            practiceAvg: null, practiceDone: 0, practiceRuns: 0, taskAvg: null, takeawayAvg: null, roleplayAvg: null, roleplayRuns: 0,
            days, feedback: { sent: 0, drafts: 0, unread: 0, latestRating: null, days: {} }
        };
    });
}
