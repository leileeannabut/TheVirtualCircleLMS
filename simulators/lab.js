/* 🧪 Skills Lab: the Practical for a lesson that no other simulator fits. /simulators/lab.html?pack=<pack>[&program=FT|CM|PD|EA]
   loads simulators/lab-packs/<pack>.json and runs its tasks one at a time. Each task is checked when the trainee presses
   Check (and can't be changed after); the pack's score is the points earned over the points possible, saved to the trainee's
   record (Sim.saveResult, simulator "Skills Lab") and, with ?program=, to that course's store. With no ?pack= it lists every pack.

   A pack: { title, skill, lesson (the deck it practices), minutes, brief, pass (default 80), tasks: [ ... ] }, each task
   { type, title, prompt, points (default 10), ... } of one of these types:
     sort    buckets: [names], items: [{ text, bucket (index), why }]              put each item in the right bucket
     order   steps: [text, in the right order], why                                  put the steps in order
     fields  source: { title, text }, fields: [{ label, kind: text|exact|number|money|date, accept: [answers], hint, why }]
             read a document and fill in what it says (or what follows from it)
     spot    segments: [{ text, bad: true|false, why }]  (any task may also carry source: { title, text }, shown above it)                              mark every line that has a problem
     match   pairs: [{ left, right }], why                                           match each term to its meaning
     choose  scenario, options: [{ text, best: true|false, feedback }]               choose the best next move
     write   context, minWords, rubric: [{ criterion, points, keywords: [...] }], model
             write it; scored against the rubric by the AI (Sim.ai), or by its keywords when the AI can't be reached
   Partial credit everywhere (each item, step, field, line or pair counts on its own). */
