/* The Virtual Circle VA Bootcamp — client management simulators: the screens, the same for every system (cms-core.js holds the data
   and the grading; each other file here describes one system).
   The start page lists the graded tasks and the free-practice sandbox; a workspace is the system itself, with the task beside it.
   Work is saved in this browser under the signed-in person's name (tvc_cms:<system>:<person>:<task>), scores on their account (Sim.saveResult). */
(function () {
const { Store, F, H, grade, iso, parse } = CMSCore, sys = window.CMS_SYSTEM, E = Sim.esc, icon = (n) => PortalNav.icon(n);
const ACT = { note: ['Note', 'pen'], call: ['Call', 'phone'], email: ['Email', 'mail'], text: ['Text', 'message'], log: ['History', 'clock'] };
const app = () => document.getElementById('app');
let store = null, slot = null, task = null, result = null, me = 'visitor', best = {};
const U = {};   // where the person is: { view, obj, id, tab, q, filter, stage, sort, month, cq, hist }

// ---------- saving ----------
const key = (s) => `tvc_cms:${sys.id}:${me}:${s}`;
const read = (s) => { try { return JSON.parse(localStorage.getItem(key(s)) || 'null'); } catch (e) { return null; } };
const write = (s, v) => { try { localStorage.setItem(key(s), JSON.stringify(v)); return true; } catch (e) { toast('This browser’s storage is full, so your work can’t be saved here.', true); return false; } };
const keep = () => write(slot, Object.assign({}, store.S, { result }));
const usd = (n) => (H.num(n) < 0 ? '−$' : '$') + Math.abs(H.num(n)).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const clock = (t) => { const m = H.mins(t); if (isNaN(m)) return ''; const h = Math.floor(m / 60); return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };

// ---------- values ----------
const TONES = [[/^(approved|hired|paid|received|signed|closed won|clear|confirmed|completed|done|agreed|customer|verified|ready to disburse|current client|deposit|reviewed|approved for filing|published|scheduled post|categorized|cleared|fulfilled|solved|active|in stock|released|registered|completed step|live|passed|yes)$/i, 'good'], [/^(rejected|denied|urgent|high|no-show|possible conflict|rfe|rfe received|rfe issued|rfe deadline|adverse party|declined|refused|closed lost|not hired|waiting on us|overdue|do not contact|on hold|missing|failed|expired|changes requested|high risk)$/i, 'bad'], [/^(requested|sent|awaiting.*|verification requested|negotiating|normal|medium|draft|submitted|ready for review|attorney review|scheduled|agreement sent|contract sent|proposal sent|pending|asserted|waiting on contact|gathering documents|needs approval|for review|ask the owner|partly paid|open|unfulfilled|ordered|in progress|waiting on client)$/i, 'warn']];
const pill = (v) => v ? `<span class="cc-pill ${(TONES.find(([re]) => re.test(v)) || [0, ''])[1]}">${E(v)}</span>` : '<span class="cc-mute">—</span>';
function val(f, v, o) {
    if (v == null || v === '') return '<span class="cc-mute">—</span>';
    if (o && (o.pills || []).includes(f.k)) return pill(v);
    if (f.type === 'd') return E(store.D.short(v)); if (f.type === 'h') return E(clock(v)); if (f.type === '$') return E(usd(v));
    if (f.type === 'r') { const t = store.title(f.of, v); return t ? `<a class="cc-link" href="#" data-act="open" data-obj="${f.of}" data-id="${E(v)}">${E(t)}</a>` : '<span class="cc-mute">—</span>'; }
    return E(v).replace(/\n/g, '<br>');
}
const plain = (f, v) => f.type === 'r' ? store.title(f.of, v) : f.type === '$' || f.type === 'n' ? (v === '' || v == null ? -Infinity : H.num(v)) : String(v == null ? '' : v).toLowerCase();

// ---------- toast, dialogs ----------
function toast(m, bad) { let t = document.getElementById('cc-toast'); if (!t) { t = document.createElement('div'); t.id = 'cc-toast'; t.setAttribute('role', 'status'); } (document.querySelector('dialog[open]') || document.body).appendChild(t); t.className = bad ? 'on bad' : 'on'; t.textContent = m; clearTimeout(toast.t); toast.t = setTimeout(() => { t.className = ''; }, 3800); }
function dialog(html, wide) {
    closeDialog(); const d = document.createElement('dialog'); d.className = 'cc-dialog cc-' + sys.id + (wide ? ' wide' : ''); d.style.cssText = tokens(); d.innerHTML = html;
    d.addEventListener('close', () => d.remove()); document.body.appendChild(d); d.showModal(); return d;
}
const closeDialog = () => document.querySelectorAll('dialog.cc-dialog').forEach((d) => d.close());
const tokens = () => `--ac:${sys.accent};--dk:${sys.dark};--ti:${sys.tint}`;

function control(f, v) {
    const a = `name="${f.k}" id="cf-${f.k}" ${f.req ? 'required' : ''}`;
    if (f.type === 'a') return `<textarea ${a} rows="${f.rows || 3}">${E(v)}</textarea>`;
    if (f.type === 's') return `<select ${a}><option value="">Choose</option>${f.opts.map((o) => `<option ${o === v ? 'selected' : ''}>${E(o)}</option>`).join('')}</select>`;
    if (f.type === 'r') return `<select ${a}><option value="">Choose</option>${store.all(f.of).map((r) => [r.id, store.title(f.of, r)]).sort((x, y) => x[1].localeCompare(y[1])).map(([id, t]) => `<option value="${E(id)}" ${id === v ? 'selected' : ''}>${E(t)}</option>`).join('')}</select>`;
    const type = { d: 'date', h: 'time', e: 'email', p: 'tel' }[f.type] || 'text';
    return `<input type="${type}" ${a} value="${E(v)}" ${f.type === '$' || f.type === 'n' ? 'inputmode="decimal"' : ''} ${f.type === '$' ? 'placeholder="0.00"' : ''} autocomplete="off">`;
}
// One form for everything: new records, edits, logged calls and emails, and the systems' own actions.
function form({ title, note, fields, values, save, validate, onfield, submit, before }) {
    const d = dialog(`<form method="dialog" novalidate><header><h2>${E(title)}</h2><button type="button" class="cc-x" data-close aria-label="Close">×</button></header>${note ? `<p class="cc-help">${E(note)}</p>` : ''}${before || ''}
        <div class="cc-fields">${fields.map((f) => `<label class="cc-f ${f.type === 'a' ? 'full' : ''}" for="cf-${f.k}"><span>${E(f.label)}${f.req ? ' <b title="Required">*</b>' : ''}</span>${control(f, values[f.k] == null ? '' : values[f.k])}</label>`).join('')}</div>
        <p class="cc-err" role="alert" hidden></p><footer><button type="button" class="cc-btn" data-close>Cancel</button><button class="cc-btn primary">${E(submit || 'Save')}</button></footer></form>`);
    const fm = d.querySelector('form'), err = d.querySelector('.cc-err');
    d.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => d.close()));
    if (onfield) fm.addEventListener('change', (e) => { const p = onfield(e.target.name, e.target.value); if (p) Object.entries(p).forEach(([k, v]) => { if (fm.elements[k]) fm.elements[k].value = v == null ? '' : v; }); });
    fm.addEventListener('submit', (e) => {
        e.preventDefault(); const v = {}; fields.forEach((f) => { v[f.k] = String(fm.elements[f.k].value).trim(); });
        const miss = fields.find((f) => f.req && !v[f.k]), badNum = fields.find((f) => (f.type === '$' || f.type === 'n') && v[f.k] && isNaN(H.num(v[f.k]))), badMail = fields.find((f) => f.type === 'e' && v[f.k] && !/^\S+@\S+\.\S+$/.test(v[f.k]));
        const m = miss ? `${miss.label} is required.` : badNum ? `${badNum.label} must be a number.` : badMail ? `${badMail.label} doesn’t look like an email address.` : validate ? validate(v) : '';
        if (m) { err.textContent = m; err.hidden = false; const el = fm.elements[(miss || badNum || badMail || fields[0]).k]; if (el) el.focus(); return; }
        d.close(); save(v); render();
    });
    const first = fm.querySelector('.cc-fields input,.cc-fields select,.cc-fields textarea'); if (first) first.focus();
    return d;
}
function edit(o, id, preset) {
    const ob = sys.objects[o], r = id ? store.get(o, id) : null;
    form({ title: r ? `Edit ${ob.one.toLowerCase()}` : `New ${ob.one.toLowerCase()}`, fields: ob.fields, values: r || Object.assign({}, ob.defaults ? ob.defaults(store.D) : {}, preset || {}), onfield: ob.onfield,
        validate: (v) => ob.validate ? ob.validate(r ? Object.assign({ id }, v) : v, store) : '',
        save: (v) => {
            if (r) { const ch = {}; ob.fields.forEach((f) => { const was = r[f.k] == null ? '' : String(r[f.k]); if (was !== v[f.k]) ch[f.k] = v[f.k]; }); if (Object.keys(ch).length) store.update(o, id, ch); toast('Saved.'); }
            else { const n = store.add(o, Object.assign({}, ob.defaults ? ob.defaults(store.D) : {}, v)); toast(`${ob.one} created.`); if (!preset && !ob.inline) go({ view: 'rec', obj: o, id: n.id, tab: '' }); }
        } });
}
function logForm(o, id, type) {
    const r = store.get(o, id), sends = type === 'email' || type === 'text', tpl = (sys.templates || []).filter((t) => t[1] === type);
    const fields = [type === 'email' || type === 'call' ? F('subject', type === 'call' ? 'Call with / about' : 'Subject', 't', 0, type === 'email' ? '*' : '') : null, Object.assign(F('body', type === 'call' ? 'What was said, and what happens next' : type === 'note' ? 'Note' : 'Message', 'a', 0, '*'), { rows: 8 })].filter(Boolean);
    const to = type === 'email' ? r.email || r.signer : type === 'text' ? r.phone : '';
    const d = form({ title: { note: 'Add a note', call: 'Log a call', email: 'Send an email', text: 'Send a text' }[type], note: `On ${sys.objects[o].one.toLowerCase()}: ${store.title(o, id)}${to ? ` · To ${to}` : ''}${sends ? '. Nothing leaves this simulator.' : ''}`, fields, values: {}, submit: sends ? 'Send' : 'Save',
        before: tpl.length ? `<label class="cc-f full cc-tpl"><span>Start from a template</span><select id="cc-tpl"><option value="">Blank message</option>${tpl.map((t, i) => `<option value="${i}">${E(t[0])}</option>`).join('')}</select></label>` : '',
        validate: (v) => sends && /\[[^\]]+\]/.test((v.subject || '') + v.body) ? 'Fill in the parts in [brackets] before you send it.' : '',
        save: (v) => { store.log(o, id, Object.assign({ type }, v)); toast({ note: 'Note added.', call: 'Call logged.', email: 'Email sent and logged.', text: 'Text sent and logged.' }[type]); } });
    const sel = d.querySelector('#cc-tpl'); if (sel) sel.addEventListener('change', () => { const t = tpl[sel.value], f = d.querySelector('form').elements, who = r.first || ''; if (f.subject) f.subject.value = t ? t[2] : ''; f.body.value = t ? t[3].replace(/\[first name\]/g, who || '[first name]') : ''; });
}
function confirmBox(title, text, yes, run) { const d = dialog(`<form method="dialog"><header><h2>${E(title)}</h2></header><p>${E(text)}</p><footer><button type="button" class="cc-btn" data-close>Cancel</button><button class="cc-btn danger">${E(yes)}</button></footer></form>`); d.querySelector('[data-close]').addEventListener('click', () => d.close()); d.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); d.close(); run(); }); }

