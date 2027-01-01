// 👀 Counts this visit (functions/api/visits.js) and, on public pages, asks the visitor to leave their email (functions/api/lead.js).
// Load it after /funnel.js, which owns the browser's random id and first source:
//   <script src="/visit.js" defer></script>                             counts the page, asks nothing
//   <script src="/visit.js" defer data-form="va" data-popup></script>   + the form near the end of the page and the pop-up on leaving
//   data-form="va"      wants to train: gets a free first lesson
//   data-form="client"  wants to hire: tells us what they need
//   data-form="none"    with data-popup="client": the pop-up only (the page has its own form)
//   data-before="#id"   where the form goes (default: before the page's footer, or after its <main>)
//   data-quiet          a signed-in page (the simulators, the chat): counts it without funnel.js and keeps nothing in the browser
// The pop-up opens at most once every 14 days, never for somebody signed in, never after a form on the page was sent or is being
// filled in, and never twice on one page.
(function () {
    'use strict';
    const me = document.currentScript;
    if (window.VCVisit || !me) return;
    const ls = { get: (k) => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* blocked */ } } };
    // (quiet: the id and source this browser already has from the public pages, or an id for this one visit; nothing is written)
    const F = 'quiet' in me.dataset ? { sid: () => (/^[A-Za-z0-9_-]{12,40}$/.test(ls.get('tvc_fsid')) ? ls.get('tvc_fsid') : 'q' + Array.from({ length: 3 }, () => Math.random().toString(36).slice(2, 9).padEnd(7, '0')).join('')), src: () => ls.get('tvc_fsrc') || 'direct' } : window.VCFunnel;
    if (!F) return;
    window.VCVisit = true;
    const seen = () => { try {
        fetch('/api/visits', { method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true, credentials: 'same-origin',
            body: JSON.stringify({ path: location.pathname, sid: F.sid(), src: F.src() }) }).catch(() => {});
    } catch (e) { /* never in the way */ } };
    if (document.prerendering) document.addEventListener('prerenderingchange', seen, { once: true }); else seen();   // (built ahead of a click: counted only if it is opened)

    // 🧭 how far this visit gets, and where it stops (journey.js); and a line that says so, at the foot of the page
    if (!('quiet' in me.dataset)) {
        const j = document.createElement('script'); j.src = '/journey.js'; document.head.appendChild(j);
        // (public pages only: the Training Hub has its own line about this, and the lesson player's footer is its controls)
        const note = () => {   // (after load: some pages' footer is made by portal-nav.js)
            if (/^\/(programs|decks)\b/.test(location.pathname)) return;
            const all = document.querySelectorAll('footer'), foot = all[all.length - 1]; if (!foot) return;
            const p = document.createElement('p'); p.style.cssText = 'flex:0 0 100%;box-sizing:border-box;margin:8px 0 0;padding:0 20px;text-align:center;font-size:13px;line-height:1.5;font-weight:600';
            p.textContent = 'To improve this site we record, without your name, the pages and buttons people use here. Never what you type.'; if (innerWidth < 700) p.style.marginBottom = '64px';   /* (clear of the chat button) */ foot.style.flexWrap = 'wrap'; foot.appendChild(p);
        };
        if (document.readyState === 'complete') note(); else addEventListener('load', note);
    }

    const form = me.dataset.form || '', popup = 'popup' in me.dataset ? me.dataset.popup || form : '', before = me.dataset.before || 'footer';
    const signedIn = () => { for (const s of ['sessionStorage', 'localStorage']) { try { const v = window[s].getItem('TVC_SESSION_V1'); if (v && v !== 'null') return true; } catch (e) { /* blocked */ } } return false; };
    const LEFT = 'tvc_lead_done', SEEN = 'tvc_lead_seen', DAYS = 14;
    if ((!form && !popup) || signedIn() || ls.get(LEFT)) return;

    const COPY = {
        va: { title: 'Try your first lesson free', text: 'Tell us where to reach you, then open a free lesson in the work you want to do. No card needed.', button: 'Get my free lesson',
            consent: 'Yes, email me about the bootcamp. I can unsubscribe any time.', thanks: 'You’re in. Create your free account to open your first lesson.', next: ['Open my free lesson', '/registration.html'] },
        client: { title: 'Looking for a trained VA?', text: 'Tell us what you need and we’ll reply by email.', button: 'Send my request',
            consent: 'Yes, email me about hiring a VA.', thanks: 'Thank you. We have your request and will reply by email.', next: null }
    };
    const css = `.vl{box-sizing:border-box;width:100%;max-width:720px;margin:0 auto;padding:28px;background:#fff;color:#0f1b4d;border:1px solid #c9bff0;border-radius:18px;font:500 16px/1.5 var(--font-body,'Plus Jakarta Sans',system-ui,sans-serif);text-align:left}
.vl *{box-sizing:border-box}.vl [role=status]{scroll-margin-top:120px;outline:none}.vl-wrap{padding:40px 16px;background:var(--tvc-cream,#fffdf3)}
.vl h2{margin:0 0 6px;font:800 26px/1.2 var(--font-display,'Outfit',sans-serif);color:#0f1b4d;letter-spacing:0;text-align:left}.vl p{margin:0 0 16px;color:#434d74;font-size:16px;max-width:none}
.vl form{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:0;padding:0;background:none;border:0;box-shadow:none}
.vl.vl form label{display:grid;gap:5px;font-weight:700;font-size:14px!important;line-height:1.5;text-transform:none;letter-spacing:0;color:#0f1b4d;margin:0}.vl .full{grid-column:1/-1}
.vl input[type=text],.vl input[type=email],.vl textarea{width:100%;min-width:0;margin:0;padding:12px;border:1.5px solid #8f8bb3;border-radius:10px;background:#fff;color:#0f1b4d;font:500 16px/1.3 inherit;font-family:inherit}
.vl textarea{min-height:76px;resize:vertical}.vl input:focus-visible,.vl textarea:focus-visible,.vl button:focus-visible,.vl a:focus-visible{outline:3px solid #f5b915;outline-offset:2px}
.vl.vl form .ck{display:flex;gap:10px;align-items:flex-start;font-weight:500;color:#434d74}.vl .ck input{flex:none;width:20px;height:20px;margin:1px 0 0;accent-color:#2545d3}
.vl .trap{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}
.vl .go{display:inline-block;justify-self:start;padding:13px 22px;border:0;border-radius:12px;background:#f5b915;color:#0f1b4d;font:800 16px var(--font-body,'Plus Jakarta Sans',system-ui,sans-serif);text-decoration:none;cursor:pointer}.vl .go:hover{background:#ffc933}.vl .go:disabled{opacity:.6;cursor:default}
.vl .msg{margin:0;font-weight:700;color:#b42318}.vl .msg:empty{display:none}
dialog.vl-pop{width:min(520px,calc(100vw - 32px));max-height:calc(100dvh - 32px);margin:auto;padding:0;border:0;border-radius:18px;background:#fff;overflow:auto}dialog.vl-pop::backdrop{background:rgba(15,27,77,.6)}
.vl-pop .vl{border:0;padding:26px}.vl-pop h2{padding-right:44px}.vl-x{position:absolute;top:12px;right:12px;width:44px;height:44px;border:0;border-radius:50%;background:#f1eefb;color:#0f1b4d;font:700 22px/1 system-ui,sans-serif;cursor:pointer}
@media print{.vl-wrap{display:none}}
@media(max-width:560px){.vl{padding:22px 18px}.vl form{grid-template-columns:1fr}.vl .go{width:100%;text-align:center}}`;
    let styled = false, sent = false, n = 0;
    function box(kind) {
        if (!styled) { const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s); styled = true; }
        const c = COPY[kind], id = 'vl-t' + (++n), el = document.createElement('div');
        el.className = 'vl';
        el.innerHTML = `<h2 id="${id}">${c.title}</h2><p>${c.text}</p><form novalidate aria-labelledby="${id}">
            <label>First name<input type="text" name="firstName" autocomplete="given-name" maxlength="60" required></label>
            <label>Email<input type="email" name="email" autocomplete="email" maxlength="254" required></label>
            ${kind === 'client' ? '<label class="full">What do you need help with? (optional)<textarea name="note" maxlength="600"></textarea></label>' : ''}
            <span class="trap" aria-hidden="true"><label>Leave this empty<input type="text" name="website" tabindex="-1" autocomplete="off"></label></span>
            <label class="ck full"><input type="checkbox" name="consent"><span>${c.consent}</span></label>
            <p class="msg full" role="alert"></p><button class="go full" type="submit">${c.button}</button></form>`;
        const f = el.querySelector('form'), msg = el.querySelector('.msg'), btn = el.querySelector('button');
        f.addEventListener('submit', async (e) => {
            e.preventDefault();
            const v = (k) => (f.elements[k] ? f.elements[k].value.trim() : '');
            msg.textContent = '';
            const bad = (text, k) => { msg.textContent = text; f.elements[k].focus(); };
            if (!v('firstName')) return bad('Please enter your first name.', 'firstName');
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v('email'))) return bad('Please enter a valid email address.', 'email');
            if (!f.elements.consent.checked) return bad('Please tick the box so we may email you.', 'consent');
            btn.disabled = true;
            let ok = false, why = 'That did not send. Check your connection and try again.';
            try {
                let ref = new URLSearchParams(location.search).get('ref') || ls.get('tvc_ref');
                const r = await fetch('/api/lead', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'omit',
                    body: JSON.stringify({ kind, page: location.pathname, firstName: v('firstName'), email: v('email'), note: v('note'), website: v('website'), consent: true, src: F.src(), ref }) });
                const d = await r.json().catch(() => ({}));
                ok = r.ok && d.success; if (!ok && d.error) why = d.error;
            } catch (err) { /* offline */ }
            btn.disabled = false;
            if (!ok) { msg.textContent = why; return; }
            sent = true; ls.set(LEFT, '1'); F.track('lead_captured');
            el.innerHTML = `<div role="status" tabindex="-1"><h2>Thank you</h2><p>${c.thanks}</p></div>${c.next ? `<a class="go" href="${F.carry(c.next[1])}">${c.next[0]}</a>` : ''}`;
            el.firstElementChild.focus({ preventScroll: true }); el.firstElementChild.scrollIntoView({ block: 'nearest' });
        });
        return el;
    }
    let inline = null;
    if (COPY[form]) {
        const main = document.querySelector('main'), at = document.querySelector(before);
        if (at || main) { inline = document.createElement('section'); inline.className = 'vl-wrap'; inline.setAttribute('aria-label', COPY[form].title); inline.appendChild(box(form)); if (at) at.parentNode.insertBefore(inline, at); else main.after(inline); }
    }

    // ---- the pop-up, when they are about to leave
    if (!COPY[popup] || Date.now() - (Number(ls.get(SEEN)) || 0) < DAYS * 86400000) return;
    const start = Date.now();
    let busy = false, shown = false, top = 0;
    document.addEventListener('input', (e) => { if (e.target.closest && e.target.closest('form')) busy = true; }, true);
    document.addEventListener('submit', () => { busy = true; }, true);
    function open() {
        if (shown || busy || sent || ls.get(LEFT) || [...document.querySelectorAll('dialog[open],[aria-modal="true"]')].some((x) => x.getClientRects().length)) return;
        if (inline) { const r = inline.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) return; }   // (the form is on the screen already)
        const d = document.createElement('dialog');
        if (!d.showModal) return;
        shown = true; ls.set(SEEN, String(Date.now()));
        d.className = 'vl-pop';
        const b = box(popup); d.appendChild(b); d.setAttribute('aria-labelledby', b.querySelector('h2').id);
        const x = document.createElement('button'); x.type = 'button'; x.className = 'vl-x'; x.setAttribute('aria-label', 'Close'); x.textContent = '×'; x.onclick = () => d.close();
        d.appendChild(x);
        d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
        d.addEventListener('close', () => d.remove());
        document.body.appendChild(d); d.showModal(); b.querySelector('input').focus();
    }
    // a computer: the pointer leaves through the top of the window. A phone: well into the page, then a long scroll back up.
    document.addEventListener('mouseout', (e) => { if (!e.relatedTarget && e.clientY <= 0 && Date.now() - start > 8000) open(); });
    if (window.matchMedia && matchMedia('(pointer: coarse)').matches) addEventListener('scroll', () => {
        top = Math.max(top, scrollY);
        if (top - scrollY > 700 && top > (document.documentElement.scrollHeight - innerHeight) * 0.4 && Date.now() - start > 20000) open();
    }, { passive: true });
})();
