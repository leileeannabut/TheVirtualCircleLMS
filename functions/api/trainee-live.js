// 👀 /api/trainee-live (administrators only): who is online and where, and what each trainee did after signing up. Read by
// live.html; the data is functions/_presence.js plus what the Portal already keeps.
// GET                  → { online: [...], trainees: [{ username, name, joined, last, stage, stuck, lessons, checks, passed, secs }], counts }
// GET ?username=<u>    → { person, now, stage, events: [{ at, kind, title, detail, secs }] } newest first
import { json, requireSession } from '../_utils.js';
import { ensurePresence, presenceNow } from '../_presence.js';
import { KC_BANK } from '../_kc-bank.js';

const noStore = { 'Cache-Control': 'no-store' };
export const iso = (t) => { const s = String(t || ''); if (!s) return ''; const x = Date.parse(/Z|[+-]\d\d:?\d\d$/.test(s) ? s : s.replace(' ', 'T') + 'Z'); return Number.isFinite(x) ? new Date(x).toISOString() : ''; };
const TOOLS = { ringchannel: 'RING CIRCLE', cms: 'CASE CIRCLE', vault: 'VAult', flashcards: 'Flash cards' };
export const nameOf = (slug) => { const s = String(slug || ''); if (s.startsWith('tool:')) return TOOLS[s.slice(5)] || s.slice(5); if (s.startsWith('program:')) return s.slice(8); return (Object.prototype.hasOwnProperty.call(KC_BANK, s) && KC_BANK[s].title) || s.replace(/-/g, ' '); };
const money = (n, c) => (c === 'USD' ? '$' : '₱') + (Number(n) / 100).toLocaleString('en-US', { maximumFractionDigits: 2 });

// The furthest step a trainee has reached, and what they have not done yet
export const STAGES = ['Signed up only', 'Looked around', 'Opened a lesson', 'Took a Knowledge Check', 'Passed a lesson', 'Opened a checkout', 'Paid'];
export function stageOf(x) { return x.paid ? 6 : x.checkout ? 5 : x.passed ? 4 : x.checks ? 3 : x.lessons ? 2 : x.signedIn || x.visits ? 1 : 0; }

