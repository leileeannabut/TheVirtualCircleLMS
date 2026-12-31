// 🌐 The Circle (the free community): what the public pages do in the browser. One file for /community.html (the
// numbers), /join-circle.html (the join form, the invite link and its progress), /jobs.html (the board), /red-flags.html
// (the Radar and the report form) and /hire.html (a founder's role brief). The API is /api/community.
// Everything from the server is written with textContent or through esc(): nothing a person typed is ever markup.
(function () {
    'use strict';
    var COMMUNITY = 'https://thevirtualcircle.pages.dev';   // The Virtual Circle VA community (the members' own site)
    var API = '/api/community', CODE_KEY = 'TVC_CIRCLE_CODE', REF_KEY = 'TVC_CIRCLE_REF';
    var $ = function (id) { return document.getElementById(id); };
    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function store(k, v) { try { if (v === undefined) return localStorage.getItem(k) || ''; localStorage.setItem(k, v); } catch (e) { return ''; } }
    function cleanCode(v) { return String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8); }
    function get(view, extra) {
        return fetch(API + '?view=' + view + (extra || ''), { headers: { Accept: 'application/json' } }).then(function (r) { return r.json(); });
    }
    function post(body) {
        return fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body) })
            .then(function (r) { return r.json().catch(function () { return { success: false, error: 'Something went wrong. Please try again.' }; }); });
    }
    function day(iso) {
        var d = new Date(iso);
        return isNaN(d) ? '' : d.toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' });
    }
    function safeHref(u) { return /^https?:\/\//i.test(String(u || '')) ? u : ''; }
    function say(el, text, good) { if (!el) return; el.textContent = text || ''; el.className = 'c-msg ' + (good ? 'c-ok' : 'c-bad'); }

    // A form → the API. fields() builds the body (or returns a string: the problem to show); done(result) runs on success.
    function wire(formId, action, done) {
        var form = $(formId);
        if (!form) return;
        var msg = form.querySelector('.c-msg'), btn = form.querySelector('button[type=submit]');
        form.addEventListener('submit', function (e) {
            e.preventDefault();
            if (!form.reportValidity()) return;
            var body = { action: action };
            Array.prototype.forEach.call(form.elements, function (el) {
                if (!el.name) return;
                body[el.name] = el.type === 'checkbox' ? el.checked : el.value.trim();
            });
            if (action === 'JOIN') body.ref = store(REF_KEY);
            say(msg, '');
            btn.disabled = true;
            post(body).then(function (j) {
                btn.disabled = false;
                if (!j.success) return say(msg, j.error || 'Not saved. Please try again.');
                done(j, form, msg);
            }).catch(function () { btn.disabled = false; say(msg, 'We could not reach the server. Check your connection and try again.'); });
        });
    }

    // ---- the numbers on the hub ------------------------------------------------------------------------------------
    if (document.querySelector('[data-stat]')) {
        get('stats').then(function (j) {
            if (!j.success) return;
            Array.prototype.forEach.call(document.querySelectorAll('[data-stat]'), function (el) { var v = j[el.getAttribute('data-stat')]; if (v != null) el.textContent = v; });
        }).catch(function () {});
    }

    // ---- joining, and the invite link ------------------------------------------------------------------------------
    var q = new URLSearchParams(location.search);
    var ref = cleanCode(q.get('ref'));
    if (ref.length === 8) store(REF_KEY, ref);

    function showMember(m, note) {
        var box = $('c-welcome');
        if (!box) return;
        var link = location.origin + '/join-circle.html?ref=' + m.code, n = Math.min(m.invites || 0, m.goal || 3), goal = m.goal || 3;
        box.hidden = false;
        box.innerHTML = '<div class="c-badges">'
            + (m.pioneer ? '<span class="c-chip c-g">Founding 50 Pioneer</span>' : '')
            + (m.insider ? '<span class="c-chip c-g">Circle Insider</span>' : '')
            + (m.status === 'Approved' ? '<span class="c-chip c-ok">Member</span>' : '<span class="c-chip">Request received</span>') + '</div>'
            + '<h2>You\'re in, ' + esc(m.firstName) + '.</h2>'
            + (note ? '<p class="c-note" role="status">' + esc(note) + '</p>' : '')
            + '<p class="c-lead">' + (m.insider
                ? 'You brought ' + esc(m.invites) + ' VAs into The Circle and earned the Circle Insider badge. Keep sharing: every VA you bring in makes the Radar and the job board stronger.'
                : 'Invite ' + goal + ' VA friends with your link. When ' + goal + ' of them join, you earn the Circle Insider badge.') + '</p>'
            + '<label class="c-field" for="c-invite"><span>Your invite link</span></label>'
            + '<div class="c-link"><input id="c-invite" readonly value="' + esc(link) + '"><button type="button" class="c-btn c-gold" id="c-copy">Copy link</button></div>'
            + '<div class="c-meter" role="progressbar" aria-valuemin="0" aria-valuemax="' + goal + '" aria-valuenow="' + n + '" aria-label="Friends who joined with your link"><i style="width:' + Math.round(n / goal * 100) + '%"></i></div>'
            + '<p class="c-lead" style="margin:0 0 18px">' + esc(m.invites || 0) + ' of ' + goal + ' friends joined with your link.</p>'
            + '<div class="c-actions"><a class="c-btn c-blue" href="/jobs.html">See verified jobs</a><a class="c-btn c-blue" href="/red-flags.html">Open the Red-Flag Radar</a><a class="c-btn c-gold" href="' + COMMUNITY + '" rel="noopener">Open the VA community</a></div>'
            + '<p class="c-lead" style="margin:18px 0 0;font-size:.92rem">Not ' + esc(m.firstName) + '? <button type="button" class="c-linkbtn" id="c-notme">Join with another email</button></p>';
        $('c-notme').addEventListener('click', function () {   // someone else on this device: forget the saved code, show the form
            try { localStorage.removeItem(CODE_KEY); } catch (e) { /* nothing saved */ }
            box.hidden = true; box.innerHTML = '';
            var w = $('c-join-wrap'); if (w) { w.hidden = false; w.scrollIntoView({ block: 'start' }); }
        });
        $('c-copy').addEventListener('click', function () {
            var input = $('c-invite'), b = this;
            var ok = function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy link'; }, 1800); };
            if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(input.value).then(ok, function () { input.select(); });
            else { input.select(); try { document.execCommand('copy'); ok(); } catch (e) { /* the link is selected: copy by hand */ } }
        });
        var f = $('c-join-wrap'); if (f) f.hidden = true;
        box.scrollIntoView({ block: 'start' });
    }
    if ($('c-join')) {
        var mine = cleanCode(q.get('code')) || store(CODE_KEY);
        // From the link in the confirmation email (?confirm=<member id>.<token>): a button confirms, so the address is
        // confirmed by a person pressing it and not by a mail scanner that only opened the link.
        var key = q.get('confirm') || '', cbox = $('c-confirm');
        if (/^\d{1,12}\.[\w-]{16,64}$/.test(key) && cbox) {
            cbox.hidden = false;
            cbox.innerHTML = '<h2>Confirm your email</h2><p class="c-lead">Press the button to confirm this is your email address. Then we can send you your invite link, the Verified Job Drop and the Red-Flag Radar.</p>'
                + '<div class="c-actions"><button type="button" class="c-btn c-gold" id="c-confirm-go">Confirm my email</button></div><p class="c-msg" role="status"></p>';
            var cmsg = cbox.querySelector('.c-msg'), go = $('c-confirm-go'), jw = $('c-join-wrap');
            if (jw) jw.hidden = true;
            go.addEventListener('click', function () {
                go.disabled = true; say(cmsg, '');
                post({ action: 'CONFIRM', key: key }).then(function (j) {
                    if (!j.success) { go.disabled = false; if (jw) jw.hidden = false; return say(cmsg, (j.error || 'That did not work.') + ' If the link is an old one, join again below with the same email and we will send a new one (once a day at most, three times in all).'); }
                    try { history.replaceState(null, '', location.pathname); } catch (e) { /* the address just stays as it is */ }
                    cbox.hidden = true; cbox.innerHTML = '';
                    store(CODE_KEY, j.member.code);
                    showMember(j.member, 'Your email is confirmed.' + (j.welcome ? ' Your invite link is on its way to your inbox, and the Job Drop and the Radar will follow.' : j.emailsOn ? '' : ' Our emails are turned off for this address, so we will not write to it.'));
                }).catch(function () { go.disabled = false; say(cmsg, 'We could not reach the server. Check your connection and try again.'); });
            });
            mine = '';   // the card comes first: no look-up of a saved code under it
        }
        if (mine.length === 8) get('member', '&code=' + mine).then(function (j) { if (j.success) { store(CODE_KEY, j.member.code); showMember(j.member); } else { try { localStorage.removeItem(CODE_KEY); } catch (e) { /* nothing saved */ } } }).catch(function () {});
        if (ref.length === 8 || store(REF_KEY)) { var r = $('c-ref-note'); if (r) r.hidden = false; }
        wire('c-join', 'JOIN', function (j, form, msg) {
            if (j.already || !j.code) return say(msg, 'You\'re already in The Circle with that email. Your invite link is saved on the device you joined from. If our emails are on for that address, we write to it once a day at most: the link to confirm it (three times in all), or your invite link if it is already confirmed. Check your inbox and spam for our newest email.', true);
            store(CODE_KEY, j.code);
            showMember({ code: j.code, firstName: j.firstName, pioneer: j.pioneer, insider: false, invites: 0, goal: j.goal, status: 'Pending' },
                j.confirm ? 'One more step: we are sending a link to your email. Open it and confirm the address, so the Job Drop and the Radar can reach you. (Check spam if you do not see it in a few minutes.)' : '');
        });
    }

    // ---- the job board ---------------------------------------------------------------------------------------------
    var jobsBox = $('c-jobs');
    if (jobsBox) {
        var allJobs = [], type = '';
        var draw = function () {
            var list = allJobs.filter(function (j) { return !type || j.roleType === type; });
            if (!list.length) { jobsBox.innerHTML = '<div class="c-empty">' + (allJobs.length ? 'No open roles of this kind right now.' : 'The next Verified Job Drop is being checked. Join The Circle to hear when it goes up.') + '</div>'; return; }
            jobsBox.innerHTML = '<ul class="c-list">' + list.map(function (j) {
                var href = safeHref(j.applyUrl);
                return '<li class="c-item"><div class="c-badges"><span class="c-chip c-ok">Verified</span>' + (j.direct ? '<span class="c-chip c-g">Direct hire</span>' : '') + (j.roleType ? '<span class="c-chip">' + esc(j.roleType) + '</span>' : '') + '</div>'
                    + '<h3>' + esc(j.title) + '</h3><p class="c-meta">' + esc([j.company, j.hours, j.publishedAt ? 'Posted ' + day(j.publishedAt) : ''].filter(Boolean).join(' · ')) + '</p>'
                    + (j.description ? '<p class="c-body">' + esc(j.description) + '</p>' : '')
                    + '<div class="c-foot-row"><span class="c-rate">' + esc(j.rate) + '</span>'
                    + (href ? '<a class="c-btn c-blue" href="' + esc(href) + '" target="_blank" rel="noopener noreferrer nofollow">How to apply</a>' : '<span class="c-meta" style="margin:0">Application details are shared with members.</span>') + '</div></li>';
            }).join('') + '</ul>';
        };
        get('jobs').then(function (j) {
            if (!j.success) throw 0;
            allJobs = j.jobs || [];
            var types = allJobs.map(function (x) { return x.roleType; }).filter(function (t, i, a) { return t && a.indexOf(t) === i; }).sort();
            var bar = $('c-job-filter');
            if (bar && types.length > 1) {
                bar.innerHTML = ['<button type="button" aria-pressed="true" data-t="">All roles</button>'].concat(types.map(function (t) { return '<button type="button" aria-pressed="false" data-t="' + esc(t) + '">' + esc(t) + '</button>'; })).join('');
                bar.addEventListener('click', function (e) {
                    var b = e.target.closest('button'); if (!b) return;
                    type = b.getAttribute('data-t');
                    Array.prototype.forEach.call(bar.children, function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
                    draw();
                });
            }
            draw();
        }).catch(function () { jobsBox.innerHTML = '<div class="c-empty">The board could not load. Please refresh the page.</div>'; });
    }

    // ---- the Red-Flag Radar ----------------------------------------------------------------------------------------
    var radarBox = $('c-radar');
    if (radarBox) {
        get('radar').then(function (j) {
            if (!j.success) throw 0;
            var list = j.alerts || [];
            if (!list.length) { radarBox.innerHTML = '<div class="c-empty">No alerts published yet. If something felt off in a job post or a client message, report it: your report is how the next alert gets written.</div>'; return; }
            radarBox.innerHTML = '<ul class="c-list">' + list.map(function (a) {
                return '<li class="c-item"><div class="c-badges"><span class="c-chip c-warn">Red flag</span><span class="c-chip">' + esc(a.kind) + '</span></div>'
                    + '<h3>' + esc(a.title) + '</h3><p class="c-meta">' + esc(a.publishedAt ? 'Published ' + day(a.publishedAt) : '') + '</p><p class="c-body" style="margin:0">' + esc(a.summary) + '</p></li>';
            }).join('') + '</ul>';
        }).catch(function () { radarBox.innerHTML = '<div class="c-empty">The Radar could not load. Please refresh the page.</div>'; });
    }
    var thanks = function (text) { return function (j, form, msg) { form.reset(); say(msg, text, true); }; };
    wire('c-report', 'REPORT', thanks('Thank you. Your report is with our team. We check every report before anything is published, and we never publish who sent it.'));
    wire('c-brief', 'BRIEF', thanks('Thank you. Your role brief is with our team. We will review it and reply by email.'));
    wire('c-firm', 'FIRM', thanks('Thank you. Your request is with our team. We will reply by email.'));
})();
