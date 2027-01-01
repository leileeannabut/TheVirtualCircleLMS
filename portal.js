// ==========================================
// PUBLIC PORTAL: REGISTRATION + LOGIN (Cloudflare API backed)
// ==========================================

let currentPortalMode = "Trainee";

// The "I am human" box (Cloudflare Turnstile) on the registration page. Off unless the server says it is on
// (GET /api/register gives the site key only when both Turnstile keys are set: functions/api/register.js).
const RegHuman = { on: false, widget: null, token() { try { return (this.on && window.turnstile && this.widget !== null) ? (window.turnstile.getResponse(this.widget) || '') : ''; } catch (e) { return ''; } },
    reset() { try { if (this.on && window.turnstile && this.widget !== null) window.turnstile.reset(this.widget); } catch (e) { /* nothing to reset */ } } };
document.addEventListener('DOMContentLoaded', () => {
    const slot = document.getElementById('reg-turnstile');
    if (!slot) return;
    fetch('/api/register', { credentials: 'include' }).then(r => r.json()).then(d => {
        if (!d || !d.success || !d.turnstileSiteKey) return;
        RegHuman.on = true;
        window.__tvcTurnstileReady = () => { try { RegHuman.widget = window.turnstile.render(slot, { sitekey: d.turnstileSiteKey }); slot.style.display = ''; } catch (e) { /* the server still checks */ } };
        const sc = document.createElement('script');
        sc.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=__tvcTurnstileReady';
        sc.async = true; sc.defer = true;
        document.head.appendChild(sc);
    }).catch(() => { /* off */ });
});

function submitRegistration() {
    const msgDiv = document.getElementById('auth-register-msg');
    if (msgDiv) msgDiv.innerText = "";
    // The message sits above the form, and the button is below it: bring the message into view each time, so
    // what happened (and what to do next) is read, not missed off the top of the screen.
    const say = (kind, text, link) => {
        if (!msgDiv) return;
        msgDiv.className = "auth-msg " + kind;
        msgDiv.innerText = text;
        if (link) { const a = document.createElement('a'); a.href = link.href; a.textContent = link.text; a.style.cssText = 'display:inline-block;margin-top:8px;font-weight:800;text-decoration:underline;'; msgDiv.appendChild(document.createElement('br')); msgDiv.appendChild(a); }
        if (kind !== 'info') { try { msgDiv.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { try { msgDiv.scrollIntoView(); } catch (e2) { /* stays where it is */ } } }
    };

    const password = document.getElementById('reg-password').value;
    const passwordRepeat = document.getElementById('reg-password2').value;

    if (password !== passwordRepeat) { say('error', "Passwords do not match."); return; }

    const pwErr = typeof validateRegPassword === 'function' ? validateRegPassword(password) : null;
    if (pwErr) { say('error', pwErr); return; }

    const payload = {
        firstName: document.getElementById('reg-firstname').value,
        mi: document.getElementById('reg-middlename').value,
        lastName: document.getElementById('reg-lastname').value,
        suffix: document.getElementById('reg-suffix').value,
        email: document.getElementById('reg-email').value,
        // (this form makes trainee accounts only: the server refuses any other type, functions/api/register.js)
        userType: 'Trainee',
        // No batch and no start date: the course is self-paced. The server dates the training from the sign-up day
        // and fills the account's internal batch value itself as the account is made (register.js).
        username: document.getElementById('reg-username').value,
        password: password,
        // the trap field: hidden on the page, so a person leaves it empty and a script fills it in (register.js)
        website: (document.getElementById('reg-website') || {}).value || ''
    };

    if (!payload.username || !payload.password || !payload.email) { say('error', "Please fill out all required fields."); return; }
    if (RegHuman.on) {
        payload.turnstileToken = RegHuman.token();
        if (!payload.turnstileToken) { say('error', 'Please tick the "I am human" box above the button, then try again.'); return; }
    }

    say('info', "Creating your account...");

    fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload)
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            // 📈 the sales funnel (funnel.js, on registration.html): a trainee registered
            try { if (window.VCFunnel && payload.userType === 'Trainee') VCFunnel.track('registered'); } catch (e) { /* never in the way */ }
            // A trainee is let in straight away (status 'Approved'): there is no approval to wait for. Only a sign-up
            // the server held back is checked by an administrator first ('Pending').
            const ready = data.status !== 'Pending';
            const loginPage = '/trainee-login.html';
            if (data.signedIn && data.user) {   // signed in already: straight to the Training Hub, where lesson 1 is waiting
                setSession(data.user);
                say('success', "Your account is ready. Opening your first lesson page...");
                setTimeout(() => { window.location.href = '/programs.html'; }, 900);
            } else if (ready) {
                say('success', "Your account is ready. Sign in now with the username and password you just chose. Taking you to the sign-in page...");
                showToast("Your account is ready. You can sign in now.", 'success');
                setTimeout(() => { window.location.href = loginPage; }, 2400);
            } else {
                // A held sign-up cannot sign in yet, so the page stays here with the explanation (it used to move to
                // the sign-in page after a few seconds, where signing in was refused with the reason out of sight).
                say('success', "Your account was created. An administrator needs to check it before you can sign in. You do not need to register again. Please ask your trainer if it takes long.",
                    { href: loginPage, text: 'Go to the sign-in page' });
                showToast("Account created. An administrator will check it first.", 'success');
                const btn = document.querySelector('.auth-submit');
                if (btn) { btn.disabled = true; btn.textContent = 'Account created'; }
            }
        } else {
            say('error', data.error || "Registration failed.");
            showToast(data.error || "Registration failed.", 'error');
            RegHuman.reset();
        }
    })
    .catch(error => {
        console.error("Network error:", error);
        say('error', "Network error. Failed to connect to server.");
        showToast("Network error. Failed to connect to server.", 'error');
        RegHuman.reset();
    });
}

// The Trainee | Admin tabs on the two sign-in pages keep ?next= (where to land
// afterwards) when switching between them.
document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('a[data-role-tab]').forEach(a => {
        if (location.search) a.href = a.getAttribute('href') + location.search;
    });
});

