// 🟢 Tells the Portal which page a signed-in person is on, the step they reached and whether they are using it, so "Online
// now" is true and an administrator can see where a trainee stopped (functions/_presence.js, live.html). It sends the page,
// the step, the seconds in use and the names of the buttons pressed. It never sends what someone types.
// app.js loads it where it is on the page and sends it with its own heartbeat; a lesson and the few pages without app.js
// load it themselves, and then it sends the heartbeat.
(function () {
    'use strict';
    if (window.TVCPresence || window.top !== window) return;   // (a preview inside another page is nobody's visit)
    const IDLE_MS = 3 * 60000, BEAT_MS = 30000;
    const visit = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, '0')).join('');
    const session = () => { try { const raw = sessionStorage.getItem('TVC_SESSION_V1') || localStorage.getItem('TVC_SESSION_V1'); return raw && raw !== 'null' ? JSON.parse(raw) : null; } catch (e) { return null; } };
    let used = Date.now(), secs = 0, tick = Date.now(), sent = 0, last = '', soon = null, gone = false;
    const acts = [];
    const playing = () => [...document.querySelectorAll('video, audio')].some((m) => !m.paused && !m.ended);
    const active = () => !document.hidden && (Date.now() - used < IDLE_MS || playing());
    const count = () => { const now = Date.now(); if (active()) secs += Math.min(now - tick, 5000) / 1000; tick = now; };
    setInterval(count, 2000);
    const text = (el) => String((el && (el.getAttribute && el.getAttribute('aria-label') || el.textContent)) || '').replace(/\s+/g, ' ').trim();
    function where() {
        const n = document.getElementById('dk-count');
        if (n) {   // a lesson: its name and the slide
            const m = /^(\d+) \/ (\d+)/.exec(text(n)), h = [...document.querySelectorAll('#dk-stage h1, #dk-stage h2')].find((x) => x.getClientRects().length && getComputedStyle(x).visibility !== 'hidden' && !x.closest('[aria-hidden="true"], .kc, [hidden]'));
            return { label: text(document.getElementById('dk-name')) || document.title, step: m && m[2] !== '0' ? `Slide ${m[1]} of ${m[2]}` + (h ? ': ' + text(h).slice(0, 70) : '') : '' };
        }
        let view = ''; try { view = typeof __currentViewLabel === 'string' ? __currentViewLabel : ''; } catch (e) { /* no app.js here */ }
        const title = document.title.split(/\s[|·—–]\s/)[0].trim(), dlg = [...document.querySelectorAll('[role="dialog"], [aria-modal="true"], dialog[open]')].find((d) => d.offsetParent !== null || getComputedStyle(d).position === 'fixed' && d.getClientRects().length);
        return { label: title || view, step: dlg ? 'Open: ' + (dlg.getAttribute('aria-label') || text(dlg.querySelector('h1, h2, h3'))).slice(0, 80) : view && view !== title ? view : '' };
    }
    function now(state) {
        count();
        const w = where();
        return { visit, page: location.pathname + location.search, label: w.label, step: w.step, state: state || (active() ? 'active' : 'idle'), secs: Math.round(secs), acts, device: matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820 ? 'Phone' : 'Computer' };
    }
    const body = (state) => { const s = session() || {}; return JSON.stringify({ fullName: s.fullName || s.username, currentCase: where().label, presence: now(state) }); };
    function beat() {
        if (!session() || document.prerendering) return;   // (a page built ahead of a click is nobody's place yet: portal-nav.js)
        sent = Date.now(); last = JSON.stringify([where(), active()]); gone = false;
        if (typeof window.__sendHeartbeat === 'function') { window.__sendHeartbeat(); return; }
        fetch('/api/heartbeat', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: body(), keepalive: true }).catch(() => {});
    }
    // a change worth telling (another slide, a window opened, coming back, going away) goes at once, but not more than every 4 seconds
    function changed() {
        if (JSON.stringify([where(), active()]) === last) return;
        clearTimeout(soon); soon = setTimeout(beat, Math.max(300, 4000 - (Date.now() - sent)));
    }
    ['pointerdown', 'keydown', 'wheel', 'touchmove', 'scroll'].forEach((e) => addEventListener(e, () => { count(); used = Date.now(); }, { passive: true, capture: true }));
    document.addEventListener('click', (e) => {
        const el = e.target && e.target.closest && e.target.closest('button, a[href], [role="button"], summary');
        if (el && !el.closest('#vcc, #vcc-btn, [data-private]') && acts.length < 40) { const t = text(el).slice(0, 60); if (t && t !== acts[acts.length - 1]) acts.push(t); }
        setTimeout(changed, 350);
    }, true);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) used = Date.now(); else if (gone) return; beat(); });   // (closing: 'left' is already sent)
    addEventListener('pagehide', () => {
        if (gone || document.prerendering || !session()) return; gone = true;
        try { navigator.sendBeacon('/api/heartbeat', new Blob([body('left')], { type: 'application/json' })); } catch (e) { /* it reads as away a little later */ }
    });
    addEventListener('pageshow', (e) => { if (e.persisted) { used = Date.now(); beat(); } });
    document.addEventListener('prerenderingchange', () => { used = tick = Date.now(); secs = 0; beat(); });   // (and now they are on it)
    setInterval(changed, 5000);
    window.TVCPresence = { now, beat };
    const start = () => { beat(); if (typeof window.__sendHeartbeat !== 'function') setInterval(() => { if (Date.now() - sent >= BEAT_MS - 1000) beat(); }, BEAT_MS); };
    if (document.readyState === 'complete') start(); else addEventListener('load', () => setTimeout(start, 200));
})();
