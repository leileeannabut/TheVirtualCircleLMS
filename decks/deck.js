/* The Virtual Circle training deck player.
   /decks/deck.html?d=<slug>  loads /decks/data/<slug>.json:
   { "title": "...", "course": "...", "slides": [ {
       "layout": "cover" | "section" | "content" (default),
       "kicker": "...", "title": "...", "subtitle": "...",
       "blocks": [ {"type":"p","text":"..."} | {"type":"h","text":"..."} | {"type":"list","items":["..."]}
                 | {"type":"callout","text":"..."} | {"type":"cards","items":[{"title":"...","text":"..."}]} ],
       "notes": "..." } ] }
   🧪 "layout": "practice" — the lesson's Practical, right before its Knowledge Check: the blocks say what to do, and
      "practice": { "tool": "<decks/practice-tools.js key>", "pack": "<Skills Lab pack, for tool lab>", "title", "note" }
      adds the button that opens the tool (signed in, with the lesson's course as ?program=).
   ✅ "layout": "kc" — the Knowledge Check: a button opens it over the deck. Its questions and answers are never in this
      file: they live in decks/kc/<slug>.json and are asked and graded by /api/kc, which saves the score to the learner's record.
   Keys: arrows / space / PageUp-PageDown move, Home/End jump, N notes, F full screen.
   ?s=<n> opens slide n (1-based) and the address keeps up as you move. */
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
        if (back) { back.href = '/programs.html'; back.textContent = '\u2190 Back to Training Hub'; }
    }   // inside a Training Directory card's slide window

    function block(b) {
        switch (b.type) {
            case 'h': return `<h3 class="sl-h">${esc(b.text)}</h3>`;
            case 'list': return `<ul class="sl-list">${(b.items || []).map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`;
            case 'callout': return `<p class="sl-callout">${esc(b.text)}</p>`;
            case 'cards': return (b.items || []).map((c) => `<div class="sl-card">${c.title ? `<b>${esc(c.title)}</b>` : ''}${esc(c.text || '')}</div>`).join('');
            // ▶ a YouTube video from an official channel: { type: 'video', youtube: '<11-character id>', title, channel, start (seconds) }
            // youtube-nocookie.com (privacy-enhanced mode), no related videos from other channels at the end
            case 'video': {
                const id = /^[A-Za-z0-9_-]{11}$/.test(String(b.youtube || '')) ? b.youtube : '';
                if (!id) return '';
                const start = Number(b.start) > 0 ? '&start=' + Math.floor(Number(b.start)) : '';
                return `<div class="sl-video"><iframe src="https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1${start}" title="${esc(b.title || 'Video')}" loading="lazy"
                    allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>
                    <small>▶ ${esc(b.title || '')}${b.channel ? ' · ' + esc(b.channel) : ''}</small></div>`;
            }
            default: return `<p class="sl-p">${esc(b.text)}</p>`;
        }
    }

    const PT = window.VC_PRACTICE_TOOLS;
    // the extra row a Practical or Knowledge Check slide carries under its body
    function actionsHtml(s, layout) {
        if (layout === 'practice' && s.practice && PT) {
            const href = PT.hrefOf(s.practice, deck.track);
            return href ? `<div class="sl-actions"><a class="sl-go" href="${esc(href)}" data-act="1">Open ${esc(PT.labelOf(s.practice))} &rarr;</a>
                <span class="sl-go-note">Opens in a new tab. Come back here for the Knowledge Check.</span></div>` : '';
        }
        if (layout === 'kc') return `<div class="sl-actions"><button type="button" class="sl-go" data-kc="1" data-act="1">Start the Knowledge Check &rarr;</button><span class="sl-go-note" id="kc-mine"></span></div>`;
        return '';
    }

    function slideHtml(s, n, total) {
        const layout = s.layout || (n === 0 ? 'cover' : 'content');
        if (layout === 'cover') {
            return `<section class="sl cover">
                <img class="sl-logo" src="/img/virtual-circle-logo.jpg" alt="The Virtual Circle">
                <div class="sl-head">
                    ${s.kicker ? `<div class="sl-kicker">${esc(s.kicker)}</div>` : ''}
                    <h1 class="sl-title" data-fit="1">${esc(s.title || deck.title)}</h1>
                    ${s.subtitle ? `<div class="sl-sub">${esc(s.subtitle)}</div>` : ''}
                    <div class="sl-brand">The Virtual Circle</div>
                </div>
            </section>`;
        }
        const blocks = s.blocks || [];
        const cards = blocks.length && blocks.every((b) => b.type === 'cards');
        return `<section class="sl ${layout === 'section' ? 'section' : ''}${layout === 'practice' ? ' practice' : ''}${layout === 'kc' ? ' kc' : ''}">
            <img class="sl-mark" src="/img/virtual-circle-mark.png" alt="The Virtual Circle">
            <div class="sl-head">
                ${s.kicker ? `<div class="sl-kicker">${esc(s.kicker)}</div>` : ''}
                ${s.title ? `<h2 class="sl-title" data-fit="1">${esc(s.title)}</h2>` : ''}
                ${s.subtitle ? `<div class="sl-h">${esc(s.subtitle)}</div>` : ''}
            </div>
            ${layout === 'section' ? '' : `<div class="sl-rule"></div><div class="sl-body${cards ? ' cols' : ''}" data-body="1">${blocks.map(block).join('')}</div>${actionsHtml(s, layout)}`}
            <div class="sl-num">${n + 1} / ${total}</div>
        </section>`;
    }

    // Shrink a slide's body text step by step until it fits (long slides from the source decks).
    function fit(stage) {
        const body = stage.querySelector('[data-body]');
        if (body && !body.querySelector('.sl-video')) {
            const over = () => body.scrollHeight > body.clientHeight + 2;
            const size = (scale) => {
                body.style.setProperty('--k', scale);   // the gaps and paddings shrink with the text
                body.querySelectorAll('.sl-p,.sl-h,.sl-list li,.sl-callout,.sl-card').forEach((el) => {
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
        stage.querySelectorAll('[data-fit]').forEach((t) => {
            let size = parseFloat(getComputedStyle(t).fontSize);
            while (t.scrollHeight > size * 1.1 * 3 + 4 && size > 48) { size -= 4; t.style.fontSize = size + 'px'; }
        });
    }

    function scaleStage() {
        const wrap = $('dk-wrap'), st = $('dk-stage');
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
        $('dk-count').textContent = `${idx + 1} / ${total}`;
        $('dk-prog').style.width = ((idx + 1) / total * 100) + '%';
        $('dk-notes-text').textContent = s.notes || 'No speaker notes for this slide.';
        if ((s.layout || '') === 'kc') KC.status();
        if (window.VCNarrator) window.VCNarrator.onShow(idx);
        const u = new URL(location.href); u.searchParams.set('s', idx + 1); history.replaceState(null, '', u);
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
        }
        async function submit() {
            shell('<p class="kc-wait">Checking your answers…</p>');
            try {
                const r = await fetch('/api/kc', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug, answers: picked }) });
                const d = await r.json().catch(() => ({}));
                if (!r.ok || !d.success) throw new Error(d.error || 'Your answers could not be checked. Please try again.');
                shell(`<div class="kc-result ${d.passed ? 'ok' : 'no'}"><b>${d.score}%</b><span>${d.correct} of ${d.total} correct · ${d.passed ? '✓ Passed' : 'Pass mark is ' + d.pass + '%: review and try again'}</span>
                    <small>${d.saved ? 'Saved to your record.' : 'Admin preview: not saved.'}${d.mine ? ' ' + esc(mineText(d.mine)) : ''}</small></div>
                    <h3 class="kc-rev-h">Review</h3>
                    <ol class="kc-review">${d.review.map((x) => `<li class="${x.right ? 'ok' : 'no'}"><b>${esc(x.q)}</b>
                        <span>${x.right ? '✓' : '✕'} Your answer: ${esc(x.chosenText || '—')}</span>${x.right ? '' : `<span class="kc-right">Correct answer: ${esc(x.answerText)}</span>`}
                        ${x.why ? `<small>${esc(x.why)}</small>` : ''}</li>`).join('')}</ol>
                    <div class="kc-nav"><button type="button" class="kc-btn ghost" data-k="close">Back to the lesson</button><button type="button" class="kc-btn gold" data-k="again">Try again</button></div>`);
            } catch (e) { shell(`<p class="kc-wait">${esc(e.message)}</p><div class="kc-nav"><button type="button" class="kc-btn" data-k="retry">Try again</button></div>`); }
        }
        function onClick(e) {
            if (e.target === box) return close();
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
        return { open, status };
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
        const stopsAt = (s) => s.layout === 'practice' || s.layout === 'kc' || (s.blocks || []).some((b) => b.type === 'video');
        function caption(t) { if (cap) { cap.textContent = t || ''; cap.hidden = !t; } }
        function setBtn() { if (btn) { btn.textContent = playing ? '❚❚ Pause' : '▶ Play lesson'; btn.setAttribute('aria-pressed', String(playing)); } }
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
                playing = false; setBtn();
                caption(s.layout === 'kc' ? 'Paused: take the Knowledge Check, then press ▶ Play to finish the lesson.' : s.layout === 'practice' ? 'Paused: do the Practical, then press ▶ Play to continue.' : 'Paused: watch the video, then press ▶ Play to continue.');
                return;
            }
            if (i >= deck.slides.length - 1) { playing = false; setBtn(); caption('That\u2019s the end of the lesson. Well done!'); return; }
            setTimeout(() => { if (my === gen && playing) show(i + 1); }, 700);
        }
        function play() {
            if (!synth) { caption('Your browser can\u2019t read aloud. Try Chrome, Edge or Safari, or read the Notes instead.'); return; }
            playing = true; setBtn(); hideStart();
            // at a stop it has already read, ▶ goes on to the next slide
            if (cap && /^Paused/.test(cap.textContent) && idx < deck.slides.length - 1) show(idx + 1); else speakSlide(idx);
        }
        function pause() { playing = false; gen++; synth && synth.cancel(); setBtn(); caption(''); }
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
            document.addEventListener('keydown', (e) => { if ((e.key === 'p' || e.key === 'P') && !(e.target.closest && e.target.closest('input,textarea,#dk-kc,#vcc'))) { e.preventDefault(); playing ? pause() : play(); } });
            window.addEventListener('pagehide', () => synth && synth.cancel());
        }
        // a page turn (by hand or by the narrator): read it if playing
        function onShow(i) { if (playing) speakSlide(i); else if (cap && !/^Paused/.test(cap.textContent)) caption(''); }
        return { mount, onShow, play, pause };
    })();
    window.VCNarrator = Narrator;

    $('dk-prev').onclick = () => show(idx - 1);
    $('dk-next').onclick = () => show(idx + 1);
    $('dk-notes-btn').onclick = toggleNotes;
    $('dk-full-btn').onclick = toggleFull;
    $('dk-stage').onclick = (e) => {
        if (e.target.closest && e.target.closest('[data-kc]')) { KC.open(); return; }
        if (e.target.closest && e.target.closest('[data-act],a,button')) return;   // a Practical's link or the check's button: not a page turn
        const r = e.currentTarget.getBoundingClientRect(); show(idx + (e.clientX < r.left + r.width / 3 ? -1 : 1)); };
    document.addEventListener('keydown', (e) => {
        if (e.target.closest && e.target.closest('input,textarea,#dk-kc')) return;
        const k = e.key;
        if (k === 'ArrowRight' || k === 'PageDown' || k === ' ') { e.preventDefault(); show(idx + 1); }
        else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); show(idx - 1); }
        else if (k === 'Home') show(0);
        else if (k === 'End') show(Infinity);
        else if (k === 'n' || k === 'N') toggleNotes();
        else if (k === 'f' || k === 'F') toggleFull();
    });
    window.addEventListener('resize', scaleStage);
    document.addEventListener('fullscreenchange', scaleStage);
    let touchX = null;
    $('dk-wrap').addEventListener('touchstart', (e) => { touchX = e.touches[0].clientX; }, { passive: true });
    $('dk-wrap').addEventListener('touchend', (e) => { if (touchX == null) return; const dx = e.changedTouches[0].clientX - touchX; if (Math.abs(dx) > 40) show(idx + (dx < 0 ? 1 : -1)); touchX = null; });

    try { if (localStorage.getItem('vc-deck-notes') === '1') toggleNotes(); } catch (e) { /* storage off */ }
    scaleStage();

    if (!slug) { $('dk-stage').innerHTML = '<div class="dk-empty">No deck chosen. Open one from All decks.</div>'; $('dk-name').textContent = 'Training Decks'; return; }
    fetch(`/decks/data/${slug}.json`, { credentials: 'include' })
        .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then((d) => {
            deck = d;
            if (!Array.isArray(deck.slides) || !deck.slides.length) throw new Error('empty');
            document.title = `${deck.title} · The Virtual Circle`;
            $('dk-name').textContent = deck.course ? `${deck.course} · ${deck.title}` : deck.title;
            Narrator.mount();
            show((parseInt(params.get('s'), 10) || 1) - 1);
            // (no download: the decks are watched here only, never handed out as files)
        })
        .catch(() => { $('dk-stage').innerHTML = '<div class="dk-empty">This deck could not be loaded. Go back to All decks and try again.</div>'; $('dk-name').textContent = 'Training Decks'; });
})();
