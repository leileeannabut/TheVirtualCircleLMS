/* The Virtual Circle training deck player.
   /decks/deck.html?d=<slug>  loads /decks/data/<slug>.json:
   { "title": "...", "course": "...", "slides": [ {
       "layout": "cover" | "section" | "content" (default),
       "kicker": "...", "title": "...", "subtitle": "...",
       "blocks": [ {"type":"p","text":"..."} | {"type":"h","text":"..."} | {"type":"list","items":["..."]}
                 | {"type":"callout","text":"..."} | {"type":"cards","items":[{"title":"...","text":"..."}]} | {"type":"figure", ...} ],
       "notes": "..." } ] }
   🧪 "layout": "practice" — the lesson's Practical, right before its Knowledge Check: the blocks say what to do, and
      "practice": { "tool": "<decks/practice-tools.js key>", "pack": "<Skills Lab pack, for tool lab>", "title", "note" }
      adds the button that opens the tool (signed in, with the lesson's course as ?program=).
   ✅ "layout": "kc" — the Knowledge Check: a button opens it over the deck. Its questions and answers are never in this
      file: they live in decks/kc/<slug>.json and are asked and graded by /api/kc, which saves the score to the learner's record.
   🖼 "figure" blocks are pictures (decks/figures.js), each on its own slide after the one it draws.
   🧩 A long lesson has parts: "part": "<name>" on the first slide of each. The player lists them (Parts), shows how much is
      left in this one, and stops at the end of each, a good place for a break. Finished parts are remembered in this browser.
   🔎 A story lesson ("story" on the deck, layouts scene / choose / write, clue lights) is drawn by decks/story.js.
   Keys: arrows / space / PageUp-PageDown move, Home/End jump, N notes, F full screen.
   ?s=<n> opens slide n (1-based) and the address keeps up as you move.
   ⚡ Every few slides, moving on opens a Quick check first (quick-check.js): not graded, and it can be skipped.
   📍 The place in each lesson is kept in this browser, so the next visit offers to carry on from there.
   📱 On an upright phone a slide becomes a page to scroll, with text at a normal reading size (body.reader). */
