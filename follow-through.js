// 🔔 The "start here" strip on the course menu (programs.html): for a signed-in trainee who has not started yet. It sits
// directly under the welcome banner (#idx-welcome), says nothing the welcome already says, and has one button: the free lesson.
// The server decides who sees it (GET /api/follow-through: functions/_follow-through.js); ✕ puts it away for this sign-in.
// It asks sparingly: never for an admin or a visitor, and once a sign-in for a trainee the server says has started.
(function () {
    const CSS = '.idx-nudge{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:0 0 16px;padding:12px 16px;border-radius:var(--r-lg,16px);background:#fff6cf;border:1px solid #f3dc8a;color:var(--tvc-ink,#0f1b4d)}'
        + '.idx-nudge[hidden]{display:none}.idx-nudge p{flex:1 1 240px;min-width:0;margin:0;font-size:15px;line-height:1.45;font-weight:600}'
        + '.idx-nudge-go{flex:none;border:0;border-radius:999px;padding:10px 18px;font:inherit;font-size:14.5px;font-weight:800;cursor:pointer;background:var(--tvc-ink,#0f1b4d);color:var(--tvc-gold-text,#ffd24d)}'
        + '.idx-nudge-go:hover,.idx-nudge-go:focus-visible{filter:brightness(1.25)}'
        + '.idx-nudge-x{flex:none;width:34px;height:34px;border-radius:999px;border:1px solid rgba(15,27,77,.3);background:transparent;color:inherit;font-size:14px;cursor:pointer}'
        + '.idx-nudge-x:hover,.idx-nudge-x:focus-visible{background:rgba(15,27,77,.08)}';
    async function start() {
        const welcome = document.getElementById('idx-welcome');
        if (!welcome || document.getElementById('idx-nudge')) return;
        // who is signed in, as the page itself knows it (the server still decides: this only saves a request)
        let me = null;
        try { me = JSON.parse(sessionStorage.getItem('TVC_SESSION_V1') || localStorage.getItem('TVC_SESSION_V1') || 'null'); } catch (e) { me = null; }
        if (!me || me.userType !== 'Trainee' || !me.username) return;
        const none = 'tvc_nudge_none:' + me.username;
        try { if (sessionStorage.getItem(none)) return; } catch (e) { /* no storage: it asks each time */ }
        let d;
        try {
            const r = await fetch('/api/follow-through', { credentials: 'include', cache: 'no-store' });
            if (!r.ok) return;
            d = await r.json();
        } catch (e) { return; }
        if (!d || !d.success) return;
        if (!d.show) { if (!d.unsure) { try { sessionStorage.setItem(none, '1'); } catch (e) { /* asks again next time */ } } return; }
        const key = 'tvc_nudge_off:' + (d.key || '');
        try { if (sessionStorage.getItem(key)) return; } catch (e) { /* no storage: it just shows */ }
        const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);
        const box = document.createElement('div'); box.className = 'idx-nudge'; box.id = 'idx-nudge'; box.setAttribute('role', 'note');
        const p = document.createElement('p');
        p.textContent = 'Not started yet? Your free lesson, ' + (d.lesson || 'the first lesson') + ', is open now. It is short and costs nothing.';
        const go = document.createElement('button'); go.type = 'button'; go.className = 'idx-nudge-go'; go.id = 'idx-nudge-go'; go.textContent = 'Read the free lesson';
        go.addEventListener('click', function () {
            if (window.VCLessons && d.track) window.VCLessons.open(d.track, 'Your free lesson', Array.isArray(d.slugs) && d.slugs.length ? d.slugs : undefined);
        });
        const x = document.createElement('button'); x.type = 'button'; x.className = 'idx-nudge-x'; x.id = 'idx-nudge-x'; x.setAttribute('aria-label', 'Close this reminder'); x.textContent = '✕';
        x.addEventListener('click', function () { box.hidden = true; try { sessionStorage.setItem(key, '1'); } catch (e) { /* stays closed until the page is opened again */ } });
        box.append(p, go, x);
        welcome.insertAdjacentElement('afterend', box);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
