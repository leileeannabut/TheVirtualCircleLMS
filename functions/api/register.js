import { json, logActivity, SESSION_MAX_SECONDS, hashPassword, isUsernameTombstoned, MASTER_USERNAME, usernameTaken, originAllowed, getSiteState, newAccountState, createSessionToken, sessionCookie, upsertSessionHeartbeat, buildFullName, googleRequired, connectionKey, nameKey, emailKey } from '../_utils.js';
import { notifyOwnerOfSignup } from '../_signup-notify.js';

// Eight characters or more, and whatever characters they want. The rule used to be letters and digits ONLY
// (and at least one of each), which quietly refused the password most people and every password manager
// reach for — anything with a symbol in it. The registration was simply never made, so the trainee did not
// appear in Master Control and could not get in: a new trainee got in only by
// editing their password down to letters and numbers. Keep this rule, portal.js's validateRegPassword and
// update-user.js's PASSWORD_RE the same.
const REG_PASSWORD_RE = /^[\s\S]{8,128}$/;

// The same field rules as an account a trainer makes (create-user.js) and an edit (update-user.js). Keep them in step.
// (A middle initial or suffix may also hold a digit here, e.g. "2nd": the registration page has always let one be typed.)
const USERNAME_RE = /^[A-Za-z0-9_]{3,30}$/;
const NAME_RE = /^[\p{L}][\p{L}\p{M} .'\-]{0,59}$/u;
const SHORT_RE = /^[\p{L}\p{N}][\p{L}\p{M}\p{N} .'\-]{0,19}$/u;   // middle initial, suffix
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MAX_BODY = 4096;

/* =====================================================================
   WHO GETS IN, AND WHAT STANDS IN FOR THE APPROVAL STEP
   ---------------------------------------------------------------------
   A trainee who signs up is let in straight away: the account is stored exactly as an administrator's Approve
   would have left it (newAccountState -> approvedAccountState in _utils.js, the same code Approve runs). Nobody
   is asked to approve it. An administrator can still Suspend or Revoke the account afterwards (Master Control).

   Approval was the only human check on this public form, so these stand in for it:
     - another site's post is refused, and so is a post while the site is locked;
     - a hidden trap field (website) that a person never sees and a script fills in;
     - every field has a format rule (a username is 3 to 30 letters, numbers or underscores);
     - one email, one account: an address that already has an account is told to sign in instead (a Gmail
       address is compared without its dots and "+tag", any other without its "+tag");
     - one connection is let in REGISTER_RATE_LIMIT times an hour (default 5) and REGISTER_DAY_LIMIT times a day
       (default 10). Past that its sign-ups are still taken (a class often shares one connection) but wait as
       'Pending' for an administrator, and past four times either figure in attempts they are refused. An IPv6
       connection is counted by its /64 (connectionKey in _utils.js);
     - past REGISTER_DAY_CAP new trainees in a day (default 200) sign-ups are no longer let in by themselves:
       they wait as 'Pending' for an administrator, and past five times that they are refused for the day;
     - trainee accounts only: a sign-up that asks for any other type (an old copy of the page offered "Admin") is
       refused and nothing is written. Administrator accounts are made by a signed-in administrator (create-user.js);
     - a sign-up whose first and last name match an account that already exists, or one that was revoked, waits
       as 'Pending'. The training tools find a trainee by name (apps/casevine portal-login.js), so a second
       "Maria Santos" must be looked at by a person before it can open anything, and a person who was revoked,
       declined or suspended cannot walk back in under a new username and a new email address;
     - an email that belongs to a revoked or declined account waits as 'Pending' too;
     - with TURNSTILE_SITE_KEY and TURNSTILE_SECRET_KEY set (Cloudflare Pages -> Settings -> Variables), the
       page shows Cloudflare's "I am human" box and the sign-up is refused without it. Off until both are set.
   Emails are not confirmed, so none of this proves who someone is: it decides who a person has to look at.
   ===================================================================== */
const HOUR_MS = 3600000;
async function connectionUse(db, request, env) {
    const perHour = Math.max(1, Number(env.REGISTER_RATE_LIMIT) || 5);
    const perDay = Math.max(perHour, Number(env.REGISTER_DAY_LIMIT) || 10);
    const ip = connectionKey(request) || 'local';
    const bucket = Math.floor(Date.now() / HOUR_MS);
    // hits: every attempt that got as far as here. made: the accounts actually written (counted after the write).
    await db.prepare(`CREATE TABLE IF NOT EXISTS register_rate (ip TEXT NOT NULL, bucket INTEGER NOT NULL, hits INTEGER NOT NULL DEFAULT 0, made INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (ip, bucket))`).run();
    await db.prepare(`INSERT INTO register_rate (ip, bucket, hits) VALUES (?, ?, 1) ON CONFLICT(ip, bucket) DO UPDATE SET hits = hits + 1`).bind(ip, bucket).run();
    const hour = await db.prepare(`SELECT hits, made FROM register_rate WHERE ip = ? AND bucket = ?`).bind(ip, bucket).first() || { hits: 1, made: 0 };
    const day = await db.prepare(`SELECT SUM(hits) AS hits, SUM(made) AS made FROM register_rate WHERE ip = ? AND bucket > ?`).bind(ip, bucket - 24).first() || { hits: 1, made: 0 };
    if (Math.random() < 0.05) await db.prepare(`DELETE FROM register_rate WHERE bucket < ?`).bind(bucket - 25).run();
    return {
        ip, bucket,
        refuse: hour.hits > perHour * 4 || (day.hits || 0) > perDay * 4,
        hold: hour.made >= perHour || (day.made || 0) >= perDay
    };
}

// Cloudflare Turnstile (the "I am human" box). Only when both keys are set. -> 'off' | 'ok' | 'missing' | 'failed' | 'unknown'
const turnstileOn = (env) => !!(env && env.TURNSTILE_SITE_KEY && env.TURNSTILE_SECRET_KEY);
async function humanCheck(env, request, token) {
    if (!turnstileOn(env)) return 'off';
    if (typeof token !== 'string' || !token || token.length > 2048) return 'missing';
    try {
        const form = new URLSearchParams({ secret: String(env.TURNSTILE_SECRET_KEY), response: token });
        const ip = request.headers.get('CF-Connecting-IP');
        if (ip) form.set('remoteip', ip);
        const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form });
        if (!res.ok) return 'unknown';
        const d = await res.json();
        return d && d.success ? 'ok' : 'failed';
    } catch (e) { return 'unknown'; }
}

