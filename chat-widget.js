/* 💬 The Help Chat (functions/api/chat.js): a chat button on every page for a signed-in learner. TVC Help (the assistant) answers
   questions about the portal, Suites and prices, the learner's own record, and, on a lesson, tutors them on it. Payments and
   anything it can't answer go to a person, who can take the chat over from the Chat Inbox (/chat-inbox.html); their replies
   show up here. Admins don't see this button (they answer from the Chat Inbox).
   Requests: none until the chat is opened; while a person has the chat, it checks for replies every 5 s when open and every
   30 s when closed (for the unread badge); otherwise the bot answers in the same request as the message. */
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

    function session() {
        try { if (typeof getSession === 'function') return getSession() || null; } catch (e) { /* app.js not here */ }
        try { return JSON.parse(sessionStorage.getItem('TVC_SESSION_V1') || localStorage.getItem('TVC_SESSION_V1') || 'null'); } catch (e) { return null; }
    }
    async function who() {
        const s = session();
        if (s && s.userType) return s;
        // The Simulators page and every simulator (they load simulators/sim.js) already ask /api/me once when the tab has no copy of
        // the person: use that answer. This file can run before sim.js has, so let the page finish loading its scripts first.
        if (document.readyState === 'loading') await new Promise((ok) => document.addEventListener('DOMContentLoaded', ok, { once: true }));
        if (typeof Sim !== 'undefined' && Sim.ready) { const p = await Sim.ready; return p && p.userType ? p : { userType: '' }; }
        try { const c = sessionStorage.getItem('TVC_CHAT_ME'); if (c) return JSON.parse(c); } catch (e) { /* none */ }
        try {
            const r = await fetch('/api/me', { credentials: 'include', cache: 'no-store' });
            const d = r.ok ? await r.json() : null, u = d && d.success ? d.user : { userType: '' };
            try { sessionStorage.setItem('TVC_CHAT_ME', JSON.stringify(u)); } catch (e) { /* private mode */ }
            return u;
        } catch (e) { return null; }
    }

    const CSS = `
    #vcc-btn{position:fixed;right:18px;bottom:18px;z-index:2147480000;display:flex;align-items:center;gap:8px;border:0;border-radius:999px;padding:12px 18px 12px 14px;cursor:pointer;
      font:800 14px 'Plus Jakarta Sans',system-ui,sans-serif;color:#0f1b4d;background:linear-gradient(180deg,#fde7b0,#f5c451 50%,#e0a43a);box-shadow:0 10px 30px rgba(15,27,77,.3)}
    #vcc-btn svg{width:20px;height:20px}
    #vcc-btn i{position:absolute;top:-4px;right:-2px;min-width:20px;height:20px;padding:0 5px;border-radius:999px;background:#b42318;color:#fff;font:800 11px/20px system-ui,sans-serif;font-style:normal;text-align:center}
    #vcc{position:fixed;right:18px;bottom:84px;z-index:2147480001;width:380px;max-width:calc(100vw - 24px);height:min(600px,calc(100vh - 110px));display:none;flex-direction:column;
      background:#fff;border-radius:20px;overflow:hidden;box-shadow:0 30px 80px rgba(15,27,77,.35);font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0f1b4d}
    #vcc.open{display:flex}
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
    .vcc-typing{align-self:flex-start;font-size:12px;font-weight:700;color:#434d74}
    .vcc-chips{display:flex;flex-wrap:wrap;gap:6px;padding:0 14px 8px;background:#fffcf0}
    .vcc-chips button{border:1.5px solid #d9d4f0;background:#fff;border-radius:999px;padding:7px 11px;font:700 12.5px 'Plus Jakarta Sans',system-ui,sans-serif;color:#0f1b4d;cursor:pointer}
    .vcc-in{display:flex;gap:8px;padding:10px;border-top:1px solid #eee;background:#fff}
    .vcc-in textarea{flex:1;resize:none;height:42px;max-height:120px;padding:10px 12px;border:1.5px solid #d9d4f0;border-radius:14px;font:600 14px 'Plus Jakarta Sans',system-ui,sans-serif;color:#0f1b4d}
    .vcc-in textarea:focus{outline:none;border-color:#2545d3}
    .vcc-in button{border:0;border-radius:14px;padding:0 14px;font:800 13px system-ui,sans-serif;background:#0f1b4d;color:#fff;cursor:pointer}
    .vcc-in button:disabled{opacity:.5}
    .vcc-foot{padding:0 12px 10px;font-size:11px;color:#434d74;background:#fff;text-align:center}
    body.vcc-deck #vcc-btn{bottom:74px}body.vcc-deck #vcc{bottom:140px;height:min(560px,calc(100vh - 170px))}
    @media (max-width:520px){#vcc{right:0;left:0;bottom:0;width:100%;max-width:100%;height:calc(100vh - 60px);border-radius:20px 20px 0 0}#vcc-btn{right:12px;bottom:12px}}`;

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
            else if (v.dataset.v === 'new') { if (confirm('Start a new chat? This one is closed.')) post({ action: 'NEW' }, true); }
            else if (v.dataset.v === 'human') post({ action: 'HUMAN', text: 'I\'d like to talk to a person, please.' });
            else if (v.dataset.v === 'chip') send(v.dataset.text);
        });
        box.querySelector('#vcc-f').onsubmit = (e) => { e.preventDefault(); const t = box.querySelector('#vcc-t'); const v = t.value.trim(); if (v) { t.value = ''; send(v); } };
        box.querySelector('#vcc-t').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); box.querySelector('#vcc-f').requestSubmit(); } });
        document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) toggle(false); });
    }
    function status() {
        const el = box.querySelector('#vcc-st');
        el.textContent = !thread || thread.status === 'bot' ? 'Your assistant · a person can join' : thread.agent ? `${thread.agent} from The Virtual Circle is here` : 'Waiting for a person from our team…';
        const chips = box.querySelector('#vcc-chips');
        const empty = !box.querySelector('.vcc-m:not(.system):not(.hello)');
        const list = empty ? [lesson ? ['Explain this lesson simply', 'Explain the main ideas of this lesson simply, with an example.'] : null, lesson ? ['Quiz me on this lesson', 'Quiz me on this lesson, one question at a time.'] : null,
            ['What can I learn here?', 'What Suites are there, and what does each one teach?'], ['What have I unlocked?', 'What have I unlocked, and how am I doing so far?'], ['How do the Knowledge Checks work?', 'How do the Practicals and Knowledge Checks work?']].filter(Boolean) : [];
        chips.innerHTML = list.map(([l, t]) => `<button type="button" data-v="chip" data-text="${esc(t)}">${esc(l)}</button>`).join('');
    }
    function add(msgs) {
        const log = box.querySelector('#vcc-log');
        for (const m of msgs || []) {
            if (m.id && box.querySelector(`[data-id="${m.id}"]`)) continue;
            const d = document.createElement('div');
            d.className = 'vcc-m ' + (m.role === 'admin' ? 'admin' : m.role === 'user' ? 'user' : m.role === 'system' ? 'system' : 'bot');
            if (m.id) d.dataset.id = m.id;
            d.innerHTML = (m.role === 'admin' ? `<small>${esc(m.author || 'The Virtual Circle')}</small>` : m.role === 'bot' ? '<small>TVC Help</small>' : '') + fmt(m.text);
            log.appendChild(d);
            if (m.id > lastId) lastId = m.id;
        }
        log.scrollTop = log.scrollHeight;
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
            if (open) add(d.messages); else { if (d.messages && d.messages.length) lastId = Math.max(lastId, ...d.messages.map((m) => m.id)); badge(d.unread); }
            try { sessionStorage.setItem('TVC_CHAT_HUMAN', thread && thread.status === 'human' ? '1' : ''); } catch (e) { /* private mode */ }
            schedule();
        } catch (e) { /* try again later */ }
    }
    function badge(n) { const b = document.getElementById('vcc-btn'); let i = b.querySelector('i'); if (n > 0) { if (!i) { i = document.createElement('i'); b.appendChild(i); } i.textContent = n; } else if (i) i.remove(); }
    function schedule() {
        clearTimeout(timer);
        const human = thread && thread.status === 'human';
        if (!human || document.hidden) return;
        timer = setTimeout(() => load(open), open ? 5000 : 30000);
    }
    async function post(body, reset) {
        if (busy) return; busy = true;
        const log = box.querySelector('#vcc-log'), btn = box.querySelector('#vcc-s');
        btn.disabled = true;
        let typing = null;
        if (body.action !== 'NEW' && (!thread || thread.status === 'bot')) { typing = document.createElement('div'); typing.className = 'vcc-typing'; typing.textContent = 'TVC Help is typing…'; log.appendChild(typing); log.scrollTop = log.scrollHeight; }
        try {
            const r = await fetch('/api/chat', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ lesson: lesson || undefined, page: location.pathname }, body)) });
            const d = await r.json().catch(() => ({}));
            if (typing) typing.remove();
            if (!r.ok || !d.success) { add([{ role: 'system', text: d.error || 'That didn\'t send. Please try again.' }]); return; }
            if (reset) { log.innerHTML = ''; lastId = 0; hello(); }
            thread = d.thread; add(d.messages); schedule();
        } catch (e) { if (typing) typing.remove(); add([{ role: 'system', text: 'You seem to be offline. Please try again.' }]); }
        finally { busy = false; btn.disabled = false; }
    }
    function send(text) { add([{ role: 'user', text, id: 0 }]); const last = box.querySelector('#vcc-log').lastElementChild; post({ action: 'SEND', text }).then(() => { if (last && !last.dataset.id) last.remove(); }); }
    function toggle(force) {
        open = force === undefined ? !open : force;
        box.classList.toggle('open', open);
        if (open) { hello(); badge(0); load(true); setTimeout(() => box.querySelector('#vcc-t').focus(), 50); } else schedule();
    }
    document.addEventListener('visibilitychange', () => { if (!document.hidden) schedule(); });

    async function start() {
        const u = await who();
        if (!u || u.userType !== 'Trainee') return;
        build(); if (lesson) document.body.classList.add('vcc-deck'); status();
        // a chat a person has: check now for their replies (the badge)
        let human = ''; try { human = sessionStorage.getItem('TVC_CHAT_HUMAN') || ''; } catch (e) { /* none */ }
        if (human) load(false);
        window.VCChat = { open: () => toggle(true) };
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
