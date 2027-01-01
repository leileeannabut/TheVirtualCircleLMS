// A copy of the site for film.cjs to photograph, at http://127.0.0.1:8796, with made-up accounts and its own throwaway database.
// It never reaches the live site: the copy has no Cloudflare account, no keys and no AI.
//   node site.mjs <an empty folder> <path to wrangler>      (npm i wrangler, outside the repository). Ctrl+C stops it; delete the folder for a fresh start.
// film.cjs picks who is looking with the cookie tvc_p: ana, ana2, ana3 (new), back (chose lemon law, has sent work), film (Lemon Law unlocked), half (a certificate).
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { spawn, execFileSync } from 'node:child_process'; import { fileURLToPath, pathToFileURL } from 'node:url';
const [, , DIR, WR] = process.argv, ROOT = path.resolve(fileURLToPath(import.meta.url), '../../../..'), site = path.join(DIR, 'site'), SECRET = 'film-only-' + Math.random().toString(36).slice(2), PORT = 8796, IN = 8797;
if (!DIR || !WR) { console.log('node site.mjs <empty folder> <wrangler>'); process.exit(1); }
fs.cpSync(ROOT, site, { recursive: true, filter: (f) => !/\/(\.git|node_modules|\.wrangler|apps|scripts\/training-videos)(\/|$)/.test(f.slice(ROOT.length)) });
// (no AI, no schedule, no build step of its own)
fs.writeFileSync(path.join(site, 'wrangler.toml'), fs.readFileSync(path.join(ROOT, 'wrangler.toml'), 'utf8').replace(/\[ai\]\nbinding = "AI"\n/, '').replace(/\[triggers\]\ncrons = .*\n/, '').replace(/^\[build\][\s\S]*?(?=^\[assets\])/m, ''));
fs.writeFileSync(path.join(site, '.dev.vars'), `SESSION_SECRET=${SECRET}\n`); fs.writeFileSync(path.join(site, '.assetsignore'), fs.existsSync(path.join(ROOT, '.assetsignore')) ? fs.readFileSync(path.join(ROOT, '.assetsignore')) : '.wrangler\n');
const env = { ...process.env, WRANGLER_SEND_METRICS: 'false', CLOUDFLARE_API_TOKEN: '' }, wr = (...a) => execFileSync(WR, a, { cwd: site, stdio: ['ignore', 'ignore', 'inherit'], env });
wr('pages', 'functions', 'build', '--outdir', './.wrangler/pages-functions', '--compatibility-date', '2025-06-01');
execFileSync('node', [path.join(ROOT, 'scripts/asset-versions.mjs'), site]);
const WHO = { ana: 'Ana', ana2: 'Ana', ana3: 'Ana', back: 'Ana', film: 'Ana', half: 'Ana' }, q = (v) => `'${String(v).replace(/'/g, "''")}'`;
const users = Object.keys(WHO).map((u) => `INSERT INTO users (username, first_name, last_name, email, status, user_type, batch_id) VALUES (${q(u)}, 'Ana', 'Reyes', ${q(u + '@example.com')}, 'Approved', 'Trainee', 'Self-paced');`).join('\n');
const made = `CREATE TABLE IF NOT EXISTS system_keys (name TEXT PRIMARY KEY, value TEXT NOT NULL, created_at TEXT DEFAULT (datetime('now')));
INSERT INTO system_keys (name, value) VALUES ('session_key', 'film');   -- (hardenSessionSecret in _utils.js: known here, so the accounts below can be signed in)
${users}
INSERT INTO trainee_niche (username, track, slug, chosen_at) VALUES ('back', 'LEMON LAW', 'lemon-law-01-basics', datetime('now')), ('film', 'LEMON LAW', 'lemon-law-01-basics', datetime('now')), ('ana2', 'LEMON LAW', 'lemon-law-01-basics', datetime('now'));
INSERT INTO trainee_topic_access (trainee_username, topic_key, status, decided_at) VALUES ('film', 'LEMON LAW', 'Approved', datetime('now')), ('half', 'VA FOUNDATIONS', 'Passed', '2026-12-03 04:00:00');
INSERT INTO lesson_opens (username, slug, first_at) VALUES ('back', 'lemon-law-01-basics', datetime('now')), ('ana2', 'lemon-law-01-basics', datetime('now'));
INSERT INTO certificates (code, username, full_name, topic_key, suite_name, issued_at) VALUES ('TVC-ABCD-2345', 'half', 'Ana Reyes', 'VA FOUNDATIONS', 'VA Foundational Suite', '2026-12-03 04:00:00');`;
fs.writeFileSync(path.join(DIR, 'seed.sql'), fs.readFileSync(path.join(ROOT, 'topics_seed.sql'), 'utf8').replace(/INSERT INTO/g, 'INSERT OR IGNORE INTO')); fs.writeFileSync(path.join(DIR, 'made.sql'), made.replace(/INSERT INTO/g, 'INSERT OR IGNORE INTO'));
for (const db of ['thevirtualcirclelms-logins', 'thevirtualcirclelms-activities']) for (const f of [path.join(ROOT, 'schema.sql'), path.join(DIR, 'seed.sql'), path.join(DIR, 'made.sql')]) wr('d1', 'execute', db, '--local', '--yes', '--file', f);
fs.mkdirSync(path.join(DIR, 'lib'), { recursive: true }); fs.writeFileSync(path.join(DIR, 'lib/package.json'), '{"type":"module"}'); fs.cpSync(path.join(ROOT, 'functions'), path.join(DIR, 'lib/functions'), { recursive: true });
const { createSessionToken } = await import(pathToFileURL(path.resolve(DIR, 'lib/functions/_utils.js')).href), tok = {};
for (const [u, n] of Object.entries(WHO)) tok[u] = await createSessionToken({ username: u, fullName: n + ' Reyes', userType: 'Trainee', batchId: 'Self-paced' }, SECRET + '|film');
tok.admin = await createSessionToken({ username: 'MASTERLEI', fullName: 'Admin', userType: 'Admin', batchId: 'ALL' }, SECRET + '|film');   // (to look at the admin pages)
const dev = spawn(WR, ['dev', '--local', '--port', String(IN), '--ip', '127.0.0.1', '--show-interactive-dev-session=false'], { cwd: site, env, stdio: ['ignore', fs.openSync(path.join(DIR, 'dev.log'), 'w'), fs.openSync(path.join(DIR, 'dev.err'), 'w')] });
const bye = () => { dev.kill(); process.exit(); }; process.on('SIGINT', bye); process.on('SIGTERM', bye); dev.on('exit', bye);
// /film-fresh: Ana is new again (film.cjs asks for it before every take)
const fresh = () => { for (const t of ['trainee_niche', 'lesson_opens', 'kc_attempts']) try { execFileSync(WR, ['d1', 'execute', 'thevirtualcirclelms-activities', '--local', '--yes', '--command', `DELETE FROM ${t} WHERE username IN ('ana', 'ana3')`], { cwd: site, stdio: 'ignore', env }); } catch (e) { /* not made yet */ } };
http.createServer((req, res) => {
    if (req.url === '/film-fresh') { fresh(); return res.end('ok'); }
    const who = (/tvc_p=(\w+)/.exec(req.headers.cookie || '') || [])[1], h = { ...req.headers };
    if (tok[who]) h.cookie = 'tvc_session=' + tok[who];
    const out = http.request({ host: '127.0.0.1', port: IN, path: req.url, method: req.method, headers: h }, (r) => { const o = { ...r.headers }; delete o['set-cookie']; res.writeHead(r.statusCode, o); r.pipe(res); });
    out.on('error', () => { res.writeHead(502); res.end(); }); req.pipe(out);
}).listen(PORT, '127.0.0.1', () => console.log('http://127.0.0.1:' + PORT));
