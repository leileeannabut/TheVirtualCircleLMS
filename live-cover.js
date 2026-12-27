// 🛑 What an administrator can put over a trainee's screen, on any page: "Pause All Activity" and the full-screen Alert.
// portal.js loads this and hands over what /api/live said (window.tvcLiveCover, or __tvcLive before it has loaded). A page
// without portal.js (a lesson, the community chat) loads it by itself, and then it asks /api/live once a minute while the tab
// is in view. Only a signed-in trainee ever sees either one: an administrator keeps their own screen (they have to be able to
// resume), and a signed-out visitor has nothing to pause.
(function () {
    'use strict';
    if (window.tvcLiveCover) return;
    const DISMISSED = 'TVC_ALERT_DISMISSED_ID', EVERY = 60000;
    const trainee = () => {
        try { const raw = sessionStorage.getItem('TVC_SESSION_V1') || localStorage.getItem('TVC_SESSION_V1'); const s = raw && raw !== 'null' ? JSON.parse(raw) : null; return !!s && s.userType === 'Trainee'; }
        catch (e) { return false; }
    };
    const store = { get: () => { try { return localStorage.getItem(DISMISSED); } catch (e) { return null; } }, set: (v) => { try { localStorage.setItem(DISMISSED, v); } catch (e) { /* this page only */ } } };
    let dismissed = null, shownId = null, timer = null, held = [], back = null;

    const CSS = `.tvc-cover{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:14px;text-align:center;padding:28px 20px;box-sizing:border-box;overflow:auto;color:#fff;font-family:'Plus Jakarta Sans',system-ui,-apple-system,'Segoe UI',sans-serif}
.tvc-cover h2{margin:0;font-size:clamp(20px,5vw,28px);line-height:1.3;color:#fff}.tvc-cover p{margin:0;max-width:440px;font-size:15px;line-height:1.6;color:#e8ecff;overflow-wrap:anywhere}
.tvc-cover .big{font-size:clamp(19px,4.6vw,27px);font-weight:800;line-height:1.4;max-width:680px;color:#fff;white-space:pre-wrap}
.tvc-cover img{max-width:min(100%,640px);max-height:40vh;border-radius:10px}.tvc-cover .tag{font-size:12px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;border:1px solid rgba(255,255,255,.6);border-radius:999px;padding:5px 14px}
.tvc-cover button{font:inherit;font-size:15px;font-weight:800;color:#0f1b4d;background:#fff;border:0;border-radius:10px;padding:12px 28px;min-height:44px;cursor:pointer}.tvc-cover button:focus-visible{outline:3px solid #f5b915;outline-offset:3px}`;
    function make(id, label) {
        if (!document.getElementById('tvc-cover-css')) { const st = document.createElement('style'); st.id = 'tvc-cover-css'; st.textContent = CSS; document.head.appendChild(st); }
        const el = document.createElement('div'); el.id = id; el.className = 'tvc-cover'; el.tabIndex = -1;
        el.setAttribute('role', 'alertdialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', label);
        return el;
    }
    // the page under a cover can't be clicked, typed in or tabbed to; everything on it stays as it was
    function hold() {
        const top = document.querySelector('.tvc-cover'); if (!top) return;
        if (!held.length) back = document.activeElement;
        [...document.body.children].forEach((x) => { if (!x.classList.contains('tvc-cover') && !x.inert) { x.inert = true; held.push(x); } });
        document.querySelectorAll('video, audio').forEach((m) => { try { if (!m.paused) m.pause(); } catch (e) { /* not playing */ } });
        try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) { /* no voice */ }
    }
    function release() {
        if (document.querySelector('.tvc-cover')) return;
        held.forEach((x) => { x.inert = false; }); held = [];
        try { if (back && back.focus && back.isConnected) back.focus({ preventScroll: true }); } catch (e) { /* gone */ }
        back = null;
    }
    const drop = (id) => { const el = document.getElementById(id); if (el) { el.remove(); release(); } };

    function pause(state) {
        const on = !!(state && state.paused && !state.locked) && trainee(), text = (state && state.pausedMessage) || 'Your work and progress are safe. This screen goes away by itself when training resumes.';
        let el = document.getElementById('tvc-cover-pause');
        if (!on) { drop('tvc-cover-pause'); return; }
        if (!el) {
            el = make('tvc-cover-pause', 'Training is paused'); el.style.background = 'rgba(15,27,77,.95)';
            el.innerHTML = '<div aria-hidden="true" style="font-size:40px;line-height:1">⏸</div><h2>Training is paused</h2><p></p>';
            document.body.appendChild(el); hold(); el.focus({ preventScroll: true });
        }
        const p = el.querySelector('p'); if (p.textContent !== text) p.textContent = text;
        hold();
    }
    function close(id) { clearTimeout(timer); timer = null; dismissed = String(id); store.set(String(id)); drop('tvc-cover-alert'); shownId = null; }
    // → true when this alert is put up now (portal.js plays its sound then)
    function alertNow(a) {
        const on = !!(a && a.active) && trainee(), id = a && String(a.id);
        if (!on || dismissed === id || store.get() === id) { clearTimeout(timer); timer = null; drop('tvc-cover-alert'); shownId = null; return false; }
        if (shownId === id) { hold(); return false; }
        drop('tvc-cover-alert'); shownId = id;
        const el = make('tvc-cover-alert', 'Message from The Virtual Circle');
        el.style.background = /^#[0-9a-f]{6}$/i.test(a.bgColor || '') ? a.bgColor + 'f2' : '#b91c1cf2';
        el.innerHTML = '<span class="tag">Alert</span><img alt="" hidden><div class="big"></div><button type="button">OK, got it</button>';
        el.querySelector('.big').textContent = a.text || '';
        if (/^(data:image\/|https:\/\/|\/)/.test(a.image || '')) { const im = el.querySelector('img'); im.src = a.image; im.hidden = false; }
        el.querySelector('button').addEventListener('click', () => close(id));
        el.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(id); });
        document.body.appendChild(el); hold(); el.querySelector('button').focus({ preventScroll: true });
        // a timed alert stays up for its own time on every screen, whenever that screen first saw it
        if (a.durationSeconds > 0) timer = setTimeout(() => close(id), Math.min(a.durationSeconds, 86400) * 1000);
        return true;
    }
    window.tvcLiveCover = { pause, alert: alertNow };

    if (window.__tvcLive) { pause(window.__tvcLive.site); alertNow(window.__tvcLive.alert); return; }
    if (window.__tvcPortal) return;   // portal.js asks /api/live on this page
    let at = 0;
    async function ask() {
        if (document.hidden || !trainee()) return;
        at = Date.now();
        try { const d = await (await fetch('/api/live', { credentials: 'include' })).json(); if (d && d.success) { pause(d.siteState); alertNow(d.alert); } } catch (e) { /* next time */ }
    }
    const start = () => { ask(); setInterval(() => { if (Date.now() - at >= EVERY - 1000) ask(); }, EVERY); document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - at > 20000) ask(); }); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