(function () {
    'use strict';
    const $ = (id) => document.getElementById(id);
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const params = new URLSearchParams(location.search);
    const slug = (params.get('d') || '').replace(/[^a-z0-9-]/gi, '');
    let deck = null, idx = 0;
    if (params.get('embed') === '1') document.body.classList.add('embed');
    if (params.get('from') === 'hub') {   // opened from a lesson card: the way back is the Training Hub
        const back = document.querySelector('.dk-back');
        if (back) { back.href = '/programs.html'; back.innerHTML = '\u2190 Back<span class="dk-w"> to Training Hub</span>'; }
    }   // inside a Training Directory card's slide window

    function block(b) {
        switch (b.type) {
            case 'h': return `<h3 class="sl-h">${esc(b.text)}</h3>`;
            case 'list': return `<ul class="sl-list">${(b.items || []).map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`;
            case 'callout': return `<p class="sl-callout">${esc(b.text)}</p>`;
            case 'cards': if (b.tap) return (b.items || []).map((c) => `<button type="button" class="sl-card tap" data-act="1" aria-expanded="false"><b>${esc(c.title)}</b><span class="st-back">${esc(c.text || '')}</span></button>`).join('');
                return (b.items || []).map((c) => `<div class="sl-card">${c.title ? `<b>${esc(c.title)}</b>` : ''}${esc(c.text || '')}</div>`).join('');
            // ▶ a YouTube video from an official channel: { type: 'video', youtube: '<11-character id>', title, channel, start (seconds) }
            // youtube-nocookie.com (privacy-enhanced mode), no related videos from other channels at the end
            // 🎬 or the lesson's own video, with captions: { type: 'video', file: '<name>', title } is /decks/video/<lesson>/<name>.mp4 (+ .vtt, .jpg)
            case 'video': {
                if (/^[a-z0-9-]+$/.test(String(b.file || ''))) {
                    const v = `/decks/video/${slug}/${b.file}`;
                    return `<div class="sl-video"><video controls playsinline preload="metadata" poster="${v}.jpg" aria-label="${esc(b.title || 'Video')}"><source src="${v}.mp4" type="video/mp4"><track kind="captions" srclang="en" label="English" src="${v}.vtt" default></video>
                    <small>▶ ${esc(b.title || '')}</small></div>`;
                }
                const id = /^[A-Za-z0-9_-]{11}$/.test(String(b.youtube || '')) ? b.youtube : '';
                if (!id) return '';
                const start = Number(b.start) > 0 ? '&start=' + Math.floor(Number(b.start)) : '';
                return `<div class="sl-video"><iframe src="https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1${start}" title="${esc(b.title || 'Video')}" loading="lazy"
                    allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>
                    <small>▶ ${esc(b.title || '')}${b.channel ? ' · ' + esc(b.channel) : ''}</small></div>`;
            }
            case 'figure': return window.VCFigure ? window.VCFigure.html(b) : '';
            default: return `<p class="sl-p">${esc(b.text)}</p>`;
        }
    }

    // 🔎 story lessons: what was chosen or written on each slide, in this visit only
    const ST = window.VCStory, story = {};
    const isStory = (s) => !!(ST && ST.LAYOUTS.includes(s.layout));
    const storyBody = (s, n) => (s.layout === 'scene' ? ST.sceneBody(s, block) : s.layout === 'choose' ? ST.chooseBody(s, story[n]) : ST.writeBody(s, story[n]));
    function redraw() { const st = $('dk-stage'); st.innerHTML = slideHtml(deck.slides[idx], idx, deck.slides.length); st.firstElementChild.classList.add('still'); fit(st); }
    // true when the tap was for a story slide or a card to turn over
    function storyTap(e) {
        const card = e.target.closest('.sl-card.tap'); if (card) { card.classList.add('open'); card.setAttribute('aria-expanded', 'true'); return true; }
        const b = e.target.closest('[data-st]'); if (!b) return !!e.target.closest('.st-write, .st-opts');
        const v = b.dataset.st;
        if (v === 'on') forward();
        else if (v === 'model') { const w = story[idx] = story[idx] || {}; w.model = !w.model; redraw(); $('dk-stage').querySelector('.st-model').focus({ preventScroll: true }); }
        else { story[idx] = Number(v); if (Narrator.isPlaying()) Narrator.hush(); redraw(); const on = $('dk-stage').querySelector('.st-on'); on.focus({ preventScroll: true }); if (isReader()) on.scrollIntoView({ block: 'nearest' }); }
        return true;
    }
    function storyType(e) {
        const t = e.target.closest('[data-st-text]'); if (!t) return;
        const w = story[idx] = story[idx] || {}, s = deck.slides[idx]; w.text = t.value;
        const got = ST.test(s, w.text); $('dk-stage').querySelectorAll('.st-checks li').forEach((li, k) => li.classList.toggle('ok', got[k]));
        const say = got.every(Boolean) ? s.done || 'Your client can go back to work. That is the whole job of this message.' : '', d = $('dk-stage').querySelector('.st-done'); if (d.textContent !== say) d.textContent = say;
    }

    const PT = window.VC_PRACTICE_TOOLS;
    // the extra row a Practical or Knowledge Check slide carries under its body
    function actionsHtml(s, layout) {
        if (layout === 'practice' && s.practice && PT) {
            const href = PT.hrefOf(s.practice, deck.track, slug);
            return href ? `<div class="sl-actions"><a class="sl-go" href="${esc(href)}" target="_blank" rel="noopener" data-act="1">Open ${esc(PT.labelOf(s.practice))} &rarr;</a>
                <span class="sl-go-note">Opens in a new tab. Come back here for the Knowledge Check.</span></div>` : '';
        }
        if (layout === 'kc') return `<div class="sl-actions"><button type="button" class="sl-go" data-kc="1" data-act="1">Start the Knowledge Check &rarr;</button><span class="sl-go-note" id="kc-mine"></span></div>`;
        return '';
    }

    function slideHtml(s, n, total) {
        const layout = s.layout || (n === 0 ? 'cover' : 'content');
        if (layout === 'cover') {
            return `<section class="sl cover${s.art && ST ? ' told' : ''}">
                ${s.art && ST ? ST.room(s.art) : '<img class="sl-logo" src="/img/virtual-circle-logo.jpg" alt="The Virtual Circle">'}
                <div class="sl-head">
                    ${s.kicker ? `<div class="sl-kicker">${esc(s.kicker)}</div>` : ''}
                    <h1 class="sl-title" data-fit="1">${esc(s.title || deck.title)}</h1>
                    ${s.subtitle ? `<div class="sl-sub">${esc(s.subtitle)}</div>` : ''}
                    <div class="sl-brand">The Virtual Circle</div>
                </div>
            </section>`;
        }
        const blocks = s.blocks || [], told = isStory(s), closed = s.layout === 'choose' && story[n] == null, foot = ST ? ST.lights(deck, n, closed) : '';
        const cards = blocks.length && blocks.every((b) => b.type === 'cards');
        return `<section class="sl ${layout === 'section' ? 'section' : ''}${layout === 'practice' ? ' practice' : ''}${layout === 'kc' ? ' kc' : ''}${told ? ' ' + layout + (s.mood ? ' ' + esc(s.mood) : '') : ''}">
            <img class="sl-mark" src="/img/virtual-circle-mark.png" alt="The Virtual Circle">
            <div class="sl-head">
                ${s.kicker ? `<div class="sl-kicker">${esc(s.kicker)}</div>` : ''}
                ${s.title ? `<h2 class="sl-title" data-fit="1">${esc(s.title)}</h2>` : ''}
                ${s.subtitle ? `<div class="sl-h">${esc(s.subtitle)}</div>` : ''}
            </div>
            ${layout === 'section' ? '' : `<div class="sl-rule"></div><div class="sl-body${cards ? ' cols' : ''}" data-body="1">${told ? storyBody(s, n) : blocks.map(block).join('')}${ST && !closed ? ST.clue(deck, s) : ''}</div>${actionsHtml(s, layout)}`}
            ${foot}            <div class="sl-num">${n + 1} / ${total}</div>
        </section>`;
    }

    // 📱 an upright phone would show the 1920-pixel slide with 8-pixel text: there it is a page to scroll instead
    // (and so would a phone lying on its side)
    const phone = window.matchMedia('(max-width: 640px) and (orientation: portrait), (max-height: 500px) and (orientation: landscape) and (pointer: coarse)');
    const isReader = () => phone.matches && !document.fullscreenElement;

    // Shrink a slide's body text step by step until it fits (long slides from the source decks).
    function fit(stage) {
        if (isReader()) return;
        stage.querySelectorAll('[data-fit]').forEach((t) => {
            t.style.fontSize = '';
            let size = parseFloat(getComputedStyle(t).fontSize);
            while (t.scrollHeight > size * 1.1 * 3 + 4 && size > 48) { size -= 4; t.style.fontSize = size + 'px'; }
        });
        const body = stage.querySelector('[data-body]');
        if (body && !body.querySelector('.sl-video')) {
            const over = () => body.scrollHeight > body.clientHeight + 2 || [...body.querySelectorAll('.fg-w b,.fg-t')].some((e) => e.scrollWidth > e.clientWidth)   // or a word wider than its picture box
                || [...body.querySelectorAll('.fg')].some((e) => e.scrollHeight > e.clientHeight + 2);   // or a picture taller than its place (it is centred, so it would climb over the title)
            const size = (scale) => {
                body.style.setProperty('--k', scale);   // the gaps and paddings shrink with the text
                body.querySelectorAll('.sl-p,.sl-h,.sl-list li,.sl-callout,.sl-card,.st-msg,.st-clue,.st-ask,.st-opt,.st-say,.st-sent,.st-checks li').forEach((el) => {
                    el.style.fontSize = '';
                    const base = parseFloat(getComputedStyle(el).fontSize);
                    el.style.fontSize = Math.round(base * scale) + 'px';
                });
            };
            const shrink = (least) => { let scale = 1; size(scale); while (over() && scale > least) { scale = Math.round((scale - 0.05) * 100) / 100; size(scale); } };
            if (over()) shrink(0.8);
            if (over()) {   // still too long: cards and long lists go in two columns, which keeps the text bigger than shrinking alone
                if (body.querySelectorAll('.sl-card').length > 2) body.classList.add('two');
                body.querySelectorAll('.sl-list').forEach((l) => { if (l.children.length > 3) l.classList.add(l.children.length > 24 ? 'four' : 'two'); });
                shrink(0.45);
            }
        }
        const film = body && body.querySelector('.sl-video video');
        if (film) for (let w = 1180; body.scrollHeight > body.clientHeight + 2 && w > 760; w -= 30) { film.style.width = w + 'px'; film.style.height = w * 9 / 16 + 'px'; }   // under a long title the video is a little smaller
    }

    let wasReader = false;
    // the phone was turned: the same slide in its other shape, with the video where it was and the last slide's button
    function redrawTurned(st) {
        const film = st.querySelector('.sl-video video'), on = film && !film.paused;
        st.innerHTML = slideHtml(deck.slides[idx], idx, deck.slides.length);
        const spot = film && st.querySelector('.sl-video video');
        if (spot) { film.removeAttribute('style'); spot.replaceWith(film); if (on) film.play().catch(() => {}); }
        fit(st);
        if (deck.slides[idx].layout === 'kc') KC.status();
        if (idx === deck.slides.length - 1 && idx > 0) Next.last(st, idx);
    }
    function scaleStage() {
        const wrap = $('dk-wrap'), st = $('dk-stage'), reader = isReader();
        if (wasReader && document.activeElement && document.activeElement.matches('[data-st-text]')) return;   // the phone's keyboard is up: keep the page as it is
        if (document.fullscreenElement && document.fullscreenElement.matches('video')) return;   // a video fills the screen: the slide under it stays, or the video would close
        if (document.body.classList.toggle('reader', reader) !== wasReader) {
            wasReader = reader;
            if (deck) redrawTurned(st);
        }
        if (reader) { st.style.transform = ''; return; }
        const k = Math.min(wrap.clientWidth / 1920, wrap.clientHeight / 1080);
        st.style.transform = `translate(-50%, -50%) scale(${k})`;
    }

    function show(i) {
        if (!deck) return;
        const total = deck.slides.length;
        idx = Math.max(0, Math.min(total - 1, i));
        const s = deck.slides[idx];
        const st = $('dk-stage');
        st.innerHTML = slideHtml(s, idx, total);
        fit(st);
        if (idx === total - 1 && total > 1) Next.last(st, idx);
        $('dk-wrap').scrollTop = 0;
        const left = minutesLeft(idx);
        $('dk-count').innerHTML = `${idx + 1} / ${total}${Parts.label(idx) || (left ? `<small>about ${left} min left</small>` : '')}`;
        keepPlace(idx, total);
        $('dk-prog').style.width = ((idx + 1) / total * 100) + '%';
        $('dk-notes-text').textContent = s.notes || 'No speaker notes for this slide.';
        if ((s.layout || '') === 'kc') KC.status();
        if (window.VCNarrator) window.VCNarrator.onShow(idx);
        const u = new URL(location.href); u.searchParams.set('s', idx + 1); u.searchParams.delete('at'); history.replaceState(null, '', u);
    }

    // about how long is left, at the pace the lesson is read aloud (150 words a minute); quick checks and the Practicals not counted
    let ahead = [];
    function timeSlides() {
        let sum = 0; ahead = new Array(deck.slides.length).fill(0);
        for (let i = deck.slides.length - 1; i >= 0; i--) { ahead[i] = sum; const s = deck.slides[i]; if (s.layout !== 'practice' && s.layout !== 'kc') sum += String(s.notes || s.title || '').split(/\s+/).length / 150; }
    }
    const minutesLeft = (i) => (ahead[i] >= 1 ? Math.round(ahead[i]) : 0);

    // 🧩 the parts of a long lesson
    const Parts = (function () {
        const key = 'vc-deck-parts:' + slug;
        let list = [], seen = new Set(), done = new Set(), box = null, then = null, btn = null;
        const mins = (n) => (n >= 1.5 ? `about ${Math.round(n)} min` : 'about 1 min');
        const partOf = (i) => { let k = 0; list.forEach((p, j) => { if (p.at <= i) k = j; }); return k; };
        const isOpen = () => !!(box && box.classList.contains('open'));
        function load(slides) {
            const at = slides.map((s, i) => (s.part ? i : -1)).filter((i) => i >= 0);
            if (at.length < 2) return;
            list = at.map((a, k) => { const end = (at[k + 1] || slides.length) - 1; return { at: a, end, title: slides[a].part, min: (a ? ahead[a - 1] : ahead[0]) - ahead[end], hands: slides.slice(a, end + 1).some((s) => s.layout === 'practice' || s.layout === 'kc') }; });
            try { done = new Set(JSON.parse(localStorage.getItem(key) || '[]').filter((k) => k < list.length)); } catch (e) { /* storage off */ }
            document.querySelector('.dk-progress').insertAdjacentHTML('beforeend', list.slice(1).map((p) => `<b style="left:${p.at / slides.length * 100}%"></b>`).join(''));
            btn = document.createElement('button'); btn.type = 'button'; btn.id = 'dk-parts-btn'; btn.title = 'The parts of this lesson'; btn.textContent = 'Parts';
            btn.onclick = () => { Narrator.pause(); menu(); };
            $('dk-notes-btn').before(btn);
        }
        function finish(k) { done.add(k); try { localStorage.setItem(key, JSON.stringify([...done])); } catch (e) { /* storage off */ } }
        // "Part 2 of 5 · about 6 min": what is left of this part
        function label(i) {
            if (!list.length) return '';
            const k = partOf(i), p = list[k], left = ahead[i] - ahead[p.end];
            if (i === deck.slides.length - 1) finish(k);
            return `<small>Part ${k + 1} of ${list.length}${left >= 1 && !p.hands ? ` · ${mins(left)}` : ''}</small>`;
        }
        // the end of a part, the first time it is reached in this visit; the last part ends with the lesson itself
        const due = (i) => { const k = partOf(i); return list.length > 1 && k < list.length - 1 && list[k].end === i && !seen.has(k); };
        const row = (p, k) => `<li class="${done.has(k) ? 'ok' : ''}"><button type="button" data-p="${k}"${k === partOf(idx) ? ' aria-current="true"' : ''}><i>${done.has(k) ? '✓' : k + 1}</i><span>${esc(p.title)}</span><small>${p.hands ? 'hands-on' : mins(p.min)}</small></button></li>`;
        function panel(small, head, inner) {
            if (!box) {
                box = document.createElement('div'); box.id = 'dk-part'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'pt-h');
                document.body.appendChild(box); box.addEventListener('click', onClick);
            }
            box.innerHTML = `<div class="kc-panel"><header class="kc-top"><div><small>${small}</small><h2 id="pt-h">${esc(head)}</h2></div><button type="button" class="kc-x" data-p="close" aria-label="Close">✕</button></header><div class="kc-body">${inner}</div></div>`;
            box.classList.add('open');
        }
        function menu() {
            then = null;
            panel(`${done.size} of ${list.length} parts done`, 'Parts of this lesson', `<ol class="pt-list">${list.map(row).join('')}</ol>`);
            const f = box.querySelector('[aria-current]'); if (f) f.focus({ preventScroll: true });
        }
        function open(i, after) {
            const k = partOf(i), p = list[k], n = list[k + 1]; seen.add(k); finish(k); then = after; keepPlace(i + 1, deck.slides.length);
            panel(`Part ${k + 1} of ${list.length}`, p.title, `<p class="pt-done">✓ You've finished this part.</p>
                <p class="pt-next">Next: <b>${esc(n.title)}</b>${n.hands ? '' : `, ${mins(n.min)}`}. This is a good place for a break. Your place is saved on this device.</p>
                <div class="kc-nav"><button type="button" class="kc-btn ghost" data-p="list">See all parts</button><button type="button" class="kc-btn gold" data-p="next">Start part ${k + 2} &rarr;</button></div>`);
            box.querySelector('[data-p="next"]').focus({ preventScroll: true });
        }
        function close() { box.classList.remove('open'); then = null; }
        function onClick(e) {
            const b = e.target.closest('[data-p]'); if (!b) { if (e.target === box) close(); return; }
            const a = b.dataset.p;
            if (a === 'close') close();
            else if (a === 'list') menu();
            else if (a === 'next') { const f = then; close(); if (f) f(); }
            else { const o = document.getElementById('dk-play-start'); if (o) o.remove(); close(); show(list[Number(a)].at); }
        }
        document.addEventListener('keydown', (e) => { if (isOpen() && e.key === 'Escape') { e.stopPropagation(); close(); } }, true);
        return { load, label, due, open, isOpen, list: () => list };
    })();

    // 📍 where the learner was, per lesson, in this browser only
    const placeKey = 'vc-deck-place:' + slug;
    function keepPlace(i, total) {
        if (i < 1) return;   // opening the cover must not lose the place it is about to offer
        const bar = document.getElementById('dk-resume'); if (bar) bar.remove();
        try { if (i >= total - 1) localStorage.removeItem(placeKey); else localStorage.setItem(placeKey, String(i)); } catch (e) { /* storage off */ }
    }
    function offerPlace() {
        let at = 0; try { at = parseInt(localStorage.getItem(placeKey), 10) || 0; } catch (e) { /* storage off */ }
        if (params.get('s') || at < 2 || at >= deck.slides.length - 1) return;
        const bar = document.createElement('div'); bar.id = 'dk-resume';
        bar.innerHTML = `<span>You stopped at slide ${at + 1} of ${deck.slides.length}.</span><button type="button" class="kc-btn gold" data-r="go">Continue there</button><button type="button" class="kc-btn ghost" data-r="no">Start over</button>`;
        bar.onclick = (e) => { const b = e.target.closest('[data-r]'); if (!b) return; bar.remove(); if (b.dataset.r === 'go') { const o = document.getElementById('dk-play-start'); if (o) o.remove(); show(at); } };
        $('dk-wrap').appendChild(bar);
    }

    // ⚡ Quick check: opens between two slides, over the deck. Not graded, not saved, and "Skip" always works.
    const Quick = (function () {
        let plan = {}, done = new Set(), box = null, qs = null, at = 0, picked = null, then = null, right = 0;
        const load = (slides) => { plan = window.VCQuickCheck ? window.VCQuickCheck.plan(slides) : {}; };
        const due = (i) => !!(plan[i] && !done.has(i));
        const isOpen = () => !!(box && box.classList.contains('open'));
        const mix = (q) => { const o = q.options.map((t, i) => ({ t, ok: i === q.answer })); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return Object.assign({}, q, { mixed: o }); };
        function open(i, after) {
            done.add(i); qs = plan[i].map(mix); at = 0; right = 0; picked = null; then = after;
            if (!box) {
                box = document.createElement('div'); box.id = 'dk-quick'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'qk-h');
                document.body.appendChild(box); box.addEventListener('click', onClick);
            }
            box.classList.add('open'); draw();
        }
        function close(go) { box.classList.remove('open'); const f = then; then = null; if (go && f) f(); }
        function draw() {
            const q = qs[at], last = at === qs.length - 1, ok = picked != null && q.mixed[picked].ok;
            const say = picked == null ? '' : `<div class="qk-say ${ok ? 'ok' : 'no'}" role="status"><b>${ok ? '✓ Right.' : `Not quite. It's “${esc(q.mixed.find((o) => o.ok).t)}”.`}</b> ${esc(q.why || (q.topic ? `From “${q.topic}”.` : ''))}</div>`;
            box.innerHTML = `<div class="kc-panel"><header class="kc-top"><div><small>⚡ Quick check · not graded</small><h2 id="qk-h">${qs.length > 1 ? `Question ${at + 1} of ${qs.length}` : 'One question'}</h2></div>
                <button type="button" class="kc-x" data-q="skip" aria-label="Skip the quick check">✕</button></header><div class="kc-body">
                ${q.byHand ? '' : '<p class="kc-count">Which one is this?</p>'}<h3 class="kc-q">${esc(q.q)}</h3>
                <div class="kc-opts">${q.mixed.map((o, i) => `<button type="button" class="kc-opt${picked == null ? '' : o.ok ? ' right' : i === picked ? ' wrong' : ''}" data-o="${i}"${picked == null ? '' : ' disabled'}>${esc(o.t)}</button>`).join('')}</div>${say}
                <div class="kc-nav">${picked == null ? '<button type="button" class="kc-btn ghost" data-q="skip">Skip</button>' : `<button type="button" class="kc-btn ghost" data-q="back">See slide ${q.from + 1} again</button><button type="button" class="kc-btn gold" data-q="next">${last ? 'Carry on' : 'Next question'} &rarr;</button>`}</div>
                ${picked != null && last ? '<p class="qk-pause">A good place for a break: your place is saved on this device.</p>' : ''}</div></div>`;
            const f = box.querySelector(picked == null ? '.kc-opt' : '[data-q="next"]'); if (f) f.focus({ preventScroll: true });
        }
        function onClick(e) {
            const o = e.target.closest('[data-o]');
            if (o) { if (picked == null) { picked = Number(o.dataset.o); if (qs[at].mixed[picked].ok) right++; draw(); } return; }
            const b = e.target.closest('[data-q]'); if (!b) return;
            if (b.dataset.q === 'skip') close(true);
            else if (b.dataset.q === 'back') { const from = qs[at].from; close(false); show(from); }
            else if (at < qs.length - 1) { at++; picked = null; draw(); } else close(true);
        }
        document.addEventListener('keydown', (e) => { if (isOpen() && e.key === 'Escape') { e.stopPropagation(); close(true); } }, true);
        return { load, due, open, isOpen };
    })();
    // moving on by one slide: through the quick check when one is due
    function forward() {
        if (Quick.isOpen() || Parts.isOpen()) return;
        const i = idx, on = () => { Narrator.resume(); show(i + 1); };
        const part = () => { if (Parts.due(i)) { Narrator.hush(); Parts.open(i, on); } else on(); };
        if (Quick.due(i)) { Narrator.hush(); Quick.open(i, part); } else part();
    }

    function toggleNotes() {
        const n = $('dk-notes'); n.hidden = !n.hidden;
        $('dk-notes-btn').setAttribute('aria-pressed', String(!n.hidden));
        try { localStorage.setItem('vc-deck-notes', n.hidden ? '0' : '1'); } catch (e) { /* storage off */ }
        scaleStage();
    }
    function toggleFull() {
        if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {});
    }


    // ➡️ What comes after this lesson: the next one in its Suite, or the way back to the Training Hub (/api/my-path)
    const Next = (function () {
        let ask = null;
        // (fresh: a check was just passed, so what comes next may have changed)
        const link = (cls, fresh) => (ask = (!fresh && ask) || fetch('/api/my-path?after=' + encodeURIComponent(slug), { credentials: 'include', cache: 'no-store' }).then((r) => r.json()).catch(() => ({})))
            .then((d) => { const n = d && d.success && d.next && d.next.open ? d.next : null;
                const g = d && d.niche && d.niche.slug === slug && d.niche.passed && !n && d.niche.task && !d.niche.task.done ? d.niche.task : null;   // the free lesson of the work they chose: now the real thing
                if (g) return `<a class="${cls}" target="_top" data-act="1" href="${esc(g.href)}">Now try it for real: ${esc(g.title)} &rarr;</a>`;
                return n ? `<a class="${cls}" target="_top" data-act="1" href="/decks/deck.html?d=${encodeURIComponent(n.slug)}&amp;from=hub">Next lesson: ${esc(n.title)} &rarr;</a>`
                    : `<a class="${cls}" target="_top" data-act="1" href="/programs.html">Back to the Training Hub &rarr;</a>`; });
        // the last slide says it too
        function last(st, i) { link('sl-go').then((h) => { if (idx === i && !st.querySelector('.sl-actions')) { const s = st.querySelector('.sl-num'); if (s) s.insertAdjacentHTML('beforebegin', `<div class="sl-actions">${h}</div>`); fit(st); } }); }   // the button takes room, so the slide is sized again
        return { link, last };
    })();

    // ✅ The Knowledge Check, over the deck: questions from /api/kc (a new order each time, no answers), graded there and saved
    // to the learner's record; the review shows each answer with why.
    const KC = (function () {
        let box = null, qs = null, picked = {}, at = 0;
        const mineText = (m) => !m || !m.attempts ? 'Not taken yet.' : `Best ${m.best}% · ${m.attempts} attempt${m.attempts === 1 ? '' : 's'}${m.passed ? ' · ✓ passed' : ''}`;
        async function status() {
            const el = document.getElementById('kc-mine');
            if (!el) return;
            try { const d = await (await fetch('/api/kc?slug=' + encodeURIComponent(slug), { credentials: 'include', cache: 'no-store' })).json();
                if (d.success) el.textContent = `${d.total} questions · pass mark ${d.pass}% · ` + (d.admin ? 'admins are not scored' : mineText(d.mine)); }
            catch (e) { /* the button still works */ }
        }
        function shell(inner) {
            if (!box) {
                box = document.createElement('div'); box.id = 'dk-kc'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'kc-h');
                document.body.appendChild(box);
                box.addEventListener('click', onClick);
                document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && box.classList.contains('open')) close(); });
            }
            box.innerHTML = `<div class="kc-panel"><header class="kc-top"><div><small>Knowledge Check</small><h2 id="kc-h">${esc(deck.title)}</h2></div>
                <button type="button" class="kc-x" data-k="close" aria-label="Close">✕</button></header><div class="kc-body">${inner}</div></div>`;
            box.classList.add('open');
        }
        function close() { if (box) box.classList.remove('open'); status(); }
        async function open() {
            shell('<p class="kc-wait">Loading the questions…</p>');
            try {
                const r = await fetch('/api/kc?slug=' + encodeURIComponent(slug), { credentials: 'include', cache: 'no-store' });
                const d = await r.json().catch(() => ({}));
                if (!r.ok || !d.success) throw new Error(d.error || 'The Knowledge Check could not be loaded.');
                qs = d; picked = {}; at = 0; question();
            } catch (e) { shell(`<p class="kc-wait">${esc(e.message)}</p><button type="button" class="kc-btn" data-k="close">Back to the lesson</button>`); }
        }
        function question() {
            const q = qs.questions[at], n = qs.questions.length;
            shell(`<div class="kc-prog"><i style="width:${Math.round(at / n * 100)}%"></i></div>
                <p class="kc-count">Question ${at + 1} of ${n}</p><h3 class="kc-q">${esc(q.q)}</h3>
                <div class="kc-opts" role="radiogroup">${q.options.map((o) => `<button type="button" role="radio" class="kc-opt" data-o="${o.id}" aria-checked="${picked[q.id] === o.id}">${esc(o.text)}</button>`).join('')}</div>
                <div class="kc-nav"><button type="button" class="kc-btn ghost" data-k="prev"${at ? '' : ' disabled'}>&larr; Back</button>
                ${at < n - 1 ? `<button type="button" class="kc-btn" data-k="next"${picked[q.id] == null ? ' disabled' : ''}>Next &rarr;</button>`
                    : `<button type="button" class="kc-btn gold" data-k="submit"${Object.keys(picked).length < n ? ' disabled' : ''}>Submit my answers</button>`}</div>`);
            const f = box.querySelector('[aria-checked="true"]') || box.querySelector('.kc-opt'); if (f) f.focus({ preventScroll: true });   // the keyboard stays with the question
        }
        async function submit() {
            shell('<p class="kc-wait">Checking your answers…</p>');
            try {
                const r = await fetch('/api/kc', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug, answers: picked }) });
                const d = await r.json().catch(() => ({}));
                if (!r.ok || !d.success) throw new Error(d.error || 'Your answers could not be checked. Please try again.');
                shell(`<div class="kc-result ${d.passed ? 'ok' : 'no'}"><b>${d.score}%</b><span>${d.correct} of ${d.total} correct · ${d.passed ? '✓ Passed' : 'Pass mark is ' + d.pass + '%: review and try again'}</span>
                    <small>${d.saved ? 'Saved to your record.' : 'Admin preview: not saved.'}${d.mine ? ' ' + esc(mineText(d.mine)) : ''}</small></div>
                    ${d.certificate ? `<div class="kc-result ok"><span>🎓 You completed the ${esc(d.certificate.suite)}!</span><a class="kc-btn gold" style="text-decoration:none" href="/certificate.html?code=${encodeURIComponent(d.certificate.code)}" target="_blank" rel="noopener">View my certificate</a></div>` : ''}
                    <h3 class="kc-rev-h">Review</h3>
                    <ol class="kc-review">${d.review.map((x) => `<li class="${x.right ? 'ok' : 'no'}"><b>${esc(x.q)}</b>
                        <span>${x.right ? '✓' : '✕'} Your answer: ${esc(x.chosenText || '—')}</span>${x.right ? '' : `<span class="kc-right">Correct answer: ${esc(x.answerText)}</span>`}
                        ${x.why ? `<small>${esc(x.why)}</small>` : ''}</li>`).join('')}</ol>
                    <div class="kc-nav"><button type="button" class="kc-btn ghost" data-k="close">Back to the lesson</button><button type="button" class="kc-btn ${d.passed ? 'ghost' : 'gold'}" data-k="again">Try again</button></div>`);
                if (d.passed) { const nav = box.querySelector('.kc-nav'); Next.link('kc-btn gold', true).then((h) => { if (h && nav.isConnected) nav.insertAdjacentHTML('beforeend', h); });
                    if (window.VCNiche && d.saved) VCNiche.offer(nav.parentElement, 'lesson'); }
            } catch (e) { shell(`<p class="kc-wait">${esc(e.message)}</p><div class="kc-nav"><button type="button" class="kc-btn" data-k="retry">Try again</button></div>`); }
        }
        function onClick(e) {
            if (e.target === box) { if (!box.querySelector('.kc-opts') || !Object.keys(picked).length) close(); return; }   // a stray click must not lose answers already given
            const o = e.target.closest('[data-o]');
            if (o) { picked[qs.questions[at].id] = Number(o.dataset.o); question(); return; }
            const k = e.target.closest('[data-k]');
            if (!k || k.disabled) return;
            const a = k.dataset.k;
            if (a === 'close') close();
            else if (a === 'next') { at++; question(); }
            else if (a === 'prev') { at--; question(); }
            else if (a === 'submit') submit();
            else if (a === 'again') open();
            else if (a === 'retry') submit();
        }
        return { open, status, isOpen: () => !!(box && box.classList.contains('open')) };
    })();


    // 🎬 Video lesson: the lesson as a narrated video, in the player. ▶ Play reads each slide's speaker notes aloud (the
    // browser's own text-to-speech, no download, no cost) with captions, and moves on by itself. It pauses at a Practical, a
    // Knowledge Check and a YouTube "Watch" slide, where the learner has something to do; ▶ Play carries on. Turning a page by
    // hand while it plays reads the new page. ?play=1 opens with the big start button (speech needs one tap to begin).
    const Narrator = (function () {
        const synth = window.speechSynthesis;
        let playing = false, queue = [], at = 0, rate = 1, voice = null, gen = 0, cap = null, btn = null, rateBtn = null;
        const RATES = [1, 1.15, 1.3, 0.9];
        function pickVoice() {
            if (!synth) return null;
            const vs = synth.getVoices().filter((v) => /^en[-_]/i.test(v.lang));
            const pref = [/Google US English/i, /Microsoft (Aria|Jenny|Guy).*Online/i, /Samantha/i, /Microsoft (Aria|Jenny|Zira)/i, /en[-_]US/i];
            for (const re of pref) { const v = vs.find((x) => re.test(x.name) || re.test(x.lang)); if (v) return v; }
            return vs[0] || null;
        }
        if (synth) { voice = pickVoice(); synth.onvoiceschanged = () => { voice = pickVoice(); }; }
        // what a slide says: its notes, or (with no notes) its title and text
        function script(s) {
            const t = String(s.notes || '').trim() || [s.title, ...(s.blocks || []).map((b) => b.text || (b.items || []).map((i) => typeof i === 'string' ? i : [i.title, i.text].filter(Boolean).join(': ')).join('. '))].filter(Boolean).join('. ');
            return (t.replace(/\s+/g, ' ').match(/[^.!?]+[.!?]+["')\]]*\s*|[^.!?]+$/g) || []).map((x) => x.trim()).filter(Boolean);
        }
        const stopsAt = (s) => s.layout === 'practice' || s.layout === 'kc' || s.layout === 'choose' || s.layout === 'write' || (s.blocks || []).some((b) => b.type === 'video');
        function caption(t) { if (cap) { cap.textContent = t || ''; cap.hidden = !t; } }
        function setBtn() { if (btn) { btn.innerHTML = playing ? '❚❚ Pause' : '▶ Play<span class="dk-w"> lesson</span>'; btn.setAttribute('aria-pressed', String(playing)); } }
        function speakSlide(i) {
            const my = ++gen; synth.cancel();
            queue = script(deck.slides[i]); at = 0;
            const next = () => {
                if (my !== gen || !playing) return;
                if (at >= queue.length) return slideDone(i, my);
                const u = new SpeechSynthesisUtterance(queue[at]);
                if (voice) u.voice = voice; u.lang = (voice && voice.lang) || 'en-US'; u.rate = rate;
                u.onend = () => { if (my === gen) { at++; next(); } };
                u.onerror = (e) => { if (my === gen && e.error !== 'interrupted' && e.error !== 'canceled') { at++; next(); } };
                caption(queue[at]);
                synth.speak(u);
            };
            next();
        }
        function slideDone(i, my) {
            const s = deck.slides[i];
            if (stopsAt(s)) {
                playing = false; setBtn(); hushed = isStory(s);   // a choice made on a story slide goes on reading by itself
                caption(isStory(s) ? (s.layout === 'choose' ? 'Your turn: choose one, then go on.' : 'Your turn: write your message, then press the arrow to go on.') : s.layout === 'kc' ? 'Paused: take the Knowledge Check, then press ▶ Play to finish the lesson.' : s.layout === 'practice' ? 'Paused: do the Practical, then press ▶ Play to continue.' : 'Paused: watch the video, then press ▶ Play to continue.');
                return;
            }
            if (i >= deck.slides.length - 1) { playing = false; setBtn(); caption('That\u2019s the end of the lesson. Well done!'); return; }
            setTimeout(() => { if (my === gen && playing) forward(); }, 700);
        }
        function play() {
            if (!synth) { caption('Your browser can\u2019t read aloud. Try Chrome, Edge or Safari, or read the Notes instead.'); return; }
            playing = true; setBtn(); hideStart();
            // at a stop it has already read, ▶ goes on to the next slide
            if (cap && /^(Paused|Your turn)/.test(cap.textContent) && idx < deck.slides.length - 1) show(idx + 1); else speakSlide(idx);
        }
        function pause() { playing = false; hushed = false; gen++; synth && synth.cancel(); setBtn(); caption(''); }
        function hideStart() { const o = document.getElementById('dk-play-start'); if (o) o.remove(); }
        function mount() {
            const tools = document.querySelector('.dk-tools');
            btn = document.createElement('button'); btn.type = 'button'; btn.id = 'dk-play-btn'; btn.title = 'Play this lesson as a narrated video (P)';
            btn.onclick = () => (playing ? pause() : play());
            rateBtn = document.createElement('button'); rateBtn.type = 'button'; rateBtn.id = 'dk-rate-btn'; rateBtn.title = 'Reading speed'; rateBtn.textContent = '1×';
            rateBtn.onclick = () => { rate = RATES[(RATES.indexOf(rate) + 1) % RATES.length]; rateBtn.textContent = rate + '×'; if (playing) speakSlide(idx); };
            tools.prepend(rateBtn); tools.prepend(btn); setBtn();
            cap = document.createElement('div'); cap.id = 'dk-caption'; cap.setAttribute('aria-live', 'polite'); cap.hidden = true;
            document.getElementById('dk-wrap').appendChild(cap);
            if (new URLSearchParams(location.search).get('play') === '1') {
                const o = document.createElement('button'); o.type = 'button'; o.id = 'dk-play-start';
                o.innerHTML = '<span>▶</span><b>Start the video lesson</b><small>Narrated slides with captions · pauses at the Practical and Knowledge Check</small>';
                o.onclick = play; document.getElementById('dk-wrap').appendChild(o);
            }
            document.addEventListener('keydown', (e) => { if ((e.key === 'p' || e.key === 'P') && !(e.target.closest && e.target.closest('input,textarea,#dk-kc,#dk-quick,#dk-part,#vcc')) && !Quick.isOpen() && !Parts.isOpen() && !KC.isOpen()) { e.preventDefault(); playing ? pause() : play(); } });
            window.addEventListener('pagehide', () => synth && synth.cancel());
        }
        // a page turn (by hand or by the narrator): read it if playing
        function onShow(i) { if (playing) speakSlide(i); else if (cap && !/^Paused/.test(cap.textContent)) caption(''); }
        // a quick check opens while it plays: quiet for the questions, then on by itself
        let hushed = false;
        function hush() { hushed = hushed || playing; if (playing) { pause(); hushed = true; } }
        function resume() { if (hushed) { hushed = false; playing = true; setBtn(); } }
        return { mount, onShow, play, pause, hush, resume, isPlaying: () => playing };
    })();
    window.VCNarrator = Narrator;

    $('dk-prev').onclick = () => show(idx - 1);
    $('dk-next').onclick = forward;
    $('dk-notes-btn').onclick = toggleNotes;
    $('dk-full-btn').onclick = toggleFull;
    $('dk-stage').onclick = (e) => {
        if (e.target.closest && e.target.closest('[data-kc]')) { KC.open(); return; }
        if (e.target.closest && storyTap(e)) return;
        if (e.target.closest && e.target.closest('[data-act],a,button,.sl-video')) return;   // a Practical's link, the check's button or a video: not a page turn
        const r = e.currentTarget.getBoundingClientRect(); if (isReader()) return;   // on a phone a tap is for reading and scrolling: the arrows and a swipe turn the page
        if (e.clientX < r.left + r.width / 3) show(idx - 1); else forward(); };
    $('dk-stage').addEventListener('input', storyType);
    $('dk-stage').addEventListener('play', () => { if (Narrator.isPlaying()) Narrator.hush(); }, true);   // one voice at a time
    document.addEventListener('keydown', (e) => {
        if (e.key === ' ' && e.target.closest && e.target.closest('button,a,video,.sl-card.tap')) return;   // a space presses the button
        if (/^Arrow/.test(e.key) && e.target.matches && e.target.matches('video')) return;   // the arrows move the video's own bar
        if (e.target.closest && e.target.closest('input,textarea,#dk-kc,#dk-quick,#dk-part')) return;
        if (Quick.isOpen() || Parts.isOpen() || KC.isOpen()) return;
        const k = e.key;
        if (k === 'ArrowRight' || k === 'PageDown' || k === ' ') { e.preventDefault(); forward(); }
        else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); show(idx - 1); }
        else if (k === 'Home') show(0);
        else if (k === 'End') show(Infinity);
        else if (k === 'n' || k === 'N') toggleNotes();
        else if (k === 'f' || k === 'F') toggleFull();
    });
    window.addEventListener('resize', scaleStage);
    // the letters came after the slide was measured (a slow phone's first visit): they are wider or taller, so it is measured again
    if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => { const st = $('dk-stage'); if (deck && st && st.firstElementChild) fit(st); });
    document.addEventListener('fullscreenchange', scaleStage);
    let touch = null;
    $('dk-wrap').addEventListener('touchstart', (e) => { touch = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }, { passive: true });
    $('dk-wrap').addEventListener('touchend', (e) => {
        if (!touch) return;
        const dx = e.changedTouches[0].clientX - touch.x, dy = e.changedTouches[0].clientY - touch.y; touch = null;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) { if (dx < 0) forward(); else show(idx - 1); }   // sideways, not a scroll
    });

    try { if (localStorage.getItem('vc-deck-notes') === '1') toggleNotes(); } catch (e) { /* storage off */ }
    scaleStage();

    if (!slug) { $('dk-stage').innerHTML = '<div class="dk-empty">No deck chosen. Open one from All decks.</div>'; $('dk-name').textContent = 'Training Decks'; return; }
    (window.EARLY_DECK || fetch(`/decks/data/${slug}.json`, { credentials: 'include' }))
        .then((r) => { if (!r.ok) throw new Error(r.status === 403 ? 'locked' : r.status); return r.json(); })
        .then((d) => {
            deck = d;
            if (!Array.isArray(deck.slides) || !deck.slides.length) throw new Error('empty');
            document.title = `${deck.title} · The Virtual Circle`;
            $('dk-name').textContent = deck.course ? `${deck.course} · ${deck.title}` : deck.title;
            Quick.load(deck.slides); timeSlides(); Parts.load(deck.slides); Narrator.mount();
            const kcAt = params.get('at') === 'kc' ? deck.slides.findIndex((s) => s.layout === 'kc') : -1;   // back from the Practical: straight to the check
            if (kcAt > 0) { show(kcAt); return; }
            show((parseInt(params.get('s'), 10) || 1) - 1);
            offerPlace();
            // (no download: the decks are watched here only, never handed out as files)
        })
        .catch((e) => { $('dk-stage').innerHTML = e && e.message === 'locked'
            ? '<div class="dk-empty"><div>🔒 This lesson is locked. Unlock its Suite on the <a href="/programs.html" target="_top">Training Hub</a> to open it.</div></div>'
            : '<div class="dk-empty">This lesson could not be loaded. Go back and try again.</div>'; $('dk-name').textContent = 'Training Decks'; });
})();