// switched: true on the automatic retry, so an account is switched at most once.
function attemptLogin(switched) {
    const loginMsgDiv = document.getElementById('auth-login-msg');
    if (loginMsgDiv) { loginMsgDiv.innerText = ""; loginMsgDiv.className = "auth-msg"; loginMsgDiv.style.display = "none"; }

    let payload;
    {
        const usernameInput = document.getElementById('login-username')?.value?.trim() || "";
        const passwordInput = document.getElementById('login-password')?.value || "";
        if (!usernameInput) {
            if (loginMsgDiv) { loginMsgDiv.innerText = "Username is required."; loginMsgDiv.className = "auth-msg error"; loginMsgDiv.style.display = ""; }
            return;
        }
        // An empty password is sent anyway: an account still waiting for its first password (a new trainer's)
        // has none to type, and the server answers SET_PASSWORD. Anyone else is told to enter both.
        payload = { username: usernameInput, password: passwordInput, portalMode: currentPortalMode };
        // 🔐 the @example.com Google sign-in (google-gate.js), when the Portal asks for it
        const G = window.TVCGoogle;
        if (G && G.required) {
            if (!G.credential) {
                if (loginMsgDiv) { loginMsgDiv.innerText = `First sign in with your @${G.domain} Google account (Step 1 above).`; loginMsgDiv.className = "auth-msg error"; loginMsgDiv.style.display = ""; }
                return;
            }
            payload.googleCredential = G.credential;
        }
    }

    if (loginMsgDiv) { loginMsgDiv.innerText = "Verifying credentials..."; loginMsgDiv.className = "auth-msg info"; loginMsgDiv.style.display = ""; }

    const loginBtn = document.querySelector('.auth-submit');
    if (loginBtn) loginBtn.disabled = true;

    // If the round-trip to /api/login takes 0.5s or more (slow connection, cold
    // D1 read, etc.), swap the message so the trainee gets feedback that
    // something is actively happening rather than staring at a static line.
    // Cleared the moment the request settles either way, so a fast login never
    // shows it at all.
    let loginRequestSettled = false;
    const slowLoginTimer = setTimeout(() => {
        if (!loginRequestSettled && loginMsgDiv) {
            loginMsgDiv.innerText = "Logging In. Please Wait.";
            loginMsgDiv.className = "auth-msg info";
            loginMsgDiv.style.display = "";
        }
    }, 500);

    fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload)
    })
    .then(response => response.json())
    .then(data => {
        loginRequestSettled = true;
        clearTimeout(slowLoginTimer);
        if (loginBtn) loginBtn.disabled = false;
        if (data.success) {
            if (loginMsgDiv) { loginMsgDiv.className = "auth-msg success"; loginMsgDiv.innerText = "Access granted! Redirecting..."; }
            playSound('login');
            showToast(`Access granted. Welcome back!`, 'success', 3500, { skipSound: true });

            const rawUser = data.user;
            const normalizedUser = {
                fullName: rawUser.fullName || rawUser.full_name || [rawUser.first_name, rawUser.last_name].filter(Boolean).join(' '),
                batchId: rawUser.batchId || rawUser.batch_id,
                userType: rawUser.userType || rawUser.user_type,
                username: rawUser.username
            };

            setSession(normalizedUser);

            // Login now lands on the training index (all programs, gated
            // by topic access) rather than straight into core.html — the
            // CM Training dashboard is just one entry a trainee clicks
            // into from there, not the only destination this login serves.
            // ?next= : the page they asked for before signing in (Virtual Circle Training Hub sends visitors here).
            let next = '/programs.html';
            // (a page on this site only, its query kept: a simulator a course opened, e.g. /simulators/gcal.html?program=FT&track=activity)
            try { const n = new URLSearchParams(location.search).get('next'); const u = n ? new URL(n, location.origin) : null;
                if (u && /^\/(?![\/\\])/.test(n) && !/[\u0000-\u001f\u007f\\]/.test(n) && u.origin === location.origin && !/^\/[\/\\]/.test(u.pathname)) next = u.pathname + u.search; } catch (e) { /* the Directory then */ }
            setTimeout(() => {
                window.location.href = next;
            }, 900);
        } else if (/^GOOGLE_/.test(data.code || '')) {
            // 🔐 not a @example.com Google account (or the sign-in expired): Step 1 again, with why
            if (window.TVCGoogle) window.TVCGoogle.reset(data.error, data.email);
            if (loginMsgDiv) { loginMsgDiv.className = "auth-msg error"; loginMsgDiv.innerText = data.error || "Sign in with your Google account first."; }
            playSound('loginError');
        } else if (data.code === 'SET_PASSWORD') {
            showPasswordPanel('first', payload.username, data.error);
        } else if (data.code === 'WRONG_PORTAL') {
            // The account is the other role. Trainees and admins sign in on separate cards, so this one never
            // switches over and signs it in: it says so and links to the right card (nothing is signed in here).
            // (the trainee card names no address for administrators: their sign-in is linked from no public page)
            const other = currentPortalMode === 'Admin' ? { href: '/trainee-login.html', name: 'Trainee sign-in', who: 'a trainee account' } : null;
            if (loginMsgDiv) {
                loginMsgDiv.className = "auth-msg error";
                if (other) {
                    loginMsgDiv.textContent = `This is ${other.who}. It can't sign in here: use the `;
                    const a = document.createElement('a'); a.href = other.href + location.search; a.textContent = other.name + ' →';
                    loginMsgDiv.appendChild(a);
                } else loginMsgDiv.textContent = "This is an administrator account. It can't sign in on the trainee sign-in. Use your administrator sign-in address.";
            }
            playSound('loginError');
        } else {
            if (loginMsgDiv) { loginMsgDiv.className = "auth-msg error"; loginMsgDiv.innerText = data.error || "Login unauthorized."; }
            playSound('loginError');
            showToast(data.error || "Login unauthorized.", 'error', 3500, { skipSound: true });
        }
    })
    .catch(error => {
        loginRequestSettled = true;
        clearTimeout(slowLoginTimer);
        if (loginBtn) loginBtn.disabled = false;
        console.error("Authentication connection failure:", error);
        if (loginMsgDiv) { loginMsgDiv.className = "auth-msg error"; loginMsgDiv.innerText = "Network error. Failed to hit validation server."; }
        playSound('loginError');
        showToast("Network error. Failed to hit validation server.", 'error', 3500, { skipSound: true });
    });
}

// ==========================================
// CHOOSE A PASSWORD: a new account's first one, or Forgot password
// Both login pages. 'first': the account was made without a password (login answered SET_PASSWORD).
// 'forgot': username + the email they registered with, then a new one. Either way the account stays
// approved, then this signs in with the new password. Server: functions/api/set-password.js.
// ==========================================
function showPasswordPanel(mode, username, note) {
    const form = document.getElementById('auth-form-content');
    if (!form) return;
    let panel = document.getElementById('auth-pw-panel');
    if (!panel) { panel = document.createElement('div'); panel.id = 'auth-pw-panel'; form.parentNode.insertBefore(panel, form.nextSibling); }
    const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const first = mode === 'first';
    const user = username != null ? username : (document.getElementById('login-username')?.value || '').trim();
    panel.dataset.mode = first ? 'first' : 'forgot';
    panel.innerHTML = `
        <div id="pw-msg" class="auth-msg ${first ? 'info' : ''}" ${first ? '' : 'style="display:none"'}>${esc(first ? (note || 'Choose a password for your account.') : '')}</div>
        <p class="auth-pw-lead">${first ? 'Set up your account.' : 'Enter your username and the email you registered with, then choose a new password. You can sign in again straight away.' + (currentPortalMode === 'Admin' ? ' If this does not work for your administrator account, ask the Master Account to reset your password in the Admin Dashboard.' : '')}</p>
        <div class="field"><label>Username</label><input type="text" id="pw-username" autocomplete="username" value="${esc(user)}" ${first ? 'readonly' : ''} placeholder="Enter your username"></div>
        ${first ? '' : '<div class="field"><label>Registered email</label><input type="email" id="pw-email" autocomplete="email" placeholder="The email you registered with"></div>'}
        <div class="field"><label>${first ? 'Choose a password' : 'New password'}</label><input type="password" id="pw-new" autocomplete="new-password" placeholder="At least 8 characters"></div>
        <div class="field"><label>Type it again</label><input type="password" id="pw-confirm" autocomplete="new-password" placeholder="The same password"></div>
        <button class="auth-submit" id="pw-save" type="button" onclick="submitPasswordPanel()">Save and log in</button>
        <div class="auth-switch"><a href="#" onclick="hidePasswordPanel(); return false;">&larr; Back to log in</a></div>`;
    form.style.display = 'none';
    panel.style.display = '';
    const focus = first ? 'pw-new' : (user ? 'pw-email' : 'pw-username');
    setTimeout(() => document.getElementById(focus)?.focus(), 0);
}

