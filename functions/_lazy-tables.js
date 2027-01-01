// ⏱ Nobody waits for the tables to be checked. Each feature makes its tables on first use (CREATE … IF NOT EXISTS, ALTER TABLE … ADD COLUMN),
// and a new copy of the site (Cloudflare starts one after every quiet spell) did that again before it could answer: a dozen trips to the
// database, a tenth of a second each, on the first press of a button. The tables are nearly always there, so these statements are said to
// be done at once and really run after the answer is sent. If a question then finds something missing (a new database, a new column), they
// run there and then, in order, and the question is asked again. scripts/worker-entry.js gives every request its databases through here.
const SETUP = /^\s*(CREATE\s+(UNIQUE\s+)?(TABLE|INDEX)\s+IF\s+NOT\s+EXISTS|ALTER\s+TABLE\s+\S+\s+ADD\s+COLUMN)\s/i;
const MISSING = /no such (table|column)|has no column|ON CONFLICT clause does not match/i;
const WAITING = new Map(), DONE = new Map();   // by database: statements still to run, and those this copy of the site has run
const listOf = (map, name) => map.get(name) || map.set(name, new Set()).get(name);

export const isSetup = (sql) => SETUP.test(String(sql));

// name: which database it is · later: keeps work going after the answer is sent (ctx.waitUntil)
export function lazyTables(db, name, later) {
    const waiting = listOf(WAITING, name), done = listOf(DONE, name);
    let running = null, planned = false;
    const runWaiting = () => running || (running = (async () => {
        while (waiting.size) { const sql = waiting.values().next().value;
            try { await db.prepare(sql).run(); }
            catch (e) {   // (already there: done. Anything else, such as a table not made yet or a busy database: tried again the next time it is asked for)
                const why = String((e && e.message) || e);
                if (!/duplicate column|UNIQUE|already exists/i.test(why)) { if (!/no such table/i.test(why)) console.error('table set-up', why); waiting.delete(sql); continue; }
            }
            done.add(sql); waiting.delete(sql);
        }
    })().finally(() => { running = null; }));
    const putOff = (sql) => {
        if (done.has(sql)) return;
        waiting.add(sql);
        // (a moment later, so the rest of the list is in by then, and the page's own questions go first)
        if (!planned) { planned = true; later(new Promise((r) => setTimeout(r, 300)).then(() => { planned = false; return runWaiting(); }).catch(() => {})); }
    };
    const asked = async (go) => {
        try { return await go(); }
        catch (e) { if (!waiting.size || !MISSING.test(String((e && e.message) || e))) throw e; await runWaiting(); return go(); }
    };
    const nothing = () => ({ success: true, results: [], meta: { changes: 0, duration: 0 } });
    const wrap = (st, sql) => {
        if (isSetup(sql)) { const skip = async () => { putOff(sql); return nothing(); }; return { sql, st, bind: () => wrap(st, sql), run: skip, all: skip, raw: async () => { putOff(sql); return []; }, first: async () => { putOff(sql); return null; } }; }
        return { sql, st, bind: (...v) => wrap(st.bind(...v), sql), run: () => asked(() => st.run()), all: () => asked(() => st.all()), raw: (...o) => asked(() => st.raw(...o)), first: (...c) => asked(() => st.first(...c)) };
    };
    return {
        prepare: (sql) => wrap(db.prepare(sql), sql),
        batch: async (list) => {
            if (list.length && list.every((x) => isSetup(x.sql))) { list.forEach((x) => putOff(x.sql)); return list.map(nothing); }
            return asked(() => db.batch(list.map((x) => x.st)));
        },
        exec: (sql) => db.exec(sql)
    };
}
