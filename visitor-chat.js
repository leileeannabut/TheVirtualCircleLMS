/* 💬 Live chat for visitors (functions/api/visitor-chat.js): "Chat with us" on the public pages, for someone who is not signed in.
   It goes to a person on the team, who answers from the Chat Inbox; replies show up here. Loaded by pwa.js.
   A signed-in learner has the Help Chat instead (chat-widget.js), so nothing shows for them.
   Requests: none until the chat is opened, or until this browser has a chat; then every 5 s when open and 30 s when closed. */
(function () {
    'use strict';
    if (window.TVCVisitorChat || window.VCChat) return;
    let stored = false;
    try { const s = sessionStorage.getItem('TVC_SESSION_V1') || localStorage.getItem('TVC_SESSION_V1'); stored = !!s && s !== 'null'; } catch (e) { /* private mode */ }
    window.TVCVisitorChat = true;
    const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const HAS = 'TVC_VISITOR_CHAT';   // this browser has a chat: look for replies (the chat itself is behind an HttpOnly cookie)
    const has = () => { try { return !!localStorage.getItem(HAS); } catch (e) { return false; } };
    let thread = null, lastId = 0, open = false, timer = null, busy = false, btn, box;
    const $ = (sel) => box.querySelector(sel);

    const CSS = `
    #tvl-btn{position:fixed;right:18px;bottom:18px;z-index:9998;display:flex;align-items:center;gap:8px;border:0;border-radius:999px;padding:12px 18px 12px 14px;cursor:pointer;
      font:800 14px 'Plus Jakarta Sans',system-ui,sans-serif;color:#0f1b4d;background:linear-gradient(180deg,#fde7b0,#f5c451 50%,#e0a43a);box-shadow:0 10px 30px rgba(15,27,77,.3)}
    #tvl-btn svg{width:20px;height:20px}
    #tvl-btn i{position:absolute;top:-4px;right:-2px;min-width:20px;height:20px;box-sizing:border-box;padding:0 5px;border-radius:999px;background:#b42318;color:#fff;font:800 11px/20px system-ui,sans-serif;text-align:center}
    #tvl-btn:focus-visible,#tvl button:focus-visible{outline:3px solid #2545d3;outline-offset:2px}
    #tvl{position:fixed;right:18px;bottom:80px;z-index:10000;width:370px;max-width:calc(100vw - 24px);height:min(540px,calc(100vh - 100px));display:none;flex-direction:column;box-sizing:border-box;
      background:#fff;border-radius:20px;overflow:hidden;box-shadow:0 30px 80px rgba(15,27,77,.35);font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0f1b4d;text-align:left}
    #tvl.open{display:flex}#tvl *{box-sizing:border-box}#tvl [hidden]{display:none!important}
    .tvl-top{display:flex;align-items:center;gap:10px;padding:14px;background:linear-gradient(135deg,#0f1b4d,#2545d3);color:#fff;border-bottom:3px solid #f5c451}
    .tvl-top img{width:36px;height:36px;border-radius:50%;object-fit:cover;background:#fff}
    .tvl-top div{flex:1;min-width:0}.tvl-top b{display:block;font-size:15px;color:#fff}.tvl-top small{display:block;font-size:12px;color:#d6dcff;font-weight:600}
    .tvl-top button{border:0;background:rgba(255,255,255,.14);color:#fff;border-radius:10px;width:36px;height:36px;font:700 14px system-ui,sans-serif;cursor:pointer}
    .tvl-log{flex:1;overflow:auto;padding:14px;background:#fffcf0;display:flex;flex-direction:column;gap:8px}
    .tvl-m{max-width:86%;padding:10px 12px;border-radius:14px;font-size:14px;line-height:1.5;overflow-wrap:anywhere;white-space:pre-wrap}
    .tvl-m.user{align-self:flex-end;background:#2545d3;color:#fff;border-bottom-right-radius:4px}
    .tvl-m.admin{align-self:flex-start;background:#fff;border:1px solid #e2dcf7;border-bottom-left-radius:4px}
    .tvl-m small{display:block;font-size:11px;font-weight:800;color:#5b3fc4;margin-bottom:2px}
    .tvl-m.system{align-self:center;max-width:95%;color:#434d74;font-size:12.5px;font-weight:700;text-align:center;padding:2px 8px}
    #tvl form{padding:10px;border-top:1px solid #eee;background:#fff;margin:0}
    .tvl-who{display:grid;gap:8px;margin-bottom:8px}.tvl-who label{font-size:12px;font-weight:700;color:#434d74}
    #tvl input,#tvl textarea{display:block;width:100%;padding:10px 12px;border:1.5px solid #d9d4f0;border-radius:12px;font:600 16px 'Plus Jakarta Sans',system-ui,sans-serif;color:#0f1b4d;background:#fff;margin:2px 0 0}
    #tvl input:focus,#tvl textarea:focus{outline:none;border-color:#2545d3}
    .tvl-row{display:flex;gap:8px}.tvl-row textarea{flex:1;resize:none;height:46px}
    .tvl-row button{border:0;border-radius:12px;padding:0 16px;font:800 14px system-ui,sans-serif;background:#0f1b4d;color:#fff;cursor:pointer}.tvl-row button:disabled{opacity:.5}
    .tvl-err{color:#b42318;font-size:12.5px;font-weight:700;margin:0 0 6px}
    .tvl-trap{position:absolute;left:-9999px}
    @media (max-width:520px){#tvl{right:0;left:0;bottom:0;width:100%;max-width:100%;height:calc(100vh - 60px);height:calc(100dvh - 60px);border-radius:20px 20px 0 0}#tvl-btn{right:12px;bottom:12px}}
    body:has(#tvc-app) #tvl-btn{bottom:110px}@media print{#tvl,#tvl-btn{display:none!important}}`;

    function build() {
        const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
        btn = document.createElement('button'); btn.id = 'tvl-btn'; btn.type = 'button'; btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'tvl');
        btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1.1-4.4A8 8 0 1 1 21 12z"/></svg>Chat with us';
        box = document.createElement('div'); box.id = 'tvl'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Live chat');
        box.innerHTML = `<div class="tvl-top"><img src="/img/virtual-circle-mark.png" alt=""><div><b>The Virtual Circle</b><small id="tvl-st"></small></div><button type="button" id="tvl-x" aria-label="Close the chat">✕</button></div>
            <div class="tvl-log" id="tvl-log" aria-live="polite"></div>
            <form id="tvl-f" novalidate><p class="tvl-err" id="tvl-e" role="alert" hidden></p>
              <div class="tvl-who" id="tvl-who"><label>Your name<input id="tvl-n" maxlength="60" autocomplete="name"></label><label>Your email (so we can reply if you leave)<input id="tvl-m" type="email" maxlength="254" autocomplete="email"></label></div>
              <input class="tvl-trap" id="tvl-w" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
              <div class="tvl-row"><textarea id="tvl-t" maxlength="1000" placeholder="Write a message…" aria-label="Your message"></textarea><button type="submit" id="tvl-s">Send</button></div></form>`;
        document.body.appendChild(btn); document.body.appendChild(box);
        btn.onclick = () => toggle(); $('#tvl-x').onclick = () => { toggle(false); btn.focus(); };
        $('#tvl-f').onsubmit = (e) => { e.preventDefault(); send(); };
        $('#tvl-t').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); } });
        document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) { toggle(false); btn.focus(); } });
        add([{ role: 'admin', author: 'The Virtual Circle', text: 'Hi! Questions about our training, prices or hiring a VA? Send us a message and a person from our team will reply here.' }]);
    }
    function status() {
        $('#tvl-st').textContent = !thread ? 'A real person will reply' : thread.status === 'closed' ? 'This chat is closed. Write again to reopen it.' : thread.agent ? thread.agent + ' is here' : 'Waiting for our team…';
        $('#tvl-who').hidden = !!thread;
    }
    function add(msgs) {
        const log = $('#tvl-log');
        for (const m of msgs || []) {
            if (m.id && log.querySelector(`[data-id="${Number(m.id)}"]`)) continue;
            const d = document.createElement('div'); d.className = 'tvl-m ' + (['user', 'admin'].includes(m.role) ? m.role : 'system');
            if (m.id) d.dataset.id = m.id;
            d.innerHTML = (m.role === 'admin' ? `<small>${esc(m.author || 'The Virtual Circle')}</small>` : '') + esc(m.text);
            log.appendChild(d); if (m.id > lastId) lastId = m.id;
        }
        log.scrollTop = log.scrollHeight; status();
    }
    function badge(n) { let i = btn.querySelector('i'); if (n > 0) { if (!i) { i = document.createElement('i'); btn.appendChild(i); } i.textContent = n; } else if (i) i.remove(); }
    function err(t) { const e = $('#tvl-e'); e.hidden = !t; e.textContent = t || ''; }
    async function load() {
        const seen = open;
        try {
            const r = await fetch('/api/visitor-chat?since=' + (seen ? lastId : 0) + (seen ? '&seen=1' : ''), { credentials: 'same-origin', cache: 'no-store' }), d = await r.json();
            if (d.success) {
                thread = d.thread;
                if (!thread) { try { localStorage.removeItem(HAS); } catch (e) { /* none */ } }
                if (seen) add(d.messages); else badge(d.unread);
                status();
            }
        } catch (e) { /* the next look */ }
        schedule();
    }
    function schedule() { clearTimeout(timer); if (!document.hidden && has() && !(thread && thread.status === 'closed')) timer = setTimeout(load, open ? 5000 : 30000); }
    async function send() {
        const ta = $('#tvl-t'), text = ta.value.trim(), name = $('#tvl-n').value.trim(), email = $('#tvl-m').value.trim();
        if (busy) return;
        if (!thread && !name) { err('Please enter your name.'); $('#tvl-n').focus(); return; }
        if (!thread && !/^\S+@\S+\.\S+$/.test(email)) { err('Please enter a valid email address.'); $('#tvl-m').focus(); return; }
        if (!text) { ta.focus(); return; }
        busy = true; $('#tvl-s').disabled = true; err('');
        try {
            const r = await fetch('/api/visitor-chat', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, email, text, page: location.pathname, website: $('#tvl-w').value }) });
            const d = await r.json().catch(() => ({}));
            if (!r.ok || !d.success) { if (d.needDetails) { thread = null; status(); } err(d.error || 'That didn\'t send. Please try again.'); return; }
            try { localStorage.setItem(HAS, '1'); } catch (e) { /* private mode */ }
            ta.value = ''; thread = d.thread; add(d.messages);
        } catch (e) { err('You seem to be offline. Please try again.'); }
        finally { busy = false; $('#tvl-s').disabled = false; schedule(); }
    }
    function toggle(force) {
        open = force === undefined ? !open : force;
        box.classList.toggle('open', open); btn.setAttribute('aria-expanded', String(open));
        if (!open) { schedule(); return; }
        badge(0); if (has()) load();
        setTimeout(() => $(thread || has() ? '#tvl-t' : '#tvl-n').focus(), 50);
    }
    document.addEventListener('visibilitychange', () => { if (!document.hidden && box && has()) load(); });
    async function start() {
        // a sign-in remembered by this browser may have ended: only someone really signed in goes without this chat
        if (stored) try { const r = await fetch('/api/me', { credentials: 'include', cache: 'no-store' }); if (r.status !== 401) return; } catch (e) { return; }
        build(); if (has()) load();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
