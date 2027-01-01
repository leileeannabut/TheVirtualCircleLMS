// ⏱ Table set-up never holds an answer up (functions/_lazy-tables.js), nothing is lost by it, and a signed-in person is sent straight to a page's short address (functions/_keep.js)
import fs from 'node:fs';
const load = async (f) => import('data:text/javascript;base64,' + Buffer.from(fs.readFileSync(new URL('../../functions/' + f, import.meta.url))).toString('base64'));
let bad = 0; const check = (ok, what) => { if (!ok) { bad++; console.log('FAIL ' + what); } };
const { lazyTables } = await load('_lazy-tables.js'), { shortAddress } = await load('_keep.js');
function fake(had = []) {
    const tables = new Set(had), ran = [];
    const st = (q, v = []) => ({ q, bind: (...x) => st(q, x), run: async () => { ran.push(q); const c = /CREATE TABLE IF NOT EXISTS (\w+)/.exec(q); if (c) { tables.add(c[1]); return { success: true, meta: { changes: 0 } }; }
        const t = /(?:FROM|INTO|TABLE) (\w+)/.exec(q); if (t && !tables.has(t[1])) throw new Error('D1_ERROR: no such table: ' + t[1]); return { success: true, results: [{ v }], meta: { changes: 1 } }; }, all() { return this.run(); }, first() { return this.run().then((r) => r.results[0]); } });
    return { ran, tables, prepare: (q) => st(q), batch: async (l) => { const o = []; for (const x of l) o.push(await x.run()); return o; } };
}
const run = async (had, name, go) => { const db = fake(had), later = []; const out = await go(lazyTables(db, name, (p) => later.push(p)), db); const before = db.ran.slice(); for (let i = 0; i < later.length; i++) await later[i]; return { db, out, before }; };
const MAKE = 'CREATE TABLE IF NOT EXISTS a (x)', ASK = 'SELECT x FROM a';
let r = await run(['a'], 'one', async (d) => { await d.prepare(MAKE).run(); return d.prepare(ASK).bind(7).first(); });
check(r.before.join() === ASK, 'a table that is there: only the question is waited for'); check(r.out.v[0] === 7, 'and its values are kept'); check(r.db.ran.includes(MAKE), 'the set-up still runs afterwards');
r = await run(['a'], 'one', async (d) => { await d.prepare(MAKE).run(); return d.prepare(ASK).all(); });
check(!r.db.ran.includes(MAKE), 'set-up that has run is not run again by the same copy of the site');
r = await run([], 'two', async (d) => { await d.batch([d.prepare(MAKE)]); return d.prepare('INSERT INTO a VALUES (?)').bind(1).run(); });
check(r.out.meta.changes === 1 && r.db.tables.has('a'), 'a new database: the table is made at once and the question asked again'); check(r.db.ran.filter((q) => /^INSERT/.test(q)).length === 2, 'asked twice, kept once');
r = await run([], 'three', async (d) => d.prepare(ASK).first().then(() => 'ok', (e) => e.message));
check(/no such table/.test(r.out), 'a table nobody set up is still reported missing');
r = await run(['a'], 'four', async (d) => d.batch([d.prepare(MAKE), d.prepare(ASK)])); check(r.before.length === 2, 'a batch with a real question runs as it is');
const go = (p, c = 'tvc_session=x', m = 'GET') => { const x = shortAddress(new Request('https://s.test' + p, { method: m, headers: c ? { cookie: c } : {} })); return x ? x.headers.get('Location') : null; };
check(go('/programs.html?a=1') === '/programs?a=1' && go('/decks/index.html') === '/decks/' && go('/index.html') === '/' && go('/simulators/email.html') === '/simulators/email', 'a signed-in person goes straight to the short address');
check(go('/programs.html', '') === null && go('/programs') === null && go('//evil.example/x.html') === null && go('/x.html?ticket=1') === null && go('/x.html', 'tvc_session=x', 'POST') === null, 'and nothing else is sent on');
const app = fs.readFileSync(new URL('../../app.js', import.meta.url), 'utf8'), page = fs.readFileSync(new URL('../../core.html', import.meta.url), 'utf8');
check(!/\.download\s*=/.test(app), 'revoking never downloads a file by itself'); check(/id="pa-search"[^>]*readonly/.test(page) && /!find\.dataset\.used\) find\.value = ''/.test(app), 'the password filler can not filter the member list');
const nav = fs.readFileSync(new URL('../../portal-nav.js', import.meta.url), 'utf8'), rule = (n) => eval(new RegExp(n + ': (/.+/),\\n').exec(nav)[1]), build = rule('BUILD'), fetched = rule('FETCH');
check(['/live', '/core', '/programs', '/simulators'].every((p) => build.test(p)), 'the menu pages are built ahead of a press');
check(['/decks/deck', '/community-chat', '/chat-inbox', '/flashcards'].every((p) => !build.test(p) && fetched.test(p)) && !['/api/logout', '/api/launch', '/decks/data/x', '/door/x', '/admin-login'].some((p) => build.test(p) || fetched.test(p)), 'a page whose opening changes something is never built ahead, and no /api/ address is ever asked for');
for (const f of ['app.js', 'presence.js', 'visit.js']) check(/document\.prerendering/.test(fs.readFileSync(new URL('../../' + f, import.meta.url), 'utf8')), f + ' reports nothing for a page built ahead');
console.log(bad ? bad + ' failed' : 'ok: set-up in the background, short addresses, the member list'); process.exit(bad ? 1 : 0);
