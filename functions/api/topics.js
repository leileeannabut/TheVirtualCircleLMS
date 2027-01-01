import { json, requireSession, logActivity, getSiteState, isMaster } from '../_utils.js';
import { FREE_TRACKS } from '../_paywall.js';
import { PROGRAM_PREFIX, programBlock, programUnblock, programSweepClosed, ftSweep, autoSweep } from '../_ft-block.js';

// Topic access. The platform is pay per view: a paid Suite opens when its payment is confirmed (paymongo.js by itself, or the Master
// Account in Financials), and a free one the moment a trainee joins it (REQUEST_ACCESS). By hand:
//   APPROVE  only answers a request that was already waiting before this rule
//   GRANT    the Master Account opens a Suite for a trainee without a payment (or undoes a revoke). Financials lists it under "No payment
//            behind it". No other admin can.

// The programs that have their own site and open through /api/launch: the one list of programs (_programs.js, through
// _ft-block.js's PROGRAM_PREFIX). The Training Directory (programs.html) reads it from here rather than keeping its own copy;
// .github/scripts/sso-audience.mjs checks launch.js's SSO_PROGRAMS has exactly these keys.
const LAUNCHABLE = Object.keys(PROGRAM_PREFIX);

// Access rows are only ever made for trainings that exist.
async function topicExists(db, key) {
    return !!(await db.prepare(`SELECT 1 AS ok FROM topics WHERE key = ?`).bind(String(key)).first());
}

// 🚫 Every training program keeps its own trainee list (_ft-block.js): revoking or suspending a program here puts the
// trainee on that program's block list, so they leave all its sheets and records; granting or restoring it takes them
// off again. It never stops the decision itself: a course that can't be reached is said in the answer (ft.error).
async function ftFollow(env, topicKey, traineeUsername, close, reason, by) {
    const prefix = PROGRAM_PREFIX[topicKey];
    if (prefix === undefined || !env.COURSE_KV) return undefined;
    try {
        const user = await env.DB.prepare(`SELECT username, first_name, mi, last_name, suffix, batch_id FROM users WHERE username = ?`).bind(traineeUsername).first();
        if (!user) return undefined;
        return close ? await programBlock(env, prefix, user, reason, by) : await programUnblock(env, prefix, user);
    } catch (e) { return { error: e.message }; }
}

// 💳 Each training's payment link (topics.payment_url): the Pay button a subscriber sees while it is locked. Added to an
// existing database the first time it is needed.
let paymentColumnOk = false;
async function ensurePaymentColumn(db) {
    if (paymentColumnOk) return;
    try { await db.prepare(`SELECT payment_url FROM topics LIMIT 1`).first(); }
    catch (e) { try { await db.prepare(`ALTER TABLE topics ADD COLUMN payment_url TEXT`).run(); } catch (e2) { /* added meanwhile */ } }
    paymentColumnOk = true;
}
// Only a plain https address (a Stripe Payment Link, PayPal, ...); '' clears it.
function cleanPaymentUrl(v) {
    const t = String(v == null ? '' : v).trim();
    if (!t) return '';
    try { const u = new URL(t); return u.protocol === 'https:' && t.length <= 500 ? u.href : null; } catch (e) { return null; }
}

