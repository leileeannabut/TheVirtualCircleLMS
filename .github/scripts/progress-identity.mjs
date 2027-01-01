// Trainee Monitoring files each Portal result under the trainee's account (name--batch, the id every course keys its trainee
// by), not under a display name (code inventory 2026-10-16 #5): two approved trainees both called Maria Santos, in different
// batches, are two rows, each with only their own simulator runs and Portal work; a visitor's result (no account) is still
// filed by name, as before. Run: node --no-warnings .github/scripts/progress-identity.mjs
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const failures = []; const fail = (m) => failures.push(m);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pid-'));
const pp = fs.readFileSync('functions/api/program-progress.js', 'utf8')
    .replace("import { json, requireSession, logActivity, isPreviewHost } from '../_utils.js';", "const json=(d,s=200,h={})=>new Response(JSON.stringify(d),{status:s,headers:{'Content-Type':'application/json',...h}});const requireSession=async()=>({ok:true,session:{username:'boss',userType:'Admin'}});const logActivity=async()=>{};" + `import { isPreviewHost } from '${pathToFileURL(path.resolve('functions/_utils.js')).href}';`)
    .replace("from '../_purge.js'", `from '${pathToFileURL(path.resolve('functions/_purge.js')).href}'`)
    .replace("import { driveConfigured, saveBatchToDrive } from '../_drive.js';", "const driveConfigured=()=>false;const saveBatchToDrive=async()=>({});")
    .replace("import { personKeyOf } from './call-results.js';", `import { personKeyOf } from '${pathToFileURL(path.resolve('functions/api/call-results.js')).href}';`)
    .replace("import { readList } from '../_ft-block.js';", "const readList=async()=>({});")
    .replace("from '../_hub-progress.js'", `from '${pathToFileURL(path.resolve('functions/_hub-progress.js')).href}'`);
fs.writeFileSync(path.join(tmp, 'pp.mjs'), pp);
const prog = await import(pathToFileURL(path.join(tmp, 'pp.mjs')).href);
const sql = new DatabaseSync(':memory:');
sql.exec(`CREATE TABLE users (username TEXT, first_name TEXT, last_name TEXT, batch_id TEXT);
INSERT INTO users VALUES ('maria1', 'Maria', 'Santos', 'B100126'), ('maria2', 'Maria', 'Santos', 'B110226');
CREATE TABLE simulator_results (id INTEGER PRIMARY KEY, username TEXT, full_name TEXT, simulator TEXT, scenario TEXT, score INTEGER, summary TEXT, details TEXT, created_at TEXT);
INSERT INTO simulator_results (username, full_name, simulator, score, created_at) VALUES ('maria1','Maria Santos','Docket System',90,'2026-11-01'), ('maria2','Maria Santos','Docket System',40,'2026-11-02'),
  ('maria2','Maria Santos','Drafting',50,'2026-11-03'), ('guest:B1:pat lee','Pat Lee · B1','Docket System',70,'2026-11-04');
CREATE TABLE submissions (activity_title TEXT, trainee_username TEXT, trainee_name TEXT, status TEXT, score INTEGER, feedback TEXT, submitted_at TEXT, graded_at TEXT);
INSERT INTO submissions VALUES ('Quiz','maria1','Maria Santos','Graded',100,'','2026-11-01',NULL), ('Quiz','maria2','Maria Santos','Graded',20,'','2026-11-02',NULL);`);
const d1 = { prepare(q) { const make = (a) => ({ bind: (...x) => make(x), run: async () => sql.prepare(q).run(...a), first: async () => sql.prepare(q).get(...a) || null, all: async () => ({ results: sql.prepare(q).all(...a) }) }); return make([]); } };
const pr = await (await prog.onRequestGet({ request: new Request('https://p/api/program-progress'), env: { TRAINING_DB: d1, DB: d1 } })).json();
const a = pr.simulators.byId['maria-santos--b100126'], b = pr.simulators.byId['maria-santos--b110226'];
if (!a || a.runs !== 1 || a.avg !== 90) fail(`Maria Santos (B100126) should have only her own run: ${JSON.stringify(a)}`);
if (!b || b.runs !== 2 || b.avg !== 45) fail(`Maria Santos (B110226) should have only hers: ${JSON.stringify(b)}`);
if (pr.simulators.byName['maria santos']) fail('results with an account behind them are no longer filed by name');
if (!pr.simulators.byName['pat lee']) fail('a visitor\'s result (no account) is still filed by name');
if ((pr.portalWork.byId['maria-santos--b100126'] || {}).avgScore !== 100 || (pr.portalWork.byId['maria-santos--b110226'] || {}).avgScore !== 20) fail(`Portal work per account: ${JSON.stringify(pr.portalWork)}`);
// 🎓 the Training Hub's own learners: every trainee account, with the lessons they opened and their best Knowledge Checks,
// even with no course store connected
{
    sql.exec(`ALTER TABLE users ADD COLUMN user_type TEXT DEFAULT 'Trainee'; ALTER TABLE users ADD COLUMN status TEXT DEFAULT 'Approved'; ALTER TABLE users ADD COLUMN created_at TEXT DEFAULT '2026-11-01 08:00:00';
        INSERT INTO users (username, first_name, last_name, batch_id, user_type) VALUES ('boss', 'Big', 'Boss', '', 'Admin');
        CREATE TABLE lesson_opens (username TEXT, slug TEXT, first_at TEXT, last_at TEXT);
        CREATE TABLE kc_attempts (id INTEGER PRIMARY KEY, username TEXT, slug TEXT, score INTEGER, correct INTEGER, total INTEGER, passed INTEGER, created_at TEXT);
        INSERT INTO lesson_opens VALUES ('maria1', 'agentic-ai-01-basics', '2026-11-02T01:00:00Z', '2026-11-02T01:30:00Z'), ('maria1', 'agentic-ai-02-building', '2026-11-03T01:00:00Z', NULL);
        INSERT INTO kc_attempts (username, slug, score, passed, created_at) VALUES ('maria1', 'agentic-ai-01-basics', 60, 0, '2026-11-02 02:00:00'), ('maria1', 'agentic-ai-01-basics', 90, 1, '2026-11-05 02:00:00');`);
    const hub = await (await prog.onRequestGet({ request: new Request('https://p/api/program-progress?program=hub'), env: { TRAINING_DB: d1, DB: d1 } })).json();
    const m = (hub.trainees || []).find((t) => t.id === 'maria1'), idle = (hub.trainees || []).find((t) => t.id === 'maria2');
    if (!hub.success || !hub.connected || hub.programs[0].id !== 'hub') fail('the Hub is the first tab and needs no course store');
    if (!m || m.daysDone !== 1 || m.daysTotal !== 2 || m.kcAvg !== 90 || m.lastActive !== '2026-11-05T02:00:00Z' || !/^Agentic AI 1/.test(m.days[1].label)) fail(`a Hub learner's lessons and best score: ${JSON.stringify(m)}`);
    if (!idle || idle.daysTotal !== 0 || idle.kcAvg !== null) fail('a learner who opened nothing is listed too');
    if ((hub.trainees || []).some((t) => t.id === 'boss')) fail('an administrator is not a learner');
}

fs.rmSync(tmp, { recursive: true, force: true });
if (failures.length) { console.log(`\n${failures.length} failure(s):`); failures.forEach((f, i) => console.log(`${i + 1}. ${f}`)); process.exit(1); }
console.log('Trainee Monitoring keeps two trainees with one name in two batches apart; a visitor\'s results are still filed by name.');
