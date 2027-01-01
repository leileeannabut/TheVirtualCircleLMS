/* 📖 The lessons, as cards on the Virtual Circle Training Hub (programs.html draws the Suites; each opened Suite shows these).
   One card a lesson. Pressing it drops it open in place: what the lesson covers, Start (the slides, decks/deck.html), the narrated
   video, the lesson as text, and the practice that goes with it. A lesson the person may not open yet is a plain card with a lock;
   the server keeps its file closed too (functions/_paywall.js).
   The list is decks/data/index.json:
     { slug, title, track, slides, kc, ..., "practice": [ { "title", "tool": "docket", "note", "href" (optional) } ] }
   "tool" is a key of decks/practice-tools.js (window.VC_PRACTICE_TOOLS), shared with the lesson player.
   VCLessons: card(d, n, o) · toggle(slug) · redraw() · open(trackKey, title, slugs, slug) · lessonsFor(trackKey) */
(function () {
    'use strict';
    if (window.VCLessons) return;
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const PT = () => window.VC_PRACTICE_TOOLS || { hrefOf: () => '', labelOf: () => 'Practice tool' };
    const deck = (slug, play) => `/decks/deck.html?d=${encodeURIComponent(slug)}&from=hub${play ? '&play=1' : ''}`;
    const many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
    let index = null;
    const opened = new Set(), text = new Set(), got = {}, known = {};   // dropped open · shown as text · lesson files · the list's entries

    async function getIndex() {
        if (index) return index;
        const r = await fetch('/decks/data/index.json', { credentials: 'include', cache: 'no-store' });
        if (!r.ok) throw new Error('index ' + r.status);
        const list = await r.json();
        return (index = (Array.isArray(list) ? list : []).filter((d) => d && /^[a-z0-9-]+$/.test(String(d.slug || ''))));
    }
    const lessonsFor = async (key) => (await getIndex()).filter((d) => d.track === key)
        .sort((a, b) => (a.order || 0) - (b.order || 0) || String(a.title).localeCompare(String(b.title), undefined, { numeric: true }));

    // ---------- a lesson's card. o: { open (may they read it), chip (html), passed, started, lock (why it is closed) } ----------
    function card(d, n, o) {
        known[d.slug] = d; d._o = o;
        const id = 'lc-' + d.slug, on = o.open && opened.has(d.slug), meta = [d.slides ? many(d.slides, 'slide') : '', Array.isArray(d.practice) && d.practice.length ? 'practice' : '', d.kc ? 'Knowledge Check' : ''].filter(Boolean).join(' · ');
        const face = `<span class="lc-n" aria-hidden="true">${o.passed ? '✓' : n}</span><span class="lc-t"><b class="tp-lt">${esc(d.title)}</b><small>${esc(meta)}</small></span>${o.chip || ''}`;
        if (!o.open) return `<li class="lc lk"><div class="lc-h">${face}<span class="lc-lock" title="${esc(o.lock)}"><span aria-hidden="true">🔒</span><span class="lc-sr">${esc(o.lock)}</span></span></div></li>`;
        return `<li class="lc op${on ? ' on' : ''}${o.passed ? ' done' : ''}" data-lesson="${esc(d.slug)}"><button type="button" class="lc-h tp-lo" data-slug="${esc(d.slug)}" aria-expanded="${on}" aria-controls="${id}">${face}<span class="lc-v" aria-hidden="true"></span></button>
            <div class="lc-b" id="${id}"${on ? '' : ' hidden'}>${on ? body(d) : ''}</div></li>`;
    }
    function body(d) {
        const o = d._o || {}, full = got[d.slug], acts = (Array.isArray(d.practice) ? d.practice : []).map((p) => ({ p, href: p && PT().hrefOf(p, d.track, d.slug) })).filter((a) => a.href);
        const inside = !full ? '<p class="lc-wait">Loading what is inside…</p>' : full.error ? `<p class="lc-wait">${esc(full.error)}</p>` : covers(full);
        return `${inside}<div class="lc-acts"><a class="tp-btn gold" href="${esc(deck(d.slug))}">${o.passed ? 'Open it again' : o.started ? 'Continue the lesson' : 'Start the lesson'} &rarr;</a>
            <a class="tp-btn ghost" href="${esc(deck(d.slug, true))}">▶ Watch as a video</a>
            ${full && !full.error ? `<button type="button" class="tp-btn ghost" data-lc-text="${esc(d.slug)}" aria-expanded="${text.has(d.slug)}">${text.has(d.slug) ? 'Hide the text' : 'Read as text'}</button>` : ''}</div>
            ${acts.length ? `<div class="lc-pr"><b>Practice for this lesson</b>${acts.map((a) => `<a href="${esc(a.href)}"><span>${esc(a.p.title || 'Skill activity')}<small>${esc([PT().labelOf(a.p), a.p.note].filter(Boolean).join(' · '))}</small></span><i>Open</i></a>`).join('')}</div>` : ''}
            ${full && !full.error && text.has(d.slug) ? `<div class="vl-text">${lessonHtml(full)}</div>` : ''}`;
    }
    // what is inside: the lesson's own parts, or its sections, or the points it makes
    function covers(d) {
        const s = d.slides || [], plain = (x) => String(x || '').trim(), uniq = (a) => [...new Set(a.map(plain).filter(Boolean))];
        let list = uniq(s.map((x) => x.part));
        if (list.length < 2) list = uniq(s.filter((x) => x.layout === 'section').map((x) => x.title));
        if (list.length < 2) list = uniq(s.filter((x) => (x.layout || 'content') === 'content').map((x) => x.title)).filter((t) => !/^(objectives?|key takeaways|practice activity|agenda)$/i.test(t));
        const more = list.length - 8;
        return list.length ? `<div class="lc-in"><b>What you’ll cover</b><ul>${list.slice(0, 8).map((t) => `<li>${esc(t)}</li>`).join('')}${more > 0 ? `<li class="more">and ${more} more</li>` : ''}</ul></div>` : '';
    }
    async function load(slug) {
        if (got[slug] && !got[slug].error) return;
        try {
            const r = await fetch('/decks/data/' + slug + '.json', { credentials: 'include', cache: 'no-store' });
            got[slug] = r.status === 403 ? { error: 'This lesson is locked. Unlock its Suite, or the Full Suite, to open it.' } : r.ok ? await r.json() : { error: 'What is inside could not be loaded. You can still start the lesson.' };
        } catch (e) { got[slug] = { error: 'What is inside could not be loaded. Check your connection.' }; }
        paint(slug);
    }
    // one card brought up to date in place: nothing else on the page moves, and the keyboard keeps its place
    function paint(slug) {
        const li = document.querySelector(`.lc[data-lesson="${slug}"]`), d = known[slug]; if (!li || !d) return;
        const on = opened.has(slug), b = li.querySelector('.lc-b'), f = b.contains(document.activeElement) && document.activeElement.dataset.lcText;
        li.classList.toggle('on', on); li.querySelector('.lc-h').setAttribute('aria-expanded', String(on));
        b.hidden = !on; b.innerHTML = on ? body(d) : '';
        if (f) { const x = b.querySelector('[data-lc-text]'); if (x) x.focus({ preventScroll: true }); }
    }
    function toggle(slug, force) {
        const on = force === undefined ? !opened.has(slug) : force;
        if (on) opened.add(slug); else opened.delete(slug);
        paint(slug);
        if (!on) return;
        load(slug);
        const h = document.querySelector(`.lc[data-lesson="${slug}"] .lc-h`); if (h) h.scrollIntoView({ block: innerWidth < 700 ? 'start' : 'nearest', behavior: 'smooth' });
    }
    // (the Hub drew its cards again: the ones dropped open still need what is inside them)
    function redraw() { document.querySelectorAll('.lc.on[data-lesson]').forEach((li) => { if (!got[li.dataset.lesson]) load(li.dataset.lesson); }); }

    document.addEventListener('click', (e) => {
        const h = e.target.closest('.lc-h[data-slug]'); if (h) return toggle(h.dataset.slug);
        const t = e.target.closest('[data-lc-text]'); if (t) { const s = t.dataset.lcText; if (text.has(s)) text.delete(s); else text.add(s); paint(s); }
    });

    // A Suite opened from somewhere else on the page (follow-through.js): its card, dropped open, at the lesson asked for
    async function open(trackKey, title, slugs, slug) {
        // one lesson asked for by name ("Start your free lesson"): straight into it, no second click
        if (!slug && Array.isArray(slugs) && slugs.length === 1 && /^[a-z0-9][a-z0-9-]*$/i.test(slugs[0])) { location.href = deck(slugs[0]); return; }
        if (typeof window.pickTraining !== 'function') return;
        window.pickTraining(trackKey);
        const want = slug || (Array.isArray(slugs) && slugs[0]);
        if (want && known[want]) toggle(want, true);
        const box = document.getElementById('tp-detail'); if (box && !want) box.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }

    // ---------- the whole lesson as reading text ----------
    function block(b) {
        switch (b && b.type) {
            case 'h': return `<h5 class="vl-h">${esc(b.text)}</h5>`;
            case 'list': return `<ul class="vl-list">${(b.items || []).map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`;
            case 'callout': return `<p class="vl-tip"><span class="vl-tip-tag">Key point</span>${esc(b.text)}</p>`;
            case 'cards': return `<div class="vl-boxes">${(b.items || []).map((c) =>
                `<div class="vl-box">${c.title ? `<b>${esc(c.title)}</b>` : ''}${c.text ? `<span>${esc(c.text)}</span>` : ''}</div>`).join('')}</div>`;
            case 'figure': return `<div class="vl-boxes">${(b.items || []).map((c, i) =>   // a picture (decks/figures.js), as numbered boxes
                `<div class="vl-box"><b>${/^(flow|cycle)$/.test(b.kind) ? i + 1 + '. ' : ''}${esc(c.title)}</b>${c.text ? `<span>${esc(String(c.text).replace(/ \/ /g, ' · '))}</span>` : ''}</div>`).join('')}</div>${b.caption ? `<p class="vl-tip"><span class="vl-tip-tag">Key point</span>${esc(b.caption)}</p>` : ''}`;
            case 'video': return b.file ? `<p class="vl-p">▶ ${esc(b.title)} (plays in the slides)</p>` : '';
            default: return b && b.text ? `<p class="vl-p">${esc(b.text)}</p>` : '';
        }
    }
    // The whole lesson as reading text: the cover is its introduction, each section starts a part, each content
    // slide is one point (its heading, what it says, and the explanation that went with it).
    function lessonHtml(d) {
        const out = [];
        let part = 0;
        const named = (d.slides || []).filter((s) => s.part).length;   // a long lesson's own parts (see decks/deck.js)
        (d.slides || []).forEach((s, i) => {
            const layout = s.layout || (i === 0 ? 'cover' : 'content');
            const notes = s.notes ? `<p class="vl-explain">${esc(s.notes)}</p>` : '';
            const body = (s.blocks || []).map(block).join('');
            if (s.part) { part += 1; out.push(`<h3 class="vl-part"><span>Part ${part} of ${named}</span>${esc(s.part)}</h3>`); }
            if (layout === 'cover') {
                out.push(`<div class="vl-intro">${s.subtitle ? `<p class="vl-sub">${esc(s.subtitle)}</p>` : ''}${body}${notes}</div>`);
            } else if (layout === 'section') {
                if (!named) part += 1;
                out.push(`<h3 class="vl-part">${named ? '' : `<span>Part ${part}</span>`}${esc(s.title)}</h3>${s.subtitle ? `<p class="vl-sub">${esc(s.subtitle)}</p>` : ''}${body}${notes}`);
            } else if (layout === 'practice') {
                // 🧪 the Practical: what to do, and the tool it is worked in
                const href = s.practice ? PT().hrefOf(s.practice, d.track, d.slug) : '';
                out.push(`<section class="vl-point vl-practical"><h4>🧪 ${esc(s.title || 'Practical')}</h4>${body}${notes}${href
                    ? `<p><a class="tp-btn gold" target="_blank" rel="noopener" href="${esc(href)}">Open ${esc(PT().labelOf(s.practice))} &rarr;</a></p>` : ''}</section>`);
            } else if (layout === 'kc') {
                out.push(`<section class="vl-point vl-practical"><h4>✅ ${esc(s.title || 'Knowledge Check')}</h4>${body}<p class="vl-p">Take it in the lesson: press <b>Start the lesson</b> above and go to the last slides. Your score is saved to your record.</p></section>`);
            } else {
                out.push(`<section class="vl-point"><h4>${esc(s.title || '')}</h4>${body}${notes}</section>`);
            }
        });
        return out.join('');
    }

    window.VCLessons = { card, toggle, redraw, open, lessonsFor };
})();