function hidePasswordPanel() {
    const panel = document.getElementById('auth-pw-panel');
    if (panel) panel.style.display = 'none';
    const form = document.getElementById('auth-form-content');
    if (form) form.style.display = '';
}

function submitPasswordPanel() {
    const panel = document.getElementById('auth-pw-panel');
    const msg = document.getElementById('pw-msg');
    const say = (text, kind) => { if (msg) { msg.innerText = text; msg.className = 'auth-msg ' + kind; msg.style.display = ''; } };
    const mode = panel?.dataset.mode === 'first' ? 'first' : 'forgot';
    const username = (document.getElementById('pw-username')?.value || '').trim();
    const email = (document.getElementById('pw-email')?.value || '').trim();
    const newPassword = document.getElementById('pw-new')?.value || '';
    const confirm = document.getElementById('pw-confirm')?.value || '';
    if (!username) return say('Please enter your username.', 'error');
    if (mode === 'forgot' && !email) return say('Please enter the email you registered with.', 'error');
    const bad = validateRegPassword(newPassword);
    if (bad) return say(bad, 'error');
    if (newPassword !== confirm) return say("The two passwords don't match.", 'error');
    const btn = document.getElementById('pw-save');
    if (btn) btn.disabled = true;
    say('Saving...', 'info');
    fetch('/api/set-password', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include',
        body: JSON.stringify({ mode, username, email, newPassword, portalMode: currentPortalMode })
    })
    .then((r) => r.json())
    .then((data) => {
        if (btn) btn.disabled = false;
        if (!data.success) { say(data.error || 'Could not save the password.', 'error'); return; }
        // sign in with it, on this card only if it is this card's role: an account of the other role is
        // sent to its own card (trainees and admins never sign in on each other's)
        const u = document.getElementById('login-username'), p = document.getElementById('login-password');
        if (u) u.value = username;
        hidePasswordPanel();
        if ((data.userType === 'Admin' || data.userType === 'Trainee') && data.userType !== currentPortalMode) {
            showToast('Password saved. Sign in on the ' + data.userType + ' sign-in.', 'success', 4000, { skipSound: true });
            const msg = document.getElementById('auth-login-msg');
            // (an administrator account is given no link: their sign-in is linked from no public page)
            if (msg && data.userType === 'Admin') { msg.className = 'auth-msg info'; msg.textContent = 'Password saved. This is an administrator account: sign in with it at your administrator sign-in address.'; }
            else if (msg) { msg.className = 'auth-msg info'; msg.textContent = 'Password saved. This is a trainee account: ';
                const a = document.createElement('a'); a.href = '/trainee-login.html' + location.search; a.textContent = 'sign in on the Trainee sign-in →'; msg.appendChild(a); }
            return;
        }
        if (p) p.value = newPassword;
        showToast('Password saved.', 'success', 3000, { skipSound: true });
        attemptLogin(true);
    })
    .catch(() => { if (btn) btn.disabled = false; say('Network error. Please try again.', 'error'); });
}

// ==========================================
// REGISTRATION FIXES
// submitRegistration() above already calls validateRegPassword() and
// expects onRegUserTypeChange()/data-allow filtering to exist — none of
// these were actually defined anywhere. Password rule mirrors
// functions/api/register.js's own REG_PASSWORD_RE exactly, so client and
// server reject/accept the same passwords.
// ==========================================
function validateRegPassword(password) {
    if (!/^[\s\S]{8,128}$/.test(password)) {
        return 'Password must be at least 8 characters long (up to 128). Any characters are fine.';
    }
    return null;
}

const DATA_ALLOW_PATTERNS = {
    'name': /[^\p{L}\p{M}\s.'\-]/gu,
    'alnum-upper': /[^A-Za-z0-9]/g,
    'email': /[^A-Za-z0-9@._+-]/g,
    'alnum-underscore': /[^A-Za-z0-9_]/g
};
function initDataAllowFilters() {
    document.querySelectorAll('[data-allow]').forEach(el => {
        const pattern = DATA_ALLOW_PATTERNS[el.dataset.allow];
        if (!pattern) return;
        el.addEventListener('input', () => {
            let v = el.value.replace(pattern, '');
            if (el.dataset.allow === 'alnum-upper') v = v.toUpperCase();
            if (v !== el.value) el.value = v;
        });
    });
}

// ==========================================
// SOUND ENGINE — Crystal & Bell
// Every event below is an original short bell-tone phrase on a C-major
// pentatonic scale, with a quiet octave-up harmonic layered on each note
// for a touch of real bell overtone character. One system, used
// app-wide — see the individual call sites (attemptLogin, showToast,
// the window.confirm wrapper below, pollAlert, togglePause,
// confirmLock/attemptUnlock, makeAnnouncement) for where each fires.
// ==========================================
let __soundCtx = null;
function getSoundCtx() {
    if (!__soundCtx) __soundCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (__soundCtx.state === 'suspended') __soundCtx.resume();
    return __soundCtx;
}

function soundBeep(c, { freq, type = 'sine', dur = 0.2, gain = 0.3, delay = 0 }) {
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + Math.min(0.02, dur / 3));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
}
function soundBellNote(c, freq, delay, dur, gain) {
    soundBeep(c, { freq: freq, type: 'sine', dur: dur, gain: gain, delay: delay });
    soundBeep(c, { freq: freq * 2, type: 'sine', dur: dur * 0.6, gain: gain * 0.22, delay: delay });
}
function soundBellPhrase(notes) {
    const c = getSoundCtx();
    notes.forEach(n => soundBellNote(c, n.f, n.d, n.dur, n.g));
}

const SOUND_NOTE = {
    C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.00,
    C6: 1046.5, D6: 1174.66, E6: 1318.51, G4: 392.00
};

