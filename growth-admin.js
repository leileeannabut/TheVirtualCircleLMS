// 🚀 The Growth page (growth.html): Funnels, SEO & AI search, Auto Marketer, Leads. Master Account only; every call goes to
// /api/growth, /api/growth-funnels, /api/growth-content or /api/growth-leads, which check the Master Account themselves.
// Everything from the server is escaped (esc) before it goes into the page.
(function () {
    const $ = (id) => document.getElementById(id);
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const when = (t) => t ? String(t).replace('T', ' ').slice(0, 16) : '—';
    async function api(path, body) {
        const r = await fetch(path, body ? { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : { credentials: 'include', cache: 'no-store' });
        const d = await r.json().catch(() => ({}));
        if (!r.ok || !d.success) { const e = new Error(d.error || 'That did not work (' + r.status + ').'); e.status = r.status; throw e; }
        return d;
    }
    const say = (el, text, ok) => { if (!el) return; el.className = 'gr-msg ' + (ok ? 'ok' : 'err'); el.textContent = text; };
    let S = null;   // the overview: settings, jobs, log, windows, status

    // ---- who: the Master Account only (the server refuses anyone else; this keeps the page tidy)
    try {
        const raw = sessionStorage.getItem('TVC_SESSION_V1') || localStorage.getItem('TVC_SESSION_V1');
        const s = raw && raw !== 'null' ? JSON.parse(raw) : null;
        if (!s || s.username !== 'MASTERLEI') document.body.classList.add('gr-not-master');
    } catch (e) { document.body.classList.add('gr-not-master'); }

    // ---- tabs (and #funnels / #seo / #auto / #leads in the address)
    function showTab(t) {
        document.querySelectorAll('.gr-tab').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === t)));
        document.querySelectorAll('.gr-panel').forEach((p) => p.classList.toggle('on', p.id === 'p-' + t));
        try { history.replaceState(null, '', '#' + t); } catch (e) { /* fine */ }
        if (t === 'leads') loadLeads();
        if (t === 'firms' && window.loadFirms) window.loadFirms();
        if (t === 'auto') { loadPosts(); loadBlog(); }
    }
    document.querySelectorAll('.gr-tab').forEach((b) => b.addEventListener('click', () => showTab(b.dataset.tab)));
    document.querySelectorAll('.gr-sub button').forEach((b) => b.addEventListener('click', () => {
        document.querySelectorAll('.gr-sub button').forEach((x) => x.classList.toggle('on', x === b));
        document.querySelectorAll('.gr-sub-panel').forEach((p) => { p.hidden = p.dataset.subp !== b.dataset.sub; });
    }));

    // ================================================================ overview
    async function loadOverview() {
        try { S = await api('/api/growth'); } catch (e) { $('gr-chips').innerHTML = `<span class="gr-chip warn">${esc(e.message)}</span>`; return; }
        const st = S.status;
        $('gr-chips').innerHTML = [
            [st.email, st.email ? 'Email on' : 'Email off (not set up)'], [st.ai, st.ai ? 'AI writing on' : 'Templates (no AI key)'],
            [st.canonicalSet, st.canonicalSet ? 'Canonical URL set' : 'Canonical URL not set'], [!!st.lastTick, st.lastTick ? 'Jobs last checked ' + when(st.lastTick) + ' UTC' : 'Jobs not checked yet']
        ].map(([ok, t]) => `<span class="gr-chip ${ok ? 'ok' : 'warn'}">${esc(t)}</span>`).join('');
        fillSeo(); renderJobs(); renderLog(); renderWindows(); fillAuto();
        loadFollow(); loadPeople(); loadLearner();
        $('t-min').textContent = st.tick.minutes; $('t-url').textContent = st.tick.url;
        if ($('t-key').dataset.shown !== '1') $('t-key').textContent = st.tick.keySet ? 'Set (hidden: make a new one if you lost it)' : 'Not made yet';
    }
    $('t-make').addEventListener('click', async () => {
        if (S && S.status.tick.keySet && !confirm('Make a new key? The old one stops working, so update your cron with the new one.')) return;
        try {
            const d = await api('/api/growth', { action: 'TICK_KEY' });
            $('t-key').dataset.shown = '1'; $('t-key').innerHTML = `<code style="font-weight:800;user-select:all">${esc(d.key)}</code>`;
            say($('t-msg'), 'Copy it now: it is shown only this once.', true);
        } catch (e) { say($('t-msg'), e.message); }
    });

    // ================================================================ 🔎 SEO
    const SEO_TEXT = ['site_name', 'default_title', 'default_description', 'keywords', 'canonical_url', 'share_image', 'google_verification', 'bing_verification'];
    function fillSeo() {
        const s = S.settings;
        SEO_TEXT.forEach((k) => { $('s-' + k).value = s[k] || ''; });
        $('s-ai_crawlers').checked = !!s.ai_crawlers; $('s-indexnow').checked = !!s.indexnow;
        const L = S.links;
        $('s-links').innerHTML = [['robots.txt', L.robots], ['Sitemap', L.sitemap], ['llms.txt', L.llms], ['llms-full.txt', L.llmsFull], ['About / FAQ page', L.about], ['Suite pages', L.suites], ['Blog', L.blog], ['Blog feed (RSS)', L.feed]]
            .map(([k, u]) => `<b>${esc(k)}</b><a href="${esc(u)}" target="_blank" rel="noopener">${esc(u)}</a>`).join('')
            + `<b>Site address</b><span>${esc(S.status.base)}${S.status.canonicalSet ? '' : ' (not set: the address this page was opened on)'}</span>`
            + `<b>IndexNow key</b><span>${S.status.indexNowKey ? 'Made and kept by the platform (/indexnow-key.txt)' : 'Made on first use'}</span>`;
    }
    $('s-save').addEventListener('click', async () => {
        const settings = {};
        SEO_TEXT.forEach((k) => { settings[k] = $('s-' + k).value; });
        settings.ai_crawlers = $('s-ai_crawlers').checked; settings.indexnow = $('s-indexnow').checked;
        try { await api('/api/growth', { action: 'SAVE_SETTINGS', settings }); say($('s-msg'), 'Saved. robots.txt, the sitemap, llms.txt and every public page use it now.', true); loadOverview(); }
        catch (e) { say($('s-msg'), e.message); }
    });
    $('s-indexnow-now').addEventListener('click', async () => {
        try { const d = await api('/api/growth', { action: 'INDEXNOW' }); say($('s-ix-msg'), d.result.note, true); } catch (e) { say($('s-ix-msg'), e.message); }
    });

    // ================================================================ 🤖 Auto Marketer
    const JOB_INFO = {
        social: ['Daily social posts', 'A post for Facebook, Instagram, TikTok, LinkedIn and X each day, with hashtags and a tracked link.'],
        nurture: ['Email nurture', 'The email sequence for funnel leads (consent given), through the Gmail script or Postmark. Stops when they register, pay or unsubscribe.'],
        blog: ['Auto SEO blog', 'A new article about one of the Suites every few days, at /blog (in the sitemap and llms.txt, IndexNow pinged).'],
        promo: ['Referral & promo pushes', 'Starts and ends the promo windows, and feeds the active offer into posts, emails and funnel banners.'],
        followup: ['Sign-up follow-through', 'Friendly reminder emails for people who signed up and have not started yet. Stops when they start or unsubscribe. The numbers are in the card below.'],
        outreach: ['Law firm emails', 'Two short emails to each law firm you add, from the separate outreach Gmail. Stops on a reply. Set it up in the Law firms tab.'],
        visitor_digest: ['Daily visitor summary', 'One email to you each morning with yesterday\'s visitors, top pages and new leads. The full numbers are on the Visitors & Leads page.'],
        learner_mail: ['Learner emails', 'The welcome email to every new trainee, and automatic emails for trainees who have started: inactive reminders, a weekly summary, milestones and announcements. One switch a kind in the Learner emails card below.']
    };
    function renderJobs() {
        $('a-jobs').innerHTML = S.jobs.map((j) => `<div class="gr-job"><label class="gr-switch" title="Switch on or off"><input type="checkbox" data-job="${esc(j.job)}" ${j.enabled ? 'checked' : ''} aria-label="${esc(JOB_INFO[j.job][0])} on"><span></span></label>
            <div><b class="t">${esc(JOB_INFO[j.job][0])}</b><p>${esc(JOB_INFO[j.job][1])}</p><p>Last run: ${esc(when(j.lastRun))} ${j.lastStatus ? `<span class="gr-pill ${esc(j.lastStatus)}">${esc(j.lastStatus)}</span>` : ''} ${esc(j.lastNote || '')}</p></div>
            <button class="gr-btn" type="button" data-run="${esc(j.job)}">Run now</button></div>`).join('');
        $('a-jobs').querySelectorAll('input[data-job]').forEach((c) => c.addEventListener('change', async () => {
            try { await api('/api/growth', { action: 'JOB', job: c.dataset.job, enabled: c.checked }); loadOverview(); } catch (e) { alert(e.message); c.checked = !c.checked; }
        }));
        $('a-jobs').querySelectorAll('button[data-run]').forEach((b) => b.addEventListener('click', async () => {
            b.disabled = true; b.textContent = 'Running…';
            try { const d = await api('/api/growth', { action: 'RUN', job: b.dataset.run }); alert(d.result.note); } catch (e) { alert(e.message); }
            await loadOverview(); loadPosts(); loadBlog();
        }));
    }
    // ---- 🔔 the sign-up follow-through: a read-only summary and a test email (/api/follow-through)
    async function loadFollow() {
        if (!$('ft-kv')) return;
        let f;
        try { f = (await api('/api/follow-through?view=summary')).summary; } catch (e) { $('ft-kv').innerHTML = `<b>Summary</b><span>${esc(e.message)}</span>`; return; }
        const st = f.stopped, n = (v) => esc(String(v));
        $('ft-note').innerHTML = (f.on ? '' : '<div class="gr-note">The follow-through is switched off, so no reminder email goes out. Switch it on in the Jobs list above.</div>')
            + (f.email ? '' : `<div class="gr-note">Email is not set up yet (add the Gmail script in Cloudflare: GMAIL_SCRIPT_URL and GMAIL_SCRIPT_SECRET), so no reminder email goes out. ${n(f.dueNow)} sign-up(s) are waiting and get the emails once it is.</div>`);
        $('ft-kv').innerHTML = [
            ['In the sequence now', `${n(f.active)} (${n(f.notYetEmailed)} not emailed yet, ${n(f.dueNow)} due now)`],
            ['Emails sent', f.sentByStep.map((v, i) => `email ${i + 1}: ${n(v)}`).join(' · ') + ` (today: ${n(f.sentToday)} of at most ${n(f.limits.perDay)})`
                + (f.unconfirmed ? `. Not confirmed by the mail service and not sent again: ${n(f.unconfirmed)}` : '')],
            ['Came back after an email', `${n(f.cameBack)} of ${n(f.emailed)} emailed (${n(f.startedAfter)} of them started the training)`],
            ['Stopped', `started the training: ${n(st.progress)} · subscribed: ${n(st.subscribed)} · all emails sent: ${n(st.finished)} · unsubscribed: ${n(st.unsubscribed)} · address refused: ${n(st.refused)} · account not active: ${n(st.gone)}`],
            ['Never in the sequence', `had already started: ${n(f.never.already)} · already a subscriber: ${n(f.never.subscribed)} · second account on one email address: ${n(f.never.duplicate)}`],
            ['Last checked', f.last.at ? `${esc(when(f.last.at))} UTC (${esc(f.last.by || 'schedule')}): ${esc(f.last.note || '')}` : 'Not yet. It runs by itself within the hour.'],
            ['Last email sent', f.last.lastSentAt ? esc(when(f.last.lastSentAt)) + ' UTC' : 'None yet'],
            ['The site\'s clock', f.clock.at ? `last ran ${esc(when(f.clock.at))} UTC, started by ${f.clock.by === 'cron' ? 'the schedule' : 'a visit to the site'}` : 'Has not run yet']
        ].map(([k, v]) => `<b>${esc(k)}</b><span>${v}</span>`).join('');
    }
    // ---- 👤 the follow-through person by person (/api/follow-through?view=people)
    const FT_STATUS = { active: 'In the sequence', progress: 'Started the training', finished: 'All emails sent', unsubscribed: 'Unsubscribed', refused: 'Address refused',
        subscribed: 'Subscribed', gone: 'Account not active', already: 'Had already started', duplicate: 'Second account on this address' };
    const FT_MARK = { sent: '✓', refused: '✕', unconfirmed: '?', sending: '…' };
    let ftTimer = null;
    async function loadPeople() {
        const box = $('ft-rows');
        if (!box) return;
        let list;
        try { list = (await api('/api/follow-through?view=people&q=' + encodeURIComponent($('ft-q').value.trim()) + '&status=' + encodeURIComponent($('ft-st').value))).people || []; }
        catch (e) { box.innerHTML = `<tr><td colspan="4">${esc(e.message)}</td></tr>`; return; }
        if (!list.length) { box.innerHTML = '<tr><td colspan="4">Nobody here.</td></tr>'; return; }
        box.innerHTML = list.map((p) => {
            const mails = p.sends.length ? p.sends.map((x) => `<span title="${esc(x.state)} ${esc(when(x.at))} UTC">${FT_MARK[x.state] || ''} Email ${x.step} <small>${esc(when(x.at))}</small></span>`).join('<br>') : '<small>None yet</small>';
            const where = `${esc(FT_STATUS[p.status] || p.status)}${p.returnedAt ? '<br><small>came back ' + esc(when(p.returnedAt)) + '</small>' : ''}${p.failCount ? `<br><small>${p.failCount} failed tr${p.failCount === 1 ? 'y' : 'ies'}</small>` : ''}`;
            const next = p.status === 'active' ? (p.nextAt ? 'Email ' + (p.step + 1) + ' due ' + esc(when(p.nextAt)) + ' UTC' : '—') + `<div class="gr-row" data-who="${esc(p.username)}" data-step="${p.step + 1}" style="margin-top:6px;gap:6px"><button class="gr-btn ghost" type="button" data-hand="SEND_ONE">Send now</button><button class="gr-btn ghost" type="button" data-hand="COMPOSE">Open in Gmail</button></div>` : `${esc(p.stopReason || '')}${p.stoppedAt ? '<br><small>' + esc(when(p.stoppedAt)) + ' UTC</small>' : ''}`;
            return `<tr><td><b>${esc(p.username)}</b><br><small>${esc(p.email)}</small></td><td>${mails}</td><td>${where}</td><td>${next}</td></tr>`;
        }).join('');
    }
    if ($('ft-rows')) {
        $('ft-q').addEventListener('input', () => { clearTimeout(ftTimer); ftTimer = setTimeout(loadPeople, 300); });
        $('ft-st').addEventListener('change', loadPeople);
        // one person's next email by hand: Send now (through the site), or Open in Gmail (written for you, sent from your own Gmail,
        // so it works even when the site's own sending does not), then I sent it records it
        $('ft-rows').addEventListener('click', async (e) => {
            const b = e.target.closest('[data-hand]'); if (!b) return;
            const at = b.parentElement, body = { action: b.dataset.hand, username: at.dataset.who, step: +at.dataset.step }, out = $('ft-hand');
            if (body.action === 'SEND_ONE' && !confirm(`Send email ${body.step} to ${body.username} now?`)) return;
            const tab = body.action === 'COMPOSE' ? window.open('', '_blank') : null;   // (opened on the click itself, or the browser blocks it)
            b.disabled = true;
            try {
                const d = await api('/api/follow-through', body);
                if (body.action === 'COMPOSE') {
                    const url = 'https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(d.to) + '&su=' + encodeURIComponent(d.subject) + '&body=' + encodeURIComponent(d.text);
                    if (tab) { tab.opener = null; tab.location.href = url; } else location.href = url;
                    b.disabled = false;
                    if (!at.querySelector('[data-hand="MARK_SENT"]')) at.insertAdjacentHTML('beforeend', '<button class="gr-btn" type="button" data-hand="MARK_SENT">I sent it</button>');
                    say(out, 'Gmail opened with the email written for you. Press Send there, then press I sent it here.', true);
                    return;
                }
                say(out, body.action === 'SEND_ONE' ? `Email ${d.step} sent to ${d.to}.` : `Recorded: email ${d.step} to ${d.to}. The site will not send it again.`, true);
                loadPeople(); loadFollow();
            } catch (err) { if (tab) tab.close(); say(out, err.message); b.disabled = false; }
        });
        $('ft-all').addEventListener('click', async () => {
            if (!confirm('Send every email that is due now? Up to 10 go out at a time.')) return;
            $('ft-all').disabled = true; say($('ft-hand'), 'Sending…', true);
            try { const d = await api('/api/growth', { action: 'RUN', job: 'followup' }); say($('ft-hand'), d.result.note, d.result.status === 'ok'); loadPeople(); loadFollow(); }
            catch (err) { say($('ft-hand'), err.message); }
            $('ft-all').disabled = false;
        });
    }
    if ($('ft-test')) {
        try { $('ft-to').value = localStorage.getItem('tvc_followup_test_to') || ''; } catch (e) { /* typed again */ }
        $('ft-test').addEventListener('click', async () => {
            const to = $('ft-to').value.trim();
            if (!to) { say($('ft-msg'), 'Type the email address the test should go to.'); return; }
            $('ft-test').disabled = true;
            try {
                await api('/api/follow-through', { action: 'TEST', to, step: $('ft-step').value });
                try { localStorage.setItem('tvc_followup_test_to', to); } catch (e) { /* not kept */ }
                say($('ft-msg'), 'Sent to ' + to + '. It goes to that address only.', true);
            } catch (e) { say($('ft-msg'), e.message); }
            $('ft-test').disabled = false;
        });
    }
    // ---- 📬 the learner emails: a switch a kind, the numbers, and a test email of each kind (/api/learner-mail)
    const LM_KINDS = [['welcome', 'Welcome email', 'The moment a trainee signs up: their username, the free Suites and the way in. Once an account; if it cannot go out then, it is tried again for two days.'],
        ['inactive', 'Inactive reminder', 'After 7, 14 and 30 days with no activity, naming their last lesson. Then it stops until they are back.'],
        ['weekly', 'Weekly progress summary', 'Mondays from 9 AM Manila time: lessons opened, work handed in, scores, certificates and the next lesson. Skipped when there is nothing to report.'],
        ['milestone', 'Milestones', 'A Suite completed, a certificate earned, work graded. One email an event, grades released together go in one email.'],
        ['announce', 'Announcements', 'Broadcast announcements with "Also email to learners" ticked, to every approved trainee, in batches.']];
    async function loadLearner() {
        if (!$('lm-kv')) return;
        let f;
        try { f = (await api('/api/learner-mail?view=summary')).summary; } catch (e) { $('lm-kv').innerHTML = `<b>Summary</b><span>${esc(e.message)}</span>`; return; }
        const n = (v) => esc(String(v));
        $('lm-note').innerHTML = (f.on ? '' : '<div class="gr-note">Learner emails are switched off, so none go out. Switch them on with Learner emails in the Jobs list above.</div>')
            + (f.email ? '' : '<div class="gr-note">Email is not set up yet (add the Gmail script in Cloudflare: GMAIL_SCRIPT_URL and GMAIL_SCRIPT_SECRET), so no learner email goes out. Nothing else is needed: they start once it is.</div>');
        $('lm-kinds').innerHTML = LM_KINDS.map(([k, t, d]) => { const x = f.kinds[k]; return `<div class="gr-job"><label class="gr-switch" title="Switch on or off"><input type="checkbox" data-lm="${k}" ${x.on ? 'checked' : ''} aria-label="${esc(t)} on"><span></span></label>
            <div><b class="t">${esc(t)}</b><p>${esc(d)}</p><p>Sent: ${n(x.sent)} in all, ${n(x.today)} today${k === 'announce' ? ` · ${n(x.queued)} announcement(s) still going out` : ''} ${k in f.unsubscribed ? ` · unsubscribed from this kind: ${n(f.unsubscribed[k])}` : ''}</p></div></div>`; }).join('');
        $('lm-kinds').querySelectorAll('input[data-lm]').forEach((c) => c.addEventListener('change', async () => {
            try { await api('/api/learner-mail', { action: 'KIND', kind: c.dataset.lm, on: c.checked }); loadLearner(); } catch (e) { alert(e.message); c.checked = !c.checked; }
        }));
        $('lm-kv').innerHTML = [
            ['Today', `${n(f.sentToday)} automatic email(s) so far (sign-up follow-through and learner emails together; at most ${n(f.limits.allPerDay)} a day, ${n(f.limits.perDay)} of them learner emails, one an address)`],
            ['Stopped', `unsubscribed from all: ${n(f.unsubscribed.all)} · address refused by the mail service: ${n(f.refused)}` + (f.unconfirmed ? ` · not confirmed by the mail service and not sent again: ${n(f.unconfirmed)}` : '')],
            ['Last run', f.last.at ? `${esc(when(f.last.at))} UTC (${esc(f.last.by || 'schedule')}): ${esc(f.last.note || '')}` : 'Not yet. It runs by itself within the hour.'],
            ['Last email sent', f.last.lastSentAt ? esc(when(f.last.lastSentAt)) + ' UTC' : 'None yet']
        ].map(([k, v]) => `<b>${esc(k)}</b><span>${v}</span>`).join('');
    }
    if ($('lm-test')) {
        try { $('lm-to').value = localStorage.getItem('tvc_learner_test_to') || localStorage.getItem('tvc_followup_test_to') || ''; } catch (e) { /* typed again */ }
        $('lm-test').addEventListener('click', async () => {
            const to = $('lm-to').value.trim();
            if (!to) { say($('lm-msg'), 'Type the email address the test should go to.'); return; }
            $('lm-test').disabled = true;
            try {
                await api('/api/learner-mail', { action: 'TEST', to, kind: $('lm-kind').value });
                try { localStorage.setItem('tvc_learner_test_to', to); } catch (e) { /* not kept */ }
                say($('lm-msg'), 'Sent to ' + to + '. It goes to that address only, with sample details.', true);
            } catch (e) { say($('lm-msg'), e.message); }
            $('lm-test').disabled = false;
        });
    }
    function renderLog() {
        $('a-log').innerHTML = S.log.length ? S.log.map((l) => `<tr><td style="white-space:nowrap">${esc(when(l.at))}</td><td>${esc(l.job)}</td><td><span class="gr-pill ${esc(l.status)}">${esc(l.status)}</span></td><td>${esc(l.note)}</td></tr>`).join('')
            : '<tr><td colspan="4">Nothing yet.</td></tr>';
    }
    function fillAuto() {
        const s = S.settings;
        $('a-social-hour').value = s.social_hour; $('a-blog-every').value = s.blog_every_days; $('a-blog-hour').value = s.blog_hour; $('a-blog-mode').value = s.blog_mode;
        const N = S.status.networks || {}, on = Object.keys(N).filter((k) => N[k]);
        $('a-net').textContent = on.length ? `Posting by itself to: ${on.join(', ')}. The others wait here to copy.` : 'No network is connected yet, so the posts wait here to copy.';
        $('a-cap').value = s.nurture.cap;
        $('a-email-note').innerHTML = S.status.email ? '' : '<div class="gr-note">Email is not set up yet (add the Gmail script in Cloudflare: GMAIL_SCRIPT_URL and GMAIL_SCRIPT_SECRET), so no email goes out. Leads are kept and get the sequence once it is.</div>';
        renderTemplates(s.nurture.days.map((d, i) => ({ day: d, subject: s.nurture.templates[i].subject, body: s.nurture.templates[i].body })));
    }
    async function saveSettings(settings, msgEl) {
        try { await api('/api/growth', { action: 'SAVE_SETTINGS', settings }); say(msgEl, 'Saved.', true); loadOverview(); } catch (e) { say(msgEl, e.message); }
    }
    $('a-social-save').addEventListener('click', () => saveSettings({ social_hour: $('a-social-hour').value }, $('a-blog-msg')));
    $('a-blog-save').addEventListener('click', () => saveSettings({ blog_every_days: $('a-blog-every').value, blog_hour: $('a-blog-hour').value, blog_mode: $('a-blog-mode').value }, $('a-blog-msg')));

    // ---- nurture templates
    function renderTemplates(list) {
        $('a-templates').innerHTML = list.map((t, i) => `<div class="gr-block" data-tpl="${i}"><div class="gr-block-head"><b>Email ${i + 1}</b><button type="button" data-del="${i}" title="Remove" aria-label="Remove email ${i + 1}">✕</button></div>
            <label class="gr-field">Days after signing up<input type="number" min="0" max="90" class="t-day" value="${esc(t.day)}"></label>
            <label class="gr-field">Subject<input type="text" class="t-sub" maxlength="160" value="${esc(t.subject)}"></label>
            <label class="gr-field">Text<textarea class="t-body" style="min-height:150px">${esc(t.body)}</textarea></label></div>`).join('');
        $('a-templates').querySelectorAll('button[data-del]').forEach((b) => b.addEventListener('click', () => { const l = readTemplates(); l.splice(+b.dataset.del, 1); renderTemplates(l); }));
    }
    const readTemplates = () => [...$('a-templates').querySelectorAll('[data-tpl]')].map((d) => ({ day: d.querySelector('.t-day').value, subject: d.querySelector('.t-sub').value, body: d.querySelector('.t-body').value }));
    $('a-tpl-add').addEventListener('click', () => { const l = readTemplates(); l.push({ day: (+(l[l.length - 1] || {}).day || 0) + 3, subject: '', body: 'Hi {{first_name}},\n\n\n\n{{link}}' }); renderTemplates(l); });
    $('a-tpl-save').addEventListener('click', () => { const l = readTemplates(); saveSettings({ nurture: { cap: $('a-cap').value, days: l.map((t) => t.day), templates: l.map((t) => ({ subject: t.subject, body: t.body })) } }, $('a-tpl-msg')); });

    // ---- social posts
    async function loadPosts() {
        let d; try { d = await api('/api/growth-content?view=posts&days=14'); } catch (e) { $('a-posts').innerHTML = `<p class="gr-msg err">${esc(e.message)}</p>`; return; }
        if (!d.posts.length) { $('a-posts').innerHTML = '<p class="d">No posts yet. They are written each day, or press Run now on Daily social posts.</p>'; return; }
        const days = [...new Set(d.posts.map((p) => p.day))];
        $('a-posts').innerHTML = days.map((day) => `<h3>${esc(day)}</h3><div class="gr-grid2">${d.posts.filter((p) => p.day === day).map((p) => `<div class="gr-post" data-post="${p.id}">
            <div class="gr-row" style="justify-content:space-between;margin:0 0 6px"><b style="text-transform:capitalize">${esc(p.network === 'x' ? 'X' : p.network)}</b><span class="gr-pill ${esc(p.status)}">${esc(p.status)}</span></div>
            <textarea aria-label="Post text">${esc(p.text)}</textarea>
            <div class="gr-row" style="margin-top:6px"><button class="gr-btn ghost" type="button" data-act="copy">Copy</button><button class="gr-btn ghost" type="button" data-act="save">Save edit</button>
            <button class="gr-btn ${p.status === 'posted' ? 'ghost' : 'blue'}" type="button" data-act="mark">${p.status === 'posted' ? 'Mark not posted' : 'Mark posted'}</button><button class="gr-btn red" type="button" data-act="del">Delete</button></div></div>`).join('')}</div>`).join('');
        $('a-posts').querySelectorAll('[data-post]').forEach((box) => box.querySelectorAll('button').forEach((b) => b.addEventListener('click', async () => {
            const id = +box.dataset.post, ta = box.querySelector('textarea');
            try {
                if (b.dataset.act === 'copy') { await navigator.clipboard.writeText(ta.value); b.textContent = 'Copied'; return; }
                if (b.dataset.act === 'save') { await api('/api/growth-content', { action: 'POST_EDIT', id, text: ta.value }); b.textContent = 'Saved'; return; }
                if (b.dataset.act === 'mark') await api('/api/growth-content', { action: 'POST_MARK', id, posted: !box.querySelector('.gr-pill.posted') });
                if (b.dataset.act === 'del') { if (!confirm('Delete this post?')) return; await api('/api/growth-content', { action: 'POST_DELETE', id }); }
                loadPosts();
            } catch (e) { alert(e.message); }
        })));
    }

    // ---- blog
    let editing = null;
    async function loadBlog() {
        let d; try { d = await api('/api/growth-content?view=blog'); } catch (e) { $('a-blog-rows').innerHTML = `<tr><td colspan="4">${esc(e.message)}</td></tr>`; return; }
        $('a-blog-rows').innerHTML = d.articles.length ? d.articles.map((a) => `<tr><td><b>${esc(a.title)}</b><br><small>/blog/${esc(a.slug)} · ${esc(a.source || '')}</small></td><td><span class="gr-pill ${esc(a.status)}">${esc(a.status)}</span></td>
            <td style="white-space:nowrap">${esc(when(a.published_at || a.created_at))}</td><td><div class="gr-row">
            ${a.status === 'published' ? `<a class="gr-btn ghost" href="/blog/${esc(a.slug)}" target="_blank" rel="noopener">Open ↗</a><button class="gr-btn ghost" data-b="BLOG_UNPUBLISH" data-id="${a.id}" type="button">Unpublish</button>` : `<button class="gr-btn gold" data-b="BLOG_PUBLISH" data-id="${a.id}" type="button">Approve &amp; publish</button>`}
            <button class="gr-btn ghost" data-edit="${a.id}" type="button">Edit</button><button class="gr-btn red" data-b="BLOG_DELETE" data-id="${a.id}" type="button">Delete</button></div></td></tr>`).join('')
            : '<tr><td colspan="4">No articles yet. One is written every few days, or press Run now on Auto SEO blog.</td></tr>';
        $('a-blog-rows').querySelectorAll('button[data-b]').forEach((b) => b.addEventListener('click', async () => {
            if (b.dataset.b === 'BLOG_DELETE' && !confirm('Delete this article?')) return;
            try { await api('/api/growth-content', { action: b.dataset.b, id: +b.dataset.id }); loadBlog(); loadOverview(); } catch (e) { alert(e.message); }
        }));
        $('a-blog-rows').querySelectorAll('button[data-edit]').forEach((b) => b.addEventListener('click', () => openArticle(d.articles.find((a) => a.id === +b.dataset.edit))));
    }
    function openArticle(a) {
        editing = a ? a.id : null;
        $('b-title').value = a ? a.title : ''; $('b-slug').value = a ? a.slug : ''; $('b-desc').value = a ? a.description || '' : ''; $('b-body').value = a ? a.body : '';
        $('a-blog-edit').hidden = false; $('b-pv').hidden = true; $('b-title').focus();
    }
    $('a-blog-new').addEventListener('click', () => openArticle(null));
    $('b-cancel').addEventListener('click', () => { $('a-blog-edit').hidden = true; });
    const article = () => ({ id: editing, title: $('b-title').value, slug: $('b-slug').value, description: $('b-desc').value, body: $('b-body').value });
    $('b-save').addEventListener('click', async () => { try { await api('/api/growth-content', { action: 'BLOG_SAVE', ...article() }); say($('a-blog-msg'), 'Saved.', true); $('a-blog-edit').hidden = true; loadBlog(); } catch (e) { say($('a-blog-msg'), e.message); } });
    $('b-preview').addEventListener('click', async () => { try { const d = await api('/api/growth-content', { action: 'BLOG_PREVIEW', article: article() }); $('b-pv').hidden = false; $('b-pv').srcdoc = d.html; } catch (e) { say($('a-blog-msg'), e.message); } });

    // ---- promo windows
    function renderWindows() {
        $('w-rows').innerHTML = S.windows.length ? S.windows.map((w) => `<tr><td><b>${w.kind === 'launch' ? 'Launch promo' + (w.code ? ': ' + esc((SUITES.find((x) => 'topic:' + x.key === w.code) || {}).name || w.code.replace('topic:', '')) : '') : 'Referral code ' + esc(w.code)}</b>${w.slots ? ` · ${esc(w.slots)} slots` : ''}<br><small>${esc(w.label || '')}</small></td>
            <td style="white-space:nowrap">${esc(when(w.starts_at))} → ${esc(when(w.ends_at))} UTC</td><td><span class="gr-pill ${esc(w.state)}">${esc(w.state)}</span></td><td><button class="gr-btn red" type="button" data-w="${w.id}">Remove</button></td></tr>`).join('')
            : '<tr><td colspan="4">No windows.</td></tr>';
        $('w-rows').querySelectorAll('button[data-w]').forEach((b) => b.addEventListener('click', async () => {
            if (!confirm('Remove this window? (An active launch window switches the launch promo off.)')) return;
            try { await api('/api/growth', { action: 'WINDOW_DELETE', id: +b.dataset.w }); loadOverview(); } catch (e) { alert(e.message); }
        }));
    }
    // a launch window gives away the Suite picked here; a referral window uses a member's code
    const windowKind = () => { const launch = $('w-kind').value === 'launch'; $('w-item').closest('label').hidden = !launch; $('w-slots').closest('label').hidden = !launch; $('w-code').closest('label').hidden = launch; };
    $('w-kind').addEventListener('change', windowKind); windowKind();
    loadSuites().then(() => { $('w-item').innerHTML = '<option value="">Choose a paid Suite</option>' + SUITES.filter((s) => !['VA FOUNDATIONS', 'FREE UPSKILL PROGRAMS'].includes(s.key)).map((s) => `<option value="topic:${esc(s.key)}">${esc(s.name)}</option>`).join(''); if (S && S.windows) renderWindows(); });
    $('w-add').addEventListener('click', async () => {
        const local = (v) => v ? new Date(v).toISOString() : '';
        try {
            const d = await api('/api/growth', { action: 'WINDOW_ADD', kind: $('w-kind').value, code: $('w-code').value, item: $('w-item').value, slots: $('w-slots').value, startsAt: local($('w-start').value), endsAt: local($('w-end').value), label: $('w-label').value });
            say($('w-msg'), 'Added. ' + d.result.note, true); loadOverview();
        } catch (e) { say($('w-msg'), e.message); }
    });

    // ================================================================ 🧲 Funnels
    let TYPES = {}, F = null, pvTimer = 0;
    async function loadFunnels() {
        let d; try { d = await api('/api/growth-funnels?days=' + $('gr-f-days').value); } catch (e) { $('gr-f-rows').innerHTML = `<tr><td colspan="4">${esc(e.message)}</td></tr>`; return; }
        TYPES = d.blockTypes;
        const cell = (n, l) => `<span>${esc(n)}<small>${l}</small></span>`;
        $('gr-f-rows').innerHTML = d.funnels.length ? d.funnels.map((f) => `<tr><td><b>${esc(f.title)}</b><br><small>/go/${esc(f.slug)}</small></td><td><span class="gr-pill ${esc(f.status)}">${esc(f.status)}</span></td>
            <td><div class="gr-funnel-bar">${cell(f.stats.views, 'views')}${cell(f.stats.leads, 'leads')}${cell(f.stats.registered, 'registered')}${cell(f.stats.paid, 'paid')}</div></td>
            <td><div class="gr-row"><button class="gr-btn blue" type="button" data-fe="${f.id}">Edit</button>
            ${f.status === 'published' ? `<a class="gr-btn ghost" href="/go/${esc(f.slug)}" target="_blank" rel="noopener">Open ↗</a><button class="gr-btn ghost" type="button" data-fa="UNPUBLISH" data-id="${f.id}">Unpublish</button>` : `<button class="gr-btn gold" type="button" data-fa="PUBLISH" data-id="${f.id}">Publish</button>`}
            <button class="gr-btn ghost" type="button" data-fa="DUPLICATE" data-id="${f.id}">Duplicate</button><button class="gr-btn red" type="button" data-fa="DELETE" data-id="${f.id}">Delete</button></div></td></tr>`).join('')
            : '<tr><td colspan="4">No funnels yet. Press + New funnel: it starts with every block filled in from the platform\'s own Suites and facts.</td></tr>';
        $('gr-f-rows').querySelectorAll('button[data-fe]').forEach((b) => b.addEventListener('click', () => openFunnel(+b.dataset.fe)));
        $('gr-f-rows').querySelectorAll('button[data-fa]').forEach((b) => b.addEventListener('click', async () => {
            if (b.dataset.fa === 'DELETE' && !confirm('Delete this funnel? Its page stops working.')) return;
            try { const r = await api('/api/growth-funnels', { action: b.dataset.fa, id: +b.dataset.id }); say($('gr-f-msg'), b.dataset.fa === 'PUBLISH' ? 'Published.' + (r.indexnow ? ' ' + r.indexnow.note : '') : 'Done.', true); loadFunnels(); }
            catch (e) { say($('gr-f-msg'), e.message); }
        }));
    }
    $('gr-f-days').addEventListener('change', loadFunnels);

    // the editor: field definitions per block type (labels, kinds); lists are one item per line, pairs are "question | answer"
    const FIELDS = {
        promo: [['mode', 'Offer', 'select', [['auto', 'The active offer (launch promo or promo window)'], ['launch', 'Launch promo only'], ['referral', 'A referral code'], ['custom', 'Custom text + countdown']]], ['code', 'Referral code (for "A referral code")'], ['text', 'Banner text (blank: the offer\'s own)'], ['endsAt', 'Countdown to (custom)', 'datetime']],
        hero: [['eyebrow', 'Small line above'], ['headline', 'Headline'], ['sub', 'Text', 'area'], ['cta', 'Button'], ['href', 'Button goes to'], ['cta2', 'Second button'], ['href2', 'Second button goes to']],
        benefits: [['title', 'Title'], ['intro', 'Intro', 'area'], ['items', 'Benefits (one per line)', 'list']],
        proof: [['title', 'Title'], ['items', 'Quotes: "quote | who" (one per line)', 'pairs']],
        programs: [['title', 'Title'], ['intro', 'Intro', 'area'], ['showPrices', 'Show prices', 'select', [['yes', 'Yes'], ['no', 'No']]], ['keys', 'Suites (tick none for all)', 'suites']],
        faq: [['title', 'Title'], ['items', 'Questions: "question | answer" (one per line)', 'pairs']],
        lead: [['title', 'Title'], ['sub', 'Text', 'area'], ['button', 'Button'], ['thanks', 'Thank-you message']],
        cta: [['headline', 'Headline'], ['sub', 'Text', 'area'], ['button', 'Button'], ['href', 'Button goes to']]
    };
    let SUITES = [];
    async function loadSuites() { try { const r = await fetch('/api/funnel?view=offers', { cache: 'no-store' }); const d = await r.json(); SUITES = d.suites || []; } catch (e) { SUITES = []; } }

    function fieldHtml(b, i, [k, label, kind, opts]) {
        const v = b[k];
        const id = `fb-${i}-${k}`;
        if (kind === 'select') return `<label class="gr-field">${esc(label)}<select id="${id}" data-k="${k}">${opts.map(([o, t]) => `<option value="${esc(o)}"${v === o ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
        if (kind === 'area') return `<label class="gr-field">${esc(label)}<textarea id="${id}" data-k="${k}">${esc(v || '')}</textarea></label>`;
        if (kind === 'list') return `<label class="gr-field">${esc(label)}<textarea id="${id}" data-k="${k}" data-kind="list" style="min-height:110px">${esc((v || []).join('\n'))}</textarea></label>`;
        if (kind === 'pairs') return `<label class="gr-field">${esc(label)}<textarea id="${id}" data-k="${k}" data-kind="pairs" style="min-height:130px">${esc((v || []).map((p) => p.a + ' | ' + p.b).join('\n'))}</textarea></label>`;
        if (kind === 'suites') return `<fieldset class="gr-field" style="border:0;padding:0" data-k="${k}" data-kind="suites"><legend style="font-weight:800;margin-bottom:4px">${esc(label)}</legend>${SUITES.map((s) => `<label class="gr-check" style="margin:0 0 4px"><input type="checkbox" value="${esc(s.key)}"${(v || []).includes(s.key) ? ' checked' : ''}> ${esc(s.name)}</label>`).join('') || '<small>No Suites listed yet.</small>'}</fieldset>`;
        if (kind === 'datetime') { const loc = v ? new Date(Date.parse(v) - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : ''; return `<label class="gr-field">${esc(label)}<input type="datetime-local" id="${id}" data-k="${k}" data-kind="datetime" value="${esc(loc)}"></label>`; }
        return `<label class="gr-field">${esc(label)}<input type="text" id="${id}" data-k="${k}" value="${esc(v || '')}"></label>`;
    }
    function renderBlocks() {
        $('gr-e-blocks').innerHTML = F.blocks.map((b, i) => `<div class="gr-block" data-i="${i}"><div class="gr-block-head"><b>${i + 1}. ${esc(TYPES[b.type] || b.type)}</b>
            <button type="button" data-mv="-1" title="Move up" aria-label="Move up">↑</button><button type="button" data-mv="1" title="Move down" aria-label="Move down">↓</button><button type="button" data-rm title="Remove" aria-label="Remove block">✕</button></div>
            ${(FIELDS[b.type] || []).map((f) => fieldHtml(b, i, f)).join('')}</div>`).join('') || '<div class="gr-card"><p class="d">No blocks: add one below.</p></div>';
        $('gr-e-blocks').querySelectorAll('.gr-block').forEach((el) => {
            const i = +el.dataset.i;
            el.querySelectorAll('[data-mv]').forEach((b) => b.addEventListener('click', () => { readBlocks(); const j = i + +b.dataset.mv; if (j < 0 || j >= F.blocks.length) return; [F.blocks[i], F.blocks[j]] = [F.blocks[j], F.blocks[i]]; renderBlocks(); preview(); }));
            el.querySelector('[data-rm]').addEventListener('click', () => { readBlocks(); F.blocks.splice(i, 1); renderBlocks(); preview(); });
            el.addEventListener('input', () => { readBlocks(); schedulePreview(); });
            el.addEventListener('change', () => { readBlocks(); schedulePreview(); });
        });
    }
    function readBlocks() {
        $('gr-e-blocks').querySelectorAll('.gr-block').forEach((el) => {
            const b = F.blocks[+el.dataset.i];
            el.querySelectorAll('[data-k]').forEach((f) => {
                const k = f.dataset.k, kind = f.dataset.kind;
                if (kind === 'list') b[k] = f.value.split('\n').map((x) => x.trim()).filter(Boolean);
                else if (kind === 'pairs') b[k] = f.value.split('\n').map((x) => { const p = x.split('|'); return { a: (p[0] || '').trim(), b: p.slice(1).join('|').trim() }; }).filter((p) => p.a || p.b);
                else if (kind === 'suites') b[k] = [...f.querySelectorAll('input:checked')].map((c) => c.value);
                else if (kind === 'datetime') b[k] = f.value ? new Date(f.value).toISOString() : '';
                else b[k] = f.value;
            });
        });
        F.title = $('gr-e-name').value; F.slug = $('gr-e-slug').value; F.seo_title = $('gr-e-st').value; F.seo_desc = $('gr-e-sd').value;
    }
    const schedulePreview = () => { clearTimeout(pvTimer); pvTimer = setTimeout(preview, 450); };
    let pvError = false;
    async function preview() {
        try { const d = await api('/api/growth-funnels', { action: 'PREVIEW', funnel: F }); $('gr-pv').srcdoc = d.html; if (pvError) { say($('gr-e-msg'), '', true); pvError = false; } }   // (only its own message is cleared, never what Save just said)
        catch (e) { say($('gr-e-msg'), e.message); pvError = true; }
    }
    async function openFunnel(id) {
        if (!SUITES.length) await loadSuites();
        try {
            if (id) F = (await api('/api/growth-funnels?id=' + id)).funnel;
            else { const d = await api('/api/growth-funnels?starter=1'); TYPES = d.blockTypes; F = { id: null, title: '', slug: '', seo_title: '', seo_desc: '', status: 'draft', blocks: d.blocks }; }
        } catch (e) { say($('gr-f-msg'), e.message); return; }
        $('gr-e-title').textContent = id ? 'Edit: ' + F.title : 'New funnel';
        $('gr-e-name').value = F.title || ''; $('gr-e-slug').value = F.slug || ''; $('gr-e-st').value = F.seo_title || ''; $('gr-e-sd').value = F.seo_desc || '';
        $('gr-e-addtype').innerHTML = Object.entries(TYPES).map(([k, l]) => `<option value="${esc(k)}">${esc(l)}</option>`).join('');
        $('gr-pv-open').hidden = F.status !== 'published'; $('gr-pv-open').href = '/go/' + (F.slug || '');
        $('gr-funnel-list').hidden = true; $('gr-funnel-editor').hidden = false;
        renderBlocks(); preview(); window.scrollTo(0, 0);
    }
    ['gr-e-name', 'gr-e-slug', 'gr-e-st', 'gr-e-sd'].forEach((id) => $(id).addEventListener('input', () => { if (id === 'gr-e-name' && !F.id && !F.slugTouched) $('gr-e-slug').value = $('gr-e-name').value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60); if (id === 'gr-e-slug') F.slugTouched = true; readBlocks(); schedulePreview(); }));
    $('gr-f-new').addEventListener('click', () => openFunnel(null));
    $('gr-e-back').addEventListener('click', () => { $('gr-funnel-editor').hidden = true; $('gr-funnel-list').hidden = false; loadFunnels(); });
    $('gr-e-add').addEventListener('click', () => {
        readBlocks();
        const t = $('gr-e-addtype').value, blank = { type: t };
        (FIELDS[t] || []).forEach(([k, , kind]) => { blank[k] = kind === 'list' || kind === 'pairs' || kind === 'suites' ? [] : kind === 'select' ? (t === 'promo' ? 'auto' : 'yes') : ''; });
        F.blocks.push(blank); renderBlocks(); preview();
    });
    async function saveFunnel(publish) {
        readBlocks();
        try {
            const d = await api('/api/growth-funnels', { action: 'SAVE', id: F.id, title: F.title, slug: F.slug, seo_title: F.seo_title, seo_desc: F.seo_desc, blocks: F.blocks });
            F = { ...d.funnel };
            $('gr-e-slug').value = F.slug; $('gr-e-title').textContent = 'Edit: ' + F.title;
            let note = 'Saved.';
            if (publish) { const r = await api('/api/growth-funnels', { action: 'PUBLISH', id: F.id }); F.status = 'published'; note = 'Published at /go/' + F.slug + '.' + (r.indexnow ? ' ' + r.indexnow.note : ''); }
            $('gr-pv-open').hidden = F.status !== 'published'; $('gr-pv-open').href = '/go/' + F.slug;
            say($('gr-e-msg'), note, true);
        } catch (e) { say($('gr-e-msg'), e.message); }
    }
    $('gr-e-save').addEventListener('click', () => saveFunnel(false));
    $('gr-e-pub').addEventListener('click', () => saveFunnel(true));
    $('gr-pv-desk').addEventListener('click', () => $('gr-preview').classList.remove('phone'));
    $('gr-pv-phone').addEventListener('click', () => $('gr-preview').classList.add('phone'));

    // ================================================================ 📇 Leads
    let leadTimer = 0;
    async function loadLeads() {
        const qs = new URLSearchParams({ q: $('l-q').value, status: $('l-status').value, source: $('l-source').value });
        $('l-csv').href = '/api/growth-leads?format=csv&' + qs;
        let d; try { d = await api('/api/growth-leads?' + qs); } catch (e) { $('l-rows').innerHTML = `<tr><td colspan="6">${esc(e.message)}</td></tr>`; return; }
        const cur = $('l-source').value;
        $('l-source').innerHTML = '<option value="">Every funnel</option>' + d.sources.map((s) => `<option${s === cur ? ' selected' : ''}>${esc(s)}</option>`).join('');
        $('l-counts').innerHTML = Object.entries(d.counts).map(([k, n]) => `<span class="gr-pill ${esc(k)}">${esc(k)}: ${esc(n)}</span>`).join('');
        $('l-rows').innerHTML = d.leads.length ? d.leads.map((l) => `<tr><td><b>${esc(l.first_name || '')}</b><br><small>${esc(l.email)}</small></td><td><span class="gr-pill ${esc(l.status)}">${esc(l.status)}</span></td>
            <td>${esc(l.page || l.source)}${l.kind === 'client' ? ' <span class="gr-pill">client</span>' : ''}<br><small>${esc(l.src || '')}${l.ref ? ' · ref ' + esc(l.ref) : ''}</small></td><td class="n">${esc(l.seq_step)}</td><td style="white-space:nowrap">${esc(when(l.created_at))}</td>
            <td><div class="gr-row">${l.status === 'active' ? `<button class="gr-btn ghost" type="button" data-l="UNSUBSCRIBE" data-id="${l.id}">Stop emails</button>` : ''}<button class="gr-btn red" type="button" data-l="DELETE" data-id="${l.id}">Delete</button></div></td></tr>`).join('')
            : '<tr><td colspan="6">No leads yet. They come from the email form block on a published funnel.</td></tr>';
        $('l-rows').querySelectorAll('button[data-l]').forEach((b) => b.addEventListener('click', async () => {
            if (b.dataset.l === 'DELETE' && !confirm('Delete this lead and their consent record?')) return;
            try { await api('/api/growth-leads', { action: b.dataset.l, id: +b.dataset.id }); loadLeads(); } catch (e) { alert(e.message); }
        }));
    }
    $('l-q').addEventListener('input', () => { clearTimeout(leadTimer); leadTimer = setTimeout(loadLeads, 300); });
    $('l-status').addEventListener('change', loadLeads); $('l-source').addEventListener('change', loadLeads);

    // ---- start
    if (!document.body.classList.contains('gr-not-master')) {
        loadOverview(); loadFunnels();
        const go = () => {
            const h = (location.hash || '').slice(1);
            if (['seo', 'auto', 'leads', 'funnels', 'firms'].includes(h)) showTab(h);
            // Follow-up Emails (the dashboard's row): the Auto Marketer tab, at the card with Send me a test
            if (h === 'followup') { showTab('auto'); setTimeout(() => $('ft-card').scrollIntoView({ block: 'start' }), 600); }
        };
        go(); window.addEventListener('hashchange', go);
    }
})();
