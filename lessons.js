/* 📖 The Virtual Circle lessons, as slide decks on lesson cards.
   VCLessons.open(trackKey, trackTitle) opens a track's lesson cards (decks/data/index.json "track"); pressing a card
   plays its lesson as slides inside it (the deck player, decks/deck.html?embed=1: arrows, Notes for the explanation,
   Full screen). "Read as text" writes the same lesson out instead (the parts, each point with its explanation, lists,
   tips and comparison boxes). Nothing is offered as a download (no PowerPoint): lessons are watched or read here only.
   The lesson file is fetched first, so a locked lesson shows its lock message rather than an empty player.
   Lesson JSON: { title, course, slides: [ { layout: cover | section | content, kicker, title, subtitle,
   blocks: [ p | h | list | callout | cards ], notes } ] } (see decks/deck.js).

   🧪 PRACTICE LAB (the Case Management course's order): every track is its lessons first, then ONE Practice Lab card
   that holds all of the track's Skill Activities, in the order their lessons are taught, each naming the lesson it
   practices, with the tools those activities are worked in offered ONCE at the top (each tool opens on the first
   activity worked in it). A lesson declares its activities in decks/data/index.json:
     { slug, title, track, ..., "practice": [ { "title": "Docket the Harlow notices", "tool": "docket",
                                                "program": "CM", "href": "(optional: overrides the tool's page)",
                                                "note": "(optional: one line on what to do)" } ] }
   "tool" is a key of TOOLS below (or leave it out and give an "href" that starts with "/"). Only the lessons the person
   may open (onlySlugs) contribute activities, so a locked lesson offers none. */