const SOUND_PHRASES = {
    login: [{ f: SOUND_NOTE.C5, d: 0, dur: 0.3, g: 0.3 }, { f: SOUND_NOTE.E5, d: 0.18, dur: 0.3, g: 0.3 }, { f: SOUND_NOTE.G5, d: 0.36, dur: 0.3, g: 0.32 }, { f: SOUND_NOTE.C6, d: 0.54, dur: 0.55, g: 0.34 }],
    loginError: [{ f: SOUND_NOTE.E5, d: 0, dur: 0.22, g: 0.28 }, { f: SOUND_NOTE.C5, d: 0.16, dur: 0.4, g: 0.26 }],
    logout: [{ f: SOUND_NOTE.C6, d: 0, dur: 0.3, g: 0.32 }, { f: SOUND_NOTE.G5, d: 0.18, dur: 0.3, g: 0.3 }, { f: SOUND_NOTE.E5, d: 0.36, dur: 0.3, g: 0.3 }, { f: SOUND_NOTE.C5, d: 0.54, dur: 0.55, g: 0.3 }],
    submitSuccess: [{ f: SOUND_NOTE.E5, d: 0, dur: 0.22, g: 0.32 }, { f: SOUND_NOTE.G5, d: 0.14, dur: 0.22, g: 0.32 }, { f: SOUND_NOTE.C6, d: 0.28, dur: 0.5, g: 0.36 }],
    submitError: [{ f: SOUND_NOTE.E5, d: 0, dur: 0.25, g: 0.28 }, { f: SOUND_NOTE.D5, d: 0.18, dur: 0.25, g: 0.26 }, { f: SOUND_NOTE.C5, d: 0.36, dur: 0.45, g: 0.26 }],
    notification: [{ f: SOUND_NOTE.G5, d: 0, dur: 0.35, g: 0.28 }],
    prompt: [{ f: SOUND_NOTE.E5, d: 0, dur: 0.16, g: 0.24 }, { f: SOUND_NOTE.A5, d: 0.12, dur: 0.3, g: 0.26 }],
    announcement: [{ f: SOUND_NOTE.C5, d: 0, dur: 0.2, g: 0.3 }, { f: SOUND_NOTE.G5, d: 0.14, dur: 0.2, g: 0.3 }, { f: SOUND_NOTE.E6, d: 0.28, dur: 0.5, g: 0.32 }],
    alert: [{ f: SOUND_NOTE.G5, d: 0, dur: 0.22, g: 0.34 }, { f: SOUND_NOTE.C6, d: 0.24, dur: 0.22, g: 0.34 }, { f: SOUND_NOTE.G5, d: 0.48, dur: 0.22, g: 0.34 }, { f: SOUND_NOTE.C6, d: 0.72, dur: 0.32, g: 0.36 }],
    ping: [{ f: SOUND_NOTE.C6, d: 0, dur: 0.18, g: 0.32 }, { f: SOUND_NOTE.E6, d: 0.12, dur: 0.18, g: 0.32 }, { f: SOUND_NOTE.G5, d: 0.24, dur: 0.35, g: 0.3 }],
    lock: [{ f: SOUND_NOTE.G5, d: 0, dur: 0.22, g: 0.32 }, { f: SOUND_NOTE.E5, d: 0.16, dur: 0.22, g: 0.3 }, { f: SOUND_NOTE.C5, d: 0.32, dur: 0.22, g: 0.3 }, { f: SOUND_NOTE.G4, d: 0.48, dur: 0.5, g: 0.3 }],
    unlock: [{ f: SOUND_NOTE.G4, d: 0, dur: 0.22, g: 0.28 }, { f: SOUND_NOTE.C5, d: 0.16, dur: 0.22, g: 0.3 }, { f: SOUND_NOTE.E5, d: 0.32, dur: 0.22, g: 0.3 }, { f: SOUND_NOTE.G5, d: 0.48, dur: 0.5, g: 0.32 }],
    pause: [{ f: SOUND_NOTE.E5, d: 0, dur: 0.2, g: 0.28 }, { f: SOUND_NOTE.C5, d: 0.14, dur: 0.35, g: 0.26 }],
    resume: [{ f: SOUND_NOTE.C5, d: 0, dur: 0.2, g: 0.26 }, { f: SOUND_NOTE.E5, d: 0.14, dur: 0.35, g: 0.28 }]
};

function playSound(eventKey) {
    const phrase = SOUND_PHRASES[eventKey];
    if (!phrase) return;
    try { soundBellPhrase(phrase); } catch (e) { /* audio unavailable — ignore */ }
}

// showToast's type ('success'/'error'/'info') already covers most of the
// app's feedback moments (submissions, grading, registrations, lecture
// management, etc.) — hooking it once here means those get a sound
// without touching every individual call site.
function playToastSound(type) {
    if (type === 'success') playSound('submitSuccess');
    else if (type === 'error') playSound('submitError');
    else if (type === 'info') playSound('notification');
}

// Every confirm() dialog in the app gets a short "prompt" tone right
// before the native dialog opens — one wrapper here instead of adding a
// call at each individual confirm() site.
const __nativeConfirm = window.confirm.bind(window);
window.confirm = function (message) {
    playSound('prompt');
    return __nativeConfirm(message);
};

// ==========================================
// ALERT (full-screen, admin controls + polling)
// Backed by the real functions/api/alert.js — field names below
// (bgColor/image/durationSeconds/startAt, response.id) match that file
// exactly, not the fire_at/expires_at/image_data shape from an earlier,
// different draft of this feature.
// ==========================================
let __alertImageData = null;
let __lastShownAlertId = null;
let __alertDismissedId = null;

function renderAlertSwatches() {
    const container = document.getElementById('alert-bg-swatches');
    if (!container || container.dataset.rendered) return;
    const colors = ['#b91c1c', '#5b3fc4', '#0f1b4d', '#166534', '#1c37b4', '#000000'];
    container.innerHTML = colors.map(c =>
        `<button type="button" class="swatch" style="width:26px;height:26px;border-radius:5px;border:2px solid #e2e8f0;background:${c};margin-right:6px;cursor:pointer;" onclick="document.getElementById('alert-bg-color').value='${c}'"></button>`
    ).join('');
    container.dataset.rendered = '1';
}

function previewAlertImage(input) {
    const file = input.files && input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
        __alertImageData = reader.result;
        const img = document.getElementById('alert-image-preview');
        if (img) { img.src = __alertImageData; img.style.display = 'inline-block'; }
    };
    reader.readAsDataURL(file);
}

function clearAlertImage() {
    __alertImageData = null;
    const input = document.getElementById('alert-image-input');
    const img = document.getElementById('alert-image-preview');
    if (input) input.value = '';
    if (img) { img.style.display = 'none'; img.removeAttribute('src'); }
}

