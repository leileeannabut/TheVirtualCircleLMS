import { lessonUnlocked, lessonSlug, lessonTrack, packName, packLesson, packUnlocked, markPacks } from './_paywall.js';
import { withRange } from './_range.js';
import { requireSession, getCookie, verifySessionToken, hardenSessionSecret, getSiteState, sessionEnded, upsertSessionHeartbeat, sessionGoogleOk, renewedSessionCookie, isSessionHeartbeatAlive, doorOpen, doorKnock, isDoorPath, missingPage } from './_utils.js';
import { ticketSession } from './api/ticket-login.js';

// The Simulators are for signed-in Virtual Circle people only (the Knowledge Base is its own site, opened through /api/launch?tool=kb). A Portal session is checked BEFORE
// any of their pages or files are sent, so a visitor without one gets a redirect to the Portal sign-in and nothing else.
// (Their APIs check the session themselves: functions/_sim-guard.js.)
// The admin pages: only a signed-in Admin gets them. Everyone else (a trainee, a visitor) receives none of the page: they are sent to
// the admin sign-in, or, once ADMIN_DOOR is set and their browser has not come through the door, get the answer for a page that does
// not exist (_utils.js). (handover: the internal handover notes, which name the Master Account and the admin sign-in.)
const ADMIN_PAGES = [/^\/(core|live|monitor|facilitated|attendance|progress|referrals|chat-inbox|feedback-admin|system|growth|visitors|community-admin|handover)(\.html)?\/?$/i,   // (growth: the Growth suite, its APIs the Master Account's only)
    // Trainer material (model answers, finished examples): trainers only. Trainees get only what they work from.
    /^\/simulators\/drafting\/trainers\//i,
    // The attendance Google Sheet's Apps Script (attendance.html's 📋 Copy the sheet script): for the trainers who set the sheet up.
    // It holds no secret (the feed key is typed into the sheet), but it is trainer material and stays off the public site.
    /^\/attendance-sync\.gs$/i];
