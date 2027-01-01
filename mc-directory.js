/* The Virtual Circle VA Bootcamp — the admin dashboard (core.html, admins only): one place for every admin tool, in four groups:
   Members · Messages & Support · Payments & Growth · System (Payments & Growth shows for the Master Account only).
   One job, one entry. A tool that is a tab of another one (sub: true: Ledger, Funnels…) has no line of its own; "Find a tool" finds it.
   - #ov-directory: the dashboard, a card a group and a line a tool, with its live count and a ⓘ pop-out with the steps.
   - #admin-nav: the menu on the left, drawn from the same list, so the two never differ.
   - Every panel gets a bar at its top: its name, ⓘ How to use, and 🧭 Dashboard.
   To add a tool: add a row to FEATURES. Nothing else needs changing. */
(function () {
    // The jobs of the admin dashboard. master: only the Master Account sees the group (the server refuses everyone else anyway).
    const GROUPS = [
        { id: 'members', title: 'Members', note: 'who they are, what they can open, how they are doing', icon: 'users', color: '#2545d3' },
        { id: 'messages', title: 'Messages & Support', note: 'answer trainees and tell everyone something', icon: 'message', color: '#0d9488' },
        { id: 'growth', title: 'Payments & Growth', note: 'money in, and finding new trainees', icon: 'trend', color: '#b98a00', master: true },
        { id: 'system', title: 'System', note: 'the site lock, the logs and the AI budget', icon: 'sliders', color: '#5b3fc4' }
    ];
    const isMaster = () => typeof PortalNav !== 'undefined' && !!PortalNav.isMasterView && PortalNav.isMasterView();
    const groups = () => GROUPS.filter(g => !g.master || isMaster());
    // go: a Master Control panel (mc), a workspace view (view), a function name (fn) or a page (href)
    // Each feature's emoji is drawn as the platform's line icon (PortalNav.icon); the emoji itself only where portal-nav.js isn't loaded.
    const ICON_OF = {"📝": "file", "🎬": "video", "🎓": "grad", "📚": "book", "🛰": "satellite", "🟢": "dot", "🗂": "briefcase", "📢": "megaphone", "🤖": "bot", "🔐": "lock", "🧭": "compass", "🔒": "lock", "📋": "clipboard", "🕘": "clock", "📈": "trend", "📊": "chart", "🤝": "user-plus", "🔑": "key", "👥": "users", "🔎": "search", "📨": "mail", "📇": "user", "🏷": "sheet", "💳": "cards", "🎁": "sparkle", "🛡": "shield", "💬": "message", "⭐": "check-circle", "👀": "eye", "🗨": "message"};
    const ico = (e) => (typeof PortalNav !== 'undefined' && PortalNav.icon && ICON_OF[e]) ? PortalNav.icon(ICON_OF[e]) : e + ' ';
    const FEATURES = [
        // ---- Members
        { g: 'members', id: 'registrations', icon: '📝', name: 'Log-in Approvals', go: { mc: 'registrations' }, stat: () => count('admin-stat-pending', 'waiting', true),
          what: 'Usually empty: new trainees are let in by themselves.',
          steps: ['Open Log-in Approvals: admins are listed first, then trainees (oldest first). It is usually empty.', 'Check the name and email.', 'Press Approve (the login turns on) or Decline.', 'Need an account for someone? Use + Create account at the top right: it works at once.', 'To stop an account that is already in, use Suspend or Revoke in Members & Access.'] },
        { g: 'members', id: 'program-access', icon: '🔑', name: 'Members & Access', go: { fn: 'openAccessRequests' }, stat: () => [count('access-req-badge-side', 'waiting', true), count('admin-stat-total-users', 'members')].filter(Boolean).join(' · '),
          what: 'Every account, and which Suites each one can open.',
          steps: ['Search for a member by name or username.', 'One Suite: ⏸ Suspend pauses it (nothing removed), ▶ Restore gives back what they had, Revoke closes it (only the Master Account can undo that).',
                  'The whole account: scroll to Accounts. Edit changes name, email or password; Suspend blocks sign-in for now; Revoke removes the person from every program (records are filed first).', 'Paid by GCash or bank outside the site? Record the payment in Finance and the Suite opens.', 'A request from before pay per view still shows under 🙋 Access Requests: press Approve or Deny.'] },
        { g: 'members', id: 'users', sub: true, icon: '👥', name: 'Accounts', go: { mc: 'users' }, stat: () => count('admin-stat-total-users', 'accounts'),
          what: 'Edit, suspend, restore or revoke a whole account.',
          steps: ['Trainees are listed by name, admins in a section of their own (click a section to open it).', 'Edit changes name, email, username or password.', 'Suspend blocks sign-in for now; Restore undoes it.', 'Revoke removes the trainee from every program (records are filed to the records folder first).'] },
        { g: 'members', id: 'live', icon: '🛰', name: 'Member Monitoring', go: { href: '/live.html' }, stat: () => count('admin-stat-online', 'online'),
          what: 'Who is online, the page and step they are on, and everything each trainee did.',
          steps: ['Open Member Monitoring. Online now is at the top and refreshes by itself.', 'Press See their page to open the same page and step they are on.', 'Press any trainee for their full history, and the steps chart to see where people stop.'] },
        { g: 'members', id: 'admin-grades', icon: '📊', name: 'Grades & Progress', go: { view: 'admin-grades' }, stat: () => '',
          what: 'Scores in every program, and each trainee’s progress.',
          steps: ['Open Grades & Progress: the 📊 Grades Report tab shows each trainee (by name) with their average in each program; hover a score for its parts.', 'Search by name; Download CSV for the whole report.', 'The 📈 Progress & Feedback tab opens every trainee’s day-by-day progress and the admins’ and trainees’ feedback, program by program.'] },
        { g: 'members', id: 'facilitated', icon: '🎓', name: 'Facilitated Sessions', go: { href: '/facilitated.html' }, stat: () => '',
          what: 'Weekend sessions trainees ask for: accept, decline, send the link.',
          steps: ['Open Facilitated Sessions. New requests are at the top; you also get an email for each one.', 'Paste your meeting link and press Accept. The trainee gets an email to pay the fee.', 'When the payment comes in, verify it in Finance: the session is confirmed and the trainee gets the link.'] },
        // ---- Messages & Support
        { g: 'messages', id: 'chat', icon: '💬', name: 'Chat Inbox', go: { href: '/chat-inbox.html' }, stat: () => count('admin-stat-chats', 'waiting', true),
          what: 'Help Chat: trainees and visitors who asked for a person.',
          steps: ['Open Chat Inbox. The people waiting for you are at the top.', 'Pick a conversation and take it over to reply yourself. Enter sends.', 'Hand it back when you are done.'] },
        { g: 'messages', id: 'room', icon: '🗨', name: 'Community Chat', go: { href: '/community-chat.html' }, stat: () => '',
          what: 'The trainees’ chat room: read, post, and check what waits for you.',
          steps: ['Open Community Chat.', 'Messages with links, or that people reported, are listed at the top: press Allow or Delete.', 'Press ⋯ on any message to reply, pin it, delete it, or mute the person.'] },
        { g: 'messages', id: 'announce', icon: '📢', name: 'Broadcast & Ping', go: { mc: 'announce' }, stat: () => { const a = text('ov-alert-state', ''); return a === 'None Active' ? '' : a; },
          what: 'Announcements, full-screen alerts and pings.',
          steps: ['Announcement: type it and press 📢 Broadcast (it scrolls in the top bar).', 'Alert: covers every screen until stopped or expired. Set text, color, duration, then ⚠ Set Alert.', 'Ping: pick users (or All) and send a toast with a loud tone.'] },
        { g: 'messages', id: 'feedback', icon: '⭐', name: 'Platform Feedback', go: { href: '/feedback-admin.html' }, stat: () => '',
          what: 'Ratings from trainees: choose what shows on the home page.',
          steps: ['Open Platform Feedback.', 'Read each rating.', 'Approve the ones to show on the home page.'] },
        // ---- Payments & Growth (Master Account). Finance and Growth Tools are one panel and one page with tabs; their tabs are the sub rows
        { g: 'growth', id: 'finance', icon: '💳', name: 'Finance', go: { run: () => window.openFinance('overview') }, stat: () => count('fin-pending-badge', 'to check', true),
          what: 'Payments to check, the ledger, prices, payment methods, promos and the email monitor.',
          steps: ['Choose a tab at the top: Overview, Ledger, Suite prices, Payment methods, Monitor, Promo or Funnel.', 'Payments waiting for you are counted on Overview.', 'The Monitor shows every automated email, sent or not, and why.'] },
        { g: 'growth', id: 'visitors', icon: '👀', name: 'Visitors & Leads', go: { href: '/visitors.html' }, stat: () => '',
          what: 'Where visitors stop, what stops them from signing up, and who left their email.',
          steps: ['Open Visitors & Leads.', 'Choose the period. Where visitors stop shows each step from the first page to the first free lesson, and what is stopping them.', 'Under Visits, one by one, press a visit to see everything they did in order.', 'Under Leads, email someone, then mark them as contacted.'] },
        { g: 'growth', id: 'growth', icon: '📈', name: 'Growth Tools', go: { href: '/growth.html' }, stat: () => '',
          what: 'Funnels, SEO, the Auto Marketer and follow-up emails.',
          steps: ['Open Growth Tools.', 'Choose a tab at the top: Funnels, SEO & AI Search, Auto Marketer, Follow-up Emails or Leads.', 'Articles publish by themselves, and posts go to the networks you connect. Choose Queue for my approval on the Blog tab to read them first.'] },
        { g: 'growth', id: 'referrals', icon: '🤝', name: 'Referrals', go: { href: '/referrals.html' }, stat: () => '',
          what: 'People referred with a CV before, kept here. The form is closed now: trainees share their own link instead (Finance, Promo).',
          steps: ['Open Referrals.', 'Read each referral and download the CV.', 'Follow up outside the portal, then mark it as handled.'] },
        { g: 'growth', id: 'funnels', sub: true, icon: '🗂', name: 'Funnels', go: { href: '/growth.html#funnels' }, stat: () => '',
          what: 'Landing pages that collect sign-ups.',
          steps: ['Open Funnels.', 'Build a page from blocks, then Publish it.', 'Share its link; the people who sign up show under Leads.'] },
        { g: 'growth', id: 'seo', sub: true, icon: '🔎', name: 'SEO & AI Search', go: { href: '/growth.html#seo' }, stat: () => '',
          what: 'How search engines find the site.',
          steps: ['Open SEO & AI Search.', 'Fill in the site name, address and description.', 'Press Save, then submit the sitemap.'] },
        { g: 'growth', id: 'auto', sub: true, icon: '🤖', name: 'Auto Marketer', go: { href: '/growth.html#auto' }, stat: () => '',
          what: 'Posts, blog articles and campaigns written for you to approve.',
          steps: ['Open Auto Marketer.', 'Switch each job on or off, or press Run now.', 'Read what is waiting, then approve it.'] },
        { g: 'growth', id: 'followup', sub: true, icon: '📨', name: 'Follow-up Emails', go: { href: '/growth.html#followup' }, stat: () => '',
          what: 'Emails to people who signed up but have not started, and Send me a test.',
          steps: ['Open Follow-up Emails.', 'Type your email address and press Send me a test: it says at once whether email works.', 'Below it, see each person, what they were sent and when the next one is due.'] },
        { g: 'growth', id: 'leads', sub: true, icon: '📇', name: 'Leads', go: { href: '/growth.html#leads' }, stat: () => '',
          what: 'People who left their email on a funnel.',
          steps: ['Open Leads.', 'Search, or filter by status and funnel.', 'Export CSV saves the list.'] },
        { g: 'growth', id: 'fin-overview', sub: true, icon: '📊', name: 'Overview', go: { run: () => window.openFinance('overview') }, stat: () => '',
          what: 'Money received, and payments waiting for you to check.',
          steps: ['Open Overview.', 'Read the totals.', 'A payment waiting to be checked is listed here: Verify it or Reject it.'] },
        { g: 'growth', id: 'fin-ledger', sub: true, icon: '📋', name: 'Ledger', go: { run: () => window.openFinance('ledger') }, stat: () => '',
          what: 'Every payment, with refunds and a CSV.',
          steps: ['Open Ledger.', 'Filter by status, or search.', 'Record a payment made outside the site, refund one, or download the CSV.'] },
        { g: 'growth', id: 'fin-prices', sub: true, icon: '🏷', name: 'Suite Prices', go: { run: () => window.openFinance('prices') }, stat: () => '',
          what: 'The price of each Suite and the Full Suite.',
          steps: ['Open Suite Prices.', 'Change a price and save it.', 'The site shows the new price at once.'] },
        { g: 'growth', id: 'fin-settings', sub: true, icon: '💳', name: 'Payment Methods', go: { run: () => window.openFinance('settings') }, stat: () => '',
          what: 'GCash, GoTyme, bank, Wise and PayPal details.',
          steps: ['Open Payment Methods.', 'Fill in the ways to pay you accept, with a QR if there is one.', 'Press Save payment details.'] },
        { g: 'growth', id: 'fin-promo', sub: true, icon: '🎁', name: 'Promo', go: { run: () => window.openFinance('promo') }, stat: () => '',
          what: 'Sales, discounts and promo codes.',
          steps: ['Open Promo.', 'Set the discount and its dates, or a code.', 'Save it, then check the price on the main page.'] },
        { g: 'growth', id: 'fin-funnel', sub: true, icon: '📈', name: 'Sales Funnel', go: { run: () => window.openFinance('funnel') }, stat: () => '',
          what: 'How many visitors sign up, open checkout and pay.',
          steps: ['Open Sales Funnel.', 'Choose the number of days.', 'Look for the step where most people stop.'] },
        { g: 'growth', id: 'fin-monitor', sub: true, icon: '🛡', name: 'Payment & Email Monitor', go: { run: () => window.openFinance('monitor') }, stat: () => '',
          what: 'Checkout attempts, and every automated email: sent or not, and why.',
          steps: ['Open Payment & Email Monitor.', 'Under Automated emails, choose Not sent only.', 'The Status column says what to fix. Old rows stay as history.'] },
        // ---- System
        { g: 'system', id: 'access', icon: '🔒', name: 'Site Lock & Pause', go: { mc: 'access' }, stat: () => [text('ov-lock-state', ''), text('ov-pause-state', '')].filter(Boolean).join(' · '),
          what: 'Pause activity, lock the site, check the admin password.',
          steps: ['Open Site Lock & Pause, then 🔒 Open Access Control.', 'Pause stops activity for everyone; Resume brings it back.', 'Lock closes the site (Master Account only); Unlock opens it.',
                  '🔐 Admin password check (same panel): type the admin password once and press Check every platform. Any platform marked INCORRECT or NOT SET needs its MASTER_ADMIN_PASSWORD set to the same value.'] },
        { g: 'system', id: 'activity-logs', icon: '🗂', name: 'Activity & Server Logs', go: { mc: 'activity-logs' }, stat: () => '',
          what: 'What happened and when: uploads, gradings, submissions, sign-ins.',
          steps: ['Shows the latest 100, admins and trainees apart.', 'Search by name, username or activity title to look through all of them.', 'Server Logs, at the top, lists every sign-in and sign-out.'] },
        { g: 'system', id: 'ai-usage', icon: '🤖', name: 'AI Usage', go: { href: '/api/ai-usage' }, stat: () => '',
          what: 'Today’s use of the shared AI budget, flow by flow.',
          steps: ['Open AI Usage.', 'Read today’s requests and tokens for each call flow, then the last 7 days.'] },
        // (hidden: panels with no row of their own; each names its panel bar and its ⓘ How to use)
        { g: 'members', id: 'progress', hidden: true, icon: '📈', name: 'Progress & Feedback', go: { href: '/progress.html' }, stat: () => '',
          what: 'Every trainee’s progress and feedback, in every program.',
          steps: ['Open Progress & Feedback (its own page).', 'Choose a program.', 'Open a trainee to see their scores and leave feedback.'] },
        { g: 'system', id: 'admin-activities', hidden: true, icon: '📋', name: 'Lesson Decks & Activities', go: { view: 'admin-activities' }, stat: () => '',
          what: 'Add, publish and archive lesson decks and activities.',
          steps: ['Open Lesson Decks & Activities.', 'Press Add New Activity, fill in the title, instructions and files.', 'Publish it to show it to trainees; Archive hides an old one without deleting it.'] },
        { g: 'system', id: 'admin-lectures', hidden: true, icon: '🎬', name: 'Manage Lectures', go: { view: 'admin-lectures' }, stat: () => '',
          what: 'Embed and manage recorded lectures.',
          steps: ['Open Manage Lectures.', 'Press Embed Recorded Lecture and paste the video link.', 'Give it a title; trainees see it under Recorded Lectures.'] },
        { g: 'system', id: 'overview', hidden: true, icon: '🧭', name: 'Dashboard', go: { mc: 'overview' }, stat: () => '',
          what: 'Live counts and every admin tool, in four groups.',
          steps: ['Read the live counts on the top line.', 'Find a tool in its group (or type in Find a tool).', 'Press its name to open it; ⓘ shows how to use it.'] }
    ];
    const byId = (id) => FEATURES.find(f => f.id === id);
    const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const val = (id) => { const el = document.getElementById(id); return el ? el.textContent.trim() : ''; };
    function count(id, word, hot) { const v = val(id); if (v === '' || v === '0') return ''; return hot ? `<span class="hot">${esc(v)} ${word}</span>` : esc(v) + ' ' + word; }
    function text(id, dflt) { return esc(val(id) || dflt); }

    function open(f) {
        const go = f.go || {};
        if (go.run) { go.run(); return; }
        if (go.mc && typeof mcGo === 'function') mcGo(go.mc);
        else if (go.view && typeof switchView === 'function') switchView(go.view);
        else if (go.fn && typeof window[go.fn] === 'function') window[go.fn]();
        else if (go.href) location.href = go.href;
    }

    /* ---------- the dashboard: one card a job, one line a tool ---------- */
    function paintDirectory() {
        const box = document.getElementById('ov-directory'); if (!box) return;
        const q = ((document.getElementById('ov-dir-find') || {}).value || '').trim().toLowerCase();
        const match = (f, g) => !q || (g.title + ' ' + f.name + ' ' + f.what + ' ' + f.steps.join(' ')).toLowerCase().includes(q);
        const body = groups().map(g => {
            const rows = FEATURES.filter(f => f.g === g.id && !f.hidden && (q || !f.sub) && match(f, g));
            if (!rows.length) return '';
            return `<section class="ov-card" id="ov-g-${g.id}" style="--ac:${g.color}"><header><span class="ov-ic">${typeof PortalNav !== 'undefined' ? PortalNav.icon(g.icon) : ''}</span><div><h3>${esc(g.title)}</h3><p>${esc(g.note)}</p></div></header>`
                + rows.map(f => `<div class="ov-row" data-g="${g.id}"><button type="button" class="ov-tool" data-open="${f.id}"><b>${ico(f.icon)}${esc(f.name)}</b><small>${esc(f.what)}</small></button><span class="ov-stat" data-stat="${f.id}">${f.stat() || ''}</span><button type="button" class="ov-info" data-guide="${f.id}" aria-expanded="false" aria-label="How to use ${esc(f.name)}">ⓘ</button></div>`).join('') + '</section>';
        }).join('');
        box.innerHTML = body || '<p style="color:#475569;font-size:14px">No tool matches that. Try another word, like grades, revoke or price.</p>';
    }
    // the menu on the left: the same groups and tools, in the same order (NAV_ID and BADGES: what app.js and portal.js look for)
    const NAV_ID = { 'admin-grades': 'nav-admin-grades' }, BADGES = { registrations: 'reg-pending-badge-side', 'program-access': 'access-req-badge-side', finance: 'fin-pending-badge', chat: 'chat-wait-badge-side' };
    function paintMenu() {
        const nav = document.getElementById('admin-nav'); if (!nav) return;
        const btn = (f) => `<button type="button" class="side-nav-btn ${f.go.view ? 'view-nav-btn' : 'mc-nav-btn'}" data-open="${f.id}" data-mc="${f.go.mc || f.id}"${NAV_ID[f.id] ? ` id="${NAV_ID[f.id]}"` : ''} title="${esc(f.what)}"><span>${ico(f.icon)}</span> ${esc(f.name)}${BADGES[f.id] ? ` <span id="${BADGES[f.id]}" class="admin-nav-badge"></span>` : ''}</button>`;
        nav.innerHTML = btn(byId('overview')) + groups().map(g => `<div class="admin-nav-group">${esc(g.title)}</div>` + FEATURES.filter(f => f.g === g.id && !f.hidden && !f.sub).map(btn).join('')).join('');
    }
    function refreshStats() { document.querySelectorAll('#ov-directory [data-stat]').forEach(td => { const f = byId(td.dataset.stat); const h = (f && f.stat()) || ''; if (td.innerHTML !== h) td.innerHTML = h; }); }

    /* ---------- the ⓘ pop-out ---------- */
    let pop = null, popFor = null;
    function closeGuide() { if (!pop) return; pop.classList.remove('open'); if (popFor) { popFor.setAttribute('aria-expanded', 'false'); popFor = null; } }
    function showGuide(f, anchor) {
        if (!pop) { pop = document.createElement('div'); pop.id = 'mc-guide-pop'; pop.setAttribute('role', 'dialog'); document.body.appendChild(pop); }
        if (popFor === anchor && pop.classList.contains('open')) { closeGuide(); return; }
        closeGuide();
        const g = GROUPS.find(x => x.id === f.g);
        pop.setAttribute('aria-label', 'How to use ' + f.name);
        pop.innerHTML = `<button type="button" class="x" data-guide-close aria-label="Close">×</button><h4>${ico(f.icon)}${esc(f.name)}</h4>
            <div class="where">${g && !f.hidden && !f.sub ? `Menu: ${esc(g.title)} → ${esc(f.name)}` : ''}</div><p>${esc(f.what)}</p>
            <ol>${f.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
            ${f.id === currentPane() ? '' : `<button type="button" class="ov-open" data-open="${f.id}">Open ${esc(f.name)} →</button>`}`;
        pop.classList.add('open');
        const r = anchor.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
        let left = Math.min(window.innerWidth - w - 12, Math.max(12, r.right - w));
        let top = r.bottom + 8; if (top + h > window.innerHeight - 12) top = Math.max(12, r.top - h - 8);
        pop.style.left = left + 'px'; pop.style.top = top + 'px';
        anchor.setAttribute('aria-expanded', 'true'); popFor = anchor;
        const first = pop.querySelector('.x'); if (first) first.focus();
    }

    /* ---------- a bar on top of every panel: its name, ⓘ How to use, 🧭 Dashboard ---------- */
    function currentPane() { const p = document.querySelector('.mc-pane.active'); return p ? p.id.replace('admin-dash-', '') : ''; }
    function addBars() {
        const targets = Array.from(document.querySelectorAll('.mc-pane')).map(p => [p, p.id.replace('admin-dash-', '')])
            .concat(['admin-grades', 'admin-activities', 'admin-lectures'].map(v => [document.getElementById('view-' + v), v]));
        targets.forEach(([el, id]) => {
            const f = byId(id); if (!el || !f || el.querySelector(':scope > .mc-pane-bar')) return;
            const bar = document.createElement('div'); bar.className = 'mc-pane-bar';
            bar.innerHTML = `<h3>${ico(f.icon)}${esc(f.name)}</h3><button type="button" class="mc-howto" data-guide="${f.id}" aria-expanded="false">ⓘ How to use</button>${id === 'overview' ? '' : '<button type="button" class="mc-home" data-open="overview"><svg class="tvc-ico" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2.2 4.8-4.8 2.2 2.2-4.8z"/></svg>Dashboard</button>'}`;
            el.insertBefore(bar, el.firstChild);
        });
    }

    document.addEventListener('click', (ev) => {
        const o = ev.target.closest('[data-open]'); if (o) { const f = byId(o.dataset.open); closeGuide(); if (f) open(f); return; }
        const g = ev.target.closest('[data-guide]'); if (g) { const f = byId(g.dataset.guide); if (f) showGuide(f, g); return; }
        if (ev.target.closest('[data-guide-close]')) { const a = popFor; closeGuide(); if (a) a.focus(); return; }
        if (pop && pop.classList.contains('open') && !ev.target.closest('#mc-guide-pop')) closeGuide();
    });
    document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && pop && pop.classList.contains('open')) { const a = popFor; closeGuide(); if (a) a.focus(); } });
    window.addEventListener('resize', closeGuide);
    document.addEventListener('scroll', closeGuide, true);

    function init() {
        paintDirectory(); addBars();
        const find = document.getElementById('ov-dir-find'); if (find) find.addEventListener('input', paintDirectory);
        // the live status column follows the KPI strip and the menu badges as app.js / portal.js update them
        const watch = ['admin-stat-pending', 'access-req-badge-side', 'fin-pending-badge', 'admin-stat-total-users', 'admin-stat-online', 'admin-stat-chats', 'ov-alert-state', 'ov-lock-state', 'ov-pause-state'];
        if (typeof MutationObserver === 'function') {
            const mo = new MutationObserver(refreshStats);
            watch.forEach(id => { const el = document.getElementById(id); if (el) mo.observe(el, { childList: true, characterData: true, subtree: true }); });
        }
    }
    paintMenu();   // at once: app.js fills the counts in it as soon as the page is ready
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