async function setAlert() {
    const text = document.getElementById('alert-text-input').value.trim();
    if (!text) { showToast('Alert text is required.', 'error'); return; }

    const bgColor = document.getElementById('alert-bg-color').value;
    const durationSeconds = parseInt(document.getElementById('alert-duration-select').value, 10) || 0;
    const scheduleVal = document.getElementById('alert-schedule-input').value;
    const startAt = scheduleVal ? new Date(scheduleVal).toISOString() : undefined;

    try {
        const res = await fetch('/api/alert', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ text, bgColor, image: __alertImageData, durationSeconds, startAt })
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data || !data.success) throw new Error((data && data.error) || 'Failed to set alert.');
        showToast(startAt && Date.parse(startAt) > Date.now() ? 'Alert scheduled.' : 'Alert set.', 'success');
        pollAlert();
    } catch (e) {
        showToast(e.message, 'error');
    }
}

async function stopAlert() {
    try {
        const res = await fetch('/api/alert', { method: 'DELETE', credentials: 'include' });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data || !data.success) throw new Error((data && data.error) || 'Failed to stop alert.');
        showToast('Alert stopped.', 'success');
        document.getElementById('alert-status-line').textContent = 'No alert is currently active.';
        pollAlert();
    } catch (e) {
        showToast(e.message, 'error');
    }
}

async function pollAlert() {
    try {
        // GET /api/alert is intentionally public (no requireSession) — it
        // has to work for a logged-out visitor sitting at the login screen too.
        const res = await fetch('/api/alert', { credentials: 'include' });
        applyAlertData(await res.json().catch(() => null));
    } catch (e) { /* retry next tick */ }
}
// The alert from /api/alert or /api/live (pollLive).
function applyAlertData(data) {
    try {
        if (!data) return;
        if (coverPage()) { __live.alert = data; if (window.tvcLiveCover && window.tvcLiveCover.alert(data)) playSound('alert'); else if (!window.tvcLiveCover) loadCover(); return; }

        const statusLine = document.getElementById('alert-status-line');
        const overlay = document.getElementById('alert-overlay');
        const ovAlert = document.getElementById('ov-alert-state');

        if (!data.active) {
            if (overlay) overlay.classList.remove('open');
            // Previously only set inside setAlert()/stopAlert() — meant a
            // fresh page load, or a different admin's tab, always showed
            // "No alert is currently active." even while one genuinely was.
            if (statusLine) statusLine.textContent = data.scheduledFor ? 'Waiting: an alert is set for ' + new Date(data.scheduledFor).toLocaleString() + '.' : 'No alert is currently active.';
            if (ovAlert) ovAlert.textContent = data.scheduledFor ? 'Scheduled' : 'None Active';
            __lastShownAlertId = null;
            return;
        }

        if (statusLine) statusLine.textContent = 'An alert is active.';
        if (ovAlert) ovAlert.textContent = 'Active';
        const isNewAlert = __lastShownAlertId !== data.id;
        __lastShownAlertId = data.id;

        // Alert is a trainee-facing broadcast, not something an admin's own
        // screen should be taken over by — they already know about it
        // (they can see it's active from the status line/controls right
        // here in the Admin Dashboard), and a full-screen takeover would just
        // get in the way of them actually managing it or doing other work.
        const alertSession = getSession();
        if (alertSession && alertSession.userType === 'Admin') return;

        // Persisted in localStorage (survives page refresh/close), not just
        // the in-memory __alertDismissedId — dismissing an alert should
        // stay dismissed until an admin sets a genuinely new one (a
        // different data.id), not just until the next reload.
        let dismissedId = null;
        try { dismissedId = localStorage.getItem('TVC_ALERT_DISMISSED_ID'); } catch (e) { /* storage unavailable: the in-memory fallback below still holds */ }
        if (dismissedId === String(data.id) || (__alertDismissedId != null && String(__alertDismissedId) === String(data.id))) { __alertDismissedId = data.id; return; }

        const textEl = document.getElementById('alert-overlay-text');
        const imgEl = document.getElementById('alert-overlay-image');
        if (textEl) textEl.textContent = data.text || '';
        if (imgEl) {
            if (data.image) { imgEl.src = data.image; imgEl.style.display = 'block'; }
            else { imgEl.style.display = 'none'; imgEl.removeAttribute('src'); }
        }
        // The color has to go on #alert-overlay itself (the fixed,
        // full-screen backdrop) — .alert-box is just a content wrapper
        // with no background of its own, so setting it there left the
        // page's normal content fully visible behind a small floating
        // text block instead of the intended full-screen color takeover.
        // Converted to rgba at 35% opacity (65% transparency) rather than
        // a solid fill, so the page underneath stays faintly visible.
        if (overlay) {
            overlay.style.background = hexToRgba(data.bgColor || '#b91c1c', 0.35);
            overlay.classList.add('open');
        }
        if (isNewAlert) playSound('alert');
    } catch (e) { /* retry next tick */ }
}

