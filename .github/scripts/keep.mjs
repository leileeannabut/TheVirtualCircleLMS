// What a browser may keep (functions/_keep.js, scripts/asset-versions.mjs, scripts/worker-entry.js): a file asked for by its own fingerprint for
// good, pictures for a day, and nothing else: no page, lesson, API answer or trainer material.   node .github/scripts/keep.mjs
import fs from 'node:fs'; import { execFileSync } from 'node:child_process'; import { pathToFileURL } from 'node:url'; import path from 'node:path';
const k = await import(pathToFileURL(path.resolve('functions/_keep.js')).href);
let n = 0, bad = 0; const check = (ok, what) => { n++; if (!ok) { bad++; console.log('FAIL ' + what); } };
const V = { '/app.js': 'aaa', '/styles.css': 'bbb', '/simulators/email.js': 'ccc', '/simulators/drafting/trainers/key.js': 'ddd' }, O = 'https://x.test';
const got = (p, type, o = {}) => k.keepFiles(new Request(O + p, { method: o.method || 'GET' }), new Response('x', { status: o.status || 200, headers: { 'content-type': type, 'cache-control': 'old', ...(o.headers || {}) } }), V).headers.get('cache-control');
check(got('/app.js?v=aaa', 'text/javascript') === 'public, max-age=31536000, immutable', 'a file asked for by its fingerprint is kept');
check(got('/simulators/email.js?v=ccc', 'text/javascript') === 'private, max-age=31536000, immutable', "a simulator's file is kept by that person's browser only");
for (const [p, t, o, what] of [['/app.js', 'text/javascript', {}, 'no fingerprint'], ['/app.js?v=old', 'text/javascript', {}, 'an old fingerprint'], ['/simulators/drafting/trainers/key.js?v=ddd', 'text/javascript', {}, 'trainer material'], ['/simulators/drafting/trainers/a.png', 'image/png', {}, 'a trainer picture'],
    ['/api/me?v=aaa', 'application/json', {}, 'an API answer'], ['/api/pic', 'image/png', {}, 'a picture from the API'], ['/decks/data/a.json', 'application/json', {}, 'a lesson'], ['/app.js?v=aaa', 'text/javascript', { status: 404 }, 'a missing file'], ['/app.js?v=aaa', 'text/javascript', { headers: { 'set-cookie': 'a=b' } }, 'an answer that sets a cookie'], ['/app.js?v=aaa', 'text/javascript', { method: 'POST' }, 'not a GET'], ['/programs.html', 'text/html', {}, 'a page']]) check(got(p, t, o) === 'old', 'never kept: ' + what);
check(got('/img/a.png', 'image/png') === 'public, max-age=86400' && got('/simulators/drafting/templates/a.docx', 'application/x') === 'private, max-age=86400', 'pictures and blank letters: a day');
const page = O + '/simulators/email.html';
check(k.withVersion('email.js', page, V) === '/simulators/email.js?v=ccc' && k.withVersion('/app.js?v=20261218', page, V) === '/app.js?v=aaa', "a page's links get the fingerprint");
check(k.withVersion('https://cdn.test/app.js', page, V) === null && k.withVersion('/none.js', page, V) === null, 'other sites and unknown files are left alone');
const cond = (p) => k.wholePage(new Request(O + p, { headers: { 'if-none-match': '"e"', cookie: 'c=1' } }));
check(!cond('/programs').headers.has('if-none-match') && !cond('/core.html').headers.has('if-none-match') && cond('/core.html').headers.get('cookie') === 'c=1' && cond('/app.js').headers.has('if-none-match'), 'a page is always sent whole, a file may still be "not changed"');
const dir = fs.mkdtempSync('/tmp/keep-'); fs.mkdirSync(dir + '/functions'); fs.writeFileSync(dir + '/a.js', '1'); fs.writeFileSync(dir + '/functions/b.js', '1');
const ver = async (q) => { execFileSync('node', ['scripts/asset-versions.mjs', dir]); return eval('(' + fs.readFileSync(dir + '/.wrangler/asset-versions.js', 'utf8').replace(/^export default |;\n$/g, '') + ')'); };
const one = await ver(); fs.writeFileSync(dir + '/a.js', '2'); const two = await ver();
check(Object.keys(one).join() === '/a.js' && one['/a.js'] !== two['/a.js'], 'a changed file gets a new fingerprint; what is not served is not listed'); fs.rmSync(dir, { recursive: true });
check(/asset-versions\.mjs/.test(fs.readFileSync('wrangler.toml', 'utf8')) && /keepFiles\(/.test(fs.readFileSync('scripts/worker-entry.js', 'utf8')), 'the deploy makes the list and the Worker uses it');
console.log(bad ? `${bad} failed` : `✓ browsers keep the files and nothing private (${n} checks)`); process.exit(bad ? 1 : 0);
