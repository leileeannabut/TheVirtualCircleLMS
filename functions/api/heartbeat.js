import { json, getCookie, verifySessionToken, requireSession, sessionEnded, upsertSessionHeartbeat, HEARTBEAT_GRACE_SECONDS, SESSION_IDLE_SECONDS, renewedSessionCookie, MASTER_USERNAME, sessionGoogleOk, googleNeededMessage } from '../_utils.js';
import { keepPresence, presenceNow } from '../_presence.js';

export async function onRequestGet({ request, env }) {
    // Who's currently online, their real name, and which case they're
    // viewing — that's admin dashboard info, not something every visitor
    // should be able to pull with no login at all.
    const auth = await requireSession(request, env, { adminOnly: true });
    if (!auth.ok) return auth.response;

    const { results } = await env.DB.prepare(
        `SELECT username, full_name, batch_id, user_type, current_case, last_seen
         FROM heartbeats ORDER BY last_seen DESC`
    ).all();
    // online, idle or away by the server's clock, with the page and the step (functions/_presence.js). A page loaded before
    // presence.js existed sends no place: its heartbeat alone says it is here.
    const place = await presenceNow(env.TRAINING_DB).catch(() => ({}));
    return json((results || []).map((r) => { const ago = Math.max(0, Math.round((Date.now() - Date.parse(String(r.last_seen).replace(' ', 'T') + 'Z')) / 1000)), p = place[r.username];
        return { ...r, ago, status: ago <= HEARTBEAT_GRACE_SECONDS ? 'online' : 'away', ...(p && p.ago <= ago + 60 ? p : {}) }; }));
}

export async function onRequestPost({ request, env }) {
    // NOTE: deliberately NOT using requireSession() here. requireSession()
    // treats a session as dead unless a *recent* heartbeats row already
    // exists (isSessionHeartbeatAlive) — but this endpoint's whole job is
    // to create/refresh that very row. Right after login there is no row
    // yet, so requireSession() would 401 with SESSION_EXPIRED on the very
    // first heartbeat tick and immediately log the user back out.
    //
    // So this endpoint does the lighter checks itself: valid signed
    // session cookie + still-approved account. It intentionally skips the
    // "is there already a live heartbeat" check, since that check doesn't
    // make sense for the endpoint that establishes liveness in the first
    // place.
    const token = getCookie(request, 'tvc_session');
    const session = await verifySessionToken(token, env.SESSION_SECRET);
    if (!session) {
        return json({ success: false, error: 'Not authenticated.', code: 'NOT_AUTHENTICATED' }, 401);
    }
    if (!sessionGoogleOk(env, session)) {
        return json({ success: false, error: googleNeededMessage(env), code: 'GOOGLE_REQUIRED' }, 401);
    }

    const db = env.DB;
    // (the three questions are asked together, one trip's wait instead of three; each answer is still weighed in this order)
    const asked = [sessionEnded(db, session),
        session.username === MASTER_USERNAME ? null : db.prepare(`SELECT status FROM users WHERE username = ?`).bind(session.username).first(),
        db.prepare(`SELECT 1 AS ok FROM heartbeats WHERE username = ? AND datetime(last_seen) >= datetime('now', ?)`).bind(session.username, `-${SESSION_IDLE_SECONDS} seconds`).first().catch(() => null)];
    asked.forEach((p) => p && p.catch(() => {}));

    // Signed out, or the password changed since: a tab left open can't bring that sign-in back.
    if (await asked[0]) {
        return json({ success: false, error: 'Session expired.', code: 'SESSION_EXPIRED' }, 401);
    }

    // The Master Account has no users row by design (login.js): skip the
    // revocation check for it, as requireSession, me.js and _middleware.js do.
    if (session.username !== MASTER_USERNAME) {
        const liveUser = await asked[1];
        if (!liveUser || liveUser.status !== 'Approved') {
            return json({ success: false, error: 'Your access has been revoked.', code: 'ACCESS_REVOKED' }, 401);
        }
    }

    // 🔓 8 hours with no activity ends a session (SESSION_IDLE_SECONDS): a tab that comes back after that can't bring it
    // back with a beat. A sign-in younger than that is good with no row yet (the first beat after logging in).
    const row = await asked[2];
    const fresh = Number(session.iat) && (Date.now() / 1000 - Number(session.iat)) < SESSION_IDLE_SECONDS;
    if (!row && !fresh) return json({ success: false, error: 'Session expired.', code: 'SESSION_EXPIRED' }, 401);
    let body;
    try { body = await request.json(); } catch (e) { return json({ success: false, error: 'Invalid request body.' }, 400); }
    const { fullName, currentCase } = body;

    // Identity comes from the verified session, not the request body —
    // otherwise anyone could POST a heartbeat claiming to be any username,
    // overwriting that user's "currently online" row.
    await upsertSessionHeartbeat(db, {
        username: session.username,
        fullName: fullName || session.username,
        batchId: session.batchId,
        userType: session.userType,
        currentCase: currentCase || null
    });
    // 🟢 where they are, and a trainee's visit (functions/_presence.js): never in the way of the heartbeat
    try { await keepPresence(env.TRAINING_DB, session, body); } catch (e) { console.error('presence not kept', e); }
    // 🕒 the heartbeats row goes at sign-out, so "last here" is kept apart, moved at most every 10 minutes (functions/_last-active.js)
    try { await (await import('../_last-active.js')).touchLastActive(db, session.username); } catch (e) { /* not kept */ }

    // 🔁 the cookie renewed while the session is in use (renewedSessionCookie): an old 12-hour one no longer runs out mid-work
    const renewed = await renewedSessionCookie(env, session);
    const headers = renewed ? { 'Set-Cookie': renewed } : {};
    return json({ success: true, graceSeconds: HEARTBEAT_GRACE_SECONDS }, 200, headers);
}
