// 🧑‍🏫 /api/facilitated: facilitated sessions, weekends only (functions/_facilitated.js has the rules).
//
// GET             a trainee → { fee, days, times, taken, mine }; an admin the same, with nothing of their own
// GET ?view=all   an admin  → { sessions }: every request with the trainee's name, email and payment
// POST { action }:
//   REQUEST {day, hour, topic, note}   a trainee asks for a free Saturday or Sunday hour (the server checks the day)
//   CANCEL  {id}                       a trainee's own, before it is paid
//   ACCEPT  {id, link} | DECLINE {id, reason} | LINK {id, link}      an admin (DECLINE also calls off one already accepted)
import { json, requireSession, logActivity, buildFullName } from '../_utils.js';
import { clip } from '../_growth.js';
import { sendTransactionalEmail } from '../_email.js';
import { notifyAddress, money } from '../_payment-notify.js';
import { ensureTables, pricesOf } from './payments.js';
import { ensureSessionTable, sweepSessions, paymentOf, openDays, isWeekend, startsAt, whenText, calendarLink, mailTrainee, confirmedLines, SESSION_TIMES, PAY_HOURS, MAX_OPEN } from '../_facilitated.js';

const noCache = { 'Cache-Control': 'no-store' };
const bad = (error, status = 400) => json({ success: false, error }, status, noCache);
const oneLine = (v, n) => clip(v, n).replace(/\s+/g, ' ');
const feeOf = async (db) => ((await pricesOf(db)).session || {}).php || 0;
// '' = none given; null = not a web address
const cleanLink = (v) => { const t = String(v || '').trim(); if (!t) return ''; try { const u = new URL(t); return u.protocol === 'https:' && t.length <= 400 && !/\s/.test(t) ? u.href : null; } catch (e) { return null; } };

export async function onRequestGet({ request, env }) {
    const auth = await requireSession(request, env);
    if (!auth.ok) return auth.response;
    const db = env.TRAINING_DB, me = auth.session;
    try {
        await ensureTables(db); await ensureSessionTable(db); await sweepSessions(db);
        if (new URL(request.url).searchParams.get('view') === 'all') {
            if (me.userType !== 'Admin') return bad('Admin access required.', 403);
            const rows = (await db.prepare(`SELECT * FROM facilitated_sessions ORDER BY day DESC, hour DESC LIMIT 500`).all()).results || [], who = {}, pays = {};
            // (each person and each payment asked for together, and the fee with them: one trip's wait, however many sessions)
            const [fee] = await Promise.all([feeOf(db), ...[...new Set(rows.map((r) => r.username))].map(async (n) => { who[n] = await env.DB.prepare(`SELECT * FROM users WHERE username = ?`).bind(n).first().catch(() => null); }),
                ...rows.map(async (r) => { pays[r.id] = await paymentOf(db, r.id); })]);
            const sessions = [];
            for (const s of rows) sessions.push({ ...s, when: whenText(s), past: startsAt(s) < Date.now(), calendar: calendarLink(s), name: buildFullName(who[s.username] || {}) || s.username, email: (who[s.username] || {}).email || '', payment: (pays[s.id] || {}).status || '' });
            return json({ success: true, fee, sessions }, 200, noCache);
        }
        const list = async (q) => (await q.all()).results || [];
        const [taken, rows, fee] = await Promise.all([list(db.prepare(`SELECT day, hour FROM facilitated_sessions WHERE status IN ('Requested', 'Accepted', 'Confirmed')`)),
            me.userType === 'Trainee' ? list(db.prepare(`SELECT * FROM facilitated_sessions WHERE username = ? ORDER BY day DESC, hour DESC LIMIT 10`).bind(me.username)) : [], feeOf(db)]);
        const mine = [], pays = await Promise.all(rows.map((r) => paymentOf(db, r.id)));
        for (const [i, s] of rows.entries()) { const paid = (pays[i] || {}).status || '', ok = s.status === 'Confirmed';
            mine.push({ id: s.id, when: whenText(s), topic: s.topic, status: s.status, paying: paid === 'Submitted', payBy: s.status === 'Accepted' ? s.pay_by : null, reason: s.reason || '', past: startsAt(s) + 3600e3 < Date.now(), link: ok ? s.link || '' : '', calendar: ok ? calendarLink(s) : '' }); }
        return json({ success: true, fee, days: openDays(), times: SESSION_TIMES, taken: taken.map((t) => t.day + '|' + t.hour), mine }, 200, noCache);
    } catch (e) { return bad(e.message, 500); }
}