// #rrggbb (or #rgb) -> rgba(r, g, b, alpha). Falls back to the original
// string unchanged if it isn't a recognizable hex color (e.g. already
// rgba(), or a named CSS color) — better to show it solid than not at all.
function hexToRgba(hex, alpha) {
    const clean = String(hex).trim().replace('#', '');
    const full = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean;
    if (!/^[0-9a-fA-F]{6}$/.test(full)) return hex;
    const r = parseInt(full.slice(0, 2), 16);
    const g = parseInt(full.slice(2, 4), 16);
    const b = parseInt(full.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function dismissAlertLocally() {
    const overlay = document.getElementById('alert-overlay');
    if (overlay) overlay.classList.remove('open');
    __alertDismissedId = __lastShownAlertId;
    if (__lastShownAlertId !== null && __lastShownAlertId !== undefined) {
        try { localStorage.setItem('TVC_ALERT_DISMISSED_ID', String(__lastShownAlertId)); } catch (e) { /* storage unavailable — dismissal still holds for this page load via __alertDismissedId */ }
    }
}

// ==========================================
// SITE LOCK / PAUSE
// Overrides app.js's `refreshSiteState()` no-op stub (see its "2c. STUBS"
// comment) now that a real backend exists. GET /api/site-state is public,
// so this polls regardless of login state — a locked-out admin still
// needs to see the lock screen.
// ==========================================
let __siteState = { locked: false, paused: false };

async function refreshSiteState() {
    try {
        const res = await fetch('/api/site-state', { credentials: 'include' });
        applySiteStateData(await res.json().catch(() => null));
    } catch (e) { /* transient network error — next poll retries */ }
}
// The site state from /api/site-state or /api/live (pollLive).
function applySiteStateData(data) {
    if (!data || data.success === false) return;
    __siteState = data;
    applySiteStateUI(data);
    if (coverPage()) { __live.site = data; if (window.tvcLiveCover) window.tvcLiveCover.pause(data); else if (data.paused) loadCover(); }
}
// Every page but the Admin Dashboard shows a trainee the pause and the alert through live-cover.js, loaded the first time
// there is something to show (the dashboard has its own two panels, and only administrators open it).
const __live = window.__tvcLive = { site: null, alert: null };
window.__tvcPortal = true;
const coverPage = () => !document.getElementById('alert-overlay');
let __coverAsked = false;
function loadCover() {
    if (__coverAsked || !((__live.site && __live.site.paused) || (__live.alert && __live.alert.active))) return;
    __coverAsked = true;
    const s = document.createElement('script'); s.src = '/live-cover.js'; s.onerror = () => { __coverAsked = false; };
    document.head.appendChild(s);
}

function applySiteStateUI(state) {
    const lockOverlay = document.getElementById('lock-overlay');
    const pauseOverlay = document.getElementById('pause-overlay');
    // Lock deliberately affects everyone, admins included — resolving it
    // requires an admin logging in through the Unlock screen, so it has to
    // actually show to admins for that flow to work at all.
    if (lockOverlay) lockOverlay.classList.toggle('open', !!state.locked);

    // Pause, like Alert, is a trainee-facing effect — an admin who paused
    // the site (or a different admin checking in) shouldn't have their own
    // screen blocked by it; they can already see the Paused/Active state
    // in the label below and the toggle button right here in the Admin Dashboard.
    const pauseSession = getSession();
    const isAdminUser = !!(pauseSession && pauseSession.userType === 'Admin');
    if (pauseOverlay) pauseOverlay.classList.toggle('open', !isAdminUser && !state.locked && !!state.paused);

    const pauseMessageEl = document.getElementById('pause-overlay-message');
    if (pauseMessageEl) {
        pauseMessageEl.textContent = state.pausedMessage
            ? state.pausedMessage
            : 'Your session and progress are safe. This screen will disappear automatically the moment an administrator resumes activity.';
    }

    const lockedByEl = document.getElementById('lock-locked-by');
    if (lockedByEl) lockedByEl.textContent = 'Locked by an administrator';

    const lockLabel = document.getElementById('lock-state-label');
    if (lockLabel) {
        lockLabel.textContent = state.locked ? 'Locked' : 'Unlocked';
        lockLabel.style.color = state.locked ? 'var(--classified-red)' : '#166534';
    }

    const pauseLabel = document.getElementById('pause-state-label');
    if (pauseLabel) {
        pauseLabel.textContent = state.paused ? 'Paused' : 'Active (not paused)';
        pauseLabel.style.color = state.paused ? '#b45309' : 'var(--classified-red)';
    }

    // Overview tab's Site-Wide Status tiles — same data, different display,
    // previously never wired to anything (always showed their hardcoded
    // placeholder text regardless of actual state).
    const ovLock = document.getElementById('ov-lock-state');
    if (ovLock) ovLock.textContent = state.locked ? 'Locked' : 'Unlocked';
    const ovPause = document.getElementById('ov-pause-state');
    if (ovPause) ovPause.textContent = state.paused ? 'Paused' : 'Active';

    const pauseBtn = document.getElementById('pause-toggle-btn');
    if (pauseBtn) pauseBtn.textContent = state.paused ? '▶ Resume All Activity' : '⏸ Pause All Activity';

    applyAuthPageLockState(state);
}

// Login (trainee/admin) and Registration react to a site-wide Lock
// differently from the rest of the app — the landing page
// is deliberately excluded (it is pure navigation, nothing to restrict)
// and isn't expected to define AUTH_PAGE_TYPE at all, so this silently
// does nothing there.
//
//   - trainee-login / registration: the actual form fields are replaced
//     with a "site is locked" message, not just covered by an overlay —
//     removing the fields themselves is the point (a locked site
//     shouldn't invite someone to fill out a form that can't succeed).
//   - staff: the staff sign-in, the ONE unrestricted portal, but only for the specific
//     purpose of unlocking — the normal login form is replaced with an
//     unlock form that only accepts the Master Account, reusing the same
//     attemptUnlock() the full-screen lock-overlay uses everywhere else.
function applyAuthPageLockState(state) {
    if (typeof AUTH_PAGE_TYPE === 'undefined') return; // not one of the 3 lock-aware auth pages

    const formContent = document.getElementById('auth-form-content');
    const lockedNotice = document.getElementById('auth-locked-notice');
    const unlockContent = document.getElementById('admin-unlock-content');
    const heading = document.getElementById('auth-heading');
    const sub = document.getElementById('auth-sub');

    if (AUTH_PAGE_TYPE === 'staff') {
        if (formContent) formContent.style.display = state.locked ? 'none' : '';
        if (unlockContent) unlockContent.style.display = state.locked ? '' : 'none';
        if (heading) heading.textContent = state.locked ? 'Site Locked' : 'Admin Login';
        if (sub) sub.textContent = state.locked
            ? 'Enter the Master Account credentials to unlock the site.'
            : 'Sign in with your own administrator username and password: one sign-in for every program, the simulators and the Admin Dashboard.';
        return;
    }

    // trainee-login and registration
    if (formContent) formContent.style.display = state.locked ? 'none' : '';
    if (lockedNotice) lockedNotice.style.display = state.locked ? '' : 'none';
}

async function togglePause() {
    const willResume = !!__siteState.paused;
    const messageInput = document.getElementById('pause-message-input');
    const message = (!willResume && messageInput) ? messageInput.value.trim() : undefined;
    try {
        const res = await fetch('/api/site-state', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ action: willResume ? 'RESUME' : 'PAUSE', message })
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data || !data.success) throw new Error((data && data.error) || 'Failed to update pause state.');
        playSound(willResume ? 'resume' : 'pause');
        refreshSiteState();
    } catch (e) {
        showToast(e.message, 'error');
    }
}

function openLockConfirm() {
    document.getElementById('lock-confirm-username').value = '';
    document.getElementById('lock-confirm-password').value = '';
    document.getElementById('lock-confirm-error').style.display = 'none';
    document.getElementById('lock-confirm-modal').classList.add('open');
}
function closeLockConfirm() {
    document.getElementById('lock-confirm-modal').classList.remove('open');
}

async function confirmLock() {
    const username = document.getElementById('lock-confirm-username').value.trim();
    const password = document.getElementById('lock-confirm-password').value;
    const errEl = document.getElementById('lock-confirm-error');
    if (errEl) errEl.style.display = 'none';

    if (!username || !password) {
        if (errEl) { errEl.textContent = 'Username and password are required.'; errEl.style.display = 'block'; }
        return;
    }
    try {
        const res = await fetch('/api/site-state', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ action: 'LOCK', username, password })
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data || !data.success) throw new Error((data && data.error) || 'Failed to lock the page.');
        closeLockConfirm();
        playSound('lock');
        showToast('Page locked.', 'success', 3500, { skipSound: true });
        // LOCK wipes the entire heartbeats table server-side (see
        // site-state.js), killing the locking admin's own session too — the
        // lock-overlay (shown by refreshSiteState below) takes over regardless.
        refreshSiteState();
    } catch (e) {
        if (errEl) { errEl.textContent = e.message; errEl.style.display = 'block'; }
    }
}

