/* 💬 The Help Chat (functions/api/chat.js): a chat button on every page for a signed-in learner. TVC Help (the assistant) answers
   questions about the portal, Suites and prices, the learner's own record, and, on a lesson, tutors them on it. Payments and
   anything it can't answer go to a person, who can take the chat over from the Chat Inbox (/chat-inbox.html); their replies
   show up here. Admins don't see this button (they answer from the Chat Inbox).
   Requests: none until the chat is opened; while a person has the chat, it checks for replies every 5 s when open and every
   30 s when closed (for the unread badge); open with the bot, every 20 s (a person may step in). The bot answers in the same
   request as the message. Check: .github/scripts/chat-ui.cjs. */
(function () {
    'use strict';
    if (window.VCChat) return;
    const path = location.pathname.toLowerCase();
    if (/^\/(index(\.html)?|trainee-login|admin-login|registration|start|offline|paid|chat-inbox)(\.html)?\/?$|^\/$/.test(path)) return;
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    // text → safe HTML: line breaks, and same-site paths (/programs.html) as links
    const fmt = (s) => esc(s).replace(/(^|\s)(\/[a-z0-9\-/]+\.html)(?=[\s.,)]|$)/gi, '$1<a href="$2">$2</a>').replace(/\n/g, '<br>');
    const lesson = /^\/decks\/deck(\.html)?$/.test(path) ? (new URLSearchParams(location.search).get('d') || '').replace(/[^a-z0-9-]/g, '') : '';
    let box = null, thread = null, lastId = 0, open = false, timer = null, busy = false;
    const queue = [];   // messages written while an answer is still on its way: sent next, in order
    const HUMAN = 'TVC_CHAT_HUMAN';   // whose chat a person has (or has replied in): looked at on the next page, and the next visit
    let me = '';

    function session() {
        try { if (typeof getSession === 'function') return getSession() || null; } catch (e) { /* app.js not here */ }
        try { return JSON.parse(sessionStorage.getItem('TVC_SESSION_V1') || localStorage.getItem('TVC_SESSION_V1') || 'null'); } catch (e) { return null; }
    }
    async function who() {
        let s = session();
        if (s && s.userType) return s;
        // a simulator page already asks /api/me once (Sim.ready): wait for that answer instead of asking again
        try { if (typeof Sim !== "undefined" && Sim && Sim.ready) { const r = await Sim.ready; s = (r && r.userType) ? r : session(); return s && s.userType ? s : { userType: '' }; } } catch (e) { /* ask below */ }
        try {
            const d = await (window.__meAsked || (window.__meAsked = fetch('/api/me', { credentials: 'include', cache: 'no-store' }).then((r) => r.ok ? r.json() : null).finally(() => setTimeout(() => { window.__meAsked = null; }, 2000))));   // (programs.html asks the same thing as it opens: one request for both)
            return d && d.success ? d.user : { userType: '' };
        } catch (e) { return null; }
    }

    const CSS = `
    #vcc-btn{position:fixed;right:18px;bottom:18px;z-index:2147480000;display:flex;align-items:center;gap:8px;border:0;border-radius:999px;padding:12px 18px 12px 14px;cursor:pointer;
      font:800 14px 'Plus Jakarta Sans',system-ui,sans-serif;color:#0f1b4d;background:linear-gradient(180deg,#fde7b0,#f5c451 50%,#e0a43a);box-shadow:0 10px 30px rgba(15,27,77,.3)}
    #vcc-btn svg{width:20px;height:20px}
    #vcc-btn i{position:absolute;top:-4px;right:-2px;min-width:20px;height:20px;padding:0 5px;border-radius:999px;background:#b42318;color:#fff;font:800 11px/20px system-ui,sans-serif;font-style:normal;text-align:center}
    #vcc{position:fixed;right:18px;bottom:84px;z-index:2147480001;width:380px;max-width:calc(100vw - 24px);height:min(600px,calc(100vh - 110px));display:none;flex-direction:column;
      background:#fff;border-radius:20px;overflow:hidden;box-shadow:0 30px 80px rgba(15,27,77,.35);font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0f1b4d}
    #vcc.open{display:flex}#vcc *{box-sizing:border-box}#vcc button:focus-visible,#vcc-btn:focus-visible{outline:3px solid #b8a5ff;outline-offset:2px}
    .vcc-top{display:flex;align-items:center;gap:10px;padding:14px 14px 12px;background:linear-gradient(135deg,#0f1b4d,#2545d3);color:#fff;border-bottom:3px solid #f5c451}
    .vcc-top img{width:36px;height:36px;border-radius:50%;object-fit:cover;background:#fff}
    .vcc-top b{display:block;font-size:15px}.vcc-top small{display:block;font-size:12px;color:#d6dcff;font-weight:600}
    .vcc-top .vcc-sp{flex:1;min-width:0}
    .vcc-top button{border:0;background:rgba(255,255,255,.14);color:#fff;border-radius:10px;height:32px;padding:0 10px;font:700 12px system-ui,sans-serif;cursor:pointer}
    .vcc-log{flex:1;overflow:auto;padding:14px;background:#fffcf0;display:flex;flex-direction:column;gap:8px}
    .vcc-m{max-width:86%;padding:10px 12px;border-radius:14px;font-size:14px;line-height:1.5;word-wrap:break-word}
    .vcc-m a{color:#2545d3;font-weight:700}
    .vcc-m.user{align-self:flex-end;background:#2545d3;color:#fff;border-bottom-right-radius:4px}.vcc-m.user a{color:#fff}
    .vcc-m.bot{align-self:flex-start;background:#fff;border:1px solid #e2dcf7;border-bottom-left-radius:4px}
    .vcc-m.admin{align-self:flex-start;background:#fff6cf;border:1px solid #f2d98a;border-bottom-left-radius:4px}
    .vcc-m small{display:block;font-size:11px;font-weight:800;color:#5b3fc4;margin-bottom:2px}
    .vcc-m.system{align-self:center;max-width:95%;background:none;color:#434d74;font-size:12px;font-weight:700;text-align:center;padding:2px 8px}
    .vcc-m.fail{background:#fff;color:#0f1b4d;border:1.5px solid #b42318}.vcc-m.fail small{color:#b42318;margin:6px 0 0}.vcc-m.fail button{border:0;background:none;padding:0;font:inherit;color:#2545d3;text-decoration:underline;cursor:pointer}
    .vcc-typing{align-self:flex-start;font-size:12px;font-weight:700;color:#434d74}
    .vcc-chips{display:flex;flex-wrap:wrap;gap:6px;padding:0 14px 8px;background:#fffcf0}
    .vcc-chips button{border:1.5px solid #d9d4f0;background:#fff;border-radius:999px;padding:7px 11px;font:700 12.5px 'Plus Jakarta Sans',system-ui,sans-serif;color:#0f1b4d;cursor:pointer}
    .vcc-in{display:flex;gap:8px;padding:10px;border-top:1px solid #eee;background:#fff}
    .vcc-in textarea{flex:1;resize:none;height:42px;max-height:120px;padding:10px 12px;border:1.5px solid #d9d4f0;border-radius:14px;font:600 14px 'Plus Jakarta Sans',system-ui,sans-serif;color:#0f1b4d}
    .vcc-in textarea:focus{outline:none;border-color:#2545d3}
    .vcc-in button{border:0;border-radius:14px;padding:0 14px;font:800 13px system-ui,sans-serif;background:#0f1b4d;color:#fff;cursor:pointer}
    .vcc-foot{padding:0 12px 10px;font-size:11px;color:#434d74;background:#fff;text-align:center}
    body.vcc-deck #vcc-btn{bottom:74px}body.vcc-deck #vcc{bottom:140px;height:min(560px,calc(100vh - 170px))}
    @media (max-width:520px){#vcc{right:0;left:0;bottom:0;width:100%;max-width:100%;height:calc(100vh - 60px);height:calc(100dvh - 60px);border-radius:20px 20px 0 0}.vcc-in textarea{font-size:16px}#vcc-btn{right:12px;bottom:12px}}`;

    function build() {
        const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
        const b = document.createElement('button');
        b.id = 'vcc-btn'; b.type = 'button'; b.setAttribute('aria-label', 'Open the Help Chat');
        b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1.1-4.4A8 8 0 1 1 21 12z"/></svg>Help';
        b.onclick = () => toggle();
        box = document.createElement('div');
        box.id = 'vcc'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Help Chat');
        box.innerHTML = `<div class="vcc-top"><img src="/img/virtual-circle-mark.png" alt=""><div class="vcc-sp"><b>TVC Help</b><small id="vcc-st">Your assistant · a person can join</small></div>
              <button type="button" data-v="new" title="Start a new chat">New</button><button type="button" data-v="close" aria-label="Close">✕</button></div>
            <div class="vcc-log" id="vcc-log" aria-live="polite"></div><div class="vcc-chips" id="vcc-chips"></div>
            <form class="vcc-in" id="vcc-f"><textarea id="vcc-t" rows="1" maxlength="1000" placeholder="Ask anything about your training…" aria-label="Your message"></textarea><button type="submit" id="vcc-s">Send</button></form>
            <div class="vcc-foot">AI assistant: it can make mistakes. Payments go to our team. <a href="#" data-v="human">Talk to a person</a></div>`;
        document.body.appendChild(b); document.body.appendChild(box);
        box.addEventListener('click', (e) => {
            const v = e.target.closest('[data-v]'); if (!v) return;
            e.preventDefault();
            if (v.dataset.v === 'close') toggle(false);
            else if (v.dataset.v === 'new') { if (confirm('Start a new chat? This one will be closed.')) post({ action: 'NEW' }, true); }
            else if (v.dataset.v === 'human') send('I\'d like to talk to a person, please.', 'HUMAN');
            else if (v.dataset.v === 'bot') post({ action: 'BOT' });
            else if (v.dataset.v === 'retry') { const t = v.dataset.text, a = v.dataset.action; v.closest('.vcc-m').remove(); send(t, a); }
            else if (v.dataset.v === 'chip') send(v.dataset.text);
        });
        box.querySelector('#vcc-f').onsubmit = (e) => { e.preventDefault(); const t = box.querySelector('#vcc-t'); const v = t.value.trim(); if (v) { t.value = ''; grow(t); send(v); } };
        box.querySelector('#vcc-t').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); box.querySelector('#vcc-f').requestSubmit(); } });
        box.querySelector('#vcc-t').addEventListener('input', (e) => grow(e.target));
        document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) { toggle(false); document.getElementById('vcc-btn').focus(); } });
    }
    function grow(t) { t.style.height = ''; if (t.scrollHeight > t.clientHeight) t.style.height = Math.min(120, t.scrollHeight + 3) + 'px'; }
    function remember(on) { try { if (on) localStorage.setItem(HUMAN, me); else localStorage.removeItem(HUMAN); } catch (e) { /* private mode */ } }
    function status() {
        const el = box.querySelector('#vcc-st');
        el.textContent = thread && thread.status === 'closed' ? 'This chat is closed. Write again to start a new one.' : !thread || thread.status === 'bot' ? 'Your assistant · a person can join' : thread.agent ? `${thread.agent} from The Virtual Circle is here` : 'Waiting for a person from our team…';
        const chips = box.querySelector('#vcc-chips');
        const empty = !box.querySelector('.vcc-m:not(.system):not(.hello)');
        const list = empty ? [lesson ? ['Explain this lesson simply', 'Explain the main ideas of this lesson simply, with an example.'] : null, lesson ? ['Quiz me on this lesson', 'Quiz me on this lesson, one question at a time.'] : null,
            ['What can I learn here?', 'What Suites are there, and what does each one teach?'], ['What have I unlocked?', 'What have I unlocked, and how am I doing so far?'], ['How do the Knowledge Checks work?', 'How do the Practicals and Knowledge Checks work?']].filter(Boolean) : [];
        // waiting for a person nobody has joined yet: the assistant can still help meanwhile
        if (thread && thread.status === 'human' && !thread.agent) { chips.innerHTML = '<button type="button" data-v="bot">Keep asking the assistant</button>'; return; }
        chips.innerHTML = list.map(([l, t]) => `<button type="button" data-v="chip" data-text="${esc(t)}">${esc(l)}</button>`).join('');
    }
    function add(msgs) {
        const log = box.querySelector('#vcc-log'), atEnd = log.scrollHeight - log.scrollTop - log.clientHeight < 60;
        let fresh = false;
        for (const m of msgs || []) {
            if (m.id && box.querySelector(`[data-id="${m.id}"]`)) continue;
            const d = document.createElement('div');
            d.className = 'vcc-m ' + (m.role === 'admin' ? 'admin' : m.role === 'user' ? 'user' : m.role === 'system' ? 'system' : 'bot');
            if (m.id) d.dataset.id = m.id;
            d.innerHTML = (m.role === 'admin' ? `<small>${esc(m.author || 'The Virtual Circle')}</small>` : m.role === 'bot' ? '<small>TVC Help</small>' : '') + fmt(m.text);
            const typing = log.querySelector('.vcc-typing');
            log.insertBefore(d, typing); fresh = true;
            if (m.id > lastId) lastId = m.id;
        }
        // (a look for replies that found none leaves the page where the reader put it)
        if (fresh && (atEnd || (msgs || []).some((m) => m.role === 'user'))) log.scrollTop = log.scrollHeight;
        status();
    }
    function hello() {
        const log = box.querySelector('#vcc-log');
        if (log.children.length) return;
        const d = document.createElement('div'); d.className = 'vcc-m bot hello';
        d.innerHTML = '<small>TVC Help</small>' + fmt(`Hi! I'm TVC Help, your assistant in the VA Bootcamp. Ask me about the Suites, your progress${lesson ? ', or this lesson (I can explain it or quiz you)' : ''}. For anything about payments, I'll bring in our team.`);
        log.appendChild(d);
        status();
    }
    async function load(seen) {
        try {
            const r = await fetch('/api/chat?since=' + lastId + (seen ? '&seen=1' : ''), { credentials: 'include', cache: 'no-store' });
            const d = await r.json();
            if (!d.success) return;
            thread = d.thread;
            // closed: only the badge. What came in is NOT counted as shown (lastId stays), so opening the chat shows it
            if (open) { const first = !lastId; add(d.messages); if (first) { const log = box.querySelector('#vcc-log'); log.scrollTop = log.scrollHeight; } } else badge(d.unread);
            remember(!!thread && (thread.status === 'human' || d.unread > 0));
        } catch (e) { /* the next look */ }
        schedule();
    }
    function badge(n) { const b = document.getElementById('vcc-btn'); let i = b.querySelector('i'); if (n > 0) { if (!i) { i = document.createElement('i'); b.appendChild(i); } i.textContent = n; } else if (i) i.remove(); }
    function schedule() {
        clearTimeout(timer);
        const human = thread && thread.status === 'human';
        if (document.hidden || (!human && !open)) return;
        timer = setTimeout(() => load(open), !open ? 30000 : human ? 5000 : 20000);
    }
    async function post(body, reset) {
        if (busy) { queue.push([body, reset]); return; } busy = true;
        const log = box.querySelector('#vcc-log');
        let typing = null;
        if (!['NEW', 'BOT'].includes(body.action) && (!thread || thread.status === 'bot')) { typing = document.createElement('div'); typing.className = 'vcc-typing'; typing.textContent = 'TVC Help is typing…'; log.appendChild(typing); log.scrollTop = log.scrollHeight; }
        try {
            const r = await fetch('/api/chat', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ lesson: lesson || undefined, page: location.pathname }, body, { mine: undefined })) });
            const d = await r.json().catch(() => ({}));
            if (typing) typing.remove();
            if (!r.ok || !d.success) { notSent(body, r.status === 401 ? 'You were signed out. Sign in again, then send it.' : d.error || 'That didn\'t send.'); return; }
            if (body.mine) body.mine.remove();   // (the saved copy takes its place)
            if (reset) { log.innerHTML = ''; lastId = 0; hello(); }
            thread = d.thread; add(d.messages); remember(!!thread && thread.status === 'human');
        } catch (e) { if (typing) typing.remove(); notSent(body, 'You seem to be offline.'); }
        finally { busy = false; schedule(); if (queue.length) post(...queue.shift()); }
    }
    // what they wrote is never lost: it stays, marked, with Send again
    function notSent(body, why) {
        const d = body.mine;
        if (!d) { add([{ role: 'system', text: why + ' Please try again.' }]); return; }
        d.classList.add('fail');
        d.insertAdjacentHTML('beforeend', `<small>${esc(why)} <button type="button" data-v="retry" data-action="${esc(body.action)}" data-text="${esc(body.text)}">Send again</button></small>`);
        const log = box.querySelector('#vcc-log'); log.scrollTop = log.scrollHeight;
    }
    function send(text, action) {
        add([{ role: 'user', text, id: 0 }]);
        const mine = [...box.querySelectorAll('.vcc-m.user:not([data-id])')].pop();
        post({ action: action || 'SEND', text, mine });
    }
    function toggle(force) {
        open = force === undefined ? !open : force;
        box.classList.toggle('open', open);
        if (open) { hello(); badge(0); load(true); setTimeout(() => box.querySelector('#vcc-t').focus(), 50); } else schedule();
    }
    document.addEventListener('visibilitychange', () => { if (document.hidden) clearTimeout(timer); else if (box && (open || (thread && thread.status === 'human'))) load(open); });

    async function start() {
        const u = await who();
        if (!u || u.userType !== 'Trainee') return;
        me = u.username || ''; build(); if (lesson) document.body.classList.add('vcc-deck'); status();
        // a chat a person has: check now for their replies (the badge)
        let human = null; try { human = localStorage.getItem(HUMAN); } catch (e) { /* none */ }
        if (human !== null && human === me) load(false);
        window.VCChat = { open: () => toggle(true) };
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
