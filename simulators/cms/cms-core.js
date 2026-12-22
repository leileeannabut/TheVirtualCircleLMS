/* The Virtual Circle VA Bootcamp — client management simulators: the core (data, dates, grading). No screen code here, so
   .github/scripts/cms-sims.mjs can load it in Node, solve every task and prove its answer key. The screens are cms-ui.js; each
   system (its objects, sample clients and tasks) is one file beside this one (SIMULATORS.md lists them).

   A system registers itself with CMSCore.define({ id, name, sim, objects, seed(D), tasks, … }).
   - Every graded task and the free-practice sandbox is a workspace of its own: the same sample clients plus what the trainee changed.
     Only the changes are stored (S.over), so forty workspaces stay small in the browser's storage.
   - Dates move with the calendar: a workspace opens on the day it was started (S.epoch, "today" inside it) and stays on it, so the
     dates in a task's instructions and in its key never drift apart while the trainee works. Start over re-dates it. */
(function (root) {
const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = (s) => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d, 12); };
const okDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''));

// US federal holidays, so "next business day" never lands on one.
function holiday(d) {
    const m = d.getMonth() + 1, day = d.getDate(), w = d.getDay(), nth = Math.ceil(day / 7);
    const fixed = [[1, 1], [6, 19], [7, 4], [11, 11], [12, 25]].some(([a, b]) => (a === m && b === day)
        || (a === m && b === day + 1 && w === 5) || (a === m && b === day - 1 && w === 1)) || (m === 12 && day === 31 && w === 5);
    return fixed || (w === 1 && ((m === 1 && nth === 3) || (m === 2 && nth === 3) || (m === 5 && day > 24) || (m === 9 && nth === 1) || (m === 10 && nth === 2))) || (m === 11 && w === 4 && nth === 4);
}
function dates(today) {
    const add = (n, from) => { const d = parse(from || today); d.setDate(d.getDate() + n); return iso(d); };
    const business = (s) => { const d = parse(s), w = d.getDay(); return w !== 0 && w !== 6 && !holiday(d); };
    const D = {
        today, add, business,
        // the nth business day after today (or `from`); wd(0) is today, or the next business day when today isn't one; wd(-n) looks back
        wd(n, from) { let s = from || today; const step = n < 0 ? -1 : 1; if (!n) { while (!business(s)) s = add(1, s); return s; } for (let i = 0; i < Math.abs(n);) { s = add(step, s); if (business(s)) i++; } return s; },
        diff: (a, b) => Math.round((parse(a) - parse(b)) / 864e5),
        months(n, from) { const d = parse(from || today), day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return iso(d); },
        years(n, from) { const d = parse(from || today); d.setFullYear(d.getFullYear() + n); return iso(d); },
        long: (s) => okDate(s) ? parse(s).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) : '',
        short: (s) => okDate(s) ? parse(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '',
        us: (s) => { const [y, m, d] = s.split('-'); return `${m}/${d}/${y}`; }
    };
    return D;
}

// ---------- fields ----------
// [key, label, type, options, flags]: type t text · a long text · d date · h time · $ money · n number · s pick one · r another record · e email · p phone
// options: the choices (s) or the object's name (r); flags '*' required
const F = (k, label, type, opt, flags) => ({ k, label, type: type || 't', opts: type === 's' ? opt : null, of: type === 'r' ? opt : null, req: /\*/.test(flags || '') });
const ACTIVITY = { one: 'Activity', many: 'Activity', title: (r) => r.subject || r.type, fields: [] };

// The to-do list most systems share. links: the records a task can belong to, as [object, label]
const todo = (staff, links) => ({ one: 'Task', many: 'Tasks', icon: 'check-circle', title: (r) => r.title, cols: [...links.map((l) => l[0]), 'assignee', 'due', 'priority', 'status'], pills: ['priority', 'status'], defaults: () => ({ status: 'Open', priority: 'Normal' }),
    fields: [F('title', 'Task', 't', 0, '*'), ...links.map(([o, l]) => F(o, l, 'r', o)), F('assignee', 'Assigned to', 's', staff, '*'), F('due', 'Due', 'd', 0, '*'), F('priority', 'Priority', 's', ['Low', 'Normal', 'High']), F('status', 'Status', 's', ['Open', 'Done']), F('notes', 'Details', 'a')], views: [['Open', (r) => r.status !== 'Done'], ['All', () => true]] });