async function attemptUnlock() {
    const username = document.getElementById('unlock-user').value.trim();
    const password = document.getElementById('unlock-pass').value;
    const errEl = document.getElementById('unlock-error');
    if (errEl) errEl.style.display = 'none';

    if (!username || !password) {
        if (errEl) { errEl.textContent = 'Username and password are required.'; errEl.style.display = 'block'; }
        return;
    }
    try {
        const res = await fetch('/api/site-state', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ action: 'UNLOCK', username, password })
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data || !data.success) throw new Error((data && data.error) || 'Invalid credentials.');
        document.getElementById('unlock-user').value = '';
        document.getElementById('unlock-pass').value = '';
        playSound('unlock');
        showToast('Page unlocked.', 'success', 3500, { skipSound: true });
        // Every session's heartbeat row was wiped at LOCK time, so any
        // locally-stored session (including the unlocker's own) is stale.
        // Redirect to the landing page rather than calling applySessionUI()
        // in place — if this fired while sitting on core.html, that would
        // leave a blank dashboard shell with no login form to get back in from.
        clearSession();
        window.location.href = '/index.html?stay=1';
    } catch (e) {
        if (errEl) { errEl.textContent = e.message; errEl.style.display = 'block'; }
    }
}

// ==========================================
// PINGS — recipient picker, send, poll + toast/tone
// Field names (text/target/fired_at/by) match the live `pings` table.
// ==========================================
let __pingMode = 'single';
let __pingSelectedUsers = [];
let __lastPingAt = null;

function setPingMode(mode) {
    __pingMode = mode;
    const singleBtn = document.getElementById('ping-mode-single-btn');
    const allBtn = document.getElementById('ping-mode-all-btn');
    if (singleBtn) singleBtn.style.background = mode === 'single' ? 'var(--navy)' : '#94a3b8';
    if (allBtn) allBtn.style.background = mode === 'all' ? 'var(--navy)' : '#94a3b8';
    const row = document.getElementById('ping-user-row');
    if (row) row.classList.toggle('hidden', mode === 'all');
    if (mode === 'all') { __pingSelectedUsers = []; renderPingUserChips(); }
}

async function openPingUserList() {
    if (__pingMode !== 'single') return;
    if (!__usersCache || __usersCache.length === 0) {
        // Must be awaited — filterPingUserList() reads __usersCache
        // synchronously right after, and without this it would run before
        // the fetch resolves, showing "No matching users" on first open.
        await loadUsersData();
    }
    filterPingUserList();
    const list = document.getElementById('ping-user-list');
    if (list) list.style.display = 'block';
}
function closePingUserList() {
    const list = document.getElementById('ping-user-list');
    if (list) list.style.display = 'none';
}

function filterPingUserList() {
    const q = (document.getElementById('ping-user-search').value || '').toLowerCase();
    const list = document.getElementById('ping-user-list');
    if (!list) return;

    const candidates = (__usersCache || []).filter(u => u.status === 'Approved');
    const matches = candidates.filter(u => {
        const hay = [u.fullName, u.username, u.userType].filter(Boolean).join(' ').toLowerCase();
        return !q || hay.includes(q);
    }).slice(0, 30);

    list.innerHTML = matches.map(u => {
        const selected = __pingSelectedUsers.includes(u.username);
        return `<div onclick="togglePingUser('${escapeHtml(u.username)}')" style="padding:8px 12px;cursor:pointer;font-size:12px;border-bottom:1px solid #f1f5f9;${selected ? 'background:#eff6ff;font-weight:700;' : ''}">${escapeHtml(u.fullName)} <span style="color:#94a3b8;">(${escapeHtml(u.username)})</span></div>`;
    }).join('') || '<div style="padding:10px;font-size:11px;color:#94a3b8;">No matching users.</div>';
    list.style.display = 'block';
}

function togglePingUser(username) {
    const idx = __pingSelectedUsers.indexOf(username);
    if (idx === -1) __pingSelectedUsers.push(username); else __pingSelectedUsers.splice(idx, 1);
    renderPingUserChips();
    filterPingUserList();
}

function renderPingUserChips() {
    const container = document.getElementById('ping-user-chips');
    if (!container) return;
    container.innerHTML = __pingSelectedUsers.map(u =>
        `<span class="mini-btn" style="background:#eff6ff;color:var(--navy);padding:4px 10px;border-radius:12px;font-size:11px;">${escapeHtml(u)} <span style="cursor:pointer;color:#94a3b8;" onclick="togglePingUser('${escapeHtml(u)}')">&times;</span></span>`
    ).join('');
}

// Close the recipient dropdown on outside click (Esc is already wired
// directly in the markup's onkeydown).
document.addEventListener('click', (e) => {
    const row = document.getElementById('ping-user-row');
    if (!row) return;
    if (!row.contains(e.target)) closePingUserList();
});

async function sendPing() {
    const message = document.getElementById('ping-text-input').value.trim();
    if (!message) { showToast('Ping message is required.', 'error'); return; }
    if (__pingMode === 'single' && __pingSelectedUsers.length === 0) {
        showToast('Select at least one recipient.', 'error');
        return;
    }
    try {
        const res = await fetch('/api/pings', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ mode: __pingMode, usernames: __pingSelectedUsers, message })
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data || !data.success) throw new Error((data && data.error) || 'Failed to send ping.');
        showToast('Ping sent.', 'success');
        document.getElementById('ping-text-input').value = '';
        __pingSelectedUsers = [];
        renderPingUserChips();
    } catch (e) {
        showToast(e.message, 'error');
    }
}

// Distinct two-tone beep so a ping doesn't sound like the login chime —
// generated via Web Audio API since no sound asset exists in the project.
let __pingsInitialized = false;

// New pings from /api/pings or /api/live (pollLive).
function applyPingsData(data) {
    try {
        if (!data || data.success === false || !Array.isArray(data.pings)) return;

        if (!__pingsInitialized) {
            // First poll after a fresh page load/navigation — __lastPingAt
            // always starts null here, which previously meant "fetch every
            // ping ever sent" and re-displayed old ones as if they'd just
            // arrived, on every single page load. Instead, just establish
            // the cursor silently from whatever's already on record, and
            // only surface pings that arrive genuinely after this point.
            __pingsInitialized = true;
            if (data.pings.length) __lastPingAt = data.pings[data.pings.length - 1].fired_at;
            return;
        }

        data.pings.forEach(p => {
            showToast(`\u{1F4E3} ${p.by}: ${p.text}`, 'info', 6000, { skipSound: true });
            playSound('ping');
            __lastPingAt = p.fired_at;
        });
    } catch (e) { /* retry next tick */ }
}

window.addEventListener('DOMContentLoaded', () => {
    initDataAllowFilters();
    renderAlertSwatches();

    pollLive();
    // Every 20 s, every 60 s in a background tab (pings are fetched from where the last one left off, so
    // none is missed), and right away when the tab comes back into view.
    setInterval(() => { if (Date.now() - __liveAt >= (document.hidden ? LIVE_HIDDEN_MS : LIVE_MS) - 1000) pollLive(); }, LIVE_MS);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - __liveAt > 10000) pollLive(); });
});