export async function onRequestPost({ request, env }) {
    const auth = await requireSession(request, env);
    if (!auth.ok) return auth.response;
    const db = env.TRAINING_DB, me = auth.session, origin = new URL(request.url).origin;
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') return bad('Invalid request body.');
    const log = (what, d) => logActivity(db, me.username, me.batchId, what, d);
    try {
        await ensureTables(db); await ensureSessionTable(db); await sweepSessions(db);

        if (body.action === 'REQUEST') {
            if (me.userType !== 'Trainee') return bad('Only trainees request a session.', 403);
            const day = String(body.day || ''), hour = Number(body.hour), topic = oneLine(body.topic, 120), note = clip(body.note, 600);
            if (!isWeekend(day)) return bad('Facilitated sessions are on Saturdays and Sundays only.');
            if (!openDays().includes(day) || !SESSION_TIMES.includes(hour)) return bad('Choose one of the dates and times shown.');
            if (topic.length < 3) return bad('Tell us what you would like help with.');
            const open = await db.prepare(`SELECT COUNT(*) AS n FROM facilitated_sessions WHERE username = ? AND status IN ('Requested', 'Accepted', 'Confirmed') AND day >= ?`).bind(me.username, new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10)).first();
            if (open && open.n >= MAX_OPEN) return bad(`You already have ${MAX_OPEN} sessions coming up. You can ask for another one after the first.`, 409);
            const made = await db.prepare(`SELECT COUNT(*) AS n FROM facilitated_sessions WHERE username = ? AND created_at > datetime('now', '-1 day')`).bind(me.username).first();
            if (made && made.n >= 5) return bad('Too many requests today. Please try again tomorrow.', 429);
            let r;
            try { r = await db.prepare(`INSERT INTO facilitated_sessions (username, day, hour, topic, note) VALUES (?, ?, ?, ?, ?)`).bind(me.username, day, hour, topic, note).run(); }
            catch (e) { if (/UNIQUE/i.test(String(e && e.message))) return bad('Someone just took that time. Please choose another.', 409); throw e; }
            const s = { id: r.meta.last_row_id, username: me.username, day, hour, topic };
            await log('SESSION_REQUESTED', { id: s.id, day, hour });
            const name = oneLine(me.fullName || me.username, 80);
            await sendTransactionalEmail(env, { to: notifyAddress(env), subject: `Session request: ${name}, ${whenText(s)}`, tag: 'facilitated', log: { kind: 'facilitated', username: me.username, ref: 'session #' + s.id },
                text: [`${name} would like a facilitated session.`, '', 'When: ' + whenText(s), 'About: ' + topic, ...(note ? ['Note: ' + note] : []), '', 'Accept or decline it here:', origin + '/facilitated.html', '', 'They pay the fee after you accept.'].join('\n') });
            return json({ success: true, id: s.id, when: whenText(s) }, 200, noCache);
        }

        const s = await db.prepare(`SELECT * FROM facilitated_sessions WHERE id = ?`).bind(Number(body.id) || 0).first();
        if (body.action === 'CANCEL') {
            if (!s || s.username !== me.username) return bad('No such session.', 404);
            if (s.status === 'Confirmed' || (await paymentOf(db, s.id))) return bad('This session has a payment on it. Press Help to talk to us about changing it.', 409);
            const r = await db.prepare(`UPDATE facilitated_sessions SET status = 'Cancelled', decided_at = datetime('now'), decided_by = ? WHERE id = ? AND status IN ('Requested', 'Accepted')`).bind(me.username, s.id).run();
            if (!r.meta.changes) return bad('This session is already closed.', 409);
            await log('SESSION_CANCELLED', { id: s.id });
            return json({ success: true }, 200, noCache);
        }

        if (me.userType !== 'Admin') return bad('Admin access required.', 403);
        if (!s) return bad('No such session.', 404);
        const change = async (set, args, from) => !!(await db.prepare(`UPDATE facilitated_sessions SET ${set} WHERE id = ? AND status IN (${from.map((x) => `'${x}'`).join(', ')})`).bind(...args, s.id).run()).meta.changes;
        const mailed = async (subject, lines) => { const m = await mailTrainee(env, s, subject, lines); return m.ok ? '' : String(m.error || 'The email was not sent.'); };

        if (body.action === 'ACCEPT') {
            const link = cleanLink(body.link), by = Math.min(Date.now() + PAY_HOURS * 3600e3, startsAt(s) - 2 * 3600e3);
            if (link === null) return bad('The meeting link must start with https://');
            if (by <= Date.now()) return bad('This session starts too soon to be paid for. Decline it and ask them to pick another time.', 409);
            if (!(await change(`status = 'Accepted', link = ?, pay_by = ?, decided_at = datetime('now'), decided_by = ?`, [link, new Date(by).toISOString(), me.username], ['Requested']))) return bad('This request was already answered.', 409);
            await log('SESSION_ACCEPTED', { id: s.id, username: s.username });
            const till = new Date(by).toLocaleString('en-US', { timeZone: 'Asia/Manila', weekday: 'long', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' });
            const mail = await mailed('Your session is accepted: one step left', [`Good news. We can do your facilitated session.`, '', 'When: ' + whenText(s), 'About: ' + s.topic, '', `To confirm your place, pay the ${money(await feeOf(db), 'PHP')} fee by ${till} (Manila time):`, origin + '/programs.html#facilitated', '', 'If it is not paid by then, the time opens up for someone else.']);
            return json({ success: true, mail }, 200, noCache);
        }
        if (body.action === 'DECLINE') {
            const reason = oneLine(body.reason, 300), paid = await paymentOf(db, s.id), was = s.status;
            if (!(await change(`status = ?, reason = ?, decided_at = datetime('now'), decided_by = ?`, [was === 'Requested' ? 'Declined' : 'Cancelled', reason, me.username], ['Requested', 'Accepted', 'Confirmed']))) return bad('This session is already closed.', 409);
            await log('SESSION_DECLINED', { id: s.id, username: s.username });
            const mail = await mailed(was === 'Requested' ? 'About your session request' : 'Your facilitated session is called off', [`We are sorry. We can't do the facilitated session on ${whenText(s)}.`, ...(reason ? ['', reason] : []), ...(paid ? ['', 'We will get in touch about your payment.'] : []), '', 'You can choose another weekend time here:', origin + '/programs.html#facilitated']);
            return json({ success: true, mail, refund: !!paid }, 200, noCache);
        }
        if (body.action === 'LINK') {
            const link = cleanLink(body.link);
            if (!link) return bad('The meeting link must start with https://');
            if (!(await change('link = ?', [link], ['Accepted', 'Confirmed']))) return bad('This session is not open.', 409);
            const mail = s.status === 'Confirmed' ? await mailed('The link for your facilitated session', confirmedLines({ ...s, link })) : '';
            return json({ success: true, mail }, 200, noCache);
        }
        return bad('Unknown action.');
    } catch (e) { return bad(e.message, 500); }
}