// Virtual Circle Training Hub is for signed-in people: a visitor who opens it (or presses "Access Virtual Circle Training Hub" on the main
// page) is sent to the trainee sign-in, and comes back here once signed in. The main page itself stays public.
const MEMBER_PAGES = [/^\/programs(\.html)?\/?$/i, /^\/flashcards(\.html)?\/?$/i, /^\/decks(\/|$)/i, /^\/videos\//i, /^\/community-chat(\.html)?\/?$/i];   // (videos/: the welcome video)   // + the Virtual Circle training decks (/decks/, their slides in /decks/data/)   // 🃏 Flash Cards (Daily Flash Card) too
const PROTECTED = [/^\/simulators(\.html)?\/?$/i, /^\/simulators\//i];
// The Call Simulator is RING CIRCLE's (the training phone itself): a link to the Portal's opens it there, through the
// Portal's sign-in (/api/launch?tool=ringchannel&to=calls), on the line the link names and with a graded call ringing at
// once when it asks for one (api/launch.js callsQuery).
const CALL_SIMULATOR = /^\/simulators\/call(\.html)?\/?$/i;

// The main page (/) is the Main Portal for everyone, signed in or not: it is the site's landing page and is never redirected.
// Only the sign-in pages send a signed-in person on to Virtual Circle Training Hub, so nobody sees a sign-in box while already signed
// in. This looks at the signed cookie, not the heartbeat (a person coming back from a program, with the Portal tab closed, has a
// valid cookie and a stale heartbeat), and restarts the heartbeat so the Portal treats them as signed in again. A locked site and
// a revoked account get the sign-in page.
const ADMIN_SIGN_IN = /^\/admin-login(\.html)?\/?$/i;
const FRONT_DOORS = [/^\/trainee-login(\.html)?\/?$/i, ADMIN_SIGN_IN];
async function signedInPerson({ request, env, waitUntil }) {
    const session = await verifySessionToken(getCookie(request, 'tvc_session'), env.SESSION_SECRET);
    if (!session) return null;
    // (🔐 a session from before the @example.com Google rule, or without it: the sign-in page, to sign in with Google)
    if (!sessionGoogleOk(env, session)) return null;
    // (asked together: one trip's wait, not four)
    const [state, ended, alive, u] = await Promise.all([getSiteState(env.DB), sessionEnded(env.DB, session),
        isSessionHeartbeatAlive(env.DB, session.username).catch(() => false),
        session.username === 'MASTERLEI' ? { status: 'Approved' } : env.DB.prepare(`SELECT status FROM users WHERE username = ?`).bind(session.username).first()]);
    if (state.locked || ended || !u || u.status !== 'Approved') return null;
    // (the page waits for this only after a long time away, when its own requests would find the session asleep)
    const beat = upsertSessionHeartbeat(env.DB, { username: session.username, fullName: session.fullName || session.username, batchId: session.batchId, userType: session.userType });
    if (alive && typeof waitUntil === 'function') waitUntil(beat.catch(() => {})); else await beat;
    return session;
}

// The path and query of `next` when it is an address on this site, else ''.
export function sameSitePath(next, base) {
    const nxt = String(next || '');
    if (!/^\/(?![\/\\])/.test(nxt) || /[\u0000-\u001f\u007f\\]/.test(nxt)) return '';
    try {
        const here = new URL(base), u = new URL(nxt, here);
        // (resolved, a path that starts '//' or '/\' would be another site when it is sent back as a Location: '/.//evil',
        // '/%2e//evil' and '/a/..//evil' all resolve to '//evil')
        if (u.origin !== here.origin || /^\/[\/\\]/.test(u.pathname)) return '';
        return u.pathname + u.search;
    } catch (e) { return ''; }
}

// 🔁 One Portal for everyone: Cloudflare keeps every past deployment at its own address (<id>.tvclms.pages.dev,
// and a branch's at <branch>.tvclms.pages.dev), each a frozen copy of the site as it was. A trainee who
// bookmarked one kept seeing that old Portal. Those addresses now send the visitor to the live Portal, same page. A
// developer checking a preview opens it with ?preview=1 once (a cookie keeps it for that browser).
// (Off on this site: it runs as a Worker, which has no per-deployment addresses. Set the live host here to turn it on.)
export const LIVE_HOST = '';
export function snapshotRedirect(request) {
    const url = new URL(request.url);
    if (!LIVE_HOST || !url.hostname.endsWith('.' + LIVE_HOST)) return null;
    if (url.searchParams.get('preview') === '1') return null;
    if (/(?:^|;\s*)tvc_preview=1/.test(request.headers.get('Cookie') || '')) return null;
    return new Response(null, { status: 302, headers: { Location: 'https://' + LIVE_HOST + url.pathname + url.search, 'Cache-Control': 'no-store' } });
}

// ⏱ The Growth suite's Auto Marketer runs every 15 minutes (scripts/worker-entry.js); a request may also start its throttled tick
// (functions/_growth-tick.js: at most once every GROWTH_TICK_MINUTES, one run at a time, locked in D1). Each isolate asks the
// database at most once a minute; the module is loaded only then, and nothing here waits for it.
let growthCheckedAt = 0;
function growthTick(context) {
    const now = Date.now();
    if (!context.waitUntil || !context.env || !context.env.TRAINING_DB || now - growthCheckedAt < 60000) return;
    growthCheckedAt = now;
    try {
        context.waitUntil(import('./_growth-tick.js').then((m) => m.maybeTick(context.env, { by: 'site', origin: new URL(context.request.url).origin })).catch((e) => console.error('growth tick failed', e)));
    } catch (e) { /* never in the way of the page */ }
}

// 📖 A trainee was served a lesson (or the flash cards: slug 'tool:flashcards'): kept once a person and lesson, in the
// background (functions/_lesson-opens.js). It is the only record that a lesson was read, and what stops the sign-up follow-through emails (functions/_follow-through.js).
function lessonOpened(context, who, slug) {
    if (!who || who.userType !== 'Trainee' || !context.waitUntil || !context.env || !context.env.TRAINING_DB) return;
    try {
        context.waitUntil(import('./_lesson-opens.js').then((m) => m.recordLessonOpen(context.env, who.username, slug)).catch((e) => console.error('lesson open not recorded', e)));
    } catch (e) { /* never in the way of the lesson */ }
}

export async function onRequest(context) {
    await hardenSessionSecret(context.env);   // (🔐 a short SESSION_SECRET + the site's own random key: _utils.js)
    const away = snapshotRedirect(context.request);
    if (away) return away;
    growthTick(context);
    const res = await gate(context);
    if (new URL(context.request.url).searchParams.get('preview') !== '1') return res;
    const out = new Response(res.body, res);
    out.headers.append('Set-Cookie', 'tvc_preview=1; Path=/; Secure; SameSite=Lax; Max-Age=86400');
    return out;
}

async function gate(context) {
    const { request, env, next } = context, at = { request, env, waitUntil: context.waitUntil && ((p) => context.waitUntil(p)) };
    // The path every gate below matches: percent-decoded and with repeated slashes collapsed, so /%61ttendance-sync.gs,
    // /attendance-sync%2egs and //attendance-sync.gs are the same page as /attendance-sync.gs (the host serves them all).
    const rawPath = new URL(request.url).pathname;
    let path = rawPath;
    try { path = decodeURIComponent(rawPath); } catch (e) { path = rawPath; }
    path = path.replace(/[\/\\]+/g, '/');
    // 🚪 The administrators' private door (_utils.js): /door/<the word in ADMIN_DOOR> lets this browser reach the admin sign-in.
    // A wrong word, too many tries and a site with no door set all get the answer for a page that does not exist.
    if (isDoorPath(path)) return doorKnock(request, env, path);
    // An API call whose whole body is the word null: every route expects an object, so say so here instead of failing inside one.
    if (/^(POST|PUT|PATCH|DELETE)$/.test(request.method) && path.startsWith('/api/') && Number(request.headers.get('content-length')) > 0 && Number(request.headers.get('content-length')) < 16
        && (await request.clone().text()).trim() === 'null') return new Response(JSON.stringify({ success: false, error: 'Invalid request body.' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    if (request.method === 'GET' && FRONT_DOORS.some((re) => re.test(path)) && !new URL(request.url).searchParams.has('stay')) {
        try {
            // A trainee who wants to sign in as an admin must see the admin sign-in, so only an admin is sent on from it.
            const person = await signedInPerson(at);
            const adminDoor = ADMIN_SIGN_IN.test(path);
            // back to the page that sent them here (a simulator a course opened), else Virtual Circle Training Hub
            // (only a path on this site: the browser drops tabs and line breaks from an address, so '/<TAB>/evil' would be
            // '//evil', another site; the address is resolved here as the browser will and must stay on this origin)
            const nxt = new URL(request.url).searchParams.get('next') || '';
            const to = sameSitePath(nxt, request.url) || '/programs.html';
            if (person && (!adminDoor || person.userType === 'Admin')) return new Response(null, { status: 302, headers: { Location: to, 'Cache-Control': 'no-store' } });
        } catch (e) { /* any trouble: show the page as usual */ }
    }
    // 🚪 The admin sign-in page itself, for whoever was not sent on above: never listed by a search engine, and, once ADMIN_DOOR is
    // set, there at all only for a browser that came through the door (any method, any spelling of the address).
    if (ADMIN_SIGN_IN.test(path)) {
        if (!(await doorOpen(request, env))) return missingPage(request, env);
        const res = await next();
        const out = new Response(res.body, res);
        out.headers.set('X-Robots-Tag', 'noindex, nofollow');
        out.headers.set('Cache-Control', 'private, no-store');
        out.headers.set('Referrer-Policy', 'no-referrer');
        return out;
    }
    if (request.method === 'GET' && MEMBER_PAGES.some((re) => re.test(path))) {
        let who = null;
        try { who = await signedInPerson(at); } catch (e) { /* any trouble: show the page as usual */ }
        if (!who) return new Response(null, { status: 302, headers: { Location: '/trainee-login.html?next=' + encodeURIComponent(path), 'Cache-Control': 'no-store' } });
        // 💳 a lesson of a training that isn't unlocked for this subscriber yet (_paywall.js): not served
        const slug = lessonSlug(path);
        if (slug && !(await lessonUnlocked(env, who, slug).catch(() => false))) {
            return new Response(JSON.stringify({ success: false, code: 'LOCKED', error: 'This training is locked. Subscribe to it on the Training Hub to unlock its lessons.' }),
                { status: 403, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
        }
        if (!slug && /^\/flashcards(\.html)?\/?$/i.test(path)) lessonOpened(context, who, 'tool:flashcards');
        if (/^\/(decks\/video|videos)\//i.test(path)) {   // 🎬 a lesson's own video (its lesson was opened already, so it isn't counted again), or the welcome video
            const whole = new Headers(request.headers); ['range', 'if-range', 'if-none-match', 'if-modified-since'].forEach((k) => whole.delete(k));
            const res = await next(new Request(request, { headers: whole }));
            return withRange(res, request, { 'Content-Type': /\.mp4$/i.test(path) ? 'video/mp4' : /\.vtt$/i.test(path) ? 'text/vtt; charset=utf-8' : 'image/jpeg', 'Cache-Control': 'private, max-age=3600' });
        }
        if (slug) {   // (a subscriber's own lesson: never kept in a shared cache)
            lessonOpened(context, who, slug);
            const res = await next();
            const out = new Response(res.body, res);
            out.headers.set('Cache-Control', 'private, no-store');
            return out;
        }
    }
    if (ADMIN_PAGES.some((re) => re.test(path))) {
        const admin = await requireSession(request, env, { adminOnly: true });
        if (admin.ok) {
            const res = await next();
            const out = new Response(res.body, res);
            out.headers.set('Cache-Control', 'private, no-store');
            out.headers.set('X-Robots-Tag', 'noindex');
            if (/\.gs$/i.test(path)) out.headers.set('Content-Type', 'text/plain; charset=UTF-8');
            return out;
        }
        // (🚪 with the door set and no door cookie, an admin page looks like no page at all: it does not point at the sign-in)
        if (!(await doorOpen(request, env))) return missingPage(request, env);
        // (the owner's app opens on the Monitor: signing in goes back to it)
        return new Response(null, { status: 302, headers: { Location: '/admin-login.html' + (/^\/monitor/i.test(path) ? '?next=/monitor.html' : ''), 'Cache-Control': 'no-store' } });
    }
    if (!PROTECTED.some((re) => re.test(path))) return next();
    // A course opened a simulator with a signed ticket (?ticket=, its js/tvc-tool-links.js): sign the trainee in from it (the same session
    // as /api/login), then reload the address without the ticket, so they never see the sign-in page. A signed-in admin keeps their
    // session; a refused or expired ticket goes on as before (an existing session, else the sign-in page).
    const url = new URL(request.url);
    if (request.method === 'GET' && url.searchParams.has('ticket')) {
        const ticket = url.searchParams.get('ticket'); url.searchParams.delete('ticket');
        const cur = await verifySessionToken(getCookie(request, 'tvc_session'), env.SESSION_SECRET).catch(() => null);
        if (!(cur && cur.userType === 'Admin' && !(await sessionEnded(env.DB, cur).catch(() => false)))) {
            try {
                const out = await ticketSession(env, ticket, request);
                // (back to the same page on this site: a path asked for as //x must not come back as a Location to another site)
                if (out.cookie) return new Response(null, { status: 302, headers: { Location: '/' + url.pathname.replace(/^[\/\\]+/, '') + url.search, 'Set-Cookie': out.cookie, 'Cache-Control': 'no-store' } });
            } catch (e) { /* the usual sign-in */ }
        }
    }
    const auth = await requireSession(request, env);
    if (auth.ok && CALL_SIMULATOR.test(path)) {
        const q = new URL(request.url).search.replace(/^\?/, '');
        return new Response(null, { status: 302, headers: { Location: '/api/launch?tool=ringchannel&to=calls' + (q ? '&' + q : ''), 'Cache-Control': 'no-store' } });
    }
    // 💳 a Skills Lab pack is locked while its lesson is (_paywall.js)
    const pack = packName(path);
    if (auth.ok && pack && !(await packUnlocked(env, auth.session, pack).catch(() => false))) {
        return new Response(JSON.stringify({ success: false, code: 'LOCKED', suite: lessonTrack(packLesson(pack)), error: 'This practice is locked. Unlock its Suite on the Training Hub to open it.' }),
            { status: 403, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
    }
    // (practice from a lesson is that lesson used, for the one free lesson: _niche.js. Kept before the pack is sent, so it can't be outrun)
    if (auth.ok && pack && request.method === 'GET' && auth.session.userType === 'Trainee') {
        try { await (await import('./_lesson-opens.js')).recordLessonOpen(env, auth.session.username, packLesson(pack)); } catch (e) { /* never in the way of the practice */ }
    }
    if (auth.ok) {
        let res = await next();
        if (request.method === 'GET' && res.ok && /^\/simulators\/lab-packs\/index\.json$/i.test(path)) {
            const all = await res.json();
            res = new Response(JSON.stringify(await markPacks(env, auth.session, all).catch(() => all)), { headers: { 'Content-Type': 'application/json' } });
        }
        const out = new Response(res.body, res);
        out.headers.set('Cache-Control', 'private, no-store');
        out.headers.set('X-Robots-Tag', 'noindex');
        // 🔁 an aging session cookie renewed as the person moves between pages (renewedSessionCookie)
        try { const renewed = await renewedSessionCookie(env, auth.session); if (renewed) out.headers.append('Set-Cookie', renewed); } catch (e) { /* keep the page */ }
        return out;
    }
    // the sign-in brings them back to this simulator, not to Virtual Circle Training Hub
    return new Response(null, { status: 302, headers: { Location: '/trainee-login.html?next=' + encodeURIComponent(url.pathname + url.search), 'Cache-Control': 'no-store' } });
}