// What every open page checks (the lock and pause, the alert and, signed in, new pings) in ONE request,
// /api/live. Every request that runs a Function counts toward the Cloudflare account's monthly requests,
// shared by every Virtual Circle site: this used to be three requests every 3 s from every open page.
const LIVE_MS = 20000, LIVE_HIDDEN_MS = 60000;
let __liveAt = 0;
async function pollLive() {
    __liveAt = Date.now();
    const signedIn = !!getSession();
    const approver = PendingNote.wanted();   // a signed-in trainer, not on the landing page or in Trainee view
    const q = signedIn ? '?pings=1' + (__lastPingAt ? '&since=' + encodeURIComponent(__lastPingAt) : '') + (approver ? '&pending=1' : '') : '';
    if (!approver) PendingNote.close();
    try {
        const res = await fetch('/api/live' + q, { credentials: 'include' });
        const d = await res.json().catch(() => null);
        if (!d || !d.success) return;
        applySiteStateData(d.siteState);
        applyAlertData(d.alert);
        if (signedIn) applyPingsData(d.pings);
        if (approver && Array.isArray(d.pending)) PendingNote.sync(d.pending);
    } catch (e) { /* transient network error — next poll retries */ }
}


/* =====================================================================
   📝 REGISTRATIONS STILL WAITING: a small note, never in the way
   ---------------------------------------------------------------------
   A trainee who signs up is let in straight away (functions/api/register.js), so nobody has to approve new
   sign-ups and nothing opens over the page any more. (There used to be a pop-up here that could not be closed
   until every registration was approved or declined. It is gone.)

   A few registrations can still wait for a decision: ones made before that change, an older Admin / Trainer
   sign-up (the public form no longer takes those) and a sign-up that was held back. While a trainer (any Admin account, the Master
   Account included) is signed in, those show as a small note in the bottom corner of Portal pages: a count and
   a link to Admin Dashboard → Registrations, where each is approved or declined. The page under it stays fully
   usable, and ✕ puts the note away until a registration that was not on it arrives. Never on the public landing page (index.html)
   and never in 👁 Trainee view. The list rides on /api/live (?pending=1), so it costs no extra request.
   ===================================================================== */
const PendingNote = (() => {
    const ID = 'tvcPendingNote', SEEN = 'TVC_PENDING_NOTE_SEEN';
    const onLanding = () => /^\/(index(\.html)?)?$/.test(location.pathname);
    const traineeView = () => { try { return sessionStorage.getItem('TVC_VIEW_AS') === 'trainee'; } catch (e) { return false; } };
    // The registrations that were on the note when ✕ was pressed, by id. The note stays away only while every
    // registration waiting is one of those: a new one always brings it back, whatever the count is.
    const seen = () => { try { const v = JSON.parse(sessionStorage.getItem(SEEN) || '[]'); return new Set(Array.isArray(v) ? v.map(String) : []); } catch (e) { return new Set(); } };
    const setSeen = (ids) => { try { sessionStorage.setItem(SEEN, JSON.stringify(ids.map(String))); } catch (e) { /* private mode */ } };

    function wanted() {
        const me = typeof getSession === 'function' ? getSession() : null;
        return !!(me && me.userType === 'Admin') && !onLanding() && !traineeView();
    }
    function close() { const el = document.getElementById(ID); if (el) el.remove(); }

    function styles() {
        if (document.getElementById(ID + '-css')) return;
        const st = document.createElement('style');
        st.id = ID + '-css';
        // A small pill in the corner. It covers nothing but itself: no backdrop, and the page behind it works as usual.
        st.textContent = `
#${ID}{position:fixed;left:14px;bottom:14px;z-index:2400;display:flex;align-items:center;gap:8px;max-width:calc(100vw - 28px);padding:8px 8px 8px 14px;border-radius:999px;background:#fff;color:#182a7a;border:1px solid #cbd5e1;box-shadow:0 8px 24px -12px rgba(0,0,0,.45);font-family:inherit;font-size:13px;font-weight:700;line-height:1.3;}
/* portal-nav.js puts a floating "← Back" button in a bottom corner of some pages (left, or right in the Admin Dashboard):
   the note sits above it, so neither covers the other, on a phone as well. */
#${ID}.above-back, body:has(.pn-back.pn-float) #${ID}{bottom:66px;}
#${ID} a{color:#182a7a;text-decoration:underline;white-space:nowrap;}
#${ID} button{font:inherit;font-size:13px;line-height:1;border:0;background:transparent;color:#64748b;cursor:pointer;padding:5px 8px;border-radius:999px;}
#${ID} button:hover{background:#f1f5f9;}`;
        document.head.appendChild(st);
    }

    function open(e) {
        // Admin Dashboard → Registrations (core.html's hash deep link).
        if (location.pathname === '/core.html' && typeof openAdminDashboard === 'function' && typeof showAdminDashTab === 'function') {
            e.preventDefault();
            try { openAdminDashboard(); showAdminDashTab('registrations'); } catch (err) { location.href = '/core.html#registrations'; }
        }
    }

    // Show the count of registrations still waiting, or nothing when there are none.
    let current = [];
    function sync(pending) {
        const ids = (Array.isArray(pending) ? pending : []).map(p => String(p && p.id));
        const n = ids.length;
        current = ids;
        if (!wanted() || !n) { close(); if (!n) setSeen([]); return; }
        const put = seen();
        if (put.size) setSeen(ids.filter(id => put.has(id)));        // forget the ones that were decided since
        if (ids.every(id => put.has(id))) { close(); return; }       // put away with ✕, and no new one since
        let el = document.getElementById(ID);
        if (!el) {
            styles();
            el = document.createElement('div');
            el.id = ID;
            el.setAttribute('role', 'status');
            el.innerHTML = `<span data-n></span><a href="/core.html#registrations">Review</a><button type="button" aria-label="Hide this note" title="Hide this note">✕</button>`;
            el.querySelector('a').addEventListener('click', open);
            el.querySelector('button').addEventListener('click', () => { setSeen(current); close(); });
            document.body.appendChild(el);
        }
        // (older browsers without :has(): keep clear of the floating Back button all the same)
        el.classList.toggle('above-back', !!document.querySelector('.pn-back.pn-float'));
        el.querySelector('[data-n]').textContent = `📝 ${n} registration${n === 1 ? '' : 's'} waiting for a decision`;
    }

    return { wanted, sync, close };
})();

// 💬 The Help Chat (chat-widget.js): the chat button for a signed-in learner, on every page that loads portal.js.
(function () { try { if (window.VCChat || document.querySelector('script[src^="/chat-widget.js"]')) return; const s = document.createElement('script'); s.src = '/chat-widget.js?v=20270101'; s.defer = true; document.head.appendChild(s); } catch (e) { /* no chat on this page */ } })();