export async function onRequestGet({ request, env, waitUntil }) {
    const db = env.TRAINING_DB;
    // (asked with the sign-in check, not after it: the list of Suites is public)
    const list = ensurePaymentColumn(db).then(() => db.prepare(`SELECT key, name, sort_order, payment_url FROM topics ORDER BY sort_order ASC, name ASC`).all());
    list.catch(() => {});   // (a failure is answered where the list is used)
    // Never cache this — topic list and access status change as admins
    // approve requests and seed data changes, and a stale cached response
    // here is exactly the kind of bug that's hard to tell apart from a
    // real data problem (as just happened while debugging this).
    const noCache = { 'Cache-Control': 'no-store' };

    const auth = await requireSession(request, env);
    if (!auth.ok) {
        // The main portal is an open directory: trainees don't sign in here,
        // each training program has its own sign-in. Anyone gets the topic
        // list (no access rows). A site-wide Lock still closes it.
        const state = await getSiteState(env.DB);
        if (state.locked) return json({ success: false, error: 'This page has been locked by an administrator.', code: 'SITE_LOCKED' }, 423, noCache);
        try {
            const { results: topics } = await list;
            return json({ success: true, public: true, topics: topics || [], access: [], programs: LAUNCHABLE }, 200, noCache);
        } catch (err) {
            return json({ success: false, error: err.message }, 500, noCache);
        }
    }

    try {
        if (auth.session.userType === 'Admin') {
            const tidy = autoSweep(env, db, auth.session, waitUntil).catch(() => {});   // (in the background: never stops the page)
            if (typeof waitUntil === 'function') waitUntil(tidy); else await tidy;
            // Admins get every trainee's access row per topic, so Master
            // Control can render an approval queue.
            const [{ results: topics }, { results: access }] = await Promise.all([list, db.prepare(
                `SELECT trainee_username, topic_key, status, requested_at, decided_at, decided_by FROM trainee_topic_access`
            ).all()]);
            return json({ success: true, topics: topics || [], access: access || [], programs: LAUNCHABLE }, 200, noCache);
        }

        // Trainee: just their own access rows.
        const [{ results: topics }, { results: myAccess }] = await Promise.all([list, db.prepare(
            `SELECT topic_key, status FROM trainee_topic_access WHERE trainee_username = ?`
        ).bind(auth.session.username).all()]);
        return json({ success: true, topics: topics || [], access: myAccess || [], programs: LAUNCHABLE }, 200, noCache);
    } catch (err) {
        return json({ success: false, error: err.message }, 500, noCache);
    }
}