(function () {
    'use strict';
    if (window.VCLessons) return;
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const slugOk = (s) => /^[a-z0-9-]+$/.test(String(s || ''));
    let index = null, sheet = null, lastFocus = null;
    const cache = {};

    // The Portal's Practice Lab tools (simulators): one list, decks/practice-tools.js (window.VC_PRACTICE_TOOLS), shared with
    // the lesson player. Each opens signed in from the Portal's own session and saves its result to the trainee's record and,
    // with ?program=, to that course's store (see the README's "Whose results").
    const PT = window.VC_PRACTICE_TOOLS || { TOOLS: {}, hrefOf: () => '', labelOf: () => 'Practice tool' };
    const practiceHref = (p, track, slug) => PT.hrefOf(p, track, slug);
    const toolLabel = (p) => PT.labelOf(p);
    // [{lesson, n (the lesson's number in the track), p (the activity), href}] in teaching order, only for usable links
    function activitiesOf(list) {
        const out = [];
        list.forEach((d, i) => (Array.isArray(d.practice) ? d.practice : []).forEach((p) => {
            const href = p && practiceHref(p, d.track, d.slug);
            if (href) out.push({ lesson: d, n: i + 1, p, href });
        }));
        return out;
    }
    let shown = [];   // the lessons listed in the open sheet, in order

    async function getIndex() {
        if (index) return index;
        const r = await fetch('/decks/data/index.json', { credentials: 'include', cache: 'no-store' });
        if (!r.ok) throw new Error('index ' + r.status);
        const list = await r.json();
        index = Array.isArray(list) ? list.filter((d) => d && slugOk(d.slug)) : [];
        return index;
    }
    async function getLesson(slug) {
        if (cache[slug]) return cache[slug];
        const r = await fetch('/decks/data/' + slug + '.json', { credentials: 'include', cache: 'no-store' });
        if (r.status === 403) { const e = new Error('locked'); e.locked = true; throw e; }
        if (!r.ok) throw new Error('lesson ' + r.status);
        return (cache[slug] = await r.json());
    }
    function lessonsFor(trackKey) {
        return (index || []).filter((d) => d.track === trackKey)
            .sort((a, b) => (a.order || 0) - (b.order || 0) || String(a.title).localeCompare(String(b.title), undefined, { numeric: true }));
    }
    function countFor(trackKey) { return lessonsFor(trackKey).length; }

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
                const href = s.practice ? practiceHref(s.practice, d.track, d.slug) : '';
                out.push(`<section class="vl-point vl-practical"><h4>🧪 ${esc(s.title || 'Practical')}</h4>${body}${notes}${href
                    ? `<p><a class="vl-btn gold" target="_blank" rel="noopener" href="${esc(href)}">Open ${esc(toolLabel(s.practice))} &rarr;</a></p>` : ''}</section>`);
            } else if (layout === 'kc') {
                out.push(`<section class="vl-point vl-practical"><h4>✅ ${esc(s.title || 'Knowledge Check')}</h4>${body}<p class="vl-p">Take it from the slides: <b>Back to slides</b>, then <b>Start the Knowledge Check</b>. Your score is saved to your record.</p></section>`);
            } else {
                out.push(`<section class="vl-point"><h4>${esc(s.title || '')}</h4>${body}${notes}</section>`);
            }
        });
        return out.join('');
    }

    function cardHtml(d, i) {
        return `<article class="vl-card" data-slug="${esc(d.slug)}">
            <button type="button" class="vl-card-head" aria-expanded="false" aria-controls="vl-body-${i}">
                <span class="vl-num">${i + 1}</span>
                <span class="vl-card-title"><b>${esc(d.title)}${d.free ? ' <span class="vl-free">Free</span>' : ''}</b><small>${esc(d.course || '')}${d.slides ? ` · ${d.slides} points` : ''}${Array.isArray(d.practice) && d.practice.length ? ` · ${d.practice.length} practice` : ''}</small>${d.hook ? `<em class="vl-hook">${esc(d.hook)}</em>` : ''}</span>
                <span class="vl-open" aria-hidden="true">Open slides</span>
            </button>
            <a class="vl-watch" href="/decks/deck.html?d=${encodeURIComponent(d.slug)}&amp;from=hub&amp;play=1" title="Watch this lesson as a narrated video with captions">▶ Video lesson</a>
            <div class="vl-body" id="vl-body-${i}" hidden></div>
        </article>`;
    }

    // The one Practice Lab of a track: after ALL of its lessons. Tools once, then every activity under its lesson.
    function labHtml(list, i) {
        const acts = activitiesOf(list);
        if (!acts.length) return '';
        const tools = [], seen = {};
        acts.forEach((a) => {   // each distinct tool once, opening on the first activity worked in it
            const k = a.p.tool || a.href.split('?')[0];
            if (!seen[k]) { seen[k] = 1; tools.push(a); }
        });
        const byLesson = [];
        acts.forEach((a) => {
            let g = byLesson[byLesson.length - 1];
            if (!g || g.lesson.slug !== a.lesson.slug) byLesson.push(g = { lesson: a.lesson, n: a.n, items: [] });
            g.items.push(a);
        });
        return `<article class="vl-card vl-lab" data-lab="1">
            <button type="button" class="vl-card-head" aria-expanded="false" aria-controls="vl-body-${i}">
                <span class="vl-num" aria-hidden="true">🧪</span>
                <span class="vl-card-title"><b>Practice Lab</b><small>${acts.length} skill ${acts.length === 1 ? 'activity' : 'activities'}, after all ${list.length} ${list.length === 1 ? 'lesson' : 'lessons'}</small></span>
                <span class="vl-open" aria-hidden="true">Open lab</span>
            </button>
            <div class="vl-body" id="vl-body-${i}" hidden>
                <div class="vl-tools"><b>Tools for this session</b>
                    <div class="vl-tool-row">${tools.map((a) =>
                        `<a class="vl-btn" href="${esc(a.href)}">${esc(toolLabel(a.p))}</a>`).join('')}</div></div>
                ${byLesson.map((g) => `<section class="vl-labgroup" data-lesson="${esc(g.lesson.slug)}">
                    <h4><span>Lesson ${g.n}</span>${esc(g.lesson.title)}</h4>
                    <ul class="vl-acts">${g.items.map((a) => `<li>
                        <div><b>${esc(a.p.title || 'Skill activity')}</b>${a.p.note ? `<small>${esc(a.p.note)}</small>` : ''}<small>Worked in ${esc(toolLabel(a.p))}</small></div>
                        <a class="vl-btn ghost" href="${esc(a.href)}">Open</a></li>`).join('')}</ul>
                </section>`).join('')}
            </div></article>`;
    }
    function toggleLab(card, forLesson) {
        const head = card.querySelector('.vl-card-head'), body = card.querySelector('.vl-body');
        const opening = forLesson ? true : head.getAttribute('aria-expanded') !== 'true';
        head.setAttribute('aria-expanded', String(opening));
        head.querySelector('.vl-open').textContent = opening ? 'Close lab' : 'Open lab';
        card.classList.toggle('open', opening);
        body.hidden = !opening;
        card.querySelectorAll('.vl-labgroup').forEach((g) => g.classList.toggle('vl-here', !!forLesson && g.dataset.lesson === forLesson));
        if (opening) card.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }

    async function toggle(card) {
        const head = card.querySelector('.vl-card-head'), body = card.querySelector('.vl-body');
        const opening = head.getAttribute('aria-expanded') !== 'true';
        head.setAttribute('aria-expanded', String(opening));
        head.querySelector('.vl-open').textContent = opening ? 'Close lesson' : 'Open slides';
        card.classList.toggle('open', opening);
        body.hidden = !opening;
        if (!opening || body.dataset.done) return;
        body.innerHTML = '<p class="vl-wait">Loading the lesson…</p>';
        const slug = card.dataset.slug;
        try {
            const d = await getLesson(slug);
            // the lesson opens as its own page, with "Back to Training Hub" at the top (decks/deck.html?from=hub)
            if (!window.VC_LESSONS_INLINE) { location.href = '/decks/deck.html?d=' + encodeURIComponent(slug) + '&from=hub'; return; }
            body.innerHTML = `<div class="vl-deck"><iframe src="/decks/deck.html?d=${encodeURIComponent(slug)}&amp;embed=1" title="${esc(d.title || 'Lesson slides')}"
                    allow="fullscreen" allowfullscreen loading="lazy"></iframe></div>
                <div class="vl-text" hidden>${lessonHtml(d)}</div>
                <div class="vl-foot">
                <button type="button" class="vl-btn" data-act="close">Close lesson</button>
                <button type="button" class="vl-btn ghost" data-act="text" aria-pressed="false">Read as text</button>
                ${Array.isArray(d.practice) && d.practice.length && document.querySelector('#vl-sheet .vl-lab')
                    ? `<button type="button" class="vl-btn gold" data-act="lab" data-for="${esc(slug)}">🧪 Practice this lesson</button>` : ''}</div>`;
            body.dataset.done = '1';
        } catch (e) {
            body.innerHTML = e.locked ? '<p class="vl-wait">🔒 This lesson is locked. Unlock its Suite, or the Full Suite, from the Training Hub. Paid online, it opens by itself.</p>'
                : '<p class="vl-wait">This lesson could not be loaded. Check your connection and sign-in, then try again.</p>';
        }
    }

    function build() {
        sheet = document.createElement('div');
        sheet.id = 'vl-sheet'; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true'); sheet.setAttribute('aria-labelledby', 'vl-title');
        sheet.innerHTML = `<div class="vl-panel">
            <header class="vl-top"><img src="/img/virtual-circle-mark.png" alt="" width="40" height="40">
                <div><small>The Virtual Circle VA Bootcamp · Lessons</small><h2 id="vl-title"></h2></div>
                <button type="button" class="vl-x" data-act="exit" aria-label="Close lessons">✕</button></header>
            <div class="vl-list-wrap"></div></div>`;
        sheet.addEventListener('click', (ev) => {
            const t = ev.target;
            if (t === sheet || t.closest('[data-act="exit"]')) return close();
            const c = t.closest('[data-act="close"]');
            if (c) { const card = c.closest('.vl-card'); toggle(card); card.scrollIntoView({ block: 'start', behavior: 'smooth' }); return; }
            const tx = t.closest('[data-act="text"]');
            if (tx) {   // slides ⇄ the written lesson
                const card = tx.closest('.vl-card'), text = card.querySelector('.vl-text'), deck = card.querySelector('.vl-deck');
                const showText = text.hidden;
                text.hidden = !showText; deck.hidden = showText;
                tx.textContent = showText ? 'Back to slides' : 'Read as text'; tx.setAttribute('aria-pressed', String(showText));
                return;
            }
            const lb = t.closest('[data-act="lab"]');
            if (lb) { const lab = sheet.querySelector('.vl-lab'); if (lab) toggleLab(lab, lb.dataset.for); return; }
            const h = t.closest('.vl-card-head');
            if (h) { const card = h.closest('.vl-card'); card.dataset.lab ? toggleLab(card) : toggle(card); }
        });
        document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && sheet.classList.contains('open')) close(); });
        document.body.appendChild(sheet);
    }

    // onlySlugs: the lessons to show when only some of a training's lessons are unlocked (each paid for on its own)
    // openSlug: a lesson to open straight away (a lesson's own title pressed in the Training Hub's list)
    async function open(trackKey, trackTitle, onlySlugs, openSlug) {
        lastFocus = document.activeElement;
        if (!sheet) build();
        sheet.querySelector('#vl-title').textContent = trackTitle || 'Lessons';
        const wrap = sheet.querySelector('.vl-list-wrap');
        wrap.innerHTML = '<p class="vl-wait">Loading lessons…</p>';
        sheet.classList.add('open'); document.documentElement.classList.add('vl-lock');
        sheet.querySelector('.vl-x').focus();
        try {
            await getIndex();
            const list = lessonsFor(trackKey).filter((d) => !Array.isArray(onlySlugs) || onlySlugs.includes(d.slug));
            shown = list;
            // every lesson first, then the track's one Practice Lab (only from lessons the person can open)
            wrap.innerHTML = list.length ? list.map(cardHtml).join('') + labHtml(list, list.length) : '<p class="vl-wait">No lessons on this track yet.</p>';
            const want = slugOk(openSlug) ? wrap.querySelector('.vl-card[data-slug="' + openSlug + '"]') : null;
            if (want) { toggle(want); want.scrollIntoView({ block: 'start' }); }
            else if (list.length === 1) toggle(wrap.querySelector('.vl-card'));
        } catch (e) {
            wrap.innerHTML = '<p class="vl-wait">The lessons could not be loaded. Check your connection and sign-in, then try again.</p>';
        }
    }
    function close() {
        if (!sheet) return;
        sheet.classList.remove('open'); document.documentElement.classList.remove('vl-lock');
        if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    window.VCLessons = { open, close, hookOf: async (slug) => ((await getIndex()).find((d) => d.slug === slug) || {}).hook || '', load: getIndex, countFor, activitiesFor: async (k) => { await getIndex(); return activitiesOf(lessonsFor(k)); }, lessonsFor: async (k) => { await getIndex(); return lessonsFor(k); } };
})();
