// 🛎 The Front Desk on the Training Hub (programs.html). A trainee who has not opened a lesson yet is met once (per person, in this
// browser) with the welcome video, then the question of what work they want to do, which opens that Suite's first lesson free (niche.js),
// then lesson 1. The welcome box keeps the video one press away, for trainees and admins.
// While they are new, the page is calmer too: the practice tools and extra "start here" boxes wait behind one button.
// window.VCFrontDesk = { start({ card, niche, name, user }), film(box), choose() }   card: /api/my-path's one next step. Calling start
// again brings the card and the niche up to date. onchosen(track, slug): the page's own refresh after a choice.
// The video: videos/welcome.mp4 (+ .vtt captions, .jpg picture), made by scripts/training-videos/welcome/.
(function () {
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const $ = (s) => document.querySelector(s);
    const CSS = `
    body.fd-new:not(.fd-all) :is(#tp-refer,#practice-tools,#practice-tools + .sim-banner-row,#niche-tools,#niche-tools + .sim-banner-row){display:none!important}
    body.fd-new #idx-welcome:not([hidden]) ~ #idx-nudge{display:none!important}
    .fd-more,.fd-again{font:700 15px/1.2 var(--font-body,'Plus Jakarta Sans',sans-serif);min-height:44px;padding:11px 20px;border-radius:999px;cursor:pointer}
    .fd-more{display:none;margin:18px auto 6px;border:1.5px solid #0f1b4d;background:#fff;color:#0f1b4d}body.fd-new:not(.fd-all) .fd-more{display:block}
    .fd-again[hidden]{display:none}.fd-again{margin:12px 0 0 8px;border:1.5px solid rgba(255,255,255,.55);background:transparent;color:#fff}
    .fd-veil{position:fixed;inset:0;z-index:2147483100;background:rgba(15,27,77,.78)}
    .fd-film{display:flex;flex-direction:column;width:100%;padding:0;border:0;border-bottom:3px solid #f5b915;border-radius:16px;overflow:hidden;background:#0f1b4d;color:#fff;cursor:pointer;text-align:left;font:800 17px/1.3 var(--font-display,'Outfit',sans-serif)}
    .fd-film:hover,.fd-film:focus-visible{outline:3px solid #2545d3;outline-offset:3px}.fd-film em{display:block;position:relative}.fd-film img{display:block;width:100%;height:auto;aspect-ratio:16/9;object-fit:cover}.fd-film span{flex:1;display:flex;align-items:center;padding:12px 16px;text-transform:capitalize}
    .fd-film i,.fd-play i{position:absolute;left:50%;top:50%;width:64px;height:64px;margin:-32px 0 0 -32px;border-radius:50%;background:#f5b915;box-shadow:0 8px 26px rgba(15,27,77,.5)}.fd-film i{top:57%;width:52px;height:52px;margin:-26px 0 0 -26px}
    .fd-film i::after,.fd-play i::after{content:'';position:absolute;left:54%;top:50%;transform:translate(-50%,-50%);border:solid transparent;border-width:12px 0 12px 19px;border-left-color:#0f1b4d}.fd-film i::after{border-width:9px 0 9px 15px}
    .fd-tv{position:relative;margin:0 0 14px;border-radius:14px;overflow:hidden;background:#0f1b4d;aspect-ratio:16/9}.fd-tv video{display:block;width:100%;height:100%}
    .fd-play{position:absolute;inset:0;width:100%;border:0;background:transparent;cursor:pointer}.fd-play:focus-visible{outline:4px solid #f5b915;outline-offset:-4px}
    .fd-card.mid.wide{width:min(860px,calc(100vw - 24px),calc((100vh - 230px) * 1.78))}@media (max-width:640px),(max-height:480px){.fd-card.mid.wide{width:calc(100vw - 16px);padding:16px 12px}}
    .fd-card{position:fixed;z-index:2147483102;box-sizing:border-box;width:min(400px,calc(100vw - 24px));max-height:calc(100vh - 24px);overflow:auto;padding:20px 22px;border-radius:20px;background:#fff;color:#0f1b4d;box-shadow:0 24px 70px rgba(15,27,77,.45);font-family:var(--font-body,'Plus Jakarta Sans',sans-serif)}
    .fd-card.mid{left:50%;top:50%;transform:translate(-50%,-50%);width:min(440px,calc(100vw - 24px));text-align:center}
    .fd-card h2{margin:0 0 8px;font:800 21px/1.25 var(--font-display,'Outfit',sans-serif)}.fd-card.mid h2{font-size:25px}
    .fd-card p{margin:0 0 14px;font-size:15.5px;line-height:1.55;color:#334155}.fd-card svg{width:120px;height:auto;margin:0 auto 10px;display:block}
    .fd-pick{display:grid;gap:8px;margin:0 0 14px}.fd-pick button{min-height:48px;padding:10px 16px;border:1.5px solid #cbd5e1;border-radius:14px;background:#fff;color:#0f1b4d;font:700 15.5px/1.3 var(--font-body,'Plus Jakarta Sans',sans-serif);text-align:left;cursor:pointer}
    .fd-pick button:hover,.fd-pick button:focus-visible{border-color:#2545d3;background:#f3f5ff}.fd-pick small{display:block;font-weight:500;font-size:13.5px;color:#475569}.fd-pick.two{grid-template-columns:1fr 1fr}.fd-err{color:#b42318!important;font-weight:700}
    .fd-card.mid.many{width:min(680px,calc(100vw - 24px))}.many .fd-pick{grid-template-columns:1fr 1fr}@media (max-width:640px){.fd-card.mid.many{padding:14px 16px}.many svg{display:none}.many .fd-pick{grid-template-columns:1fr;gap:6px;margin-bottom:8px}.many .fd-pick button{padding:5px 14px}.many .fd-pick small{font-size:13px;line-height:1.25}.many p{margin-bottom:10px}}
    .fd-b{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.fd-card.mid .fd-b{justify-content:center}
    .fd-b button{font:800 15px/1.2 var(--font-body,'Plus Jakarta Sans',sans-serif);min-height:44px;padding:11px 20px;border-radius:999px;border:1.5px solid #cbd5e1;background:#fff;color:#0f1b4d;cursor:pointer}
    .fd-b .go{background:linear-gradient(135deg,#f5b915,#ffd24d);border-color:#f5b915}.fd-b .skip{border-color:transparent;text-decoration:underline;padding:11px 8px;font-weight:700}
    `;
    // the desk, with its bell
    const DESK = `<svg viewBox="0 0 160 100" aria-hidden="true"><rect x="8" y="58" width="144" height="36" rx="8" fill="#0f1b4d"/><rect x="2" y="50" width="156" height="12" rx="6" fill="#2545d3"/><circle cx="58" cy="20" r="12" fill="#f3c9a5"/><path d="M45 19a13 13 0 0 1 26 0c-6-1-9-4-12-7-3 4-8 6-14 7z" fill="#3b2a20"/><path d="M36 50c0-12 9-17 22-17s22 5 22 17z" fill="#5b3fc4"/><path d="M104 46a14 14 0 0 1 28 0z" fill="#f5b915"/><rect x="100" y="46" width="36" height="4" rx="2" fill="#b98a00"/><circle cx="118" cy="30" r="2.6" fill="#b98a00"/><text x="80" y="82" text-anchor="middle" font-size="13" font-weight="800" fill="#fff" font-family="Outfit,sans-serif">FRONT DESK</text></svg>`;
    let who = {}, ui = null, back = null;

    function close() {
        if (!ui) return;
        ui.remove(); ui = null; document.removeEventListener('keydown', keys);
        if (who.user) try { localStorage.setItem('tvc_front_desk:' + who.user, '1'); } catch (e) { /* it offers again next time */ }
        if (back && back.focus) back.focus({ preventScroll: true });
    }
    function keys(e) {
        if (e.key === 'Escape') return close();
        if (e.key !== 'Tab' || !ui) return;
        const b = [...ui.querySelectorAll('button:not([hidden]),video[controls]')], i = b.indexOf(document.activeElement), last = e.shiftKey ? 0 : b.length - 1;
        if (i < 0 || i === last) { e.preventDefault(); b[e.shiftKey ? b.length - 1 : 0].focus(); }   // (between them, the video's own controls keep their Tab)
    }
    function draw(card, wide) {
        ui.innerHTML = `<div class="fd-veil"></div><div class="fd-card mid${wide === true ? ' wide' : wide ? ' ' + wide : ''}" role="dialog" aria-modal="true" aria-labelledby="fd-h">${card}</div>`;
        const go = ui.querySelector('.go,.fd-play'); if (go) go.focus({ preventScroll: true });
    }
    const lesson = () => (who.card && who.card.kind !== 'done' ? who.card : null);
    const startWord = () => (lesson().kind === 'start' ? 'Start lesson 1' : 'Go to my lesson');
    // 🎬 the welcome video. first: a new trainee's first look at the Hub, which goes on to the question when it ends or is skipped
    function watch(first) {
        draw(`<h2 id="fd-h">Welcome${who.name ? ', ' + esc(who.name) : ''}!</h2><p>${first ? 'Start here. ' : ''}In five minutes, see how everything works.</p>
            <div class="fd-tv"><video playsinline preload="metadata" poster="/videos/welcome.jpg" src="/videos/welcome.mp4" aria-label="Welcome video"><track kind="captions" srclang="en" label="English" src="/videos/welcome.vtt" default></video><button type="button" class="fd-play" aria-label="Play the welcome video"><i></i></button></div>
            <p class="fd-err" role="alert" hidden>The video can’t play right now. You can go on, and watch it later from the top of this page.</p>
            <div class="fd-b"><button type="button" data-fd="${first ? 'on' : 'close'}">${first ? 'Skip the video' : 'Close'}</button></div>`, true);
        const v = ui.querySelector('video'), play = ui.querySelector('.fd-play'), err = ui.querySelector('.fd-err');
        play.onclick = () => { v.controls = true; v.play().catch(() => {}); v.focus({ preventScroll: true }); };
        v.onplay = () => { play.hidden = true; v.controls = true; };
        v.onerror = () => { err.hidden = false; play.hidden = true; };
        v.onended = () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else if (v.webkitExitFullscreen) try { v.webkitExitFullscreen(); } catch (e) { /* it wasn't full screen */ } if (first) on(); else { play.hidden = false; v.controls = false; } };
        if (!first) play.click();
    }
    const on = () => { if (canAsk() && !who.niche) ask(-1); else hello(); };
    // what work do you want? Two small choices, never a long list
    function ask(group, err) {
        const N = window.VCNiche, g = N.GROUPS[group];
        draw(g ? `<h2 id="fd-h">${esc(g[0])}</h2><p>Pick one. Its first lesson opens free.</p>${err ? `<p class="fd-err" role="alert">${esc(err)}</p>` : ''}<div class="fd-pick two">${Object.entries(g[2]).map(([k, v]) => `<button type="button" data-track="${esc(k)}">${esc(v)}</button>`).join('')}</div><div class="fd-b"><button type="button" data-fd="ask">Back</button></div>`
            : `${DESK}<h2 id="fd-h">What’s your work${who.name ? ', ' + esc(who.name) : ''}?</h2><p>What kind of work do you want to do? We’ll open its first lesson for you, free.</p>${err ? `<p class="fd-err" role="alert">${esc(err)}</p>` : ''}<div class="fd-pick">${N.GROUPS.map((x, i) => `<button type="button" data-work="${i}">${esc(x[0])}<small>${esc(x[1])}</small></button>`).join('')}<button type="button" data-track="">I’m not sure yet<small>Start with the free basics</small></button></div><div class="fd-b"><button type="button" class="skip" data-fd="close">Not now</button></div>`, g ? '' : 'many');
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
    function hello() {   // ready: the one button to press is their first lesson
        const l = lesson(), work = who.niche && who.niche.track && window.VCNiche ? window.VCNiche.name(who.niche.track) : '';
        draw(`${DESK}<h2 id="fd-h">${work ? 'Good choice' : 'You’re all set'}${who.name ? ', ' + esc(who.name) : ''}!</h2><p>${work ? `Your work: <b>${esc(work)}</b>. Its first lesson is open for you, free. ` : ''}${l ? `Your ${l.kind === 'start' ? 'first' : 'next'} lesson is <b>${esc(l.title)}</b>. You can stop any time, and your place is saved.` : 'Pick your next Suite whenever you’re ready.'}</p>
            <div class="fd-b">${l ? `<button type="button" class="go" data-fd="lesson">${startWord()}</button>` : ''}<button type="button" class="${l ? 'skip' : 'go'}" data-fd="close">${l ? 'Look around first' : 'Done'}</button></div>`);
    }
    function open(show) {
        if (ui) return;
        back = document.activeElement;
        ui = document.createElement('div'); ui.id = 'fd'; document.body.appendChild(ui);
        ui.addEventListener('click', (e) => {
            const g = e.target.closest('[data-work]'), t = e.target.closest('[data-track]'); if (g) return ask(Number(g.dataset.work)); if (t) return pick(t.dataset.track);
            const b = e.target.closest('[data-fd]'); if (!b) return;
            const d = b.dataset.fd;
            if (d === 'on') on(); else if (d === 'close') close(); else if (d === 'ask') ask(-1);
            else if (d === 'lesson') { const l = lesson(); close(); location.href = l.href || `/decks/deck.html?d=${encodeURIComponent(l.slug)}&from=hub${l.kind === 'continue' ? '' : '&play=1'}`; }
        });
        document.addEventListener('keydown', keys); show();
    }
    function style() { if ($('#fd-css')) return; const st = document.createElement('style'); st.id = 'fd-css'; st.textContent = CSS; document.head.appendChild(st); }
    // the video's picture, in its own card beside the welcome
    function film(box) {
        if (!box || $('#fd-film')) return; style();
        const b = document.createElement('button'); b.type = 'button'; b.className = 'fd-film'; b.id = 'fd-film';
        b.innerHTML = '<em><img src="/videos/welcome.jpg" alt="" width="640" height="360"><i></i></em><span>Watch: how it all works (5 minutes)</span>';
        b.onclick = () => open(() => watch(false)); box.appendChild(b);
    }
    // the welcome box's second button: choose the work, until they have
    function chooser() {
        let b = $('#fd-choose'); const go = $('#idx-go');
        if (!b && go && window.VCNiche) { b = document.createElement('button'); b.type = 'button'; b.className = 'fd-again'; b.id = 'fd-choose'; b.textContent = 'Choose my work'; b.onclick = () => open(() => ask(-1)); go.insertAdjacentElement('afterend', b); }
        if (b) b.hidden = !canAsk();
    }
    function start(o) {
        if (who.user && o) { who.card = o.card; who.niche = o.niche; chooser(); return; }
        if (who.user || !o || !o.user) return;
        who = { ...o, all: false };
        style();
        const isNew = !!(o.card && o.card.kind === 'start');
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
        if (!seen && !location.hash) open(() => watch(true));
    }
    window.VCFrontDesk = { start, film, choose: () => open(() => ask(-1)) };
})();