export async function onRequestPost({ request, env }) {
    const auth = await requireSession(request, env);
    if (!auth.ok) return auth.response;
    const db = env.TRAINING_DB;

    let body;
    try { body = await request.json(); } catch (e) { return json({ success: false, error: 'Invalid request body.' }, 400); }
    const { action, topicKey } = body;

    try {
        if (action === 'SET_PAYMENT_LINK') {
            if (auth.session.userType !== 'Admin') return json({ success: false, error: 'Only admins can set a payment link.' }, 403);
            if (!topicKey || !(await topicExists(db, topicKey))) return json({ success: false, error: 'Unknown training.' }, 404);
            const url = cleanPaymentUrl(body.paymentUrl);
            if (url === null) return json({ success: false, error: 'The payment link must be a full https:// address.' }, 400);
            await ensurePaymentColumn(db);
            await db.prepare(`UPDATE topics SET payment_url = ? WHERE key = ?`).bind(url || null, topicKey).run();
            await logActivity(db, auth.session.username, auth.session.batchId, 'TOPIC_PAYMENT_LINK_SET', { topicKey, paymentUrl: url });
            return json({ success: true, paymentUrl: url });
        }

        if (action === 'REQUEST_ACCESS') {
            if (auth.session.userType !== 'Trainee') return json({ success: false, error: 'Only trainees can request topic access.' }, 403);
            if (!topicKey) return json({ success: false, error: 'topicKey is required.' }, 400);
            if (!(await topicExists(db, topicKey))) return json({ success: false, error: 'Unknown training.' }, 404);

            // 💳 Pay per view: nobody asks an admin for a paid Suite. It opens when its payment is confirmed (paymongo.js, payments.js).
            if (!FREE_TRACKS.includes(topicKey)) return json({ success: false, error: 'This Suite opens once it is paid for. If you have already paid, contact us.', code: 'PAYMENT_REQUIRED' }, 402);
            // A free Suite is joined at once. (A suspended one stays suspended; a finished one stays Completed.)
            await db.prepare(
                `INSERT INTO trainee_topic_access (trainee_username, topic_key, status, requested_at, decided_at, decided_by)
                 VALUES (?, ?, 'Approved', datetime('now'), datetime('now'), 'Free Suite')
                 ON CONFLICT(trainee_username, topic_key) DO UPDATE SET status = 'Approved', decided_at = excluded.decided_at, decided_by = excluded.decided_by
                 WHERE trainee_topic_access.status IN ('Pending', 'Denied')`
            ).bind(auth.session.username, topicKey).run();
            const now = await db.prepare(`SELECT status FROM trainee_topic_access WHERE trainee_username = ? AND topic_key = ?`).bind(auth.session.username, topicKey).first();
            if (!now || (now.status !== 'Approved' && now.status !== 'Passed')) return json({ success: false, error: 'Your access to this Suite is paused. Please contact us.' }, 403);
            await logActivity(db, auth.session.username, auth.session.batchId, 'TOPIC_FREE_JOINED', { topicKey });
            await ftFollow(env, topicKey, auth.session.username, false);
            return json({ success: true, status: now.status });
        }

        if (action === 'GRANT' || action === 'APPROVE' || action === 'DENY') {
            if (auth.session.userType !== 'Admin') return json({ success: false, error: 'Only admins can grant or decide topic access.' }, 403);
            const { traineeUsername } = body;
            if (!topicKey || !traineeUsername) return json({ success: false, error: 'topicKey and traineeUsername are required.' }, 400);
            if (!(await topicExists(db, topicKey))) return json({ success: false, error: 'Unknown training.' }, 404);
            if (!(await env.DB.prepare(`SELECT 1 AS ok FROM users WHERE username = ?`).bind(traineeUsername).first())) return json({ success: false, error: 'That trainee has no account.' }, 404);

            if (action !== 'DENY') {
                const row = await db.prepare(`SELECT status FROM trainee_topic_access WHERE trainee_username = ? AND topic_key = ?`).bind(traineeUsername, topicKey).first();
                const cur = row ? String(row.status) : '';
                if (action === 'APPROVE' && cur !== 'Pending') return json({ success: false, error: 'There is no request waiting for that Suite.' }, 409);
                if (action === 'GRANT' && !isMaster(auth.session)) return json({ success: false, error: 'Only the Master Account can open a Suite for a trainee.' }, 403);
                if (action === 'GRANT' && /^(Approved|Passed)$/.test(cur)) return json({ success: false, error: 'That Suite is already open for them.' }, 409);
                if (action === 'GRANT' && /^Suspended/.test(cur)) return json({ success: false, error: 'That Suite is suspended for them. Press Restore on their row to open it again.' }, 409);
            }
            const status = action === 'DENY' ? 'Denied' : 'Approved';
            await db.prepare(
                `INSERT INTO trainee_topic_access (trainee_username, topic_key, status, requested_at, decided_at, decided_by)
                 VALUES (?, ?, ?, datetime('now'), datetime('now'), ?)
                 ON CONFLICT(trainee_username, topic_key) DO UPDATE SET
                    status = excluded.status, decided_at = excluded.decided_at, decided_by = excluded.decided_by`
            ).bind(traineeUsername, topicKey, status, auth.session.username).run();
            await logActivity(db, auth.session.username, auth.session.batchId, 'TOPIC_ACCESS_' + status.toUpperCase(), { topicKey, traineeUsername });
            const ft = await ftFollow(env, topicKey, traineeUsername, action === 'DENY', 'program access revoked', auth.session.username);
            return json({ success: true, ft });
        }

        // ⏸ Suspend / ▶ Restore: a pause on one trainee's access to one program, short of Revoke. A suspended program can't be
        // opened (launch.js lets only Approved / Passed through) and the trainee can't re-request it; Restore puts back what
        // they had. The row remembers which: 'Suspended' was Approved, 'Suspended-Passed' was Passed (finished), so a
        // trainee who had completed a program is still Completed once restored.
        if (action === 'SUSPEND' || action === 'RESTORE') {
            if (auth.session.userType !== 'Admin') return json({ success: false, error: 'Only admins can suspend or restore program access.' }, 403);
            const { traineeUsername } = body;
            if (!topicKey || !traineeUsername) return json({ success: false, error: 'topicKey and traineeUsername are required.' }, 400);
            const row = await db.prepare(`SELECT status FROM trainee_topic_access WHERE trainee_username = ? AND topic_key = ?`).bind(traineeUsername, topicKey).first();
            const cur = row ? String(row.status) : '';
            let next;
            if (action === 'SUSPEND') {
                if (cur !== 'Approved' && cur !== 'Passed') return json({ success: false, error: 'Only open access (Approved or Completed) can be suspended.' }, 409);
                next = cur === 'Passed' ? 'Suspended-Passed' : 'Suspended';
            } else {
                if (cur !== 'Suspended' && cur !== 'Suspended-Passed') return json({ success: false, error: 'That access isn\'t suspended.' }, 409);
                next = cur === 'Suspended-Passed' ? 'Passed' : 'Approved';
            }
            await db.prepare(
                `UPDATE trainee_topic_access SET status = ?, decided_at = datetime('now'), decided_by = ? WHERE trainee_username = ? AND topic_key = ?`
            ).bind(next, auth.session.username, traineeUsername, topicKey).run();
            await logActivity(db, auth.session.username, auth.session.batchId, action === 'SUSPEND' ? 'TOPIC_ACCESS_SUSPENDED' : 'TOPIC_ACCESS_RESTORED', { topicKey, traineeUsername });
            const ft = await ftFollow(env, topicKey, traineeUsername, action === 'SUSPEND', 'program access suspended', auth.session.username);
            return json({ success: true, status: next, ft });
        }

        // 🧹 A request left by an account that no longer exists (revoked, or a registration rejected) can't be approved or
        // denied (both need the account), so it would sit in the queue for ever: an admin clears it.
        if (action === 'CLEAR') {
            if (auth.session.userType !== 'Admin') return json({ success: false, error: 'Only admins can clear a request.' }, 403);
            const { traineeUsername } = body;
            if (!topicKey || !traineeUsername) return json({ success: false, error: 'topicKey and traineeUsername are required.' }, 400);
            await db.prepare(`DELETE FROM trainee_topic_access WHERE trainee_username = ? AND topic_key = ? AND status = 'Pending'`).bind(traineeUsername, topicKey).run();
            await logActivity(db, auth.session.username, auth.session.batchId, 'TOPIC_ACCESS_CLEARED', { topicKey, traineeUsername });
            return json({ success: true });
        }

        if (action === 'MARK_PASSED') {
            if (auth.session.userType !== 'Admin') return json({ success: false, error: 'Only admins can mark a training as completed.' }, 403);
            const { traineeUsername } = body;
            if (!topicKey || !traineeUsername) return json({ success: false, error: 'topicKey and traineeUsername are required.' }, 400);
            if (!(await topicExists(db, topicKey))) return json({ success: false, error: 'Unknown training.' }, 404);
            if (!(await env.DB.prepare(`SELECT 1 AS ok FROM users WHERE username = ?`).bind(traineeUsername).first())) return json({ success: false, error: 'That trainee has no account.' }, 404);

            await db.prepare(
                `INSERT INTO trainee_topic_access (trainee_username, topic_key, status, requested_at, decided_at, decided_by)
                 VALUES (?, ?, 'Passed', datetime('now'), datetime('now'), ?)
                 ON CONFLICT(trainee_username, topic_key) DO UPDATE SET
                    status = 'Passed', decided_at = datetime('now'), decided_by = excluded.decided_by`
            ).bind(traineeUsername, topicKey, auth.session.username).run();

            // There is no required order any more, so passing one program doesn't open another.
            const unlockedNext = null;

            await logActivity(db, auth.session.username, auth.session.batchId, 'TOPIC_MARKED_PASSED', { topicKey, traineeUsername, unlockedNext });
            const ft = await ftFollow(env, topicKey, traineeUsername, false);
            return json({ success: true, unlockedNext, ft });
        }

        // 🧹 Standard Foundational Training: every trainee revoked here before the course was told (an account revoked
        // while the purge couldn't find their course record, a program access revoked or suspended before this followed
        // it) goes on the course's block list now, so they leave its sheets. Nothing is deleted.
        if (action === 'FT_SWEEP') {
            if (auth.session.userType !== 'Admin') return json({ success: false, error: 'Only admins can do this.' }, 403);
            if (!env.COURSE_KV) return json({ success: false, error: 'Course data isn’t connected (COURSE_KV).' }, 500);
            const r = await ftSweep(env, env.DB, db);
            await logActivity(db, auth.session.username, auth.session.batchId, 'FT_REVOKED_SWEEP', { blocked: r.blocked });
            // and every other program: their Revoked / Suspended access goes on that program's list too
            const o = await programSweepClosed(env, env.DB, db).catch(() => ({ blocked: [] }));
            if (o.blocked.length) await logActivity(db, auth.session.username, auth.session.batchId, 'PROGRAM_REVOKED_SWEEP', { blocked: o.blocked });
            return json({ success: true, blocked: r.blocked, programs: o.blocked });
        }

        return json({ success: false, error: 'Unknown action.' }, 400);
    } catch (err) {
        return json({ success: false, error: err.message }, 500);
    }
}
