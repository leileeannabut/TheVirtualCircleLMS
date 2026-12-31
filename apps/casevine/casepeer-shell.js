/* =========================================================
   CASE CIRCLE: the shell (casepeer-shell.css is its look)
   ---------------------------------------------------------
   Adds, around the case editor and without touching it:
   - #cp-topbar: the dark bar across the top (brand, The Virtual Circle's mark, ☰, search, the icon buttons)
   - in #sidebar: the signed-in block with four icon tabs, the open case's sections as a
     vertical menu (each row presses the case's own tab), MAIN MENU rows that open and
     close the sidebar's existing groups, RECENT CASES
   - in main: the case band (client, date of loss, key facts, status), the current tab's
     actions, and two pages that take the editor's place: the Dashboard (#cp-home) and the
     Cases list (#cp-cases)

   Rules it keeps (the same as every module here):
   - no <select> and no contenteditable anywhere in it: a case is saved by the position of
     its fields on the page, counted from the top
   - nothing is put inside #capture-area, and the editor is never emptied, reloaded or
     rebuilt to make room: a page is shown by a class on <body> and CSS alone
   - every button does what a button the app already had does (it calls the same function
     or presses the same element)
   - everything here is .no-print
   ========================================================= */
(function () {
    'use strict';
    if (window.cpShell) return;
    const $ = (id) => document.getElementById(id);
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const sess = () => (typeof getSession === 'function' ? getSession() : null);
    const realSess = () => (typeof getRealSession === 'function' ? getRealSession() : sess());
    const isAdmin = () => { const s = sess(); return !!s && s.userType === 'Admin'; };
    const repo = () => (typeof _repoCache !== 'undefined' && Array.isArray(_repoCache) ? _repoCache : []);
    const mine = () => { const s = realSess(); return s ? repo().filter((c) => c.ownerUsername === s.username) : []; };
    const call = (name, ...args) => { const f = window[name]; if (typeof f === 'function') return f.apply(window, args); };
    const shown = (el) => !!el && el.style.display !== 'none' && !el.hidden;
    const setHTML = (el, html) => { if (el && el.__cpHtml !== html) { el.__cpHtml = html; el.innerHTML = html; return true; } return false; };
    const VIEW_KEY = 'TVC_CP_VIEW_V1';
    const DEFAULT_ANNOUNCEMENT = 'Welcome to the Virtual Circle Training Interface.';
    // was someone already signed in on this tab when the page loaded (a reload), or do they sign in from here on?
    let resumed = false; try { resumed = !!sessionStorage.getItem('TVC_SESSION_V1'); } catch (e) { /* private mode */ }

    /* ---------- icons (line icons, drawn with the text colour) ---------- */
    const I = (d, extra) => `<svg class="cp-ic" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"${extra || ''}>${d}</svg>`;
    const IC = {
        menu: I('<path d="M4 6h16M4 12h16M4 18h16"/>'),
        search: I('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'),
        plus: I('<path d="M12 5v14M5 12h14"/>'),
        cal: I('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
        tasks: I('<rect x="4" y="4" width="16" height="16" rx="2"/><path d="m8 12 3 3 5-6"/>'),
        notes: I('<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>'),
        phone: I('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>'),
        bell: I('<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>'),
        chart: I('<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>'),
        gear: I('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9 7 7M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1"/>'),
        out: I('<path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9"/>'),
        home: I('<path d="m3 11 9-8 9 8v9h-6v-6H9v6H3z"/>'),
        folder: I('<path d="M3 6h7l2 2h9v11H3z"/>'),
        people: I('<circle cx="9" cy="9" r="3"/><path d="M3 19a6 6 0 0 1 12 0M16 6a3 3 0 0 1 0 6M17 14a5 5 0 0 1 4 5"/>'),
        user: I('<circle cx="12" cy="9" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'),
        chev: '<svg class="cp-chev" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m6 9 6 6 6-6"/></svg>',
        refresh: I('<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>')
    };
    // CASE CIRCLE's own mark (the sidebar's, with ids of its own)
    const MARK = '<svg class="cp-mark" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="cpm-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0f1b4d"/><stop offset="1" stop-color="#f5b915"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="url(#cpm-g)"/><path d="M43.5 22.5A13.5 13.5 0 1 0 43.5 41.5" fill="none" stroke="#fff" stroke-width="6.5" stroke-linecap="round"/><path d="M36 33.5c2.6-7.6 8.7-11.4 16.5-11.2-.7 7.9-6.6 13.3-16.5 11.2z" fill="#fff"/></svg>';

    /* ---------- dates ---------- */
    const pad = (n) => String(n).padStart(2, '0');
    const isoOf = (d) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
    const dateOf = (iso) => new Date(iso + 'T00:00:00Z');
    const addDays = (iso, n) => { const d = dateOf(iso); d.setUTCDate(d.getUTCDate() + n); return isoOf(d); };
    // the firm's day (the calendar works in America/New_York), until the server says which day it is
    function firmToday() {
        try { const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); if (/^\d{4}-\d{2}-\d{2}$/.test(p)) return p; } catch (e) { /* no time zone data */ }
        const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    }
    // "MM/DD/YYYY" -> "YYYY-MM-DD" ('' when it isn't a date)
    function usToIso(s) { const m = String(s || '').match(/^\s*(\d{1,2})\/(\d{1,2})\/(\d{4})\s*$/); return m ? `${m[3]}-${pad(m[1])}-${pad(m[2])}` : ''; }
    const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    function niceDay(iso) { const d = dateOf(iso); return `${DAYS[d.getUTCDay()]}, ${MONTHS[d.getUTCMonth()].slice(0, 3)} ${d.getUTCDate()}`; }
    function niceTime(hm) { const m = String(hm || '').match(/^(\d{1,2}):(\d{2})/); if (!m) return ''; const h = Number(m[1]); return `${((h + 11) % 12) + 1}:${m[2]} ${h < 12 ? 'AM' : 'PM'}`; }
    // the list's "YYYY-MM-DD HH:MM:SS" (UTC) -> the reader's own date and time
    function niceStamp(s) {
        const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/); if (!m) return '';
        const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]));
        try { return d.toLocaleString([], { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }); } catch (e) { return s; }
    }

    /* =========================================================
       Which page is in the main area: 'case' (the editor), 'home' (Dashboard), 'cases' (the list)
       ========================================================= */
    let view = 'case';
    function setView(v, opts) {
        v = v === 'home' || v === 'cases' ? v : 'case';
        if (v !== 'case' && !sess()) v = 'case';
        // a call in the Call Simulator and Intake mode work in the case editor: it stays on screen
        if (v !== 'case' && busyInEditor()) { call('showToast', 'Finish or close the Call Simulator / Intake mode first: it works in the case.', 'info', 3500); v = 'case'; }
        const was = view; view = v;
        const b = document.body;
        b.classList.toggle('cp-home-on', v === 'home');
        b.classList.toggle('cp-cases-on', v === 'cases');
        if (!(opts && opts.quiet)) { try { sessionStorage.setItem(VIEW_KEY, v); } catch (e) { /* private mode */ } }
        if (v !== 'case') b.classList.remove('cp-compact');
        if (v === 'case' && was !== 'case') { call('tvcFitCase'); refreshCase(); onCaseScroll(); }
        if (v === 'home') { renderHome(); loadMonth(); }
        if (v === 'cases') renderCases();
        paintNav(); paintOpenBar();
    }
    const busyInEditor = () => { const c = document.body.classList; return c.contains('fdd-open') || c.contains('fdd-on') || c.contains('intake-mode') || !!(window.fddOnCall && window.fddOnCall()); };
    const showCase = () => { if (view !== 'case') setView('case'); };

    /* =========================================================
       Building the shell
       ========================================================= */
    function build() {
        const shell = $('app-shell'), sb = $('sidebar'), acts = $('sidebar-actions'), main = shell && shell.querySelector(':scope > main'), cap = $('capture-area');
        if (!shell || !sb || !acts || !main || !cap || $('cp-topbar')) return false;

        /* ----- the top bar ----- */
        const top = document.createElement('header');
        top.id = 'cp-topbar'; top.className = 'no-print';
        const icon = (act, label, svg, extra) => `<button type="button" class="cp-tb-btn" data-cp="${act}" aria-label="${esc(label)}" title="${esc(label)}"${extra || ''}>${svg}</button>`;
        top.innerHTML = `
            <button type="button" id="cp-brand" data-cp="home" aria-label="CASE CIRCLE: go to the Dashboard" title="CASE CIRCLE: Dashboard">${MARK}<span class="cp-brand-tx">CASE CIRCLE<sup aria-hidden="true">™</sup></span></button>
            <span id="cp-tvc" title="The Virtual Circle"><span class="cp-tvc-sep" aria-hidden="true"></span><img src="img/tvc-mark.png" alt="The Virtual Circle" width="26" height="26" decoding="async"><span class="cp-tvc-tx" aria-hidden="true">The Virtual Circle</span></span>
            <button type="button" id="cp-burger" class="cp-tb-btn" aria-label="Show or hide the menu" title="Show or hide the menu" aria-controls="sidebar" aria-expanded="true">${IC.menu}</button>
            <form id="cp-search" role="search" autocomplete="off">
                <input type="search" id="cp-search-input" name="cp-q" placeholder="Search" aria-label="Search cases" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-controls="cp-search-results" aria-expanded="false">
                <button type="submit" id="cp-search-go" aria-label="Search cases" title="Search cases">${IC.search}</button>
                <div id="cp-search-results" class="cp-pop" role="group" aria-label="Matching cases" hidden></div>
            </form>
            <nav id="cp-icons" aria-label="Shortcuts">
                ${icon('search', 'Search cases', IC.search, ' id="cp-i-search" aria-controls="cp-search" aria-expanded="false"')}
                ${icon('intake', 'New Intake: start a new case', IC.plus, ' id="cp-i-intake"')}
                <span class="cp-sep" aria-hidden="true"></span>
                ${icon('calendar', 'Calendar', IC.cal, ' id="cp-i-cal"')}
                ${icon('tasks', 'Tasks of the case in the editor', IC.tasks, ' id="cp-i-tasks"')}
                ${icon('notes', 'Notes of the case in the editor', IC.notes, ' id="cp-i-notes"')}
                ${icon('drill', 'Call Simulator', IC.phone, ' id="cp-i-drill"')}
                <span class="cp-bellwrap">${icon('bell', 'Announcements and assigned tasks', IC.bell, ' id="cp-i-bell" aria-haspopup="true" aria-expanded="false" aria-controls="cp-bell-pop"')}<span id="cp-bell-n" class="cp-badge" hidden></span>
                    <div id="cp-bell-pop" class="cp-pop" hidden></div></span>
                <span class="cp-sep" aria-hidden="true"></span>
                ${icon('dash', 'My Dashboard: your results and reviews', IC.chart, ' id="cp-i-dash"')}
                ${icon('admin', 'Master Control', IC.gear, ' id="cp-i-admin"')}
                ${icon('logout', 'Log out', IC.out, ' id="cp-i-out"')}
            </nav>`;
        shell.parentNode.insertBefore(top, shell);

        /* ----- the sidebar: who is signed in, the icon tabs ----- */
        const user = document.createElement('div');
        user.id = 'cp-user';
        user.innerHTML = `<div class="cp-user-row"><span class="cp-avatar">${IC.user}</span><span class="cp-user-tx"><b id="cp-user-name"></b><span id="cp-user-role"></span></span></div>
            <div id="cp-sbtabs" role="toolbar" aria-label="Pages">
                <button type="button" data-cp="home" aria-label="Dashboard" title="Dashboard">${IC.home}</button>
                <button type="button" data-cp="cases" aria-label="Cases" title="Cases">${IC.folder}</button>
                <button type="button" data-cp="contacts" aria-label="Contacts" title="Contacts">${IC.people}</button>
                <button type="button" data-cp="calendar" aria-label="Calendar" title="Calendar">${IC.cal}</button>
            </div>`;
        sb.insertBefore(user, acts);

        /* ----- the sidebar's menu: the case's sections, MAIN MENU, RECENT CASES ----- */
        const el = (tag, id, cls, html) => { const e = document.createElement(tag); if (id) e.id = id; if (cls) e.className = cls; if (html != null) e.innerHTML = html; if (tag === 'button') e.type = 'button'; return e; };
        const toggle = (id, label, controls) => { const b = el('button', id, 'cp-row cp-toggle', `<span>${esc(label)}</span>${IC.chev}`); b.setAttribute('aria-expanded', 'true'); b.setAttribute('aria-controls', controls); b.dataset.cpToggle = controls; return b; };
        const sections = el('nav', 'cp-sections', '', ''); sections.setAttribute('aria-label', 'Sections of the case');
        const dash = el('button', 'cp-row-dash', 'cp-row', '<span>Dashboard</span>'); dash.dataset.cp = 'home';
        // The app's own groups (#sb-program, #sb-cases, #sb-work, #sb-trainer) stay where they are in the page (checks and the
        // modules that fill them count on it). The shell's rows are put between them in the order they are read, so Tab follows
        // the screen: the program, the case's sections, MAIN MENU, Dashboard, then each group's row right before its group.
        // (One group is read out of turn: Cases is the second group in the page and the last on screen.)
        const before = (ref, ...nodes) => nodes.forEach((n) => { if (ref && ref.parentNode === acts) acts.insertBefore(n, ref); else acts.appendChild(n); });
        const firstGroup = $('sb-cases') || $('sb-work') || $('sb-trainer');
        before(firstGroup, toggle('cp-t-case', 'Case', 'cp-sections'), sections, el('p', 'cp-cap-menu', 'cp-cap', 'Main menu'), dash);
        before($('sb-cases'), toggle('cp-t-cases', 'Cases', 'sb-cases'));
        before($('sb-work'), toggle('cp-t-work', 'Practice', 'sb-work'));
        before($('sb-trainer'), toggle('cp-t-trainer', 'Trainer tools', 'sb-trainer'));
        acts.appendChild(toggle('cp-t-manage', 'Management', 'cp-manage'));
        acts.appendChild(el('div', 'cp-manage', 'cp-sub', ''));
        // Management starts closed (its rows are also the buttons at the bottom right); the others start open
        setGroup('cp-t-manage', false);
        const cases = $('sb-cases');
        if (cases) {
            const all = el('button', 'cp-cases-open', 'cp-subrow', 'My cases'); all.dataset.cp = 'cases';
            cases.insertBefore(all, cases.firstChild);
            const cap2 = el('p', 'cp-cap-recent', 'cp-cap', 'Recent cases');
            const rec = el('div', 'cp-recent', '', '');
            const list = $('repo-list');
            if (list) { cases.insertBefore(cap2, list); cases.insertBefore(rec, list); } else { cases.appendChild(cap2); cases.appendChild(rec); }
        }

        /* ----- the main area: the case band, the tab's actions, the two pages ----- */
        const band = el('div', 'cp-band', 'no-print', `
            <div class="cp-band-main"><div id="cp-band-title"></div><div id="cp-band-facts"></div></div>
            <div class="cp-status"><span class="cp-status-lbl">Status</span>
                <button type="button" id="cp-status-btn" aria-haspopup="menu" aria-expanded="false" aria-controls="cp-status-menu" title="Change the case status"><span id="cp-status-tx"></span>${IC.chev}</button>
                <div id="cp-status-menu" class="cp-pop" role="menu" aria-label="Case status" hidden></div></div>`);
        const row = el('div', 'cp-actionrow', 'no-print', `
            <div id="cp-tab-actions" role="toolbar" aria-label="Actions on this section"></div>
            <div class="cp-docs"><button type="button" id="cp-docs-btn" class="cp-obtn" aria-haspopup="true" aria-expanded="false" aria-controls="cp-docs-menu">Documents ${IC.chev}</button>
                <div id="cp-docs-menu" class="cp-pop" role="menu" aria-label="Documents" hidden></div></div>`);
        // a case that is in the editor while the Dashboard or the Cases page is on screen: said here, with the way back
        const openbar = el('div', 'cp-openbar', 'no-print', '<span id="cp-openbar-tx"></span><button type="button" class="cp-obtn" data-cp="case">Return to the case</button>');
        openbar.hidden = true; openbar.setAttribute('role', 'status');
        main.insertBefore(openbar, cap);
        const home = el('div', 'cp-home', 'no-print cp-page custom-scrollbar', '');
        const list = el('div', 'cp-cases', 'no-print cp-page custom-scrollbar', '');
        main.insertBefore(band, cap); main.insertBefore(row, cap);
        main.insertBefore(home, cap.nextSibling); main.insertBefore(list, home.nextSibling);

        wire(top, sb, main);
        return true;
    }

    /* ---------- the sidebar's groups open and close ---------- */
    function setGroup(toggleId, open) {
        const t = $(toggleId), g = t && $(t.dataset.cpToggle); if (!t) return;
        t.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (g) g.classList.toggle('cp-closed', !open);
    }

    /* ---------- popovers: one open at a time, closed by a click elsewhere or Esc ---------- */
    let popOpen = null;   // { pop, btn }
    function closePop() { if (!popOpen) return; popOpen.pop.hidden = true; if (popOpen.btn) popOpen.btn.setAttribute('aria-expanded', 'false'); popOpen = null; }
    function openPop(pop, btn) { closePop(); pop.hidden = false; if (btn) btn.setAttribute('aria-expanded', 'true'); popOpen = { pop, btn }; }
    const togglePop = (pop, btn) => { if (popOpen && popOpen.pop === pop) closePop(); else openPop(pop, btn); };

    /* ---------- what each control does: always something the app already did ---------- */
    function calendarTabUsable() { const t = $('tab-calendar'); return !!t && getComputedStyle(t).display !== 'none'; }
    function goCalendar(date) {
        showCase();
        if (calendarTabUsable()) { call('openFirmCalendar'); if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) call('fcGoWeek', date); }
        else call('openAttorneyCalendar', date ? { date } : undefined);
    }
    function goTab(id) { const t = $('tab-' + id); if (!t || getComputedStyle(t).display === 'none') { call('showToast', 'That section isn\'t part of this program\'s case.', 'info'); return; } showCase(); t.click(); }
    function act(name, arg) {
        switch (name) {
            case 'home': setView('home'); break;
            case 'case': setView('case'); break;
            case 'cases': if (arg) casesState.tab = arg; setView('cases'); break;
            case 'search': searchRow(!document.body.classList.contains('cp-search-open')); break;
            case 'intake': call('openNewIntake'); break;
            case 'calendar': goCalendar(arg); break;
            case 'tasks': goTab('tasks'); break;
            case 'notes': goTab('notes'); break;
            case 'drill': call('openFrontDeskDrill'); break;
            case 'contacts': showCase(); call('openContacts'); break;
            case 'dash': call('openTraineeDashboard'); break;
            case 'admin': call('openAdminDashboard'); break;
            case 'time': showCase(); call('ttOpen'); break;
            case 'logout': call('logoutSession'); break;
            case 'summary': showCase(); call('requestDownload'); break;
            case 'dochub': goTab('docs'); break;
            case 'open-saved': call('caseLibraryOpen', 'saved', Number(arg)); break;
            case 'inbox': focusInbox(); break;
            case 'refresh-cases': call('refreshRepoCache'); break;
            default: break;
        }
    }
    // a phone has no room for the search box in the bar: the magnifier shows it as a row under the bar
    function searchRow(open) {
        document.body.classList.toggle('cp-search-open', !!open);
        const b = $('cp-i-search'); if (b) b.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (open) { const i = $('cp-search-input'); if (i) i.focus(); } else if (popOpen && popOpen.pop === $('cp-search-results')) closePop();
    }
    function focusInbox() {
        const box = $('task-inbox'), b = box && box.querySelector('button');
        if (b) { b.focus(); box.classList.remove('cp-flash'); void box.offsetWidth; box.classList.add('cp-flash'); }
        else call('showToast', 'No assigned tasks are waiting. A task your trainer sends you appears here until you accept it into a case.', 'info', 4500);
    }

    function wire(top, sb, main) {
        // one listener for every [data-cp] control of the shell
        document.addEventListener('click', (e) => {
            const t = e.target.closest ? e.target.closest('[data-cp]') : null;
            if (t && (t.closest('#cp-topbar') || t.closest('#sidebar') || t.closest('.cp-page') || t.closest('#cp-band') || t.closest('#cp-actionrow') || t.closest('#cp-openbar'))) {
                const name = t.dataset.cp;
                if (name === 'bell') { paintBell(); togglePop($('cp-bell-pop'), t); return; }
                if (!t.closest('.cp-pop') || t.dataset.cpKeep == null) closePop();
                act(name, t.dataset.cpArg);
                return;
            }
            if (popOpen && !popOpen.pop.contains(e.target) && !(popOpen.btn && popOpen.btn.contains(e.target))) closePop();
            if (document.body.classList.contains('cp-search-open') && !(e.target.closest && (e.target.closest('#cp-search') || e.target.closest('#cp-i-search')))) searchRow(false);
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && popOpen) { const b = popOpen.btn; closePop(); if (b && b.focus) b.focus(); return; }
            if (e.key === 'Escape' && document.body.classList.contains('cp-search-open')) { searchRow(false); $('cp-i-search').focus(); return; }
            // Up, Down, Home and End walk the buttons of the open popover (from the search box or the button that opened it too)
            if (!popOpen || !/^(ArrowDown|ArrowUp|Home|End)$/.test(e.key)) return;
            const inPop = popOpen.pop.contains(e.target), onBtn = popOpen.btn && popOpen.btn.contains(e.target);
            if (!inPop && !onBtn) return;
            if (onBtn && (e.key === 'Home' || e.key === 'End')) return;   // (they move the caret in the search box)
            const items = [...popOpen.pop.querySelectorAll('button')]; if (!items.length) return;
            const at = items.indexOf(document.activeElement);
            // (Up from the first match goes back to the search box; in a menu it goes round to the last item)
            const backToBox = e.key === 'ArrowUp' && at === 0 && popOpen.btn && popOpen.btn.tagName === 'INPUT';
            const to = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : e.key === 'ArrowDown' ? (at + 1) % items.length : at > 0 ? at - 1 : items.length - 1;
            e.preventDefault();
            if (backToBox) popOpen.btn.focus(); else items[to].focus();
        });

        // ☰: the drawer on a phone (phone-layout.js owns it), the sidebar itself on a wider screen
        const narrow = window.matchMedia('(max-width: 760px)');
        $('cp-burger').addEventListener('click', () => {
            if (narrow.matches) { const b = $('sb-drawer-btn'); if (b) b.click(); else document.body.classList.toggle('sb-drawer-open'); }
            else document.body.classList.toggle('cp-sb-off');
            paintNav(); call('tvcFitCase');
        });

        // the groups (a click here must not close the phone drawer: phone-layout.js closes it on any button)
        sb.addEventListener('click', (e) => {
            const t = e.target.closest('[data-cp-toggle]'); if (!t) return;
            e.stopPropagation();
            setGroup(t.id, t.getAttribute('aria-expanded') !== 'true');
        }, true);

        // the search box: matching cases as you type (the same search as the bar in the case header); Enter lists them on the Cases page
        const input = $('cp-search-input'), results = $('cp-search-results');
        const paintResults = () => {
            const q = input.value.trim();
            if (q.length < 2 || !sess()) { if (popOpen && popOpen.pop === results) closePop(); return; }
            const hits = (call('caseLibrarySearch', q, 'all') || []).slice(0, 8);
            results.innerHTML = (hits.length ? hits.map((f) => `<button type="button" class="cp-hit" data-kind="${esc(f.kind)}" data-id="${esc(f.id)}"><b>${esc(f.name)}</b><span>${esc([f.ref, f.dol ? 'DOL ' + f.dol : '', f.draft ? 'Draft' : ''].filter(Boolean).join(' · '))}</span></button>`).join('')
                : `<div class="cp-pop-note">No case matches "${esc(q)}".</div>`) + '<button type="button" class="cp-hit cp-hit-all" data-all="1">Show my saved cases that match on the Cases page</button>';
            openPop(results, input);
        };
        input.addEventListener('input', paintResults);
        input.addEventListener('focus', paintResults);
        results.addEventListener('click', (e) => {
            const h = e.target.closest('.cp-hit'); if (!h) return;
            closePop(); searchRow(false);
            if (h.dataset.all) { casesState.q = input.value.trim(); casesState.tab = 'all'; setView('cases'); return; }
            input.value = '';
            call('caseLibraryOpen', h.dataset.kind, h.dataset.kind === 'saved' ? Number(h.dataset.id) : h.dataset.id);
        });
        $('cp-search').addEventListener('submit', (e) => {
            e.preventDefault();
            // the files that match are what they asked for: one opens, several stay listed. Only with none does it go to the Cases page.
            const q = input.value.trim(), hits = sess() && q.length >= 2 ? (call('caseLibrarySearch', q, 'all') || []) : [];
            if (hits.length === 1) { closePop(); searchRow(false); input.value = ''; call('caseLibraryOpen', hits[0].kind, hits[0].kind === 'saved' ? Number(hits[0].id) : hits[0].id); return; }
            if (hits.length) { paintResults(); const f = results.querySelector('button'); if (f) f.focus(); return; }
            closePop(); searchRow(false);
            if (!sess()) return;
            casesState.q = input.value.trim(); casesState.tab = 'all'; setView('cases');
        });

        // the case band's status: a menu of the case's own status dropdown (#phase-selector), which is what gets changed
        $('cp-status-btn').addEventListener('click', (e) => {
            const sel = $('phase-selector'), menu = $('cp-status-menu'); if (!sel || sel.disabled) return;
            menu.innerHTML = Array.from(sel.options).map((o) => { const t = o.textContent.replace(/\u00a0/g, ' '), depth = Math.min(2, Math.round((t.length - t.trimStart().length) / 4));
                return `<button type="button" role="menuitemradio" class="cp-opt cp-d${depth}" aria-checked="${o.value === sel.value}" data-v="${esc(o.value)}">${esc(t.trim())}</button>`; }).join('');
            togglePop(menu, e.currentTarget);
            const on = menu.querySelector('[aria-checked="true"]') || menu.querySelector('button'); if (on && !menu.hidden) { on.scrollIntoView({ block: 'nearest' }); on.focus(); }
        });
        $('cp-status-menu').addEventListener('click', (e) => {
            const o = e.target.closest('.cp-opt'), sel = $('phase-selector'); if (!o || !sel || sel.disabled) return;
            closePop(); $('cp-status-btn').focus();
            if (sel.value !== o.dataset.v) { sel.value = o.dataset.v; sel.dispatchEvent(new Event('change', { bubbles: true })); }
            refreshCase();
        });

        // Documents: the places the case's documents really are
        $('cp-docs-btn').addEventListener('click', (e) => {
            const docs = $('tab-docs'), hub = docs && getComputedStyle(docs).display !== 'none';
            $('cp-docs-menu').innerHTML = (hub ? '<button type="button" role="menuitem" class="cp-opt" data-cp="dochub">Doc Hub: this case\'s documents</button>' : '')
                + '<button type="button" role="menuitem" class="cp-opt" data-cp="summary">Case Summary (PDF)</button>';
            togglePop($('cp-docs-menu'), e.currentTarget);
            const first = $('cp-docs-menu').querySelector('button'); if (first && !$('cp-docs-menu').hidden) first.focus();
        });
        // the tab's own actions: each presses the button it stands for
        $('cp-tab-actions').addEventListener('click', (e) => {
            const b = e.target.closest('button[data-i]'); if (!b) return;
            const src = tabActions()[Number(b.dataset.i)]; if (src) src.click();
        });
        // the case's sections: each row presses the case's own tab
        $('cp-sections').addEventListener('click', (e) => {
            const b = e.target.closest('button[data-tab]'); if (!b) return;
            const t = $('tab-' + b.dataset.tab); if (t) { showCase(); t.click(); }
        });

        // the Dashboard's calendar and the Cases page
        main.addEventListener('click', (e) => {
            const nav = e.target.closest('[data-cp-month]');
            if (nav) { const d = new Date(Date.UTC(cal.y, cal.m + Number(nav.dataset.cpMonth), 1)); cal.y = d.getUTCFullYear(); cal.m = d.getUTCMonth(); nav.focus(); renderHome(); loadMonth(); return; }
            const tab = e.target.closest('[data-cp-tab]');
            if (tab) { casesState.tab = tab.dataset.cpTab; renderCases(); }
        });
        main.addEventListener('input', (e) => { if (e.target && e.target.id === 'cp-cases-q') { casesState.q = e.target.value; renderCasesTable(); } });

        // the bell follows the assigned tasks (kept in this browser by case-sections.js)
        window.addEventListener('storage', paintBadge);
    }

    /* =========================================================
       The sidebar and the top bar follow the session and the role
       ========================================================= */
    function paintNav() {
        const s = sess(), real = realSess(), admin = isAdmin();
        const name = $('cp-user-name'); if (!name) return;
        const nm = s ? (s.fullName || s.username || '') : '';
        if (name.textContent !== nm) name.textContent = nm;
        const role = !s ? '' : (admin ? 'Admin' : (s.traineeView ? 'Trainee view' : 'Trainee')) + (s.batchId && s.batchId !== 'null' ? ' · Batch ' + s.batchId : '');
        if ($('cp-user-role').textContent !== role) $('cp-user-role').textContent = role;
        // the icon tabs and the Dashboard row show where you are
        document.querySelectorAll('#cp-sbtabs [data-cp]').forEach((b) => { const on = (b.dataset.cp === 'home' && view === 'home') || (b.dataset.cp === 'cases' && view === 'cases'); b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
        const d = $('cp-row-dash'); if (d) { d.classList.toggle('on', view === 'home'); if (view === 'home') d.setAttribute('aria-current', 'page'); else d.removeAttribute('aria-current'); }
        const co = $('cp-cases-open'); if (co) co.classList.toggle('on', view === 'cases');
        // a group's row shows only when its group does (Trainer tools are the Admins')
        [['cp-t-work', 'sb-work'], ['cp-t-trainer', 'sb-trainer'], ['cp-t-cases', 'sb-cases']].forEach(([t, g]) => { const te = $(t), ge = $(g); if (te) te.hidden = !ge || !shown(ge) || !s; });
        const tc = $('cp-t-case'); if (tc) tc.hidden = !s || view !== 'case';
        // Management: ways the app already has, in one place
        const hub = $('portal-home-btn'), hubOn = !!hub && !hub.hidden && !!hub.getAttribute('href');
        setHTML($('cp-manage'), !s ? '' : [
            '<button type="button" class="cp-subrow" data-cp="dash">My Dashboard</button>',
            '<button type="button" class="cp-subrow" data-cp="time">Time &amp; billing</button>',
            hubOn ? `<a class="cp-subrow" href="${esc(hub.getAttribute('href'))}">Training Hub</a>` : ''
        ].join(''));
        const tm = $('cp-t-manage'); if (tm) tm.hidden = !s;
        // the top bar's icons: each only when what it opens is there for this person
        const on = (id, yes) => { const b = $(id); if (b) b.hidden = !yes; };
        on('cp-i-intake', !!s && shown($('nm-open-btn')) && typeof window.openNewIntake === 'function');
        on('cp-i-drill', !!s && shown($('fdd-open-btn')) && typeof window.openFrontDeskDrill === 'function');
        on('cp-i-admin', !!s && !!real && real.userType === 'Admin' && !s.traineeView && typeof window.openAdminDashboard === 'function');
        on('cp-i-dash', !!s && !!$('dash-open-btn'));
        const burger = $('cp-burger');
        if (burger) { const narrow = window.matchMedia('(max-width: 760px)').matches; burger.setAttribute('aria-expanded', (narrow ? document.body.classList.contains('sb-drawer-open') : !document.body.classList.contains('cp-sb-off')) ? 'true' : 'false'); }
        paintRecent(); paintBadge();
    }
    // RECENT CASES: a trainee's are the sidebar's own list (#repo-list, case-library.js); an Admin's own cases are listed here
    function paintRecent() {
        const box = $('cp-recent'); if (!box) return;
        const rows = sess() && isAdmin() ? mine().slice(0, 6) : [];
        setHTML(box, rows.map((c) => `<button type="button" class="cp-recent-row" data-cp="open-saved" data-cp-arg="${Number(c.id)}" title="Open this case"><b>${esc(c.clientName || 'Unnamed Client')}</b><span>${esc(c.caseId || 'Draft · no case ID yet')}${c.dateOfLoss ? ' · DOL ' + esc(c.dateOfLoss) : ''}</span></button>`).join(''));
    }

    /* ---------- the bell: the announcement, and tasks a trainer assigned that wait to be accepted ---------- */
    function pendingTasks() {
        const s = realSess(); if (!s) return [];
        try { const l = JSON.parse(localStorage.getItem('TVC_PENDING_TASKS_V2:' + s.username) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; }
    }
    function announcement() { const t = $('ticker-text'), s = t ? t.textContent.trim() : ''; return s && s !== DEFAULT_ANNOUNCEMENT ? s : ''; }
    function paintBadge() {
        const n = pendingTasks().length, b = $('cp-bell-n'); if (!b) return;
        b.hidden = !n; b.textContent = n ? String(n) : '';
        const bell = $('cp-i-bell'); if (bell) { const l = 'Announcements and assigned tasks' + (n ? ` (${n} waiting)` : ''); bell.setAttribute('aria-label', l); bell.title = l; }
        if (view === 'home') paintTiles();
    }
    function paintBell() {
        const pop = $('cp-bell-pop'); if (!pop) return;
        const a = announcement(), tasks = pendingTasks();
        pop.innerHTML = `<div class="cp-pop-head">Announcement</div><div class="cp-pop-note">${a ? esc(a) : 'No announcement right now.'}</div>
            <div class="cp-pop-head">Assigned tasks waiting (${tasks.length})</div>`
            + (tasks.length ? tasks.map((t) => `<div class="cp-pop-task"><div>${esc(t.text)}</div><span>From ${esc(t.by || 'your trainer')}</span></div>`).join('') + '<button type="button" class="cp-opt" data-cp="inbox">Go to the task cards to accept or dismiss them</button>'
                : '<div class="cp-pop-note">None. A task your trainer assigns you waits here until you accept it into a case.</div>');
    }

    /* =========================================================
       The open case: the band, the sections menu, the tab's actions
       ========================================================= */
    function ageOf(dobIso, todayIso) { if (!dobIso) return null; const a = dateOf(dobIso), t = dateOf(todayIso); let n = t.getUTCFullYear() - a.getUTCFullYear(); if (t.getUTCMonth() < a.getUTCMonth() || (t.getUTCMonth() === a.getUTCMonth() && t.getUTCDate() < a.getUTCDate())) n--; return n >= 0 && n < 130 ? n : null; }
    const text = (id) => { const e = $(id); return e ? (e.value != null && e.tagName !== 'DIV' ? String(e.value) : e.innerText || e.textContent || '').replace(/\s+/g, ' ').trim() : ''; };
    function tabActions() {
        const tab = document.querySelector('#capture-area .case-tabs .tab-btn.active-tab'), on = tab && $('pane-' + tab.id.replace(/^tab-/, ''));
        if (!on) return [];
        return [...on.querySelectorAll('button.add-btn')].filter((b) => b.offsetParent && !b.disabled && !b.closest('tr'));
    }
    function keepTabInView() {
        const row = document.querySelector('#capture-area .header-card .case-tabs'), tab = row && row.querySelector('.tab-btn.active-tab');
        if (tab && tab.offsetWidth && row.scrollWidth > row.clientWidth + 1) {
            const r = row.getBoundingClientRect(), t = tab.getBoundingClientRect(), k = row.clientWidth / (r.width || 1);   // (the case may be drawn scaled)
            if (t.left < r.left) row.scrollLeft -= (r.left - t.left) * k + 24; else if (t.right > r.right) row.scrollLeft += (t.right - r.right) * k + 24;
        }
        const sec = document.querySelector('#cp-sections .cp-sec.on'), box = $('sidebar-actions');
        if (sec && box && sec.offsetParent) { const b = box.getBoundingClientRect(), r = sec.getBoundingClientRect(); if (r.top < b.top) box.scrollTop -= b.top - r.top + 8; else if (r.bottom > b.bottom) box.scrollTop += r.bottom - b.bottom + 8; }
    }
    /* Once the case is scrolled, the band is one line and the actions row steps aside, so the section being worked on has
       the room (body.cp-compact; back to full at the top of the case). The two limits are apart, and a change is held for a
       moment, so the page never flickers between the two when the case is only a little taller than the window. */
    let compactHold = 0;
    function onCaseScroll() {
        const cap = $('capture-area'), b = document.body; if (!cap) return;
        const on = b.classList.contains('cp-compact'), now = Date.now();
        if (view !== 'case') { if (on) b.classList.remove('cp-compact'); return; }
        if (now < compactHold) return;
        const want = on ? cap.scrollTop > 12 : cap.scrollTop > 150 && cap.scrollHeight - cap.clientHeight > 300;
        if (want !== on) { b.classList.toggle('cp-compact', want); compactHold = now + 250; setTimeout(onCaseScroll, 270); }
    }
    let caseTimer = 0;
    const queueCase = () => { if (!caseTimer) caseTimer = setTimeout(() => { caseTimer = 0; refreshCase(); }, 120); };
    function paintOpenBar() {
        const bar = $('cp-openbar'); if (!bar) return;
        const on = view !== 'case' && !!sess() && caseOnScreen();
        if (on) { const n = text('client-name-field'), tx = `In the editor: ${n || 'a case without a client name yet'}. What you typed is kept there.`; if ($('cp-openbar-tx').textContent !== tx) $('cp-openbar-tx').textContent = tx; }
        if (bar.hidden !== !on) bar.hidden = !on;
    }
    function refreshCase() {
        const band = $('cp-band'); if (!band) return;
        paintOpenBar();
        // the band: the client and the date of loss, then the facts on the case header
        const name = text('client-name-field'), dol = text('date-of-loss-field');
        const title = name ? name + (dol ? ' - DOL ' + dol : '') : 'New case';
        const tEl = $('cp-band-title'); if (tEl.textContent !== title) tEl.textContent = title;
        const dob = text('head-dob-field') || text('client-dob-field'), age = ageOf(usToIso(dob), firmToday());
        const typeSel = $('main-case-type'), other = text('main-case-other');
        const type = typeSel ? (typeSel.value === 'Others' && other ? other : typeSel.value) : '';
        const idTx = text('case-id-field');
        const facts = name ? [dob ? 'DOB ' + dob + (age != null ? ` (${age})` : '') : '', text('client-phone-field'), type, text('attorney-field'), text('case-manager-field') ? 'CM ' + text('case-manager-field') : '', /\d/.test(idTx) ? idTx : ''].filter(Boolean)
            : ['No client name yet: type it in the case, start a New Intake, or open a case from Cases.'];
        setHTML($('cp-band-facts'), facts.map((f) => `<span>${esc(f)}</span>`).join(''));
        const sel = $('phase-selector'), opt = sel && sel.options[sel.selectedIndex], st = opt ? opt.textContent.replace(/\u00a0/g, ' ').trim() : '';
        if ($('cp-status-tx').textContent !== st) $('cp-status-tx').textContent = st;
        $('cp-status-btn').disabled = !sel || sel.disabled;

        // the sections: the case's tabs, top to bottom (the hidden ones stay hidden, the marks they carry show)
        const tabs = [...document.querySelectorAll('#capture-area .case-tabs .tab-btn')];
        const secChanged = setHTML($('cp-sections'), tabs.map((t) => {
            const id = t.id.replace(/^tab-/, ''), cs = getComputedStyle(t);
            if (!id || t.hidden || cs.display === 'none' || cs.visibility === 'hidden') return '';
            const on = t.classList.contains('active-tab');
            return `<button type="button" class="cp-row cp-sec${on ? ' on' : ''}" data-tab="${esc(id)}"${on ? ' aria-current="true"' : ''}${t.title ? ` title="${esc(t.title)}"` : ''}><span>${esc(t.textContent.replace(/\s+/g, ' ').trim())}</span></button>`;
        }).join(''));
        if (secChanged) keepTabInView();

        // the current section's own actions
        const acts = tabActions();
        setHTML($('cp-tab-actions'), acts.map((b, i) => `<button type="button" class="cp-obtn" data-i="${i}"${b.title ? ` title="${esc(b.title)}"` : ''}>${esc(b.textContent.replace(/\s+/g, ' ').trim())}</button>`).join(''));
        // a section with no actions of its own: no row for them, and Documents sits in the band beside the status
        // (a phone's band has no room: there the row stays)
        const docs = document.querySelector('.cp-docs'), rowEl = $('cp-actionrow'), inBand = !acts.length && !window.matchMedia('(max-width: 760px)').matches;
        if (docs && rowEl) {
            const home = inBand ? band : rowEl;
            if (docs.parentNode !== home) { if (popOpen && popOpen.pop === $('cp-docs-menu')) closePop(); if (inBand) band.insertBefore(docs, band.querySelector('.cp-status')); else rowEl.appendChild(docs); }
            if (rowEl.classList.contains('cp-none') !== inBand) rowEl.classList.toggle('cp-none', inBand);
        }
    }

    /* =========================================================
       The Dashboard
       ========================================================= */
    const cal = (() => { const t = dateOf(firmToday()); return { y: t.getUTCFullYear(), m: t.getUTCMonth(), cache: {}, today: null }; })();
    const gridOf = (y, m) => { const first = new Date(Date.UTC(y, m, 1)); return addDays(isoOf(first), -first.getUTCDay()); };
    const gridStart = () => gridOf(cal.y, cal.m);
    const today = () => cal.today || firmToday();
    // the page of the calendar that holds today: the TODAY'S EVENTS tile counts from it, whichever month is on screen
    const todayGrid = () => { const t = dateOf(today()); return gridOf(t.getUTCFullYear(), t.getUTCMonth()); };
    function loadMonth(force) {
        if (!sess() || view !== 'home') return;
        const shown = gridStart(), mine = todayGrid();
        loadGrid(shown, force); if (mine !== shown) loadGrid(mine, force);
    }
    async function loadGrid(from, force) {
        const to = addDays(from, 41), hit = cal.cache[from];
        if (!force && hit && Date.now() - hit.at < 120000) return;
        if (hit && hit.loading) return;
        cal.cache[from] = Object.assign({ events: [], deadlines: [] }, hit, { loading: true, at: Date.now() });
        let out = { ok: false, events: [], deadlines: [] };
        try {
            const res = await fetch(`/api/calendar?from=${from}&to=${to}`, { credentials: 'include' });
            const d = await res.json().catch(() => null);
            if (d && d.success) {
                out = { ok: true, events: Array.isArray(d.events) ? d.events : [], deadlines: Array.isArray(d.deadlines) ? d.deadlines : [] };
                if (/^\d{4}-\d{2}-\d{2}$/.test(d.today || '')) cal.today = d.today;
            }
        } catch (e) { /* offline: the calendar shows without marks */ }
        cal.cache[from] = Object.assign(out, { at: Date.now(), loading: false });
        if (view === 'home') renderHome();
    }
    // what the Dashboard marks and lists: the events people scheduled and the cases' deadlines (the attorneys'
    // standing weekly schedule fills every weekday, so it isn't marked)
    const monthItems = () => itemsOf(gridStart());
    function itemsOf(from) {
        const hit = cal.cache[from] || {};
        const ok = (e) => e && /^\d{4}-\d{2}-\d{2}$/.test(e.date || '');
        return (hit.events || []).filter((e) => ok(e) && (e.source === 'user' || e.mine)).concat((hit.deadlines || []).filter(ok))
            .sort((a, b) => (a.date + (a.start || '')).localeCompare(b.date + (b.start || '')));
    }
    function paintTiles() {
        const box = $('cp-tiles'); if (!box) return;
        const m = mine(), drafts = m.filter((c) => c.isDraft).length, t = today();
        const hit = cal.cache[todayGrid()], known = !!hit && hit.ok, todays = itemsOf(todayGrid()).filter((e) => e.date === t).length;
        const tile = (cp, arg, label, n, hint) => `<button type="button" class="cp-tile" data-cp="${cp}"${arg ? ` data-cp-arg="${arg}"` : ''} title="${esc(hint)}"><span class="cp-tile-l">${esc(label)}</span><span class="cp-tile-n">${esc(n)}</span></button>`;
        setHTML(box, tile('cases', 'saved', 'Saved cases', m.length - drafts, 'The cases you saved (with a Case ID): open the list')
            + tile('cases', 'drafts', 'Drafts', drafts, 'Your cases archived as drafts: open the list')
            + tile('inbox', '', 'Assigned tasks', pendingTasks().length, 'Tasks your trainer sent you that wait to be accepted into a case')
            + tile('calendar', t, 'Today\'s events', known ? todays : '–', 'Events you can see and case deadlines dated today on the calendar: open the calendar'));
    }
    function renderHome() {
        const page = $('cp-home'); if (!page || view !== 'home') return;
        if (!page.firstChild) page.innerHTML = '<div id="cp-tiles"></div><section id="cp-cal" aria-label="Calendar"></section><section id="cp-events" aria-label="Events"></section>';
        paintTiles();
        const start = gridStart(), t = today(), items = monthItems(), by = {};
        items.forEach((e) => { (by[e.date] = by[e.date] || []).push(e); });
        const hit = cal.cache[start];
        let cells = '';
        for (let i = 0; i < 42; i++) {
            const d = addDays(start, i), dd = dateOf(d), inMonth = dd.getUTCMonth() === cal.m, ev = by[d] || [];
            if (i >= 28 && i % 7 === 0 && !inMonth) break;   // no row of the next month's days (a month can end in four rows, or five)
            const dl = ev.filter((e) => e.source === 'case' || e.type === 'Deadline').length, n = ev.length;
            const label = `${niceDay(d)}${n ? `: ${n} item${n === 1 ? '' : 's'}` : ''}${d === t ? ' (today)' : ''}`;
            cells += inMonth
                ? `<button type="button" class="cp-day${d === t ? ' today' : ''}${n ? ' has' : ''}" data-cp="calendar" data-cp-arg="${d}" aria-label="${esc(label)}" title="${esc(n ? ev.slice(0, 4).map((e) => e.title).join(' · ') : 'Open the calendar on this day')}"><span class="cp-day-n">${dd.getUTCDate()}</span>${n ? `<span class="cp-marks">${n - dl ? '<i class="ev"></i>' : ''}${dl ? '<i class="dl"></i>' : ''}</span>` : ''}</button>`
                : '<span class="cp-day out" aria-hidden="true"></span>';
        }
        // (the calendar is redrawn when a month's events arrive: whatever had the keyboard in it keeps it)
        const calBox = $('cp-cal'), had = calBox.contains(document.activeElement) ? document.activeElement : null;
        const hadKey = had && (had.dataset.cpMonth ? `[data-cp-month="${had.dataset.cpMonth}"]` : had.dataset.cpArg ? `[data-cp-arg="${had.dataset.cpArg}"]` : '');
        const redrawn = setHTML(calBox, `<div class="cp-cal-head"><button type="button" data-cp-month="-1" aria-label="Previous month" title="Previous month">‹</button><h2 aria-live="polite">${MONTHS[cal.m]} ${cal.y}</h2><button type="button" data-cp-month="1" aria-label="Next month" title="Next month">›</button></div>
            <div class="cp-cal-dow" aria-hidden="true">${['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d) => `<span>${d}</span>`).join('')}</div>
            <div class="cp-cal-grid">${cells}</div>
            <div class="cp-cal-key"><span><i class="ev"></i> Event</span><span><i class="dl"></i> Case deadline</span></div>`);
        if (redrawn && hadKey) { const again = calBox.querySelector(hadKey) || calBox.querySelector('[data-cp-month="1"]'); if (again) again.focus(); }
        // EVENTS: from today on in this month's grid (a past or later month: all of it)
        const monthStart = isoOf(new Date(Date.UTC(cal.y, cal.m, 1)));
        const fromDay = t >= start && t <= addDays(start, 41) ? t : monthStart;
        const list = items.filter((e) => e.date >= fromDay).slice(0, 12);
        setHTML($('cp-events'), '<h2 class="cp-h">Events</h2>' + (!hit || (hit.loading && !hit.ok) ? '<p class="cp-empty">Loading the calendar…</p>'
            : !hit.ok ? '<p class="cp-empty">The calendar could not be loaded. Open the Calendar to see your events.</p>'
            : !list.length ? '<p class="cp-empty">No events or case deadlines from here to the end of this page of the calendar.</p>'
            : '<ul class="cp-evlist">' + list.map((e) => `<li><button type="button" data-cp="calendar" data-cp-arg="${esc(e.date)}"><span class="d">${esc(niceDay(e.date))}</span><span class="t">${esc(e.allDay || !e.start ? 'All day' : niceTime(e.start))}</span><span class="n">${esc(e.title || '(no title)')}</span><span class="k${e.source === 'case' || e.type === 'Deadline' ? ' dl' : ''}">${esc(e.type || (e.source === 'case' ? 'Deadline' : 'Event'))}</span></button></li>`).join('') + '</ul>'));
    }

    /* =========================================================
       The Cases page
       ========================================================= */
    const casesState = { tab: 'all', q: '' };
    function casesRows() {
        const admin = isAdmin(), m = mine();
        if (casesState.tab === 'everyone' && !admin) casesState.tab = 'all';
        let rows = casesState.tab === 'everyone' ? repo() : m;
        if (casesState.tab === 'saved') rows = rows.filter((c) => !c.isDraft);
        if (casesState.tab === 'drafts') rows = rows.filter((c) => c.isDraft);
        const q = casesState.q.trim().toLowerCase();
        if (q) { const words = q.split(/\s+/); rows = rows.filter((c) => { const t = [c.clientName, c.caseId, c.dateOfLoss, c.phase, c.solBar, casesState.tab === 'everyone' ? (c.submittedBy || '') + ' ' + (c.ownerUsername || '') : ''].join(' | ').toLowerCase(); return words.every((w) => t.includes(w)); }); }
        return rows;
    }
    const TAB_NAMES = { all: 'My cases', saved: 'Saved', drafts: 'Drafts', everyone: 'Everyone\'s cases' };
    function renderCases() {
        const page = $('cp-cases'); if (!page || view !== 'cases') return;
        const admin = isAdmin(), m = mine(), drafts = m.filter((c) => c.isDraft).length;
        if (casesState.tab === 'everyone' && !admin) casesState.tab = 'all';
        const tab = (id, label, n) => `<button type="button" role="tab" class="cp-sumtab${casesState.tab === id ? ' on' : ''}" aria-selected="${casesState.tab === id}" data-cp-tab="${id}"><span>${esc(label)}</span><b>${n}</b></button>`;
        if (!page.firstChild) page.innerHTML = '<h1 class="cp-title" id="cp-cases-title"></h1><div class="cp-sumtabs" id="cp-cases-tabs" role="tablist" aria-label="Which cases"></div>'
            + `<div class="cp-toolbar"><span class="cp-find">${IC.search}<input type="search" id="cp-cases-q" placeholder="Search" aria-label="Search this list" autocomplete="off" spellcheck="false"></span><button type="button" class="cp-icon-btn" data-cp="refresh-cases" aria-label="Refresh the list" title="Refresh the list">${IC.refresh}</button><span id="cp-cases-count" aria-live="polite"></span></div>`
            + '<div class="cp-tablewrap" id="cp-cases-table"></div>';
        $('cp-cases-title').textContent = 'Cases | ' + TAB_NAMES[casesState.tab];
        setHTML($('cp-cases-tabs'), tab('all', 'All', m.length) + tab('saved', 'Saved', m.length - drafts) + tab('drafts', 'Drafts', drafts) + (admin ? tab('everyone', 'Everyone', repo().length) : ''));
        const q = $('cp-cases-q'); if (q && q.value !== casesState.q && document.activeElement !== q) q.value = casesState.q;
        renderCasesTable();
    }
    function renderCasesTable() {
        const box = $('cp-cases-table'); if (!box) return;
        const rows = casesRows(), everyone = casesState.tab === 'everyone', t = today(), soon = addDays(t, 30);
        $('cp-cases-count').textContent = `${rows.length} case${rows.length === 1 ? '' : 's'}`;
        if (!rows.length) { setHTML(box, `<p class="cp-empty">${casesState.q.trim() ? 'No case here matches your search.' : casesState.tab === 'drafts' ? 'No drafts. Archive a case to keep it as a draft.' : 'No cases yet. Start one with New Intake, or type a case in the editor and press Save Case.'}</p>`); return; }
        setHTML(box, `<table class="cp-table"><thead><tr><th scope="col" class="num">#</th><th scope="col">Case</th><th scope="col" class="c-id">Case ID</th><th scope="col">Status</th><th scope="col">DOL</th><th scope="col">SOL</th>${everyone ? '<th scope="col" class="c-upd">Saved by</th>' : ''}<th scope="col" class="c-upd">Last updated</th></tr></thead><tbody>`
            + rows.map((c, i) => {
                const solIso = usToIso(c.solBar), due = !!solIso && solIso <= soon;
                return `<tr><td class="num">${i + 1}</td>
                    <td><button type="button" class="cp-link" data-cp="open-saved" data-cp-arg="${Number(c.id)}" title="Open this case">${esc(c.clientName || 'Unnamed Client')}${c.dateOfLoss ? ' - ' + esc(c.dateOfLoss) : ''}</button>${c.caseId ? '' : '<span class="cp-chip cp-chip-ph">Draft</span>'}</td>
                    <td class="c-id">${c.caseId ? esc(c.caseId) : '<span class="cp-chip">Draft</span>'}</td>
                    <td>${esc(c.phase || '')}</td>
                    <td>${esc(c.dateOfLoss || '—')}</td>
                    <td${due ? ` class="cp-due" title="${solIso < t ? 'Past' : 'Within 30 days'}"` : ''}>${esc(c.solBar || '—')}</td>
                    ${everyone ? `<td class="c-upd">${esc(c.submittedBy || c.ownerUsername || '')}</td>` : ''}
                    <td class="c-upd">${esc(niceStamp(c.updatedAt) || '—')}</td></tr>`;
            }).join('') + '</tbody></table>');
    }

    /* =========================================================
       Following the app
       ========================================================= */
    /* ---------- the menu as a drawer (a phone): it is a dialog while it is open ----------
       phone-layout.js opens and closes it (body.sb-drawer-open). Here: the keyboard goes into it when it opens and stays in it
       (Tab goes round), and goes back to ☰ when it closes, unless a window it opened has taken it. */
    let drawerWas = false;
    const drawerOpen = () => document.body.classList.contains('sb-drawer-open') && window.matchMedia('(max-width: 760px)').matches;
    // The sidebar's stops for the keyboard, in the order they are on screen. The menu's groups are laid out with CSS `order`
    // (the app's own groups stay where they are in the page), so the page's order is not the screen's: the stops inside
    // the menu are sorted by their group's `order`, and the timer, kept at the menu's foot, comes after them.
    const drawerStops = () => {
        const sb = $('sidebar'), acts = $('sidebar-actions'); if (!sb) return [];
        const all = [...sb.querySelectorAll('button, a[href], select, input, [tabindex]:not([tabindex="-1"])')].filter((e) => !e.disabled && e.offsetParent && getComputedStyle(e).visibility !== 'hidden');
        if (!acts) return all;
        const orders = new Map();
        const rank = (e) => {
            if (e.closest('#tt-widget')) return 1e6;
            let top = e; while (top.parentElement && top.parentElement !== acts) top = top.parentElement;
            if (!orders.has(top)) orders.set(top, parseInt(getComputedStyle(top).order, 10) || 0);
            return orders.get(top);
        };
        const inside = all.filter((e) => acts.contains(e)).map((e, i) => ({ e, i, r: rank(e) })).sort((a, b) => a.r - b.r || a.i - b.i).map((x) => x.e);
        const at = all.findIndex((e) => acts.contains(e));
        if (at < 0) return all;
        return all.slice(0, at).concat(inside, all.filter((e, i) => i > at && !acts.contains(e)));
    };
    function drawerChanged() {
        const open = drawerOpen(), sb = $('sidebar'); if (!sb || open === drawerWas) return;
        drawerWas = open;
        if (open) {
            sb.setAttribute('role', 'dialog'); sb.setAttribute('aria-modal', 'true'); sb.setAttribute('aria-label', 'Menu');
            const first = drawerStops()[0]; if (first) first.focus();
        } else {
            sb.removeAttribute('role'); sb.removeAttribute('aria-modal'); sb.removeAttribute('aria-label');
            const a = document.activeElement;
            if (!a || a === document.body || sb.contains(a)) { const b = $('cp-burger'); if (b && b.offsetParent) b.focus(); }
        }
    }
    function drawerKeys(e) {
        if (e.key !== 'Tab' || e.altKey || e.ctrlKey || e.metaKey) return;
        const sb = $('sidebar'), a = document.activeElement, inside = !!(sb && sb.contains(a));
        if (!inside && !drawerOpen()) return;
        const stops = drawerStops(); if (!stops.length) return;
        const first = stops[0], last = stops[stops.length - 1];
        if (drawerOpen()) {
            if (e.shiftKey && (a === first || !inside)) { e.preventDefault(); last.focus(); return; }
            if (!e.shiftKey && (a === last || !inside)) { e.preventDefault(); first.focus(); return; }
        }
        // inside the sidebar, Tab follows what is on screen (the first and last stops are the page's own, so leaving is left alone)
        const i = stops.indexOf(a), next = i < 0 ? null : stops[i + (e.shiftKey ? -1 : 1)];
        if (next) { e.preventDefault(); next.focus(); }
    }

    function wrap(name, before, after) {
        const orig = window[name]; if (typeof orig !== 'function') return;
        window[name] = function () { if (before) before.apply(this, arguments); const r = orig.apply(this, arguments); if (after) after.apply(this, arguments); return r; };
    }
    // which page a person lands on, once each time someone signs in on this page
    let decidedFor = null;
    const DEEP = /[?&](mock|library|calendar|drill|calls|line|flow|intake|watch|admin)(=|&|$)/;
    function caseOnScreen() {
        try { if (typeof hasCaseContent === 'function' && hasCaseContent()) return true; } catch (e) { /* not ready */ }
        try { if (typeof currentCaseId !== 'undefined' && currentCaseId !== null) return true; } catch (e) { /* not ready */ }
        if (text('client-name-field')) return true;
        return !!(window.mockSnapshot && window.mockSnapshot().mockId);
    }
    function decideLanding() {
        const s = realSess();
        if (!s) { decidedFor = null; resumed = false; if (view !== 'case') setView('case', { quiet: true }); return; }
        if (decidedFor === s.username) return;
        decidedFor = s.username;
        let want = 'case', stored = null;
        try { stored = sessionStorage.getItem(VIEW_KEY); } catch (e) { /* private mode */ }
        // a link into the workspace, or work that was brought back at sign-in: the case. (On a reload the choice is made before
        // the app brings the work back, so the page you were on returns, and #cp-openbar says a case is in the editor.)
        if (DEEP.test(location.search) || busyInEditor() || caseOnScreen()) want = 'case';
        else if (!resumed) want = 'home';                                                     // just signed in: the Dashboard
        else if (stored === 'home' || stored === 'cases') want = stored;                      // a reload: back where you were
        resumed = false;
        if (want !== view) setView(want);
    }

    function start() {
        if (!build()) return;
        // anything that shows or opens a case shows the editor first
        ['showTab', 'loadCase', 'openMockCase', 'newCase', 'focusCaseSearch'].forEach((n) => wrap(n, () => { if (view !== 'case') setView('case'); }, queueCase));
        wrap('closeCase', null, queueCase);
        wrap('restoreCurrentEditorState', null, () => { queueCase(); setTimeout(paintOpenBar, 0); });
        wrap('applySessionUI', null, () => { paintNav(); decideLanding(); queueCase(); });
        wrap('renderCaseLibrarySidebar', null, () => { paintNav(); if (view === 'home') paintTiles(); if (view === 'cases') renderCases(); });
        ['showTaskAssignment', 'acceptTask', 'dismissTask'].forEach((n) => wrap(n, null, () => { paintBadge(); if (popOpen && popOpen.pop === $('cp-bell-pop')) paintBell(); }));

        // the band, the sections and the actions follow the case as it changes (typing, a tab, a case opened or closed)
        const cap = $('capture-area');
        new MutationObserver(queueCase).observe(cap, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'style', 'hidden', 'disabled'] });
        cap.addEventListener('input', queueCase); cap.addEventListener('change', queueCase);
        cap.addEventListener('scroll', onCaseScroll, { passive: true });
        // the Call Simulator and Intake mode work in the editor: it comes back when they start
        new MutationObserver(() => { if (view !== 'case' && busyInEditor()) setView('case'); paintNav(); drawerChanged(); }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
        document.addEventListener('keydown', drawerKeys, true);
        // the timer is kept at the foot of the sidebar, over the account keys: the menu leaves it the room it takes
        const sb = $('sidebar'), tt = $('tt-widget'), foot = $('session-footer');
        const room = () => { if (!sb) return; const t = $('tt-widget'); sb.style.setProperty('--cp-foot-h', (foot ? foot.offsetHeight : 0) + 'px'); sb.style.setProperty('--cp-timer-h', (t && t.offsetParent ? t.offsetHeight + 8 : 0) + 'px'); };
        if (typeof ResizeObserver === 'function') { const ro = new ResizeObserver(room); [tt, foot, sb].forEach((e) => { if (e) ro.observe(e); }); }
        if ($('sb-work')) new MutationObserver(room).observe($('sb-work'), { childList: true, attributes: true, attributeFilter: ['style', 'class'] });
        room();
        // role buttons are shown and hidden by other modules after sign-in: follow them
        ['nm-open-btn', 'fdd-open-btn', 'sb-trainer', 'sb-work', 'sb-cases', 'portal-home-btn'].forEach((id) => { const e = $(id); if (e) new MutationObserver(paintNav).observe(e, { attributes: true, attributeFilter: ['style', 'hidden', 'href'] }); });
        const work = $('sb-work'); if (work) new MutationObserver(paintNav).observe(work, { childList: true });
        window.addEventListener('resize', paintNav);

        paintNav(); refreshCase();
        if (sess()) decideLanding();
    }

    window.cpShell = { go: setView, view: () => view, refresh: () => { paintNav(); refreshCase(); if (view === 'home') { renderHome(); } if (view === 'cases') renderCases(); } };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