// ---------- lists ----------
const rowsOf = () => {
    const o = sys.objects[U.obj], fl = (o.views || [])[U.filter || 0], q = H.norm(U.q);
    let rs = store.all(U.obj); if (fl) rs = rs.filter((r) => fl[1](r, store, store.D)); if (U.stage) rs = rs.filter((r) => r[o.board] === U.stage);
    if (q) rs = rs.filter((r) => H.norm([store.title(U.obj, r), ...o.fields.map((f) => f.type === 'r' ? store.title(f.of, r[f.k]) : r[f.k])].join(' ')).includes(q));
    const [k, dir] = U.sort || ['', 1];
    if (k) { const f = o.by[k]; const v = (r) => k === '_t' ? store.title(U.obj, r).toLowerCase() : plain(f, r[k]); rs = rs.slice().sort((a, b) => { const x = v(a), y = v(b); if (x === '' || y === '') return x === y ? 0 : x === '' ? 1 : -1; return (x < y ? -1 : x > y ? 1 : 0) * dir; }); }
    return rs;
};
const th = (k, l) => { const on = (U.sort || [])[0] === k, dir = on ? U.sort[1] : 0; return `<th aria-sort="${on ? (dir > 0 ? 'ascending' : 'descending') : 'none'}"><button data-act="sort" data-k="${k}">${E(l)}${on ? (dir > 0 ? ' ▲' : ' ▼') : ''}</button></th>`; };
function table(o, rs, sortable, skip) {   // skip: the column that would only repeat the record it is listed under
    const ob = sys.objects[o], cols = ob.cols.filter((k) => k !== skip).map((k) => ob.by[k]), num = (f) => f.type === '$' || f.type === 'n' ? ' class="num"' : '';
    return `<div class="cc-scroll"><table class="cc-table"><thead><tr>${sortable ? th('_t', ob.one) + cols.map((f) => th(f.k, f.label)).join('') : `<th>${E(ob.one)}</th>${cols.map((f) => `<th${num(f)}>${E(f.label)}</th>`).join('')}`}</tr></thead><tbody>${rs.map((r) => `<tr><td class="cc-main"><a class="cc-link" href="#" data-act="open" data-obj="${o}" data-id="${E(r.id)}">${E(store.title(o, r)) || 'Untitled'}</a></td>${cols.map((f) => `<td${f.type === 'd' || f.type === 'h' ? ' class="when"' : num(f)}>${val(f, r[f.k], ob)}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${cols.length + 1}" class="cc-empty">Nothing here.</td></tr>`}</tbody></table></div>`;
}
function listView() {
    const o = sys.objects[U.obj], rs = rowsOf();
    return `<div class="cc-head"><h2 class="cc-h">${E(o.many)}</h2><button class="cc-btn primary" data-act="new" data-obj="${U.obj}">New ${E(o.one.toLowerCase())}</button></div>
        <div class="cc-tools">${(o.views || []).length > 1 ? `<div class="cc-seg">${o.views.map((v, i) => `<button data-act="filter" data-i="${i}" class="${(U.filter || 0) === i ? 'on' : ''}" aria-pressed="${(U.filter || 0) === i}">${E(v[0])}</button>`).join('')}</div>` : ''}
        ${o.board ? `<select data-change="stage" aria-label="Filter by ${E(o.by[o.board].label)}"><option value="">Every ${E(o.by[o.board].label.toLowerCase())}</option>${o.by[o.board].opts.map((s) => `<option ${s === U.stage ? 'selected' : ''}>${E(s)}</option>`).join('')}</select>` : ''}
        <input type="search" id="cc-q" data-input="q" value="${E(U.q)}" placeholder="Search ${E(o.many.toLowerCase())}" aria-label="Search ${E(o.many.toLowerCase())}"><span class="cc-count" id="cc-count">${rs.length} ${rs.length === 1 ? 'record' : 'records'}</span></div><div id="cc-rows">${table(U.obj, rs, true)}</div>`;
}
function boardView() {
    const o = sys.objects[U.obj], k = o.board, all = store.all(U.obj);
    return `<div class="cc-head"><h2 class="cc-h">${E(o.many)} board</h2><button class="cc-btn primary" data-act="new" data-obj="${U.obj}">New ${E(o.one.toLowerCase())}</button></div><p class="cc-help">Drag a card to another column, or use the menu on the card.</p>
        <div class="cc-board">${o.by[k].opts.map((s) => { const rs = all.filter((r) => r[k] === s); return `<section class="cc-col" data-drop="${E(s)}"><header><b>${E(s)}</b><span>${rs.length}${o.sum ? ` · $${rs.reduce((n, r) => n + (H.num(r[o.sum]) || 0), 0).toLocaleString('en-US')}` : ''}</span></header>${rs.map((r) => `<article class="cc-card" draggable="true" data-id="${E(r.id)}"><a class="cc-link" href="#" data-act="open" data-obj="${U.obj}" data-id="${E(r.id)}">${E(store.title(U.obj, r))}</a>${(o.card || []).map((c) => `<div class="cc-card-l">${val(Object.assign({}, o.by[c]), o.by[c].type === 'r' ? r[c] : r[c])}</div>`).join('')}<select data-change="move" data-id="${E(r.id)}" aria-label="Move ${E(store.title(U.obj, r))} to">${o.by[k].opts.map((x) => `<option ${x === s ? 'selected' : ''}>${E(x)}</option>`).join('')}</select></article>`).join('')}</section>`; }).join('')}</div>`;
}

// ---------- calendar ----------
function calView() {
    const D = store.D, m = U.month || D.today.slice(0, 7), first = parse(m + '-01'), start = D.add(-first.getDay(), m + '-01'), by = {};
    sys.calendar.forEach((c) => store.all(c.obj).forEach((r) => { if (r[c.date] && (!c.when || c.when(r))) (by[r[c.date]] = by[r[c.date]] || []).push({ o: c.obj, r, t: c.time ? r[c.time] || '' : '', cls: c.cls || '', l: c.title ? c.title(r, store) : store.title(c.obj, r) }); }));
    const cells = []; for (let i = 0; i < 42; i++) { const d = D.add(i, start); if (i >= 35 && d.slice(0, 7) !== m) break; cells.push(d); }
    const main = sys.calendar[0].obj, days = cells.map((d) => [d, (by[d] || []).sort((a, b) => String(a.t).localeCompare(b.t))]);
    const ev = (x) => `<a href="#" class="cc-ev ${x.cls}" data-act="open" data-obj="${x.o}" data-id="${E(x.r.id)}" title="${E((x.t ? clock(x.t) + ' ' : '') + x.l)}">${x.t ? `<b>${clock(x.t)}</b> ` : ''}${E(x.l)}</a>`;
    return `<div class="cc-head"><h2 class="cc-h">${first.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</h2><div class="cc-row"><button class="cc-btn" data-act="month" data-n="-1" aria-label="Previous month">‹</button><button class="cc-btn" data-act="month" data-n="0">Today</button><button class="cc-btn" data-act="month" data-n="1" aria-label="Next month">›</button><button class="cc-btn primary" data-act="new" data-obj="${main}">New ${E(sys.objects[main].one.toLowerCase())}</button></div></div>
        <div class="cc-cal" role="grid">${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((x) => `<div class="cc-dow">${x}</div>`).join('')}${days.map(([d, es]) => `<div class="cc-day ${d.slice(0, 7) !== m ? 'out' : ''} ${d === D.today ? 'today' : ''} ${es.length ? '' : 'none'}"><span class="cc-dn"><i>${parse(d).toLocaleDateString('en-US', { weekday: 'short' })} </i>${+d.slice(8)}</span>${es.map(ev).join('')}</div>`).join('')}</div>`;
}

// ---------- one record ----------
function feedHtml(o, id) {
    const list = store.activity(o, id), acts = sys.objects[o].acts || ['note'];
    return `<div class="cc-row cc-logbar">${acts.map((a) => `<button class="cc-btn sm" data-act="log" data-type="${a}">${icon(ACT[a][1])}${{ note: 'Add note', call: 'Log call', email: 'Email', text: 'Text' }[a]}</button>`).join('')}</div>
        ${list.length ? `<ol class="cc-feed">${list.map((a) => `<li class="${a.type}"><span class="cc-fi">${icon((ACT[a.type] || ACT.note)[1])}</span><div><div class="cc-fh"><b>${E(a.type === 'log' ? a.body : a.subject || (ACT[a.type] || ACT.note)[0])}</b><time>${E(store.D.short(a.date))}</time></div>${a.type === 'log' ? '' : `<p>${E(a.body).replace(/\n/g, '<br>')}</p>`}</div></li>`).join('')}</ol>` : '<p class="cc-empty">No activity yet.</p>'}`;
}
const details = (o, r) => `<dl class="cc-dl">${o.fields.map((f) => `<div class="${f.type === 'a' ? 'full' : ''}"><dt>${E(f.label)}</dt><dd>${val(f, r[f.k], o)}</dd></div>`).join('')}</dl><button class="cc-btn" data-act="edit">Edit</button>`;
function relatedOf(o, id) {
    const refs = {}; store.refs(o).forEach((x) => { (refs[x.obj] = refs[x.obj] || []).push(x.k); });
    const want = (sys.order || {})[o] || Object.keys(refs);
    return want.filter((x) => refs[x]).map((x) => ({ obj: x, k: refs[x][0], rows: store.all(x).filter((r) => refs[x].some((k) => r[k] === id)) }));
}
const relHtml = (x, compact) => { const ob = sys.objects[x.obj]; return `<div class="cc-head sub"><h3 class="cc-h3">${E(ob.many)} <span class="cc-n">${x.rows.length}</span></h3><button class="cc-btn sm" data-act="addrel" data-obj="${x.obj}" data-k="${x.k}">Add</button></div>${compact ? (x.rows.length ? `<ul class="cc-mini">${x.rows.map((r) => `<li><a class="cc-link" href="#" data-act="open" data-obj="${x.obj}" data-id="${E(r.id)}">${E(store.title(x.obj, r))}</a>${ob.pills ? pill(r[ob.pills[0]]) : ''}</li>`).join('')}</ul>` : '<p class="cc-empty">None.</p>') : table(x.obj, x.rows, false, x.k)}`; };
function recView() {
    const o = sys.objects[U.obj], r = store.get(U.obj, U.id); if (!r) { U.view = 'list'; return listView(); }
    const rel = relatedOf(U.obj, r.id), acts = (o.actions || []).filter((a) => !a.when || a.when(r)), lay = o.layout || 'simple';
    const head = `<nav class="cc-crumb"><a class="cc-link" href="#" data-act="back">‹ Back</a><span>${E(o.many)}</span></nav><div class="cc-rec-head"><div><h2 class="cc-h">${E(store.title(U.obj, r))}</h2><div class="cc-sub">${o.sub ? E(o.sub(r, store)) : ''}${o.board ? pill(r[o.board]) : ''}</div></div>
        <div class="cc-row">${acts.map((a) => `<button class="cc-btn primary" data-act="run" data-i="${o.actions.indexOf(a)}">${E(a.label)}</button>`).join('')}<button class="cc-btn" data-act="edit">Edit</button>${o.mergeable ? '<button class="cc-btn" data-act="merge">Merge a duplicate</button>' : ''}<button class="cc-btn" data-act="del">Delete</button></div></div>
        ${o.stats ? `<div class="cc-stats">${o.stats(r, store).map(([l, v]) => `<div><span>${E(l)}</span><b>${E(v)}</b></div>`).join('')}</div>` : ''}`;
    if (o.board && lay !== 'simple') { const opts = o.by[o.board].opts, at = opts.indexOf(r[o.board]); var steps = `<div class="cc-steps" role="group" aria-label="${E(o.by[o.board].label)}">${opts.map((s, i) => `<button data-act="stage" data-s="${E(s)}" class="${i === at ? 'on' : i < at ? 'past' : ''}" ${i === at ? 'aria-current="step"' : ''}>${E(s)}</button>`).join('')}</div>`; }
    const panel = o.panel ? `<h3 class="cc-h3">${E(o.panel.label)}</h3>${o.panel.html(ui, r)}` : '';
    if (lay === 'three') return `${head}${steps || ''}<div class="cc-three"><section class="cc-box"><h3 class="cc-h3">About</h3>${details(o, r)}</section><section class="cc-box"><h3 class="cc-h3">Activity</h3>${feedHtml(U.obj, r.id)}</section><section class="cc-box">${rel.map((x) => relHtml(x, true)).join('')}</section></div>`;
    if (lay === 'split') return `${head}${steps || ''}<div class="cc-split"><section class="cc-box"><h3 class="cc-h3">Details</h3>${details(o, r)}</section><section class="cc-box"><h3 class="cc-h3">Timeline</h3>${feedHtml(U.obj, r.id)}</section></div>${rel.map((x) => `<section class="cc-box">${relHtml(x)}</section>`).join('')}`;
    if (lay === 'tabs' || lay === 'sections') {
        const tabs = [['info', 'Details'], ['act', lay === 'sections' ? 'Activity feed' : 'Communications and notes'], ...rel.map((x) => [x.obj, sys.objects[x.obj].many, x.rows.length]), ...(o.panel ? [['panel', o.panel.label]] : [])], t = tabs.some((x) => x[0] === U.tab) ? U.tab : tabs[0][0], x = rel.find((y) => y.obj === t);
        return `${head}${steps || ''}<div class="cc-lay-${lay}"><div class="cc-tabs">${tabs.map(([id, l, n]) => `<button data-act="tab" data-t="${id}" class="${t === id ? 'on' : ''}" ${t === id ? 'aria-current="true"' : ''}>${E(l)}${n ? ` <span class="cc-n">${n}</span>` : ''}</button>`).join('')}</div><section class="cc-box">${t === 'info' ? details(o, r) : t === 'act' ? feedHtml(U.obj, r.id) : t === 'panel' ? panel : relHtml(x)}</section></div>`;
    }
    return `${head}<div class="${panel ? 'cc-stack' : 'cc-split'}"><section class="cc-box"><h3 class="cc-h3">Details</h3>${details(o, r)}</section><section class="cc-box">${panel || `<h3 class="cc-h3">Activity</h3>${feedHtml(U.obj, r.id)}`}</section></div>${panel && o.acts ? `<section class="cc-box"><h3 class="cc-h3">Activity</h3>${feedHtml(U.obj, r.id)}</section>` : ''}${rel.map((x) => `<section class="cc-box">${relHtml(x)}</section>`).join('')}`;
}

// ---------- dashboard ----------
function homeView() {
    const d = sys.dash(store, store.D), [bo, bt] = d.bars, ob = sys.objects[bo], all = store.all(bo), counts = ob.by[ob.board].opts.map((s) => [s, all.filter((r) => r[ob.board] === s).length]), max = Math.max(1, ...counts.map((c) => c[1]));
    return `<div class="cc-head"><h2 class="cc-h">Dashboard</h2><span class="cc-mute">${E(sys.firm)}</span></div><div class="cc-tiles">${d.tiles.map(([n, l, to]) => `<button data-act="nav" data-to="${to}"><b>${E(n)}</b><span>${E(l)}</span></button>`).join('')}</div>
        <div class="cc-split"><section class="cc-box"><h3 class="cc-h3">${E(bt)}</h3><table class="cc-bars"><tbody>${counts.map(([s, n]) => `<tr><th scope="row">${E(s)}</th><td><i style="width:${Math.round(100 * n / max)}%"></i></td><td>${n}</td></tr>`).join('')}</tbody></table></section>${d.lists.map(([t, o, rs]) => `<section class="cc-box"><h3 class="cc-h3">${E(t)}</h3>${rs.length ? `<ul class="cc-mini">${rs.map((r) => { const f = sys.objects[o].fields.find((x) => x.type === 'd' && ['date', 'due', 'follow'].includes(x.k)); return `<li><a class="cc-link" href="#" data-act="open" data-obj="${o}" data-id="${E(r.id)}">${E(store.title(o, r))}</a><span class="cc-mute">${f && r[f.k] ? E(store.D.short(r[f.k])) : ''}${r.time ? ' ' + clock(r.time) : ''}</span></li>`; }).join('')}</ul>` : '<p class="cc-empty">Nothing here.</p>'}</section>`).join('')}</div>`;
}

// ---------- the task beside the system ----------
// what the work led to: the good ending only when everything checks out
const next = (r) => { const o = ((window.CMS_OUTCOMES || {})[sys.id] || [])[task.id - 1]; return o ? `<div class="cc-next ${r.score === 100 ? 'good' : ''}"><b>${r.score === 100 ? 'What happened next' : 'What could happen if it went out like this'}</b><p>${E(o[r.score === 100 ? 0 : 1])}</p></div>` : ''; };
function taskPanel() {
    if (!task) return `<div class="cc-task-in"><span class="cc-lv">Free practice</span><h2>Sandbox</h2><p>Try anything: nothing here is scored. Your changes stay in this browser until you start over.</p><div class="cc-row"><button class="cc-btn" data-act="restart">Start over</button></div></div>`;
    const r = result;
    return `<div class="cc-task-in"><span class="cc-lv">Task ${task.id} of ${sys.tasks.length} · ${E(task.level)}</span><h2>${E(task.title)}</h2><p class="cc-from">From ${E(task.from)}</p><div class="cc-brief">${E(task.brief(store.D)).replace(/\n/g, '<br>')}</div>
        <div class="cc-row"><button class="cc-btn primary" data-act="submit">${r ? 'Submit again' : 'Submit for scoring'}</button><button class="cc-btn" data-act="restart">Start over</button></div>
        ${r ? `<div class="cc-result" id="cc-result"><div class="cc-score">${Sim.scoreChip(r.score)}<b>${r.score === 100 ? 'Everything checks out.' : r.score >= 80 ? 'Good work. A few things to fix.' : 'Not there yet. Fix these and submit again.'}</b></div><ul>${r.items.map((i) => `<li class="${i.ok ? 'ok' : 'no'}"><span aria-hidden="true">${i.ok ? '✓' : '✗'}</span><div>${i.ok ? '' : '<span class="cc-sr">Missed: </span>'}${E(i.t)}${!i.ok && i.hint ? `<small>${E(i.hint)}</small>` : ''}</div></li>`).join('')}</ul>${next(r)}${r.score >= 80 && sys.tasks[task.id] ? `<button class="cc-btn" data-act="start" data-t="${task.id + 1}">Next task: ${E(sys.tasks[task.id].title)}</button>` : ''}</div>` : ''}</div>`;
}
async function submit() {
    const g = grade(task, store), p = read('progress') || {}, was = p[task.id] || { best: 0, tries: 0 };
    result = { score: g.score, items: g.items.map(({ t, ok, hint, w }) => ({ t, ok, hint, w })) };
    p[task.id] = { best: Math.max(was.best, g.score), last: g.score, tries: was.tries + 1 }; write('progress', p); keep(); render();
    const el = document.getElementById('cc-result'); if (el) el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' });
    toast(`Scored ${g.score}%.`);
    const saved = Sim.saveResult({ simulator: sys.sim, scenario: `Task ${task.id}: ${task.title}`, score: g.score, summary: `${g.items.filter((i) => i.ok).length}/${g.items.length} checks right · attempt ${p[task.id].tries}`, details: { system: sys.id, task: task.id, attempt: p[task.id].tries, checks: g.items.map((i) => ({ check: i.t, ok: i.ok, points: i.ok ? i.w : 0, max: i.w })) } });
    // 🎯 the work they chose, and this was its practice task: what the rest of the Suite holds (niche.js; it decides whether to show)
    if (g.score >= 80) Promise.resolve(saved).then(async () => {
        if (!window.VCNiche) await new Promise((ok) => { const s = document.createElement('script'); s.src = '/niche.js'; s.onload = s.onerror = ok; document.head.appendChild(s); });
        const r = document.getElementById('cc-result'); if (window.VCNiche && r) VCNiche.offer(r, 'task');
    }).catch(() => {});
}

// ---------- start page ----------
function startView() {
    const p = read('progress') || {}, done = sys.tasks.filter((t) => score(p, t) >= 80).length;
    return `<section class="sim-hero cc-hero"><div class="eyebrow">${E(sys.niche)} · Client management</div><h1>${icon(sys.icon)} ${E(sys.name)}</h1><p>${E(sys.intro)}</p><p class="cc-like">${sys.like ? `Prepares you for ${E(sys.like)}-type systems. The Virtual Circle isn’t affiliated with ${E(sys.like.replace(' and ', ' or '))}.` : E(sys.prep)} Every person, firm and case here is made up.</p></section>
        <div class="cc-start"><section><div class="cc-head"><h2 class="cc-h">Graded tasks</h2><span class="cc-mute">${done} of ${sys.tasks.length} at 80% or higher</span></div>
        <ol class="cc-tasks">${sys.tasks.map((t) => { const s = score(p, t), open = !!read('t' + t.id); return `<li><span class="cc-tn">${t.id}</span><div class="cc-tt"><b>${E(t.title)}</b><span>${E(t.level)} · ${E(t.skill)}</span></div>${s == null ? '' : Sim.scoreChip(s)}<button class="cc-btn ${s == null ? 'primary' : ''}" data-act="start" data-t="${t.id}" aria-label="${open ? 'Open' : 'Start'} task ${t.id}: ${E(t.title)}">${open ? 'Open' : 'Start'}</button></li>`; }).join('')}</ol></section>
        <aside><section class="cc-box"><h2 class="cc-h3">How it works</h2><ol class="cc-how"><li>Read the message from the person you support. It stays beside the system while you work.</li><li>Do the work in the system: add, edit, link, send and log.</li><li>Press <b>Submit for scoring</b>. The system checks what you saved and shows what you missed.</li><li>Fix it and submit again as often as you like. Every score goes to your results.</li></ol><p class="cc-mute">Unfinished work stays in this browser only.</p></section>
        <section class="cc-box"><h2 class="cc-h3">Free practice</h2><p>The same system with the same sample clients, and no scoring.</p><button class="cc-btn" data-act="free">Open the sandbox</button></section></aside></div>`;
}
const score = (p, t) => { const a = p[t.id] ? p[t.id].best : null, b = best[t.id]; return a == null ? (b == null ? null : b) : Math.max(a, b == null ? 0 : b); };

// ---------- shell ----------
function render() {
    document.body.classList.toggle('cc-on', !!store);
    if (!store) { app().innerHTML = `<div class="cc-page" style="${tokens()}">${startView()}</div>`; Sim.label(sys.name); return; }
    const at = `${U.view === 'home' ? 'home' : U.view === 'cal' ? 'cal' : U.view === 'custom' ? 'view:' + U.obj : (U.view === 'board' ? 'board:' : 'obj:') + U.obj}`;
    const has = sys.nav.some((n) => n[0] === at) ? at : sys.nav.some((n) => n[0] === 'board:' + U.obj) ? 'board:' + U.obj : '';
    const body = { home: homeView, list: listView, board: boardView, cal: calView, rec: recView, custom: () => sys.views[U.obj](ui) }[U.view]();
    const tp = document.querySelector('.cc-task'), top = tp ? tp.scrollTop : 0, open = U.taskOpen !== false;
    app().innerHTML = `<div class="cc-app cc-${sys.id}" style="${tokens()}"><header class="cc-bar"><div class="cc-brand">${icon(sys.icon)}<b>${E(sys.name)}</b></div><form class="cc-find" data-submit="find" role="search"><input type="search" name="q" placeholder="Search everything" aria-label="Search everything" autocomplete="off"></form>
        ${sys.timer ? `<button class="cc-btn bar" data-act="timer" id="cc-timer">${timerLabel()}</button>` : ''}<div class="cc-menu"><button class="cc-btn bar" data-act="menu" aria-expanded="false" aria-haspopup="true">+ Create</button><div class="cc-drop" hidden>${sys.create.map((o) => `<button data-act="new" data-obj="${o}">${icon(sys.objects[o].icon || 'file')}${E(sys.objects[o].one)}</button>`).join('')}</div></div><span class="cc-today">Today: ${E(store.D.short(store.D.today))}</span><button class="cc-btn bar" data-act="exit">All tasks</button></header>
        <div class="cc-shell"><nav class="cc-nav" aria-label="${E(sys.name)}">${sys.nav.map(([to, l, ic]) => `<button data-act="nav" data-to="${to}" class="${has === to ? 'on' : ''}" ${has === to ? 'aria-current="page"' : ''}>${icon(ic)}<span>${E(l)}</span></button>`).join('')}</nav>
        <main class="cc-body">${body}</main><aside class="cc-task ${open ? '' : 'shut'}" aria-label="Your task"><button class="cc-fold" data-act="fold" aria-expanded="${open}">${open ? 'Hide' : 'Show'} ${task ? 'the task' : 'the sandbox note'}</button>${taskPanel()}</aside></div></div>`;
    const n = document.querySelector('.cc-task'); if (n) n.scrollTop = top;
    const on = document.querySelector('.cc-nav .on'), nav = document.querySelector('.cc-nav'); if (on && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = on.offsetLeft - 40;
    Sim.label(`${sys.name} · ${task ? 'Task ' + task.id : 'Free practice'}`);
}
function go(to, noHist) { if (!noHist && U.view) (U.hist = U.hist || []).push({ view: U.view, obj: U.obj, id: U.id, tab: U.tab, filter: U.filter, stage: U.stage, q: U.q, sort: U.sort }); if (U.hist && U.hist.length > 40) U.hist.shift(); Object.assign(U, { id: '', tab: '', filter: 0, stage: '', q: '', sort: null }, to); render(); if (!noHist) { const b = document.querySelector('.cc-app'); if (b && b.getBoundingClientRect().top < 0 && innerWidth < 1000) document.querySelector('.cc-body').scrollIntoView({ block: 'start' }); } }
function navTo(to) { const [v, o] = to.split(':'); go(v === 'home' || v === 'cal' ? { view: v, obj: '' } : { view: { obj: 'list', board: 'board', view: 'custom' }[v], obj: o }); }
function openSlot(id) {
    task = sys.tasks.find((t) => t.id === +id) || null; slot = task ? 't' + task.id : 'free';
    const s = read(slot); result = (s && s.result) || null; if (s) delete s.result;
    store = new Store(sys, s); store.onchange = keep; keep(); Object.keys(U).forEach((k) => delete U[k]); stopTimer(true); go({ view: 'home', obj: '' }, true); scrollTo(0, 0);
}
// (a stopwatch, as practice management software has: it fills in the hours, in tenths, rounded up)
let T0 = 0, tick = null; const timerLabel = () => T0 ? `■ Stop ${new Date(Date.now() - T0).toISOString().slice(11, 19)}` : '▶ Start timer';
function stopTimer() { T0 = 0; clearInterval(tick); }
function findAll(q) {
    const n = H.norm(q); if (!n) return; const hits = [];
    Object.values(sys.objects).forEach((o) => { if (o.id === 'activity' || o.inline) return; store.all(o.id).forEach((r) => { if (H.norm([store.title(o.id, r), ...o.fields.filter((f) => f.type !== 'r').map((f) => r[f.k])].join(' ')).includes(n)) hits.push([o, r]); }); });
    const d = dialog(`<header><h2>Results for “${E(q)}”</h2><button class="cc-x" data-close aria-label="Close">×</button></header>${hits.length ? `<ul class="cc-mini">${hits.slice(0, 40).map(([o, r]) => `<li><a class="cc-link" href="#" data-act="open" data-obj="${o.id}" data-id="${E(r.id)}">${E(store.title(o.id, r))}</a><span class="cc-mute">${E(o.one)}</span></li>`).join('')}</ul>` : '<p class="cc-empty">No match.</p>'}`);
    d.querySelector('[data-close]').addEventListener('click', () => d.close());
}

const ui = { get store() { return store; }, get D() { return store.D; }, U, esc: E, val: (f, v) => val(f, v), toast, form, render, open: (o, id) => go({ view: 'rec', obj: o, id }) };
const ACTS = {
    start: (d) => openSlot(d.t), free: () => openSlot('free'), exit: () => { store = null; task = null; stopTimer(); render(); scrollTo(0, 0); },
    nav: (d) => navTo(d.to), open: (d) => { closeDialog(); go({ view: 'rec', obj: d.obj, id: d.id }); }, back: () => { const h = (U.hist || []).pop(); if (h) go(h, true); else go({ view: 'list', obj: U.obj }, true); },
    new: (d) => edit(d.obj, '', null), edit: () => edit(U.obj, U.id), addrel: (d) => { const pre = { [d.k]: U.id }, r = store.get(U.obj, U.id), ob = sys.objects[d.obj]; ob.fields.forEach((f) => { if (f.of && f.k !== d.k && f.of !== U.obj && r) { const own = sys.objects[U.obj].fields.find((x) => x.of === f.of); if (own && r[own.k]) pre[f.k] = r[own.k]; } }); edit(d.obj, '', pre); },
    log: (d) => logForm(U.obj, U.id, d.type), tab: (d) => { U.tab = d.t; render(); }, stage: (d) => { store.update(U.obj, U.id, { [sys.objects[U.obj].board]: d.s }); toast(`Moved to ${d.s}.`); render(); },
    run: (d) => { sys.objects[U.obj].actions[d.i].run(ui, store.get(U.obj, U.id)); render(); },
    filter: (d) => { U.filter = +d.i; render(); }, sort: (d) => { U.sort = U.sort && U.sort[0] === d.k ? [d.k, -U.sort[1]] : [d.k, 1]; render(); },
    month: (d) => { const n = +d.n, m = parse((U.month || store.D.today.slice(0, 7)) + '-01'); if (!n) U.month = ''; else { m.setMonth(m.getMonth() + n); U.month = iso(m).slice(0, 7); } render(); },
    del: () => { const o = U.obj, id = U.id; confirmBox(`Delete this ${sys.objects[o].one.toLowerCase()}?`, `${store.title(o, id)} will be removed from this workspace.`, 'Delete', () => { store.remove(o, id); toast('Deleted.'); go({ view: 'list', obj: o }, true); }); },
    merge: () => { const o = U.obj, id = U.id, ob = sys.objects[o]; form({ title: 'Merge a duplicate', note: `${store.title(o, id)} is kept. Its own details win, its blanks are filled from the duplicate, everything linked moves over, and the duplicate is removed.`, submit: 'Merge', fields: [{ k: 'dup', label: 'Duplicate to merge in', type: 's', req: true, opts: store.all(o).filter((r) => r.id !== id).map((r) => dupName(o, r)) }], values: {}, save: (v) => { const r = store.all(o).find((x) => x.id !== id && dupName(o, x) === v.dup); if (r) { store.merge(o, id, r.id); toast(`Merged into ${store.title(o, id)}.`); } } }); void ob; },
    menu: (d, el) => { const m = el.nextElementSibling; m.hidden = !m.hidden; el.setAttribute('aria-expanded', String(!m.hidden)); }, fold: () => { U.taskOpen = U.taskOpen === false; render(); },
    submit, restart: () => confirmBox('Start over?', `Every change you made in this ${task ? 'task' : 'sandbox'} is cleared and the sample clients come back.${task ? ' Scores you already have are kept.' : ''}`, 'Start over', () => { try { localStorage.removeItem(key(slot)); } catch (e) { /* nothing kept */ } openSlot(task ? task.id : 'free'); toast('Back to the start.'); }),
    timer: () => { if (!T0) { T0 = Date.now(); tick = setInterval(() => { const b = document.getElementById('cc-timer'); if (b) b.textContent = timerLabel(); }, 1000); render(); } else { const h = Math.max(0.1, Math.ceil((Date.now() - T0) / 360000) / 10); stopTimer(); render(); edit(sys.timer.obj, '', { [sys.timer.field]: h.toFixed(1) }); } }
};
const dupName = (o, r) => [store.title(o, r), r.phone, r.source || r.made].filter(Boolean).join(' · ');

document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]'); document.querySelectorAll('.cc-drop:not([hidden])').forEach((m) => { if (!m.parentNode.contains(e.target)) { m.hidden = true; m.previousElementSibling.setAttribute('aria-expanded', 'false'); } });
    if (!el || !(el.closest('#app') || el.closest('.cc-dialog'))) return; e.preventDefault();
    const a = el.dataset.act, fn = ACTS[a]; if (el.closest('.cc-drop')) el.closest('.cc-drop').hidden = true;
    if (fn) fn(el.dataset, el); else if (sys.acts && sys.acts[a]) sys.acts[a](ui, el.dataset);
});
document.addEventListener('submit', (e) => { const f = e.target.closest('#app form[data-submit]'); if (!f) return; e.preventDefault(); const d = Object.fromEntries(new FormData(f)); if (f.dataset.submit === 'find') findAll(d.q); else sys.acts[f.dataset.submit](ui, d); });
document.addEventListener('change', (e) => { const el = e.target, c = el.dataset && el.dataset.change; if (c === 'stage') { U.stage = el.value; render(); } if (c === 'move') { store.update(U.obj, el.dataset.id, { [sys.objects[U.obj].board]: el.value }); toast(`Moved to ${el.value}.`); render(); } });
document.addEventListener('input', (e) => { if (e.target.id !== 'cc-q') return; U.q = e.target.value; const rs = rowsOf(); document.getElementById('cc-rows').innerHTML = table(U.obj, rs, true); document.getElementById('cc-count').textContent = `${rs.length} ${rs.length === 1 ? 'record' : 'records'}`; });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') document.querySelectorAll('.cc-drop:not([hidden])').forEach((m) => { m.hidden = true; m.previousElementSibling.setAttribute('aria-expanded', 'false'); m.previousElementSibling.focus(); }); });
let drag = null;
document.addEventListener('dragstart', (e) => { const c = e.target.closest && e.target.closest('.cc-card'); if (c) { drag = c.dataset.id; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', drag); } });
document.addEventListener('dragend', () => { drag = null; document.querySelectorAll('.cc-col.over').forEach((c) => c.classList.remove('over')); });
document.addEventListener('dragover', (e) => { const c = drag && e.target.closest('.cc-col'); if (!c) return; e.preventDefault(); document.querySelectorAll('.cc-col.over').forEach((x) => { if (x !== c) x.classList.remove('over'); }); c.classList.add('over'); });
document.addEventListener('drop', (e) => { const c = drag && e.target.closest('.cc-col'); if (!c) return; e.preventDefault(); const k = sys.objects[U.obj].board, id = drag; drag = null; if (store.get(U.obj, id)[k] !== c.dataset.drop) { store.update(U.obj, id, { [k]: c.dataset.drop }); toast(`Moved to ${c.dataset.drop}.`); } render(); });

// ---------- open ----------
document.addEventListener('DOMContentLoaded', async () => {
    document.getElementById('topbar').innerHTML = Sim.topbar('cms');
    await Sim.ready;   // (whose work this is, before any of it is read)
    const s = Sim.session(); me = H.norm(s.username || Sim.who().name || 'visitor').replace(/\s+/g, '-') || 'visitor';
    const t = Number(new URLSearchParams(location.search).get('task'));
    if (sys.tasks.some((x) => x.id === t)) openSlot(t); else render();
    if (s.userType === 'Trainee') try {   // the best score of each task from any device
        const d = await Sim.results(); (d.results || []).forEach((r) => { const m = r.simulator === sys.sim && /^Task (\d+):/.exec(r.scenario || ''); if (m && r.score != null) best[m[1]] = Math.max(best[m[1]] || 0, Number(r.score)); });
        if (!store) render();
    } catch (e) { /* offline: this browser's own scores show */ }
});
window.CMS = { ui, openSlot, get store() { return store; } };
})();