export async function onRequestGet({ request, env }) {
    const auth = await requireSession(request, env, { adminOnly: true });
    if (!auth.ok) return auth.response;
    const d = env.DB, t = env.TRAINING_DB, who = new URL(request.url).searchParams.get('username');
    // (a table made on first use may not be there yet: that is "nothing yet"; anything else is an error worth showing)
    const rows = async (db, q, ...args) => { try { return (await db.prepare(q).bind(...args).all()).results || []; } catch (e) { if (/no such (table|column)/i.test(String(e && e.message))) return []; throw e; } };
    try {
        await ensurePresence(t);
        const place = await presenceNow(t);
        if (who) {
            const u = (await rows(d, `SELECT username, first_name, last_name, email, status, user_type, created_at FROM users WHERE username = ?`, who))[0];
            if (!u || u.user_type !== 'Trainee') return json({ success: false, error: 'No such trainee.' }, 404, noStore);
            const [visits, opens, checks, sims, logins, tries, pays, niche] = await Promise.all([
                rows(t, `SELECT * FROM trainee_visits WHERE username = ? ORDER BY first_at DESC LIMIT 400`, who),
                rows(t, `SELECT slug, first_at FROM lesson_opens WHERE username = ?`, who),
                rows(t, `SELECT slug, score, passed, created_at FROM kc_attempts WHERE username = ? ORDER BY id DESC LIMIT 200`, who),
                rows(t, `SELECT simulator, scenario, score, created_at FROM simulator_results WHERE username = ? AND simulator <> 'Knowledge Check' ORDER BY id DESC LIMIT 200`, who),
                rows(d, `SELECT timestamp FROM activity_log WHERE actor_username = ? AND action = 'login' ORDER BY timestamp DESC LIMIT 100`, who),
                rows(t, `SELECT item, method, amount, currency, status, created_at FROM payment_intents WHERE username = ? ORDER BY created_at DESC LIMIT 50`, who),
                rows(t, `SELECT item_label, amount, currency, method, status, submitted_at, decided_at FROM payments WHERE username = ? ORDER BY id DESC LIMIT 50`, who),
                rows(t, `SELECT track, slug, chosen_at FROM trainee_niche WHERE username = ?`, who)
            ]);
            const ev = [], add = (at, kind, title, detail = '', secs = 0) => { const x = iso(at); if (x) ev.push({ at: x, kind, title, detail, secs }); };
            add(u.created_at, 'signup', 'Signed up');
            logins.forEach((r) => add(r.timestamp, 'login', 'Signed in'));
            niche.forEach((r) => add(r.chosen_at, 'choice', 'Chose the kind of work they want', r.slug ? 'Free lesson: ' + nameOf(r.slug) : ''));
            visits.forEach((r) => { let acts = []; try { acts = JSON.parse(r.acts || '[]'); } catch (e) { acts = []; }
                add(r.first_at, 'page', r.label || r.page, [r.step ? 'Got to: ' + r.step : '', acts.length ? 'Pressed: ' + acts.join(' → ') : '', r.device === 'Phone' ? 'On a phone' : ''].filter(Boolean).join('\n'), Number(r.secs) || 0); });
            opens.forEach((r) => add(r.first_at, 'lesson', 'Opened for the first time: ' + nameOf(r.slug)));
            checks.forEach((r) => add(r.created_at, r.passed ? 'pass' : 'check', `Knowledge Check ${r.passed ? 'passed' : 'not passed'}: ${r.score}%`, nameOf(r.slug)));
            sims.forEach((r) => add(r.created_at, 'practice', `Practice: ${r.simulator}${r.score != null ? ` · ${r.score}%` : ''}`, r.scenario || ''));
            tries.forEach((r) => add(r.created_at, 'checkout', `Opened a checkout: ${r.item === 'suite' ? 'Full Suite' : String(r.item).replace(/^topic:/, '')}`, `${r.method} · ${money(r.amount, r.currency)}${r.status === 'Used' ? '' : ' · did not send a payment'}`));
            pays.forEach((r) => add(r.submitted_at, 'pay', `Payment ${String(r.status).toLowerCase()}: ${r.item_label || ''}`, `${r.method} · ${money(r.amount, r.currency)}`));
            ev.sort((a, b) => b.at.localeCompare(a.at));
            const stage = stageOf({ paid: pays.some((p) => p.status === 'Verified' && p.amount > 0), checkout: tries.length || pays.length, passed: checks.some((c) => c.passed), checks: checks.length, lessons: opens.filter((o) => !/^(tool|program):/.test(o.slug)).length, signedIn: logins.length, visits: visits.length });
            return json({ success: true, person: { username: u.username, name: [u.first_name, u.last_name].filter(Boolean).join(' ') || u.username, joined: iso(u.created_at), status: u.status }, now: place[who] || null, stage: STAGES[stage], secs: visits.reduce((a, r) => a + (Number(r.secs) || 0), 0), events: ev.slice(0, 600) }, 200, noStore);
        }
        const [users, beats, visits, lastVisit, opens, checks, logins, tries, pays] = await Promise.all([
            rows(d, `SELECT username, first_name, last_name, status, user_type, created_at FROM users WHERE status = 'Approved'`),
            rows(d, `SELECT username, full_name, user_type FROM heartbeats`),
            rows(t, `SELECT username, COUNT(*) AS n, SUM(secs) AS secs FROM trainee_visits GROUP BY username`),
            // (one MAX in the select: SQLite takes the rest of the row from that very visit)
            rows(t, `SELECT username, label, step, MAX(last_at) AS at FROM trainee_visits GROUP BY username`),
            // (lessons only in the count: a practice tool or a program is kept in the same table, as 'tool:…' or 'program:…')
            rows(t, `SELECT username, slug, SUM(CASE WHEN slug LIKE 'tool:%' OR slug LIKE 'program:%' THEN 0 ELSE 1 END) AS n, MAX(COALESCE(last_at, first_at)) AS at FROM lesson_opens GROUP BY username`),
            rows(t, `SELECT username, COUNT(DISTINCT slug) AS n, COUNT(DISTINCT CASE WHEN passed THEN slug END) AS passed, MAX(created_at) AS at FROM kc_attempts GROUP BY username`),
            rows(d, `SELECT actor_username AS username, MAX(timestamp) AS at FROM activity_log WHERE action = 'login' GROUP BY actor_username`),
            rows(t, `SELECT username, COUNT(*) AS n, MAX(created_at) AS at FROM payment_intents GROUP BY username`),
            rows(t, `SELECT username, MAX(CASE WHEN status = 'Verified' AND amount > 0 THEN 1 ELSE 0 END) AS paid, MAX(submitted_at) AS at FROM payments GROUP BY username`)
        ]);
        const by = (list) => new Map(list.map((r) => [r.username, r])), V = by(visits), L = by(lastVisit), O = by(opens), C = by(checks), G = by(logins), T = by(tries), P = by(pays), signed = new Set(beats.map((b) => b.username));
        const trainees = users.filter((u) => u.user_type === 'Trainee').map((u) => {
            const k = u.username, v = V.get(k), l = L.get(k), o = O.get(k), c = C.get(k), g = G.get(k), y = T.get(k), p = P.get(k);
            const stage = stageOf({ paid: p && p.paid, checkout: y || p, passed: c && c.passed, checks: c && c.n, lessons: o && o.n, signedIn: g, visits: v && v.n });
            const lasts = [[l && iso(l.at), l && l.label + (l.step ? ' · ' + l.step : '')], [o && iso(o.at), o && nameOf(o.slug)], [c && iso(c.at), 'A Knowledge Check'], [y && iso(y.at), 'The checkout'], [g && iso(g.at), 'Signed in']].filter((x) => x[0]).sort((a, b) => b[0].localeCompare(a[0]));
            return { username: k, name: [u.first_name, u.last_name].filter(Boolean).join(' ') || k, joined: iso(u.created_at), last: lasts[0] ? lasts[0][0] : '', doing: l && l.label ? l.label + (l.step ? ' · ' + l.step : '') : lasts[0] ? lasts[0][1] : '',
                stage, lessons: (o && Number(o.n)) || 0, checks: (c && Number(c.n)) || 0, passed: (c && Number(c.passed)) || 0, secs: (v && Number(v.secs)) || 0 };
        }).sort((a, b) => b.joined.localeCompare(a.joined));
        const names = new Map(users.map((u) => [u.username, [u.first_name, u.last_name].filter(Boolean).join(' ')]));
        const online = Object.entries(place).filter(([k, x]) => signed.has(k) && x.status !== 'away').map(([k, x]) => { const b = beats.find((r) => r.username === k); return { username: k, name: names.get(k) || b.full_name || k, admin: b.user_type === 'Admin', ...x }; })
            .sort((a, b) => (a.status === 'online' ? 0 : 1) - (b.status === 'online' ? 0 : 1) || a.name.localeCompare(b.name));
        return json({ success: true, now: new Date().toISOString(), stages: STAGES, online, trainees, counts: STAGES.map((_, i) => trainees.filter((x) => x.stage === i).length) }, 200, noStore);
    } catch (e) { console.error('trainee-live', e); return json({ success: false, error: 'The list could not be read just now. Please try again.' }, 500, noStore); }
}
