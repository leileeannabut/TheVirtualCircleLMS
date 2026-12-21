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
            default: return `<p class="sl-p">${esc(b.text)}</p>`;
        }
    }

    const PT = window.VC_PRACTICE_TOOLS;
    // the extra row a Practical or Knowledge Check slide carries under its body
    function actionsHtml(s, layout) {
        if (layout === 'practice' && s.practice && PT) {
            const href = PT.hrefOf(s.practice, deck.track);
            return href ? `<div class="sl-actions"><a class="sl-go" href="${esc(href)}" target="_blank" rel="noopener" data-act="1">Open ${esc(PT.labelOf(s.practice))} &rarr;</a>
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
        if (body) {
            let scale = 1;
            while (body.scrollHeight > body.clientHeight + 2 && scale > 0.55) {
                scale -= 0.05;
                body.style.fontSize = '';
                body.querySelectorAll('.sl-p,.sl-h,.sl-list li,.sl-callout,.sl-card').forEach((el) => {
                    el.style.fontSize = '';
                    const base = parseFloat(getComputedStyle(el).fontSize);
                    el.style.fontSize = Math.round(base * scale) + 'px';
                });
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
            show((parseInt(params.get('s'), 10) || 1) - 1);
            // (no download: the decks are watched here only, never handed out as files)
        })
        .catch(() => { $('dk-stage').innerHTML = '<div class="dk-empty">This deck could not be loaded. Go back to All decks and try again.</div>'; $('dk-name').textContent = 'Training Decks'; });
})();
