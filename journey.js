// 🧭 A visitor's journey through this page, for "where do people stop?" (/visitors.html). Loaded by /visit.js on the public pages, the
// sign-up and sign-in pages, and the Training Hub and its lessons. What is kept, and what never is: functions/_journeys.js.
// It sends: seconds on the page while it is in view, how far down it was read, each part of the page seen, the words on a button or
// link that was pressed, the NAME of a form box that was reached (never what is in it) and the message a form showed.
// Nothing for a browser that asks not to be tracked (Global Privacy Control / Do Not Track). Once signed in: only the page and the lesson opened.
(function () {
    'use strict';
    if (window.VCJourney || !window.VCFunnel || navigator.globalPrivacyControl || navigator.doNotTrack === '1') return;
    window.VCJourney = true;
    const id = () => { try { return Array.from(crypto.getRandomValues(new Uint8Array(10)), (b) => b.toString(16).padStart(2, '0')).join(''); } catch (e) { return (Date.now().toString(36) + Math.random().toString(36).slice(2) + '00000000').slice(0, 20); } };
    const signedIn = () => { for (const s of ['sessionStorage', 'localStorage']) { try { const v = window[s].getItem('TVC_SESSION_V1'); if (v && v !== 'null') return true; } catch (e) { /* blocked */ } } return false; };
    // one visit: the pages opened in this browser with no more than 30 quiet minutes between them
    const KEY = 'tvc_visit'; let visit = '';
    const touch = () => { try { localStorage.setItem(KEY, JSON.stringify([visit, Date.now()])); } catch (e) { /* this page only */ } };
    try { const [v, at] = JSON.parse(localStorage.getItem(KEY) || '[]'); if (v && Date.now() - at < 1800000) visit = v; } catch (e) { /* a new one */ }
    visit = visit || id(); touch();

    const MAX = 80, pv = id(), acts = [], member = signedIn();
    let secs = 0, depth = 0, seen = 0, sent = 0, dirty = true, last = '';
    const clean = (t) => String(t || '').replace(/\s+/g, ' ').trim().slice(0, 80);
    function act(kind, what) {
        what = clean(what).slice(0, kind === 'error' ? 160 : 80); const k = kind + what;
        if (!what || acts.length >= MAX || k === last) return;   // (the same thing twice in a row is one thing)
        last = k; acts.push([acts.length, secs, kind, what]); dirty = true;
    }
    // leaving: the last word has to get out as the page closes
    function send(leaving) {
        if (!dirty) return;
        const body = JSON.stringify({ pv, visit, sid: VCFunnel.sid(), path: location.pathname, src: VCFunnel.src(), phone: innerWidth < 760 || !!(window.matchMedia && matchMedia('(pointer: coarse)').matches), member, secs, depth, sections: seen, acts: acts.slice(sent) });
        const upto = acts.length; dirty = false; touch();
        try {
            if (leaving && navigator.sendBeacon && navigator.sendBeacon('/api/journey', body)) { sent = upto; return; }
            fetch('/api/journey', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true, credentials: 'same-origin' }).then((r) => { if (r.ok) sent = Math.max(sent, upto); else if (r.status >= 500) dirty = true; }).catch(() => { dirty = true; });
        } catch (e) { /* never in the way */ }
    }
    let ticks = 0;
    setInterval(() => { if (document.hidden || secs >= 7200) return; secs++; ticks++; dirty = true;
        // soon after they arrive, then less and less often: a long read is a few requests, not hundreds
        if (ticks === 4 || ticks === 15 || (ticks > 15 && ticks % 30 === 0)) send(); }, 1000);
    document.addEventListener('visibilitychange', () => { if (document.hidden) send(true); });
    addEventListener('pagehide', () => send(true));

    if (member) { if (/^\/decks\/deck(\.html)?$/.test(location.pathname)) act('lesson', document.title || 'Lesson'); return; }

    const down = () => { const h = document.documentElement.scrollHeight; depth = Math.max(depth, h <= innerHeight + 4 ? 100 : Math.min(100, Math.round((scrollY + innerHeight) / h * 100))); };
    let due = 0; addEventListener('scroll', () => { if (!due) due = setTimeout(() => { due = 0; down(); dirty = true; }, 300); }, { passive: true });
    function parts() {
        down();
        const list = [...document.querySelectorAll('header, main > *, section, footer')].filter((s) => s.offsetHeight > 40 && !s.closest('dialog, nav, [aria-hidden="true"]') && !(s.parentElement && s.parentElement.closest('section, header, footer')));
        const name = (s) => clean(s.getAttribute('aria-label') || (s.querySelector('h1, h2, h3') || {}).textContent || (s.tagName === 'FOOTER' ? 'The foot of the page' : s.id));
        if (!window.IntersectionObserver) return;
        const io = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; io.unobserve(e.target); const n = name(e.target); if (n) { seen++; act('section', n); } }), { rootMargin: '0px 0px -35% 0px' });
        list.forEach((s) => io.observe(s));
    }
    if (document.readyState === 'complete') parts(); else addEventListener('load', parts);

    // a chat is a private talk: nothing in it is looked at, only that it was opened
    const quiet = (el) => el.closest('#tvl, #vcc');
    document.addEventListener('click', (e) => {
        const b = e.target.closest && e.target.closest('a[href], button, [role="button"], summary'); if (!b || quiet(b)) return;
        act(b.matches('.auth-submit') ? 'send' : 'press', b.getAttribute('aria-label') || b.innerText || b.title);
    }, true);
    document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.closest && e.target.closest('.field') && e.target.tagName === 'INPUT') act('send', 'Enter'); }, true);
    document.addEventListener('input', (e) => {
        const f = e.target; if (!f.matches || !f.matches('input, textarea, select') || quiet(f) || f.closest('[aria-hidden="true"]')) return;
        if (f.closest('.vl')) return act('popup', 'Started the "leave your email" form');   // (never mixed up with the sign-up form)
        const l = (f.labels && f.labels[0] && f.labels[0].cloneNode(true)) || null; if (l) l.querySelectorAll('span, input, textarea').forEach((x) => { if (x.tagName !== 'SPAN' || /optional/i.test(x.textContent)) x.remove(); });
        act('field', (l && l.textContent) || f.getAttribute('aria-label') || f.name || f.type);
    }, true);
    // the message a form answers with ("That username is already taken.")
    new MutationObserver((ms) => ms.forEach((m) => { const el = (m.target.nodeType === 1 ? m.target : m.target.parentElement); const x = el && el.closest('.auth-msg, .vl .msg');
        if (x && !quiet(x) && !/\b(success|info)\b/.test(x.className) && x.textContent.trim()) act(x.closest('.vl') ? 'popup' : 'error', x.textContent);
        m.addedNodes.forEach((n) => { if (n.nodeType === 1 && n.matches('dialog.vl-pop')) act('popup', 'The "leave your email" pop-up opened'); }); })).observe(document.body, { childList: true, subtree: true, characterData: true });
})();
