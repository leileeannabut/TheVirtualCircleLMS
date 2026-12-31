/* ⚡ Quick checks: one or two short, ungraded questions every few slides, so a learner recalls what they just read instead of
   only turning pages. They are built from the lesson itself: a slide that explains several named things (cards, or "Name: what it is"
   lists) becomes "Which one is this?", with that slide's own names as the choices. A slide can also carry one written by hand:
   "check": { "q": "...", "options": ["..."], "answer": 0, "why": "..." }.
   plan(slides) → { <slide index>: [question, ...] }: what to ask after that slide (0-based). The same lesson always gives the same
   plan. Used by decks/deck.js; checked by .github/scripts/quick-checks.mjs. Nothing here is graded or saved to the record. */
(function (root) {
    'use strict';
    const EVERY = 7;      // at least this many slides between two checks
    const ASK = 2;        // questions in one check
    const STOP = new Set('about above after again also another been before being below between both case client clients does each every from have into item items just like make more most must need only other over same some such than that their them then there these they this those through under using very what when where which while will with work your firm legal lawyer attorney'.split(' '));
    const words = (t) => String(t).trim().split(/\s+/).filter(Boolean);
    const stem = (w) => w.toLowerCase().replace(/[^a-z0-9]/g, '').replace(/(ations?|ings?|ers?|ed|es|ly|s|al)$/, '');
    const keys = (t) => words(t).map((w) => w.replace(/[^A-Za-z0-9]/g, '')).filter((w) => w.length > 3 && !STOP.has(w.toLowerCase())).map(stem).filter((w) => w.length > 2);
    // names that are an order, a time, a speaker or a label, not a thing to know
    const LABEL = /^(step|phase|part|day|week|month|scenario|example|tip|note|finding|challenge|option|q|a|slide|lesson|stage|line|row|level|task|before|after|weak|strong|good|bad|better|best|wrong|right|correct|incorrect|yes|no|not|do|don.?t|why|what|how|when|where|who|goal|purpose|result|action|unexpected|request|subject|client|caller|you|va|agent|attorney|adjuster|monday|tuesday|wednesday|thursday|friday|instead|avoid|say|answer|question|background|total|safe|unsafe|resource|resources|reason|details|description|overview|summary|outcome|format|key|issue|fix|problem|solution|impact|definition|role|focus|for example|pro tip|remember|important|other|others)\b/i;
    const goodName = (t) => { const n = words(t).length; return t.length > 2 && n >= 1 && n <= 6 && /[A-Za-z]{3}/.test(t) && !/[\d$%?!"“”:;→=]/.test(t) && !LABEL.test(t); };
    const clean = (t) => String(t || '').replace(/[\u2600-\u27BF\uFE0F]|[\uD83C-\uD83E][\uDC00-\uDFFF]/g, '').replace(/\s+/g, ' ').trim();
    // slides whose names are the parts of one example, form or letter: nothing there to recall by name
    const EXAMPLE = /worked example|sample|template|walkthrough|checklist|where this case stands|do the math|schedule and scenario|script|consistency check|keyboard shortcuts$|outline|statutes/i;

    function pairsOf(s) {
        const groups = [];
        for (const b of s.blocks || []) {
            let g = [];
            if (b.type === 'cards') g = (b.items || []).map((c) => [clean(c.title), clean(c.text)]);
            else if (b.type === 'list') g = (b.items || []).map((i) => { const m = /^([^:.]{3,48}):\s+(.+)$/.exec(clean(i)); return m ? [clean(m[1]), clean(m[2])] : null; }).filter(Boolean);
            g = g.filter(([n, t]) => n && t);
            if (g.length >= 3) groups.push(g);
        }
        return groups;
    }
    function fromSlide(s, at) {
        const out = [];
        if (s.check && s.check.q && Array.isArray(s.check.options)) return [{ from: at, q: s.check.q, options: s.check.options.slice(), answer: s.check.answer, why: s.check.why || '', byHand: true }];
        if (EXAMPLE.test(s.title || '')) return out;
        for (const g of pairsOf(s)) {
            const named = g.filter(([n]) => goodName(n));
            const names = named.map(([n]) => n.replace(/\s*\([^)]*\)$/, ''));
            if (names.length < 3 || named.length < g.length * 0.75 || new Set(names.map((n) => n.toLowerCase())).size !== names.length) continue;
            named.forEach(([, text], i) => {
                // the first sentence or two, short enough to read at a glance
                let t = text; const w = words(t);
                if (w.length > 26) { const m = /^(.{40,190}?[.!?])\s/.exec(t); if (!m) return; t = m[1]; }
                if (words(t).length < 6 || /[$\[\]=]|\d{2}\/\d{2}|e\.g\.,? Do/.test(t) || words(t).filter((x) => /\d/.test(x)).length > 2 || /^["“]/.test(t) || /…$/.test(t)) return;
                // the text must not give its own name away, nor fit another name better
                const k = new Set(keys(t)); if (keys(names[i]).some((x) => k.has(x))) return;
                if (names.some((n, j) => j !== i && keys(n).some((x) => k.has(x)))) return;
                const others = names.filter((_, j) => j !== i), pick = [];
                for (let j = 0; j < others.length && pick.length < 3; j++) pick.push(others[(i + j) % others.length]);
                out.push({ from: at, topic: clean(s.title), q: t, options: [names[i], ...pick], answer: 0, why: '' });
            });
        }
        return out;
    }
    const goesOn = (s) => /\(continued\)$/.test(s.title || '');
    function whole(list, i) {
        let a = i; while (a > 0 && goesOn(list[a])) a--;
        if (a === i) return list[i];
        const blocks = [];
        for (const s of list.slice(a, i + 1)) for (const b of s.blocks || []) {
            const last = blocks[blocks.length - 1];
            if (b.type === 'h' && s !== list[a]) continue;   // the heading is only repeated on the next page
            if (last && last.type === b.type && b.items) last.items = last.items.concat(b.items); else blocks.push(Object.assign({}, b));
        }
        return Object.assign({}, list[i], { title: list[a].title, blocks });
    }
    function plan(slides) {
        const out = {}; let pool = [], last = 0;
        const list = slides || [];
        for (let i = 0; i < list.length; i++) {
            const s = list[i], layout = s.layout || 'content';
            if (layout === 'practice' || layout === 'kc') break;   // the Practical takes over from here
            // a slide that runs on ("… (continued)") is asked about as one, once its last page is read
            const next = list[i + 1], more = next && goesOn(next);
            if (layout === 'content' && !more) pool.push(...fromSlide(whole(list, i), i));
            const end = !next || next.layout === 'practice' || next.layout === 'kc';
            const due = i - last >= EVERY || (next && (next.layout === 'section' || next.part) && i - last >= 4);
            if (!due || end || !pool.length) continue;
            // the most recent slides first, and never two questions from one slide when another has one
            const byHand = pool.filter((q) => q.byHand), seen = new Set(byHand.map((q) => q.from)), ask = byHand.slice(-ASK);
            const slidesBack = [...new Set(pool.map((q) => q.from))].reverse();
            for (const f of slidesBack) { if (ask.length >= ASK) break; if (seen.has(f)) continue; const c = pool.filter((q) => q.from === f); ask.push(c[(f * 7 + i) % c.length]); }
            out[i] = ask.reverse(); pool = []; last = i;
        }
        return out;
    }
    const api = { plan, EVERY, ASK };
    if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.VCQuickCheck = api;
})(typeof window !== 'undefined' ? window : globalThis);