const SYSTEMS = {};
function define(sys) {
    sys.objects.activity = ACTIVITY;
    Object.entries(sys.objects).forEach(([id, o]) => { o.id = id; o.by = {}; o.fields.forEach((f) => { o.by[f.k] = f; }); });
    SYSTEMS[sys.id] = sys; root.CMS_SYSTEM = sys; return sys;
}

// ---------- a workspace ----------
class Store {
    constructor(sys, saved) {
        this.sys = sys;
        this.S = Object.assign({ epoch: iso(new Date()), n: 0, over: {} }, saved || {});
        this.D = dates(this.S.epoch);
        this.base = {}; const seed = sys.seed(this.D);
        Object.keys(sys.objects).forEach((o) => { this.base[o] = new Map((seed[o] || []).map((r) => [r.id, r])); });
        this.onchange = null;
    }
    _over(o) { return this.S.over[o] || (this.S.over[o] = {}); }
    get(o, id) { const v = (this.S.over[o] || {})[id]; return v === null ? undefined : v || (this.base[o] && this.base[o].get(id)); }
    all(o) { const ov = this.S.over[o] || {}, out = []; this.base[o].forEach((r, id) => { if (ov[id] !== null) out.push(ov[id] || r); }); Object.keys(ov).forEach((id) => { if (ov[id] && !this.base[o].has(id)) out.push(ov[id]); }); return out; }
    title(o, id) { const r = typeof id === 'object' ? id : this.get(o, id); return r ? this.sys.objects[o].title(r, this) : ''; }
    _done() { if (this.onchange) this.onchange(); }
    add(o, rec) {
        const id = 'n' + (++this.S.n), r = Object.assign({ id }, rec, { id });
        this._over(o)[id] = r;
        if (o !== 'activity') this._log(o, id, `${this.sys.objects[o].one} created`);
        this._done(); return r;
    }
    update(o, id, patch) {
        const was = this.get(o, id); if (!was) return null;
        const r = Object.assign({}, was, patch); this._over(o)[id] = r;
        (this.sys.objects[o].track || []).forEach((k) => { if ((was[k] || '') !== (r[k] || '')) this._log(o, id, `${this.sys.objects[o].by[k].label} changed from ${was[k] || 'blank'} to ${r[k] || 'blank'}`); });
        this._done(); return r;
    }
    remove(o, id) { if (this.base[o].has(id)) this._over(o)[id] = null; else delete this._over(o)[id]; this._done(); }
    _log(o, id, body) { const a = 'n' + (++this.S.n); this._over('activity')[a] = { id: a, obj: o, rid: id, type: 'log', body, date: this.D.today, seq: this.S.n }; }
    log(o, id, a) { return this.add('activity', Object.assign({ obj: o, rid: id, type: 'note', subject: '', body: '', date: this.D.today, seq: this.S.n + 1 }, a)); }
    activity(o, id) { return this.all('activity').filter((a) => a.obj === o && a.rid === id).sort((a, b) => b.date.localeCompare(a.date) || (b.seq || 0) - (a.seq || 0)); }
    // every object whose records point at this one: [{ obj, k }]
    refs(o) { const out = []; Object.values(this.sys.objects).forEach((x) => x.fields.forEach((f) => { if (f.of === o) out.push({ obj: x.id, k: f.k, label: f.label }); })); return out; }
    // two records of the same person or company become one: the kept record wins, its blanks are filled, everything linked moves over
    merge(o, keep, drop) {
        const a = this.get(o, keep), b = this.get(o, drop); if (!a || !b || keep === drop) return;
        const fill = {}; Object.keys(b).forEach((k) => { if ((a[k] === '' || a[k] == null) && b[k] !== '' && b[k] != null) fill[k] = b[k]; });
        this._over(o)[keep] = Object.assign({}, a, fill);
        this.refs(o).forEach(({ obj, k }) => this.all(obj).filter((r) => r[k] === drop).forEach((r) => { this._over(obj)[r.id] = Object.assign({}, r, { [k]: keep }); }));
        this.all('activity').filter((r) => r.obj === o && r.rid === drop).forEach((r) => { this._over('activity')[r.id] = Object.assign({}, r, { rid: keep }); });
        this._log(o, keep, `Merged with a duplicate: ${this.sys.objects[o].title(b, this)}`);
        this.remove(o, drop);
    }
    // ---------- what the checks ask ----------
    isNew(o, r) { return !this.base[o].has(r.id); }
    added(o, pred) { return this.all(o).filter((r) => this.isNew(o, r) && (!pred || pred(r))); }
    was(o, id) { return this.base[o].get(id); }
    // what the trainee logged on a record: notes, calls, emails, texts (never the automatic history lines)
    logged(o, id, type) { return this.activity(o, id).filter((a) => this.isNew('activity', a) && a.type !== 'log' && (!type || [].concat(type).includes(a.type))); }
    // nothing changed, added or deleted in this object apart from the records named (and, with `allowNew`, new ones)
    untouched(o, except, allowNew) {
        const ov = this.S.over[o] || {}, ex = except || [];
        return Object.keys(ov).every((id) => ex.includes(id) || (this.base[o].has(id) ? ov[id] !== null && JSON.stringify(ov[id]) === JSON.stringify(this.base[o].get(id)) : !!allowNew));
    }
}

