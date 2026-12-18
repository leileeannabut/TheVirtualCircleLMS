import { googleRequired, verifyGoogleCredential, json, logActivity, verifyPassword, isLegacyPlaintext, upgradePasswordHash, createSessionToken, sessionCookie, upsertSessionHeartbeat, buildFullName, MASTER_USERNAME, verifyMasterCredentials, normalizePassword, loginBlocked, loginFailed, needsNewPassword, findUserByUsername, AMBIGUOUS_USERNAME_MESSAGE, SESSION_MAX_SECONDS, adminAttempts } from '../_utils.js';

// An approved account made without a password (the trainers' accounts): whatever was typed in the password box,
// the sign-in page asks them to choose their password (portal.js -> POST /api/set-password).
function choosePassword(user) {
    if (user.status !== 'Approved') return json({ success: false, error: 'This account is not active. Please contact an administrator.' }, 403);
    return json({ success: false, code: 'SET_PASSWORD', error: 'Welcome! Choose a password for your account to finish setting it up.' }, 409);
}

export async function onRequestPost({ request, env }) {
    const db = env.DB;
    let body;
    try {
        body = await request.json();
    } catch (e) {
        return json({ success: false, error: 'Invalid request body.' }, 400);
    }

    const { portalMode } = body;
    if (portalMode !== 'Trainee' && portalMode !== 'Admin') {
        return json({ success: false, error: 'Invalid portal selection.' }, 400);
    }
    // No signing secret: nobody can be given a session, so say what to fix instead of failing after the password check.
    if (!env.SESSION_SECRET) {
        return json({ success: false, code: 'SESSION_SECRET_NOT_SET', error: "Sign-in isn't set up on this site yet. In Cloudflare, add the secret SESSION_SECRET (a long random string, Settings → Variables and Secrets) and redeploy." }, 503);
    }
    // 🔐 a @example.com Google account first (the rule is on with GOOGLE_CLIENT_ID, _utils.js), before any password is
    // looked at: someone on a personal Google account / Chrome profile is told to switch, whatever the username and password
    // 🚪 The administrators' door (_utils.js). `door.open` is false only when ADMIN_DOOR is set and this browser has not
    // come through the door address. Then nothing here can start an administrator session, and nothing here says whether
    // an administrator's username or password was right: the answer is the plain wrong-password one, from either form.
    const attempted = String(body.username || '');
    const door = await adminAttempts(request, env, attempted);
    let gEmail = '';
    if (googleRequired(env) && !(portalMode === 'Admin' && !door.open)) {
        const g = await verifyGoogleCredential(env, body.googleCredential);
        if (!g.ok) return json({ success: false, code: g.code, error: g.error, email: g.email || '' }, 403);
        gEmail = g.email;
    }

    let user;
    let dbUserType;
    // Wrong passwords are counted per username and connection (see _utils.js): after 10 in 10 minutes, wait.
    // Tries at an administrator account are also limited per connection, whatever usernames are tried, and counted
    // BEFORE the password is checked (_utils.js adminAttempts: door.take). There is no refusal per account (a stranger
    // elsewhere could then keep the owner out), only an alert. A browser outside the door is counted apart from one
    // inside it, so a stranger's wrong passwords never use up the tries of the owner's own browser.
    const tooMany = () => json({ success: false, error: 'Too many wrong passwords. Wait 10 minutes and try again, or ask your trainer.', code: 'TOO_MANY_TRIES' }, 429);
    const plainWrong = () => json({ success: false, error: 'Incorrect username or password.' }, 401);
    if (portalMode === 'Admin' ? (!(await door.take()) || (door.open && await loginBlocked(db, request, attempted))) : await loginBlocked(db, request, attempted)) return tooMany();
    // (adminTarget: a try at an administrator account. That is every try on the administrator sign-in, and a try on the
    // trainee form that names an administrator account, so the trainee form is not a way around the limits above.)
    const wrong = async (adminTarget = portalMode === 'Admin') => {
        if (adminTarget) await door.failed();
        if (!adminTarget || door.open) await loginFailed(db, request, attempted);
        return json({ success: false, error: 'Incorrect username or password.' }, 401);
    };

    if (portalMode === 'Trainee') {
        // Trainees sign in here once, with their username and password, and open each
        // training program from Virtual Circle Training Hub (/api/launch hands them over).
        // A name alone isn't enough: it can be guessed, and two trainees can share one.
        const { username, password } = body;
        // (an empty password is let through to the lookup: an account still waiting for its first password has none to type)
        if (!username) {
            return json({ success: false, error: 'Please enter both username and password.' }, 400);
        }
        // The master account is an administrator: with the right password, say where to sign in instead of "incorrect".
        if (username === MASTER_USERNAME) {
            // (a connection that has used up its administrator tries gets the plain wrong-password answer here, the same
            // as any trainee username, so the trainee form never shows which usernames are administrators)
            if (!(await door.take())) return plainWrong();
            // (🚪 outside the door: no hint that the password was right)
            if (verifyMasterCredentials(env, username, password) && door.open) {
                await door.giveBack();
                return json({ success: false, error: 'This is an administrator account. Please use the Admin Login.', code: 'WRONG_PORTAL' }, 403);
            }
            return await wrong(true);
        }
        const found = await findUserByUsername(db, username);
        if (found.ambiguous) { await loginFailed(db, request, attempted); return json({ success: false, code: 'AMBIGUOUS_USERNAME', error: AMBIGUOUS_USERNAME_MESSAGE }, 409); }
        user = found.user;
        if (user && needsNewPassword(user.password) && (user.user_type || 'Trainee') === 'Trainee') return choosePassword(user);
        if (!password) return json({ success: false, error: 'Please enter both username and password.' }, 400);
        const adminAccount = !!user && (user.user_type || user.userType || 'Trainee') !== 'Trainee';
        if (adminAccount && !(await door.take())) return plainWrong();   // (see the Master Account above)
        if (!user || !(await verifyPassword(password, user.password))) {
            return await wrong(adminAccount);
        }
        if (isLegacyPlaintext(user.password)) {
            await upgradePasswordHash(db, user.id, password);
        }
        dbUserType = user.user_type || user.userType || 'Trainee';
        if (dbUserType !== 'Trainee') {
            if (!door.open) return await wrong(true);   // 🚪 an administrator's right password typed on the trainee form, outside the door
            await door.giveBack();
            return json({
                success: false,
                error: 'This is an administrator account. Please use the Admin Login.',
                code: 'WRONG_PORTAL'
            }, 403);
        }
    } else {
        // Admin Portal — unchanged: real username + password required,
        // including the Master Account's own credential path.
        const { username, password } = body;
        if (!username) {
            return json({ success: false, error: 'Please enter both username and password.' }, 400);
        }
        // 🚪 outside the door: the same answer whoever was named and whatever was typed
        if (!door.open) return await wrong();

        if (username === MASTER_USERNAME) {
            // No secret on this site: say so, instead of "incorrect" (no password could ever work until it is set).
            if (!normalizePassword(env.MASTER_ADMIN_PASSWORD)) {
                return json({ success: false, code: 'MASTER_NOT_SET', error: "The master admin password isn't set up on this site yet. In Cloudflare, add MASTER_ADMIN_PASSWORD (Settings → Variables and Secrets) and redeploy." }, 503);
            }
            if (!password || !verifyMasterCredentials(env, username, password)) {
                return await wrong();
            }
            user = { id: 'MASTER', username: MASTER_USERNAME, batch_id: 'MASTER-ADMIN', status: 'Approved' };
            dbUserType = 'Admin';
        } else {
            const found = await findUserByUsername(db, username);
            if (found.ambiguous) { await loginFailed(db, request, attempted); return json({ success: false, code: 'AMBIGUOUS_USERNAME', error: AMBIGUOUS_USERNAME_MESSAGE }, 409); }
            user = found.user;
            if (user && needsNewPassword(user.password) && user.user_type === 'Admin') return choosePassword(user);
            if (!password) return json({ success: false, error: 'Please enter both username and password.' }, 400);
            if (!user || !(await verifyPassword(password, user.password))) {
                return await wrong();
            }
            if (isLegacyPlaintext(user.password)) {
                await upgradePasswordHash(db, user.id, password);
            }

            dbUserType = user.user_type || user.userType || 'Trainee';
            if (dbUserType !== 'Admin') {
                return json({
                    success: false,
                    error: 'Wrong Portal: this account is not authorized to log in through the Admin Portal.',
                    code: 'WRONG_PORTAL'
                }, 403);
            }
        }
    }

    await door.giveBack();   // the password was right: this try does not count against the connection

    // Enforce account status restrictions (master account is always Approved)
    if (user.status === 'Pending') {
        return json({ success: false, error: 'This account is waiting for an administrator to check it. You can sign in as soon as that is done. Please ask your trainer if it has been a while.', code: 'ACCOUNT_WAITING' }, 403);
    }
    if (user.status === 'Rejected') {
        return json({ success: false, error: 'This registration was declined. Please contact an administrator.' }, 403);
    }
    if (user.status === 'Revoked' || user.status === 'Suspended') {
        return json({ success: false, error: 'Your access has been revoked or suspended by an administrator.' }, 403);
    }

    await logActivity(db, user.username, user.batch_id, 'login', gEmail ? 'google ' + gEmail : null);
    // 🕒 when they were last here, kept past sign-out (functions/_last-active.js; never in the way of the sign-in)
    try { await (await import('../_last-active.js')).touchLastActive(db, user.username, { force: true }); } catch (e) { /* not kept */ }
    const fullNameOut = user.id === 'MASTER' ? 'System Administrator' : buildFullName(user);

    // Seed heartbeat so immediate subsequent requests pass the grace window
    await upsertSessionHeartbeat(db, {
        username: user.username,
        fullName: fullNameOut,
        batchId: user.batch_id,
        userType: dbUserType
    });

    const token = await createSessionToken(
        {
            sub: user.id,
            username: user.username,
            batchId: user.batch_id,
            userType: dbUserType,
            fullName: fullNameOut,
            ...(gEmail ? { gEmail } : {})
        },
        env.SESSION_SECRET
    );

    const { password: _pw, ...safeUser } = user;
    return json(
        { success: true, user: { ...safeUser, fullName: fullNameOut, userType: dbUserType } },
        200,
        { 'Set-Cookie': sessionCookie(token, SESSION_MAX_SECONDS) }
    );
}