// GET /api/register: what the registration page needs before it shows the form (nothing secret).
export async function onRequestGet({ env }) {
    return json({ success: true, turnstileSiteKey: turnstileOn(env) ? String(env.TURNSTILE_SITE_KEY) : null }, 200, { 'Cache-Control': 'no-store' });
}

export async function onRequestPost({ request, env, waitUntil }) {
    const db = env.DB;
    if (!originAllowed(request)) {
        return json({ success: false, error: 'Please register on The Virtual Circle registration page.', code: 'BAD_ORIGIN' }, 403);
    }
    if (parseInt(request.headers.get('Content-Length') || '0', 10) > MAX_BODY) {
        return json({ success: false, error: 'That is too much text for a registration.' }, 413);
    }
    let body;
    try {
        const text = await request.text();
        if (text.length > MAX_BODY) return json({ success: false, error: 'That is too much text for a registration.' }, 413);
        body = JSON.parse(text);
    } catch (e) {
        return json({ success: false, error: 'Invalid request body.' }, 400);
    }
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return json({ success: false, error: 'Invalid request body.' }, 400);
    }
    // The trap field: the page hides it, so only a script fills it in. Nothing is written.
    if (body.website) {
        return json({ success: false, error: 'Registration could not be completed. Please reload the page and try again.' }, 400);
    }

    // (a phone types a curly apostrophe by default: O’Brien is O'Brien)
    const text = (v) => (typeof v === 'string' ? v.replace(/[\u2018\u2019\u02BC\u2032\u00B4`]/g, "'").trim().replace(/\s+/g, ' ') : '');
    const firstName = text(body.firstName), lastName = text(body.lastName), mi = text(body.mi), suffix = text(body.suffix);
    const email = text(body.email), sentType = text(body.userType), username = text(body.username);
    const password = typeof body.password === 'string' ? body.password : '';

    // The public form makes trainee accounts only. An administrator account is made by an administrator who is already
    // signed in (Master Control -> Users, functions/api/create-user.js), never from here, whatever the page sends:
    // an old copy of the page that still offers "Admin" is refused, and nothing is written.
    if (sentType && sentType !== 'Trainee') {
        return json({ success: false, code: 'TRAINEE_ONLY', error: 'This form creates trainee accounts only. Administrator accounts are created by an administrator. Reload the page and try again.' }, 400);
    }
    const userType = 'Trainee';
    if (!firstName || !lastName || !email || !sentType || !username || !password) {
        return json({ success: false, error: 'Please fill out all required fields.' }, 400);
    }
    if (email.length > 254 || !EMAIL_RE.test(email)) {
        return json({ success: false, error: 'Please enter a valid email address.' }, 400);
    }
    for (const [value, label, re] of [[firstName, 'First name', NAME_RE], [lastName, 'Last name', NAME_RE], [mi, 'Middle initial', SHORT_RE], [suffix, 'Suffix', SHORT_RE]]) {
        if (value && !re.test(value)) return json({ success: false, error: `${label}: letters, spaces, hyphens, apostrophes or periods only.` }, 400);
    }
    if (!USERNAME_RE.test(username)) {
        return json({ success: false, error: 'Username: 3 to 30 letters, numbers or underscores.' }, 400);
    }
    if (!REG_PASSWORD_RE.test(password)) {
        return json({
            success: false,
            error: 'Password must be at least 8 characters long (up to 128). Any characters are fine.'
        }, 400);
    }

    // A locked site takes no new accounts (the page already says so; this is the same rule on the server).
    let locked = false;
    try { locked = (await getSiteState(db)).locked; } catch (e) { locked = false; }
    if (locked) {
        return json({ success: false, error: 'Registration is closed while the site is locked. Please try again later.', code: 'SITE_LOCKED' }, 423);
    }

    // One connection: its first few sign-ups are let in, the next ones wait for an administrator, and far past
    // that they are refused. If the counter itself cannot be read, the sign-up is still taken but is not let in by
    // itself (hold): it waits for an administrator, the way every sign-up used to.
    let hold = false, use = null;
    const why = [];   // why a sign-up was held, for the activity log
    try {
        use = await connectionUse(db, request, env);
        if (use.refuse) {
            return json({ success: false, error: 'Too many sign-ups from this connection. Please try again later, or ask your trainer to make the account for you.', code: 'TOO_MANY_SIGNUPS' }, 429);
        }
        if (use.hold) { hold = true; why.push('many sign-ups from one connection'); }
    } catch (e) { hold = true; why.push('the sign-up counter could not be read'); }

    // The "I am human" box, when it is switched on. If Cloudflare cannot be asked, the sign-up waits for a person.
    const human = await humanCheck(env, request, body.turnstileToken);
    if (human === 'missing' || human === 'failed') {
        return json({ success: false, error: 'Please tick the "I am human" box above the button, then try again.', code: 'HUMAN_CHECK' }, 400);
    }
    if (human === 'unknown') { hold = true; why.push('the human check could not be reached'); }

    // Self-paced: a trainee's training starts the day they sign up. The form asks for no Onboarding / Orientation
    // Day and no Batch ID; the sign-up date (UTC) is kept as the start of training, and the account's internal
    // batch value is made from it (approvedAccountState -> nextBatchId), so it is stable and never typed. A
    // trainingStartDate still sent by an older page is ignored.
    const normalizedTrainingStartDate = userType === 'Trainee' ? new Date().toISOString().slice(0, 10) : null;

    // The Master Account has no users row, so the uniqueness check below would let its name through.
    if (username.toLowerCase() === MASTER_USERNAME.toLowerCase()) {
        return json({ success: false, error: 'That username is reserved.' }, 409);
    }

    // (any capitalisation: JSmith is taken when jsmith is)
    if (await usernameTaken(db, username)) {
        return json({ success: false, error: 'That username is already taken.' }, 409);
    }

    // Block usernames belonging to permanently deleted/retired accounts
    if (await isUsernameTombstoned(db, username)) {
        return json({ success: false, error: 'That username has been permanently retired and cannot be used again.' }, 409);
    }

    // One email, one account.
    const inUse = () => json({ success: false, error: 'An account with this email already exists. Sign in instead, or use Forgot password on the sign-in page.', code: 'EMAIL_IN_USE' }, 409);
    const sameEmail = await db.prepare(
        `SELECT 1 AS ok FROM users WHERE lower(email) = lower(?) AND status IN ('Pending', 'Approved', 'Suspended') LIMIT 1`
    ).bind(email).first();
    if (sameEmail) return inUse();

    // Who else is on the books. Three things are looked for:
    //   the same mailbox spelled another way (name+1@gmail.com, n.a.m.e@gmail.com) on a live account: refused;
    //   someone an administrator already turned away (a revoked account, a declined registration), by mailbox: held;
    //   the same first and last name as ANY account, live or not, or as a revoked one: held (the middle initial
    //   and suffix on file count as part of the name or not, either way, the way Case Circle reads them). Emails are not
    //   confirmed, so the name is the only thing that ties a new sign-up to a person who is already known.
    try {
        const mailbox = emailKey(email), first = nameKey(firstName), last = nameKey(lastName), whole = first + last;
        const people = (await db.prepare(`SELECT first_name, mi, last_name, suffix, email, status FROM users`).all()).results || [];
        let gone = [];
        try { gone = (await db.prepare(`SELECT full_name, email FROM deleted_users`).all()).results || []; } catch (e) { gone = []; hold = true; why.push('the revoked list could not be read'); }
        let sameName = false, turnedAway = false;
        for (const u of people) {
            const live = ['Pending', 'Approved', 'Suspended'].includes(u.status);
            if (u.email && emailKey(u.email) === mailbox) { if (live) return inUse(); turnedAway = true; }
            // (every way Case Circle reads an account's name: with or without its middle initial and suffix. A sign-up
            // typed as "Rhea X" + "Real", or "Rhea" + "Real Jr", is the same person to it as Rhea X. Real Jr.)
            const f = nameKey(u.first_name), m = nameKey(u.mi), l = nameKey(u.last_name), x = nameKey(u.suffix);
            if (f && l && [f + l, f + m + l, f + l + x, f + m + l + x].includes(whole)) sameName = true;
        }
        for (const g of gone) {
            if (g.email && emailKey(g.email) === mailbox) turnedAway = true;
            const full = nameKey(g.full_name);
            if (full && full.startsWith(first) && full.slice(first.length).includes(last)) sameName = true;
        }
        if (turnedAway) { hold = true; why.push('this email was revoked or declined before'); }
        if (sameName) { hold = true; why.push('another account has the same name'); }
    } catch (e) { hold = true; why.push('the accounts could not be compared'); }

    // A flood of sign-ups in one day stops being let in by itself, and is refused altogether well past that.
    if (userType === 'Trainee') {
        try {
            const cap = Math.max(1, Number(env.REGISTER_DAY_CAP) || 200);
            const today = await db.prepare(`SELECT COUNT(*) AS n FROM users WHERE user_type = 'Trainee' AND created_at >= datetime('now', '-1 day')`).first();
            const n = (today && today.n) || 0;
            if (n >= cap * 5) return json({ success: false, error: 'Sign-ups are paused for today. Please try again tomorrow.', code: 'SIGNUPS_PAUSED' }, 429);
            if (n >= cap) { hold = true; why.push('many sign-ups today'); }
        } catch (e) { hold = true; why.push('the daily count could not be read'); }
    }

    // No sign-up waits for an administrator (the owner's decision): each one is let in at once or refused at once.
    //   Refused: the name or email of someone an administrator removed (revoked, declined, suspended), or the same
    //   name as an account that already exists. Case Circle and the training tools find a person by name, so a
    //   second account under a name already in use could open that person's work, or a trainer's.
    //   Let in, only noted in the activity log: many sign-ups from one connection or in one day (both are still
    //   refused far past their limits, above), and a human check or a count that could not be read.
    if (why.some(w => /revoked or declined|could not be compared|revoked list could not be read/.test(w))) {
        return json({ success: false, error: 'This sign-up cannot be completed. Please contact us and we will sort it out.', code: 'SIGNUP_REFUSED' }, 403);
    }
    if (why.includes('another account has the same name')) {
        return json({ success: false, error: 'An account with this name already exists. Sign in with that account (Forgot password helps if you need it), or contact us if this is a different person.', code: 'NAME_IN_USE' }, 409);
    }
    hold = false;

    const hashedPassword = await hashPassword(password);
    const state = await newAccountState(env, db, { userType, trainingStartDate: normalizedTrainingStartDate, selfRegistered: true, hold });

    // ONE statement writes the whole account, already in its final state (status and batch value together), so
    // there is no moment when it exists half-approved. The same statement re-checks the username and the email,
    // so two sign-ups sent at the same instant cannot both be written.
    let written = 0;
    try {
        const r = await db.prepare(
            `INSERT INTO users (
                first_name, mi, last_name, suffix,
                email, user_type, batch_id, username, password, status, training_start_date
             )
             SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
             WHERE NOT EXISTS (SELECT 1 FROM users WHERE lower(username) = lower(?))
               AND NOT EXISTS (SELECT 1 FROM users WHERE lower(email) = lower(?) AND status IN ('Pending', 'Approved', 'Suspended'))`
        ).bind(
            firstName, mi || null, lastName, suffix || null,
            email, userType, state.batchId, username, hashedPassword, state.status, normalizedTrainingStartDate,
            username, email
        ).run();
        written = (r && r.meta && r.meta.changes) || 0;
    } catch (e) {
        // the UNIQUE username index refused it: someone took the name a moment ago. Anything else is a real fault.
        if (!/UNIQUE|constraint/i.test(String((e && e.message) || e))) {
            return json({ success: false, error: 'The account could not be saved. Please try again in a moment.' }, 500);
        }
        written = 0;
    }
    if (!written) {
        return json({ success: false, error: 'That username or email was just taken. Please choose another, or sign in if the account is yours.' }, 409);
    }

    if (use) { try { await db.prepare(`UPDATE register_rate SET made = made + 1 WHERE ip = ? AND bucket = ?`).bind(use.ip, use.bucket).run(); } catch (e) { /* the next sign-up counts again */ } }

    const letIn = state.status === 'Approved';
    await logActivity(db, username, state.batchId, 'register', { userType, status: state.status, batchId: state.batchId, letIn, held: letIn ? undefined : why, flags: why.length ? why : undefined });
    // 🆕 tell the owner, after the answer has gone out (functions/_signup-notify.js)
    const told = notifyOwnerOfSignup(env, new URL(request.url).origin, { name: [firstName, lastName].filter(Boolean).join(' '), username, email, letIn });
    if (typeof waitUntil === 'function') waitUntil(told); else await told;
    // 📬 the welcome email (_learner-mail.js), after the answer: signing up never waits for it or fails with it. If it cannot go
    // out now, the site's own clock tries again.
    if (letIn && env.TRAINING_DB && typeof waitUntil === 'function') {
        waitUntil((async () => {
            const [mail, growth] = await Promise.all([import('../_learner-mail.js'), import('../_growth.js')]);
            await mail.runLearnerMail(env, growth.baseUrl(await growth.getSettings(env.TRAINING_DB), request), { only: username, sendTimeoutMs: 20000 });
        })()
            .catch((e) => console.error('welcome email', e)));
    }
    // 🔓 Signed in at once: the password was typed twice a moment ago, so asking for it a third time only loses people (sign-ups
    // that never came back). The same session a sign-in gives (api/login.js). If anything here fails, or the site asks for a
    // Google account first, the page sends them to the sign-in page as before.
    if (letIn && env.SESSION_SECRET && !googleRequired(env)) {
        try {
            const made = await db.prepare(`SELECT * FROM users WHERE username = ?`).bind(username).first();
            const fullName = buildFullName(made);
            const cookie = sessionCookie(await createSessionToken({ sub: made.id, username, batchId: made.batch_id, userType, fullName }, env.SESSION_SECRET), SESSION_MAX_SECONDS);
            await upsertSessionHeartbeat(db, { username, fullName, batchId: made.batch_id, userType });
            await logActivity(db, username, made.batch_id, 'login', 'at sign-up');
            await (await import('../_last-active.js')).touchLastActive(db, username, { force: true });
            return json({ success: true, status: state.status, canSignIn: true, signedIn: true, user: { username, fullName, userType, batchId: made.batch_id } }, 200, { 'Set-Cookie': cookie });
        } catch (e) { console.error('signed in at sign-up', e); }
    }
    // status tells the page what to say next: 'Approved' = sign in now; 'Pending' = an administrator checks it first.
    return json({ success: true, status: state.status, canSignIn: letIn });
}