(function () {
    'use strict';
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const q = new URLSearchParams(location.search);
    const packId = (q.get('pack') || '').replace(/[^a-z0-9-]/gi, '').toLowerCase();
    const program = (q.get('program') || '').replace(/[^A-Za-z0-9_-]/g, '');
    const app = document.getElementById('app');
    const KIND = { sort: 'Sort', order: 'Sequence', fields: 'Fill in', spot: 'Spot the problem', match: 'Match', choose: 'Decide', write: 'Write' };
    let redo = null;   // a task tried again from the score page: { i, s, r }; it never changes the score
    let pack = null, at = 0, state = [], results = [], saved = null;   // state[i]: the trainee's answer; results[i]: { got, max, done, detail }

    function shuffle(a) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }
    const pts = (t) => Number(t.points) > 0 ? Number(t.points) : 10;
    // answers compared the forgiving way: case, spaces, punctuation; numbers and money as numbers; dates as dates
    function norm(v, kind) {
        const s = String(v == null ? '' : v).trim();
        if (kind === 'number' || kind === 'money') { const n = parseFloat(s.replace(/[₱$,\s]/g, '').replace(/^php|usd/i, '')); return isNaN(n) ? '' : String(Math.round(n * 100) / 100); }
        if (kind === 'date') { const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(s) ? s + 'T12:00:00' : s); return isNaN(d) ? s.toLowerCase() : [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); }   // (the day as typed, in any time zone)
        if (kind === 'exact') return s.toLowerCase().replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/\s+/g, ' ').replace(/\.$/, '');   // search operators, formulas, file names: the punctuation is the point
        return s.toLowerCase().replace(/[^a-z0-9@.%]+/g, ' ').trim();
    }

    // ---------- each task type: draw it, read the answer, check it ----------
    const T = {
        sort: {
            init: (t) => ({ order: shuffle(t.items.map((_, i) => i)), pick: {} }),
            draw: (t, s, done) => s.order.map((i) => { const it = t.items[i], p = s.pick[i], ok = done && p === it.bucket;
                return `<div class="lab-row ${done ? (ok ? 'lab-ok' : 'lab-no') : ''}"><div class="txt">${esc(it.text)}${done ? `<p class="lab-fb ${ok ? 'ok' : 'no'}">${ok ? '✓' : '✕ Belongs in: ' + esc(t.buckets[it.bucket]) + '.'} ${esc(it.why || '')}</p>` : ''}</div>
                    <div class="lab-pills">${t.buckets.map((b, k) => `<button type="button" class="lab-pill" data-sort="${i}:${k}" aria-pressed="${p === k}"${done ? ' disabled' : ''}>${esc(b)}</button>`).join('')}</div></div>`; }).join(''),
            ready: (t, s) => Object.keys(s.pick).length === t.items.length,
            check: (t, s) => { const right = t.items.filter((it, i) => s.pick[i] === it.bucket).length; return { frac: right / t.items.length, detail: `${right}/${t.items.length} sorted right` }; }
        },
        order: {
            init: (t) => { let o = shuffle(t.steps.map((_, i) => i)); if (o.every((v, i) => v === i) && o.length > 1) o = o.slice(1).concat(o[0]); return { order: o }; },
            draw: (t, s, done) => `<ol class="lab-order">${s.order.map((i, pos) => { const ok = done && i === pos;
                return `<li class="${done ? (ok ? 'lab-ok' : 'lab-no') : ''}"><span>${esc(t.steps[i])}${done && !ok ? `<p class="lab-fb no">Should be step ${i + 1}.</p>` : ''}</span>
                    <span class="lab-mv">${done ? '' : `<button type="button" data-mv="${pos}:-1" aria-label="Move up"${pos ? '' : ' disabled'}>↑</button><button type="button" data-mv="${pos}:1" aria-label="Move down"${pos < s.order.length - 1 ? '' : ' disabled'}>↓</button>`}</span></li>`; }).join('')}</ol>
                ${done && t.why ? `<p class="lab-fb ok">${esc(t.why)}</p>` : ''}`,
            ready: () => true,
            check: (t, s) => { const right = s.order.filter((v, i) => v === i).length; return { frac: right / t.steps.length, detail: `${right}/${t.steps.length} steps in the right place` }; }
        },
        fields: {
            init: () => ({ val: {} }),
            draw: (t, s, done) => `${t.source ? `<div class="lab-doc">${t.source.title ? `<b>${esc(t.source.title)}</b>` : ''}${esc(t.source.text)}</div>` : ''}
                ${t.fields.map((f, i) => { const ok = done && f.accept.some((a) => norm(a, f.kind) === norm(s.val[i], f.kind));
                    return `<label class="lab-field"><span>${esc(f.label)}</span><input data-field="${i}" value="${esc(s.val[i] || '')}" ${f.kind === 'number' || f.kind === 'money' ? 'inputmode="decimal"' : ''} ${f.kind === 'date' ? 'placeholder="YYYY-MM-DD"' : ''} autocomplete="off" class="${done ? (ok ? 'lab-ok' : 'lab-no') : ''}"${done ? ' disabled' : ''}>
                    ${!done && f.hint ? `<small>${esc(f.hint)}</small>` : ''}${done ? `<p class="lab-fb ${ok ? 'ok' : 'no'}">${ok ? '✓' : '✕ Expected: ' + esc(f.accept[0]) + '.'} ${esc(f.why || '')}</p>` : ''}</label>`; }).join('')}`,
            ready: (t, s) => t.fields.every((_, i) => String(s.val[i] || '').trim()),
            check: (t, s) => { const right = t.fields.filter((f, i) => f.accept.some((a) => norm(a, f.kind) === norm(s.val[i], f.kind))).length; return { frac: right / t.fields.length, detail: `${right}/${t.fields.length} fields right` }; }
        },
        spot: {
            init: () => ({ marked: {} }),
            draw: (t, s, done) => t.segments.map((g, i) => { const m = !!s.marked[i], ok = done && m === !!g.bad;
                return `<button type="button" class="lab-seg ${done ? (ok ? 'lab-ok' : 'lab-no') : ''}" data-seg="${i}" aria-pressed="${m}"${done ? ' disabled' : ''}>${esc(g.text)}
                    ${done && (g.bad || m) ? `<span class="lab-fb ${ok ? 'ok' : 'no'}" style="display:block">${g.bad ? (m ? '✓ Problem found. ' : '✕ Missed: this has a problem. ') : '✕ This one is fine. '}${esc(g.why || '')}</span>` : ''}</button>`; }).join(''),
            ready: () => true,
            check: (t, s) => { const right = t.segments.filter((g, i) => !!s.marked[i] === !!g.bad).length; return { frac: right / t.segments.length, detail: `${t.segments.filter((g, i) => g.bad && s.marked[i]).length}/${t.segments.filter((g) => g.bad).length} problems found, ${t.segments.filter((g, i) => !g.bad && s.marked[i]).length} false alarms` }; }
        },
        match: {
            init: (t) => ({ rights: shuffle(t.pairs.map((_, i) => i)), pick: {} }),
            draw: (t, s, done) => t.pairs.map((p, i) => { const ok = done && Number(s.pick[i]) === i;
                return `<label class="lab-field"><span>${esc(p.left)}</span><select data-match="${i}" class="${done ? (ok ? 'lab-ok' : 'lab-no') : ''}"${done ? ' disabled' : ''}><option value="">Choose…</option>
                    ${s.rights.map((r) => `<option value="${r}"${String(s.pick[i]) === String(r) ? ' selected' : ''}>${esc(t.pairs[r].right)}</option>`).join('')}</select>
                    ${done && !ok ? `<p class="lab-fb no">✕ It means: ${esc(p.right)}</p>` : ''}</label>`; }).join('') + (done && t.why ? `<p class="lab-fb ok">${esc(t.why)}</p>` : ''),
            ready: (t, s) => t.pairs.every((_, i) => s.pick[i] !== undefined && s.pick[i] !== ''),
            check: (t, s) => { const right = t.pairs.filter((_, i) => Number(s.pick[i]) === i).length; return { frac: right / t.pairs.length, detail: `${right}/${t.pairs.length} matched` }; }
        },
        choose: {
            init: (t) => ({ order: shuffle(t.options.map((_, i) => i)), pick: null }),
            draw: (t, s, done) => `${t.scenario ? `<div class="lab-doc">${esc(t.scenario)}</div>` : ''}${s.order.map((i) => { const o = t.options[i], me = s.pick === i;
                return `<button type="button" class="lab-opt ${done && (o.best || me) ? (o.best ? 'lab-ok' : 'lab-no') : ''}" data-opt="${i}" aria-pressed="${me}"${done ? ' disabled' : ''}>${esc(o.text)}
                    ${done && (me || o.best) ? `<span class="lab-fb ${o.best ? 'ok' : 'no'}" style="display:block">${o.best ? '✓ Best move. ' : '✕ '}${esc(o.feedback || '')}</span>` : ''}</button>`; }).join('')}`,
            ready: (t, s) => s.pick !== null,
            check: (t, s) => { const ok = !!t.options[s.pick].best; return { frac: ok ? 1 : 0, detail: ok ? 'best move' : 'not the best move' }; }
        },
        write: {
            init: () => ({ text: '' }),
            draw: (t, s, done, r) => `${t.context ? `<div class="lab-doc">${esc(t.context)}</div>` : ''}
                <div class="lab-write"><textarea data-write="1" placeholder="Write it here…"${done ? ' disabled' : ''}>${esc(s.text)}</textarea>
                <div class="lab-wc" id="lab-wc">${words(s.text)} words${t.minWords ? ` · at least ${t.minWords}` : ''}</div></div>
                ${!done ? `<p class="lab-fb">Scored on: ${t.rubric.map((c) => esc(c.criterion)).join(' · ')}</p>` : ''}
                ${done && r && r.marks ? `<table class="lab-tbl"><tr><th>Criterion</th><th>Comment</th><th>Points</th></tr>${r.marks.map((m) => `<tr><td>${esc(m.criterion)}</td><td>${esc(m.comment || '')}</td><td class="n">${m.score}/${m.max}</td></tr>`).join('')}</table>
                    <p class="lab-fb">${r.ai ? 'Scored by the AI coach.' : 'Scored by the checklist (the AI coach could not be reached).'}</p>` : ''}
                ${done && t.model ? `<div class="lab-model"><b>A model answer</b>${esc(t.model)}</div>` : ''}`,
            ready: (t, s) => words(s.text) >= (t.minWords || 1),
            check: async (t, s) => {
                const max = t.rubric.reduce((a, c) => a + (Number(c.points) || 1), 0);
                let marks = null, ai = false;
                try {
                    const out = await Sim.ai({ json: true, maxTokens: 900, module: 'portal',
                        system: 'You grade a virtual assistant trainee\'s written work for a training exercise. Be fair, specific and kind. Grade only against the rubric. Reply with JSON only: {"marks":[{"criterion":"...","score":<integer 0..max>,"comment":"one short sentence"}]} with one entry per criterion, in order.',
                        messages: [{ role: 'user', text: `Task: ${t.prompt}\n${t.context ? 'Context:\n' + t.context + '\n' : ''}Rubric:\n${t.rubric.map((c, i) => `${i + 1}. ${c.criterion} (max ${Number(c.points) || 1})`).join('\n')}\n\nTrainee's answer:\n"""${s.text.slice(0, 6000)}"""` }] });
                    if (out && Array.isArray(out.marks) && out.marks.length === t.rubric.length) {
                        marks = t.rubric.map((c, i) => { const m = Number(c.points) || 1; return { criterion: c.criterion, max: m, score: Math.max(0, Math.min(m, Math.round(Number(out.marks[i].score) || 0))), comment: String(out.marks[i].comment || '').slice(0, 300) }; });
                        ai = true;
                    }
                } catch (e) { /* the checklist below */ }
                if (!marks) {
                    const low = s.text.toLowerCase();
                    marks = t.rubric.map((c) => { const m = Number(c.points) || 1, keys = c.keywords || [], hit = keys.filter((k) => low.includes(String(k).toLowerCase())).length;
                        const score = keys.length ? Math.round(m * Math.min(1, hit / Math.max(1, Math.ceil(keys.length / 2)))) : 0;
                        return { criterion: c.criterion, max: m, score, comment: keys.length ? `${hit} of ${keys.length} key words found` : 'Not marked: compare your answer with the model below.' }; });
                }
                const got = marks.reduce((a, m) => a + m.score, 0);
                return { frac: got / max, detail: `${got}/${max} on the rubric`, marks, ai };
            }
        }
    };
    function words(s) { return (String(s || '').trim().match(/\S+/g) || []).length; }

    // ---------- kept in this tab, so a refresh or a dropped connection doesn't lose the work ----------
    const keepKey = () => 'TVC_LAB:' + packId + ':' + (Sim.session().username || '');
    const keep = () => { try { sessionStorage.setItem(keepKey(), JSON.stringify({ n: pack.tasks.length, t: pack.tasks.map((x) => x.title).join('|'), at, state, results })); } catch (e) { /* storage off */ } };
    const keepNow = () => { if (!redo && !saved) keep(); };   // an answer still being worked on (a task tried again, or a run already saved, isn't kept)
    const forget = () => { try { sessionStorage.removeItem(keepKey()); } catch (e) { /* storage off */ } };
    function restore() {
        try {
            const k = JSON.parse(sessionStorage.getItem(keepKey()) || 'null');
            if (!k || k.n !== pack.tasks.length || k.t !== pack.tasks.map((x) => x.title).join('|') || k.state.length !== k.n) return;
            at = Math.max(0, Math.min(k.n - 1, k.at)); state = k.state; results = k.results.map((r) => r || undefined);
        } catch (e) { /* start fresh */ }
    }

    // ---------- the pack ----------
    function stepsBar() {
        return `<div class="lab-steps" aria-label="Tasks">${pack.tasks.map((_, i) => { const r = results[i]; const c = i === at ? 'on' : r ? (r.frac >= 0.999 ? 'ok' : r.frac >= 0.5 ? 'part' : 'no') : '';
            return `<span class="${c}">${i + 1}</span>`; }).join('')}<span class="${at === pack.tasks.length ? 'on' : ''}">✓</span></div>`;
    }
    function render() {
        if (at >= pack.tasks.length && !redo) return finish();
        if (!redo) keep();
        const n = redo ? redo.i : at, t = pack.tasks[n], s = redo ? redo.s : state[at], r = redo ? redo.r : results[at], done = !!r, ty = T[t.type];
        const verdict = r ? (r.frac >= 0.999 ? 'ok' : r.frac >= 0.5 ? 'part' : 'no') : '';
        app.innerHTML = `<div class="lab-top"><h2>${esc(pack.title)}</h2><span class="lab-meta">${esc(pack.skill || '')}${pack.minutes ? ` · about ${pack.minutes} min` : ''}</span></div>
            ${at === 0 && !done && pack.brief ? `<div class="lab-brief">${esc(pack.brief)}</div>` : ''}${stepsBar()}
            <div class="lab-task"><span class="lab-kind">Task ${n + 1} of ${pack.tasks.length} · ${KIND[t.type] || t.type} · ${pts(t)} points</span>
              <h3>${esc(t.title || '')}</h3><p class="lab-prompt">${esc(t.prompt || '')}</p>
              ${t.source && t.type !== 'fields' && t.type !== 'write' ? `<div class="lab-doc">${t.source.title ? `<b>${esc(t.source.title)}</b>` : ''}${esc(t.source.text)}</div>` : ''}
              <div id="lab-body">${ty.draw(t, s, done, r)}</div>
              ${r ? `<div class="lab-result ${verdict}">${Math.round(r.frac * pts(t) * 10) / 10} of ${pts(t)} points · ${esc(r.detail)}</div>` : ''}
              ${redo ? '<p class="lab-meta">Trying it again. Your saved score stays the same.</p>' : ''}
              <div class="lab-actions">${redo ? '<button type="button" class="sim-btn ghost" data-back="1">&larr; Back to my score</button>' : `<button type="button" class="sim-btn ghost" data-go="-1"${at ? '' : ' disabled'}>&larr; Back</button>`}
                ${redo && done ? `<button type="button" class="sim-btn orange" data-redo="${n}">Once more</button>` : done ? `<button type="button" class="sim-btn orange" data-go="1">${at === pack.tasks.length - 1 ? 'See my score' : 'Next task'} &rarr;</button>`
                    : `<button type="button" class="sim-btn primary" id="lab-check"${ty.ready(t, s) ? '' : ' disabled'}>Check</button>`}</div></div>`;
        Sim.label('Skills Lab · ' + pack.title);
    }
    const cur = () => redo ? { t: pack.tasks[redo.i], s: redo.s } : { t: pack.tasks[at], s: state[at] };
    function refreshReady() { const { t, s } = cur(), b = document.getElementById('lab-check'); if (b) b.disabled = !T[t.type].ready(t, s); }

    app.addEventListener('click', async (e) => {
        if (!pack) return;
        const { t, s } = cur(), el = e.target.closest('[data-sort],[data-mv],[data-seg],[data-opt],[data-go],[data-redo],[data-back],[data-again],#lab-check');
        if (!el || el.disabled) return;
        const top = () => window.scrollTo({ top: app.offsetTop - 80, behavior: 'smooth' });
        if (el.dataset.redo) { const i = Number(el.dataset.redo); redo = { i, s: T[pack.tasks[i].type].init(pack.tasks[i]), r: null }; render(); top(); return; }
        if (el.dataset.back) { redo = null; finish(); top(); return; }
        if (el.dataset.again) { forget(); location.reload(); return; }
        if (el.dataset.sort) { const [i, k] = el.dataset.sort.split(':').map(Number); s.pick[i] = k; document.getElementById('lab-body').innerHTML = T.sort.draw(t, s, false); refreshReady(); keepNow(); return; }
        if (el.dataset.mv) { const [pos, d] = el.dataset.mv.split(':').map(Number); const o = s.order; [o[pos], o[pos + d]] = [o[pos + d], o[pos]]; document.getElementById('lab-body').innerHTML = T.order.draw(t, s, false); keepNow(); return; }
        if (el.dataset.seg) { const i = Number(el.dataset.seg); s.marked[i] = !s.marked[i]; el.setAttribute('aria-pressed', String(!!s.marked[i])); keepNow(); return; }
        if (el.dataset.opt) { s.pick = Number(el.dataset.opt); document.getElementById('lab-body').innerHTML = T.choose.draw(t, s, false); refreshReady(); keepNow(); return; }
        if (el.dataset.go) { at = Math.max(0, Math.min(pack.tasks.length, at + Number(el.dataset.go))); render(); window.scrollTo({ top: app.offsetTop - 80, behavior: 'smooth' }); return; }
        if (el.id === 'lab-check') {
            el.disabled = true; el.textContent = t.type === 'write' ? 'Scoring your writing…' : 'Checking…';
            const task = redo, i = at, r = await T[t.type].check(t, s);
            if (task) task.r = r; else results[i] = r;
            render();
        }
    });
    app.addEventListener('input', (e) => {
        if (!pack) return;
        const { t, s } = cur(), el = e.target;
        if (el.dataset.field !== undefined) s.val[Number(el.dataset.field)] = el.value;
        if (el.dataset.write) { s.text = el.value; const wc = document.getElementById('lab-wc'); if (wc) wc.textContent = `${words(s.text)} words${t.minWords ? ` · at least ${t.minWords}` : ''}`; }
        refreshReady(); keepNow();
    });
    app.addEventListener('change', (e) => { if (!pack) return; const el = e.target; if (el.dataset.match !== undefined) { cur().s.pick[Number(el.dataset.match)] = el.value; refreshReady(); keepNow(); } });

    async function finish() {
        const max = pack.tasks.reduce((a, t) => a + pts(t), 0);
        const got = pack.tasks.reduce((a, t, i) => a + (results[i] ? results[i].frac * pts(t) : 0), 0);
        const score = Math.round(got / max * 100), pass = pack.pass || 80, passed = score >= pass;
        app.innerHTML = `<div class="lab-top"><h2>${esc(pack.title)}</h2></div>${stepsBar()}
            <div class="lab-task lab-done"><div class="lab-score">${score}%</div><p class="lab-prompt"><b>${passed ? '✓ Well done: practical passed.' : 'Not yet at the ' + pass + '% mark: look at the tasks you missed and run it again.'}</b></p>
            <table class="lab-tbl"><tr><th>Task</th><th>Result</th><th class="n">Points</th><th></th></tr>${pack.tasks.map((t, i) => `<tr><td>${i + 1}. ${esc(t.title || KIND[t.type])}</td><td>${esc(results[i] ? results[i].detail : 'skipped')}</td><td class="n">${results[i] ? Math.round(results[i].frac * pts(t) * 10) / 10 : 0}/${pts(t)}</td><td><button type="button" class="lab-pill" data-redo="${i}" aria-label="Try task ${i + 1} again">Try again</button></td></tr>`).join('')}</table>
            <p class="lab-meta" id="lab-saved">${saved || 'Saving to your record…'}</p>
            <div class="lab-actions" style="justify-content:center">${pack.lesson ? `<a class="sim-btn orange" href="/decks/deck.html?d=${encodeURIComponent(pack.lesson)}&amp;from=hub&amp;at=kc">Back to the lesson: Knowledge Check &rarr;</a>` : ''}
              <button type="button" class="sim-btn ghost" data-again="1">Run it again</button></div></div>`;
        if (saved) return;   // (back from trying a task again: this run is already on the record)
        forget(); saved = 'Saved.';
        const say = (m) => { saved = m; const el = document.getElementById('lab-saved'); if (el) el.textContent = m; };
        try {
            await Sim.saveResult({ simulator: 'Skills Lab', scenario: pack.title, score, program: program || undefined,
                summary: `${passed ? 'Passed' : 'Not yet passed'} · ${pack.tasks.filter((_, i) => results[i] && results[i].frac >= 0.999).length}/${pack.tasks.length} tasks fully right`,
                details: { pack: packId, lesson: pack.lesson, tasks: pack.tasks.map((t, i) => ({ type: t.type, title: t.title, points: results[i] ? Math.round(results[i].frac * pts(t) * 10) / 10 : 0, max: pts(t), detail: results[i] ? results[i].detail : 'skipped' })) } });
            say(Sim.session().userType === 'Trainee' ? 'Saved to your record.' : 'Saved in this browser.');
        } catch (e) { say('Could not save right now.'); }
    }

    const unlockAt = (suite) => '/programs.html' + (suite ? '?suite=' + encodeURIComponent(suite) : '');
    async function list() {
        let packs = [];
        try { packs = await (await fetch('/simulators/lab-packs/index.json', { cache: 'no-store' })).json(); } catch (e) { /* none */ }
        const shut = packs.filter((p) => p.locked).length;
        packs = packs.filter((p) => !p.locked).concat(packs.filter((p) => p.locked));   // what they can open comes first
        app.innerHTML = `<div class="lab-top"><h2>Choose a practice pack</h2><span class="lab-meta">${shut ? `${packs.length - shut} open, ${shut} locked` : `${packs.length} packs`} · each lesson's Practical opens its own pack</span></div>
            <div class="lab-list">${packs.map((p) => p.locked ? `<a class="locked" href="${unlockAt(p.suite)}"><b>🔒 ${esc(p.title)}</b><small>${esc(p.skill || '')} · ${p.tasks} tasks<br>Unlock its Suite to practise</small></a>` : `<a href="?pack=${encodeURIComponent(p.pack)}${program ? '&amp;program=' + encodeURIComponent(program) : ''}"><b>${esc(p.title)}</b><small>${esc(p.skill || '')} · ${p.tasks} tasks${p.minutes ? ` · ${p.minutes} min` : ''}</small></a>`).join('') || '<p>No packs yet.</p>'}</div>`;
        Sim.label('Skills Lab');
    }

    Sim.restore().then(async () => {
        document.getElementById('topbar').innerHTML = Sim.topbar('lab');
        if (!packId) return list();
        try {
            const r = await fetch('/simulators/lab-packs/' + packId + '.json', { cache: 'no-store' });
            if (r.status === 403) {
                const d = await r.json().catch(() => ({}));
                app.innerHTML = `<div class="lab-task"><h3>🔒 This practice is locked</h3><p class="lab-prompt">It belongs to a Suite you haven't unlocked yet. Unlock the Suite, and its lessons and practice open together.</p>
                    <div class="lab-actions"><a class="sim-btn orange" href="${unlockAt(d.suite)}">See the Suite &rarr;</a><a class="sim-btn ghost" href="/simulators/lab.html">Practice you can open</a></div></div>`;
                Sim.label('Skills Lab'); return;
            }
            if (!r.ok) throw new Error('missing');
            pack = await r.json();
            pack.tasks = (pack.tasks || []).filter((t) => T[t.type]);
            if (!pack.tasks.length) throw new Error('empty');
        } catch (e) { app.innerHTML = '<div class="lab-task"><h3>This practice pack could not be loaded.</h3><p class="lab-prompt"><a href="/simulators/lab.html">See every pack</a></p></div>'; return; }
        document.getElementById('lab-h1').lastChild.textContent = 'Skills Lab · ' + pack.title;
        document.getElementById('lab-lede').textContent = (pack.skill ? pack.skill + '. ' : '') + 'Each task is checked when you press Check; your score is saved to your record.';
        state = pack.tasks.map((t) => T[t.type].init(t));
        results = [];
        restore();
        render();
    });
})();
