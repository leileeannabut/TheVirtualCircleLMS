// 🛎 The Front Desk: a one-minute tour of the Training Hub (programs.html) for a trainee who has not opened a lesson yet, ending at
// lesson 1. It first asks what work they want to do, which opens that Suite's first lesson free (niche.js). It opens by itself once (per person, in this browser) and again from "Show me around" in the welcome banner.
// While they are new, the page is calmer too: the practice tools and extra "start here" boxes wait behind one button.
// window.VCFrontDesk = { start({ card, niche, name, user }), open(), choose() }   card: /api/my-path's one next step. Calling start
// again brings the card and the niche up to date. onchosen(track, slug): the page's own refresh after a choice.
(function () {
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const $ = (s) => document.querySelector(s);
    const CSS = `
    body.fd-new:not(.fd-all) :is(#idx-free,#tp-refer,#practice-tools,#practice-tools + .sim-banner-row,#niche-tools,#niche-tools + .sim-banner-row){display:none!important}
    body.fd-new #idx-welcome:not([hidden]) ~ #idx-nudge{display:none!important}
    .fd-more,.fd-again{font:700 15px/1.2 var(--font-body,'Plus Jakarta Sans',sans-serif);min-height:44px;padding:11px 20px;border-radius:999px;cursor:pointer}
    .fd-more{display:none;margin:18px auto 6px;border:1.5px solid #0f1b4d;background:#fff;color:#0f1b4d}body.fd-new:not(.fd-all) .fd-more{display:block}
    .fd-again[hidden]{display:none}.fd-again{margin:12px 0 0 8px;border:1.5px solid rgba(255,255,255,.55);background:transparent;color:#fff}
    .fd-veil{position:fixed;inset:0;z-index:2147483100;background:rgba(15,27,77,.72)}.fd-veil.spot{background:transparent}
    .fd-hole{position:fixed;z-index:2147483101;border-radius:18px;box-shadow:0 0 0 4px #f5b915,0 0 0 9999px rgba(15,27,77,.72);pointer-events:none;transition:all .25s ease}
    .fd-card{position:fixed;z-index:2147483102;box-sizing:border-box;width:min(400px,calc(100vw - 24px));max-height:calc(100vh - 24px);overflow:auto;padding:20px 22px;border-radius:20px;background:#fff;color:#0f1b4d;box-shadow:0 24px 70px rgba(15,27,77,.45);font-family:var(--font-body,'Plus Jakarta Sans',sans-serif)}
    .fd-card.mid{left:50%;top:50%;transform:translate(-50%,-50%);width:min(440px,calc(100vw - 24px));text-align:center}
    .fd-card h2{margin:0 0 8px;font:800 21px/1.25 var(--font-display,'Outfit',sans-serif)}.fd-card.mid h2{font-size:25px}
    .fd-card p{margin:0 0 14px;font-size:15.5px;line-height:1.55;color:#334155}.fd-card svg{width:120px;height:auto;margin:0 auto 10px;display:block}
    .fd-card ol{margin:0 0 14px;padding:0 0 0 22px;font-size:15.5px;line-height:1.6;color:#334155}
    .fd-pick{display:grid;gap:8px;margin:0 0 14px}.fd-pick button{min-height:48px;padding:10px 16px;border:1.5px solid #cbd5e1;border-radius:14px;background:#fff;color:#0f1b4d;font:700 15.5px/1.3 var(--font-body,'Plus Jakarta Sans',sans-serif);text-align:left;cursor:pointer}
    .fd-pick button:hover,.fd-pick button:focus-visible{border-color:#2545d3;background:#f3f5ff}.fd-pick small{display:block;font-weight:500;font-size:13.5px;color:#475569}.fd-pick.two{grid-template-columns:1fr 1fr}.fd-err{color:#b42318!important;font-weight:700}
    .fd-n{font-size:13px;font-weight:800;color:#5b6178;margin:0 0 6px!important}
    .fd-b{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.fd-card.mid .fd-b{justify-content:center}
    .fd-b button{font:800 15px/1.2 var(--font-body,'Plus Jakarta Sans',sans-serif);min-height:44px;padding:11px 20px;border-radius:999px;border:1.5px solid #cbd5e1;background:#fff;color:#0f1b4d;cursor:pointer}
    .fd-b .go{background:linear-gradient(135deg,#f5b915,#ffd24d);border-color:#f5b915}.fd-b .skip{border-color:transparent;text-decoration:underline;padding:11px 8px;font-weight:700}
    @media (max-width:640px){.fd-card:not(.mid){left:12px!important;right:12px;top:auto!important;bottom:12px;width:auto;max-height:48vh}.fd-card.up:not(.mid){bottom:var(--fd-up)}.fd-again{margin-left:0}}
    @media (prefers-reduced-motion:reduce){.fd-hole{transition:none}}`;
    // the desk, with its bell
    const DESK = `<svg viewBox="0 0 160 100" aria-hidden="true"><rect x="8" y="58" width="144" height="36" rx="8" fill="#0f1b4d"/><rect x="2" y="50" width="156" height="12" rx="6" fill="#2545d3"/><circle cx="58" cy="20" r="12" fill="#f3c9a5"/><path d="M45 19a13 13 0 0 1 26 0c-6-1-9-4-12-7-3 4-8 6-14 7z" fill="#3b2a20"/><path d="M36 50c0-12 9-17 22-17s22 5 22 17z" fill="#5b3fc4"/><path d="M104 46a14 14 0 0 1 28 0z" fill="#f5b915"/><rect x="100" y="46" width="36" height="4" rx="2" fill="#b98a00"/><circle cx="118" cy="30" r="2.6" fill="#b98a00"/><text x="80" y="82" text-anchor="middle" font-size="13" font-weight="800" fill="#fff" font-family="Outfit,sans-serif">FRONT DESK</text></svg>`;
    let who = {}, at = -1, ui = null, back = null;

    const STEPS = [
        { on: '#idx-go', t: 'Your next step is always here', h: '<p>Press the gold button to start. When you pass a lesson, it changes to the next one. If you ever feel lost, come back to this button.</p>' },
        { on: '#tp-detail', t: 'Every lesson works the same way', h: '<ol><li>Read it, or press play and listen.</li><li>Do the Practical: you try the job yourself.</li><li>Pass the Knowledge Check. You can take it again.</li></ol>' },
        { on: '.tp-pick', t: 'Your Suites', h: '<p>A Suite is a set of lessons for one kind of work, like Immigration or Bookkeeping. <b>VA Foundations is free, and so is the first lesson of the work you choose.</b></p>' },
        { on: '#facilitated', t: 'Want to learn with a person?', h: '<p>You can request a live session with a facilitator, on a Saturday or Sunday. There is an extra fee.</p>' },
        { on: '#practice-tools', row: true, t: 'Practice tools', h: '<p>These work like the systems real clients use. You don’t need to open them now. Each lesson takes you to the right one.</p>' },
        { on: '.vcc-btn, #vcc-btn', t: 'Stuck? Press Help', h: '<p>Ask anything, any time. A person from our team can join the chat too.</p>' }
    ];
    const shown = (el) => !!el && el.getClientRects().length > 0;
    const target = (s) => [...document.querySelectorAll(s.on)].find(shown);

    function close() {
        if (!ui) return;
        ui.remove(); ui = null; at = -1; document.body.classList.remove('fd-peek');
        if (!who.all) document.body.classList.remove('fd-all');
        document.removeEventListener('keydown', keys); window.removeEventListener('resize', place);
        try { localStorage.setItem('tvc_front_desk:' + who.user, '1'); } catch (e) { /* it offers again next time */ }
        if (back && back.focus) back.focus({ preventScroll: true });
    }
    function keys(e) {
        if (e.key === 'Escape') return close();
        if (e.key !== 'Tab' || !ui) return;
        const b = [...ui.querySelectorAll('button')], i = b.indexOf(document.activeElement);
        e.preventDefault(); b[(i + (e.shiftKey ? -1 : 1) + b.length) % b.length].focus();
    }
    function box(s) {   // the part of the page to light up, never taller than there is room for
        const el = target(s), r = el.getBoundingClientRect(), next = s.row && el.nextElementSibling ? el.nextElementSibling.getBoundingClientRect() : r;
        const phone = innerWidth <= 640, top = Math.max(8, r.top - 8), left = Math.max(6, r.left - 8), right = Math.min(innerWidth - 6, Math.max(r.right, next.right) + 8);
        return { top, left, width: right - left, height: Math.max(40, Math.min(Math.max(r.bottom, next.bottom) + 8, r.top > innerHeight * 0.55 ? innerHeight - 4 : innerHeight * (phone ? 0.47 : 0.94)) - top) };
    }
    function place() {
        if (!ui || at < 0 || at >= STEPS.length || !target(STEPS[at])) return;
        const b = box(STEPS[at]), hole = ui.querySelector('.fd-hole'), card = ui.querySelector('.fd-card');
        for (const k of ['top', 'left', 'width', 'height']) hole.style[k] = b[k] + 'px';
        // (something at the bottom of a phone's screen, like Help: the words go above it)
        const low = b.top > innerHeight * 0.55; card.classList.toggle('up', low); if (low) card.style.setProperty('--fd-up', innerHeight - b.top + 14 + 'px');
        const w = card.offsetWidth, h = card.offsetHeight, gap = 16, fit = (v, max) => Math.max(12, Math.min(v, max - 12));
        let x = b.left, y = b.top + b.height + gap;
        if (y + h > innerHeight - 12) { y = b.top - h - gap; if (y < 12) { y = b.top; x = b.left + b.width + gap + w < innerWidth ? b.left + b.width + gap : b.left - w - gap > 0 ? b.left - w - gap : innerWidth - w - 24; } }
        card.style.left = fit(x, innerWidth - w) + 'px'; card.style.top = fit(y, innerHeight - h) + 'px';
    }
    function draw(card, spot) {
        ui.innerHTML = `<div class="fd-veil${spot ? ' spot' : ''}"></div>${spot ? '<div class="fd-hole"></div>' : ''}<div class="fd-card${spot ? '' : ' mid'}" role="dialog" aria-modal="true" aria-labelledby="fd-h">${card}</div>`;
        const go = ui.querySelector('.go'); if (go) go.focus({ preventScroll: true });
    }
    const lesson = () => (who.card && who.card.kind !== 'done' ? who.card : null);
    const startWord = () => (lesson().kind === 'start' ? 'Start lesson 1' : 'Go to my lesson');
    // what work do you want? Two small choices, never a long list
    function ask(group, err) {
        at = -1; const N = window.VCNiche, g = N.GROUPS[group];
        draw(g ? `<h2 id="fd-h">${esc(g[0])}</h2><p>Pick one. Its first lesson opens free.</p>${err ? `<p class="fd-err" role="alert">${esc(err)}</p>` : ''}<div class="fd-pick two">${Object.entries(g[2]).map(([k, v]) => `<button type="button" data-track="${esc(k)}">${esc(v)}</button>`).join('')}</div><div class="fd-b"><button type="button" data-fd="ask">Back</button></div>`
            : `${DESK}<h2 id="fd-h">Welcome${who.name ? ', ' + esc(who.name) : ''}!</h2><p>What kind of work do you want to do? We’ll open its first lesson for you, free.</p>${err ? `<p class="fd-err" role="alert">${esc(err)}</p>` : ''}<div class="fd-pick">${N.GROUPS.map((x, i) => `<button type="button" data-work="${i}">${esc(x[0])}<small>${esc(x[1])}</small></button>`).join('')}<button type="button" data-track="">I’m not sure yet<small>Start with the free basics</small></button></div><div class="fd-b"><button type="button" class="skip" data-fd="close">Not now</button></div>`);
        const f = ui.querySelector('.fd-pick button'); if (f) f.focus({ preventScroll: true });
    }
    async function pick(track) {
        if (who.saving) return; who.saving = true;
        ui.querySelectorAll('button').forEach((b) => { b.disabled = true; });
        const r = await window.VCNiche.choose(track); who.saving = false;
        if (!ui) return;
        if (r.error) return ask(-1, r.error);
        who.niche = { track, slug: r.slug }; if (who.onchosen) await who.onchosen(track, r.slug);
        if (ui) hello();
    }
    const canAsk = () => !!window.VCNiche && (!who.niche || !who.niche.track);
    function hello() {
        at = -1; const work = who.niche && who.niche.track && window.VCNiche ? window.VCNiche.name(who.niche.track) : '';
        draw(`${DESK}<h2 id="fd-h">${work ? 'Good choice' : 'Welcome'}${who.name ? ', ' + esc(who.name) : ''}!</h2><p>${work ? `Your work: <b>${esc(work)}</b>. Its first lesson is open for you, free. ` : 'You’re at the Front Desk. '}Let me show you around. It takes about a minute, and then we go to your ${lesson() && lesson().kind !== 'start' ? 'next' : 'first'} lesson.</p>
            <div class="fd-b"><button type="button" class="go" data-fd="next">Show me around</button>${lesson() ? `<button type="button" data-fd="lesson">${startWord()}</button>` : ''}<button type="button" class="skip" data-fd="close">Not now</button></div>`);
    }
    function step(i, dir) {
        while (i >= 0 && i < STEPS.length) { if (STEPS[i].row) document.body.classList.add('fd-all'); if (target(STEPS[i])) break; i += dir; }
        if (i < 0) return hello();
        if (i >= STEPS.length) return bye();
        at = i;
        const s = STEPS[i], el = target(s), live = STEPS.filter((x) => x.row || target(x)), n = live.indexOf(s) + 1;
        draw(`<p class="fd-n">${n} of ${live.length}</p><h2 id="fd-h">${s.t}</h2>${s.h}<div class="fd-b"><button type="button" class="go" data-fd="next">${n === live.length ? 'Finish' : 'Next'}</button><button type="button" data-fd="back">Back</button><button type="button" class="skip" data-fd="close">Skip the tour</button></div>`, true);
        if (getComputedStyle(el).position !== 'fixed') { const y = el.getBoundingClientRect().top + scrollY - (innerWidth <= 640 ? 70 : 110); window.scrollTo({ top: Math.max(0, y), behavior: 'instant' }); }
        place();
    }
    function bye() {
        at = STEPS.length;
        const l = lesson();
        draw(`${DESK}<h2 id="fd-h">You’re all set</h2><p>${l ? `Your ${l.kind === 'start' ? 'first' : 'next'} lesson is <b>${esc(l.title)}</b>. You can stop any time, and your place is saved.` : 'Pick your next Suite whenever you’re ready.'}</p>
            <div class="fd-b">${l ? `<button type="button" class="go" data-fd="lesson">${startWord()}</button>` : ''}<button type="button" class="${l ? 'skip' : 'go'}" data-fd="close">${l ? 'Look around first' : 'Done'}</button></div>`);
        window.scrollTo({ top: 0, behavior: 'instant' });
    }
    function open(toAsk) {
        if (ui) return;
        back = document.activeElement;
        const w = $('#idx-welcome'); if (w) w.hidden = false;   // (the gold button lives in it)
        ui = document.createElement('div'); ui.id = 'fd'; document.body.appendChild(ui);
        ui.addEventListener('click', (e) => {
            const g = e.target.closest('[data-work]'), t = e.target.closest('[data-track]'); if (g) return ask(Number(g.dataset.work)); if (t) return pick(t.dataset.track);
            const b = e.target.closest('[data-fd]'); if (!b) return;
            const d = b.dataset.fd;
            if (d === 'next') step(at + 1, 1); else if (d === 'back') step(at - 1, -1); else if (d === 'close') close(); else if (d === 'ask') ask(-1);
            else if (d === 'lesson') { const l = lesson(); close(); location.href = l.href || `/decks/deck.html?d=${encodeURIComponent(l.slug)}&from=hub${l.kind === 'continue' ? '' : '&play=1'}`; }
        });
        document.addEventListener('keydown', keys); window.addEventListener('resize', place);
        if (toAsk === true || (canAsk() && !who.niche)) ask(-1); else hello();
    }
    // the welcome box's second button: choose the work, until they have
    function chooser() {
        let b = $('#fd-choose'); const again = $('#fd-again');
        if (!b && again && window.VCNiche) { b = document.createElement('button'); b.type = 'button'; b.className = 'fd-again'; b.id = 'fd-choose'; b.textContent = 'Choose my work'; b.onclick = () => open(true); again.insertAdjacentElement('afterend', b); }
        if (b) b.hidden = !canAsk();
    }
    function start(o) {
        if (who.user && o) { who.card = o.card; who.niche = o.niche; chooser(); return; }
        if (who.user || !o || !o.user) return;
        who = { ...o, all: false };
        const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
        const go = $('#idx-go'), isNew = !!(o.card && o.card.kind === 'start');
        if (go) { const b = document.createElement('button'); b.type = 'button'; b.className = 'fd-again'; b.id = 'fd-again'; b.textContent = 'Show me around'; b.onclick = () => open(); go.insertAdjacentElement('afterend', b); }
        chooser();
        if (!isNew) return;
        const tools = $('#practice-tools');
        if (tools) {
            const m = document.createElement('button'); m.type = 'button'; m.className = 'fd-more'; m.id = 'fd-more'; m.textContent = 'Show all practice tools';
            m.onclick = () => { who.all = true; document.body.classList.add('fd-all'); tools.scrollIntoView({ block: 'start' }); };
            tools.insertAdjacentElement('beforebegin', m);
            document.body.classList.add('fd-new');
            if (/^#(practice|niche)-tools$/.test(location.hash)) m.onclick();   // (a link straight to them)
        }
        let seen = false; try { seen = !!localStorage.getItem('tvc_front_desk:' + o.user); } catch (e) { /* no storage */ }
        if (!seen && !location.hash) open();
    }
    window.VCFrontDesk = { start, open, choose: () => open(true) };
})();