// ---------- helpers the tasks' checks are written with ----------
const norm = (s) => String(s == null ? '' : s).toLowerCase().replace(/[^a-z0-9@.]+/g, ' ').trim();
const H = {
    norm, eq: (a, b) => norm(a) === norm(b), has: (s, re) => re.test(String(s == null ? '' : s)),
    phone: (a, b) => { const t = (x) => String(x || '').replace(/\D/g, '').slice(-10); return !!t(b) && t(a) === t(b); },
    num: (v) => { const n = Number(String(v == null ? '' : v).replace(/[$,\s]/g, '')); return Number.isFinite(n) ? n : NaN; },
    is: (v, n) => Math.abs(H.num(v) - n) < 0.005 && String(v == null ? '' : v).trim() !== '',
    // a sum of money written in a note: 12500 is found in "$12,500", "12500.00", "USD 12,500"
    money: (s, n) => (String(s || '').match(/\d[\d,]*(?:\.\d+)?/g) || []).some((x) => Math.abs(H.num(x) - n) < 0.005),
    text: (a) => a.map((x) => `${x.subject || ''}\n${x.body || ''}`).join('\n'),
    // the same text without what it says is NOT so ("we can't guarantee the result", "this is not a cure"), for a check on promises and claims
    claims: (t) => String(t || '').replace(/\b(can.?t|cannot|can not|not|n.t|unable to|never|no)\b(?! (?:only|doubt|question|matter)\b)(?:(?!\bbut\b)[^.,;:!?\n]){0,80}/gi, ' ').replace(/\b(don|won|isn|doesn|aren|wouldn)[’'`]?t\b(?:(?!\bbut\b)[^.,;:!?\n]){0,80}/gi, ' '),
    said: (q, o, id, type) => H.text(q.logged(o, id, type)),   // what the trainee wrote on a record
    // a task the trainee added: who does it, by when, and what else must be true of it
    todo: (q, who, due, more) => q.added('task', (t) => who.test(t.assignee || '') && (!due || t.due === due) && (!more || more(t, `${t.title} ${t.notes || ''}`))).length > 0,
    mins: (t) => { const m = /^(\d{1,2}):(\d{2})/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : NaN; },
    clash: (a, b) => { const s1 = H.mins(a.time), s2 = H.mins(b.time); return a.date === b.date && s1 < s2 + (+b.dur || 30) && s2 < s1 + (+a.dur || 30); }
};

// ---------- grading ----------
// check: [points, what should be true, (q, D) => boolean, what to look at when it isn't, 'guard'?]
// A guard ("nothing else was changed", "no duplicate was made") is true before any work is done, so it earns its points only once at
// least half of the real work is right: an untouched task always scores 0.
function grade(task, store) {
    const items = task.checks.map(([w, t, fn, hint, guard]) => { let ok = false; try { ok = !!fn(store, store.D); } catch (e) { ok = false; } return { w, t, ok, hint: typeof hint === 'function' ? hint(store.D) : hint || '', guard: !!guard }; });
    const real = items.filter((i) => !i.guard), got = real.filter((i) => i.ok).reduce((n, i) => n + i.w, 0), all = real.reduce((n, i) => n + i.w, 0);
    const worked = got * 2 >= all;
    items.forEach((i) => { if (i.guard && i.ok && !worked) { i.ok = false; i.hint = 'Counted once at least half of the task is done.'; } });
    const max = items.reduce((n, i) => n + i.w, 0), pts = items.filter((i) => i.ok).reduce((n, i) => n + i.w, 0);
    return { score: Math.round(100 * pts / max), items };
}

const api = { define, F, H, todo, Store, dates, grade, iso, parse, SYSTEMS };
root.CMSCore = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
