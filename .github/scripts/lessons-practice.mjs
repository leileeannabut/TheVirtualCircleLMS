// 🧪✅ Every lesson's Practical and Knowledge Check, checked without a browser:
//   • a lesson with a Practical has a Knowledge Check, and the Practical is the slide right before it
//   • a Practical names a tool in decks/practice-tools.js (Packet Assembly only in Case Management or Medsum & Demand), and a
//     Skills Lab Practical names a pack that exists and points back at this lesson
//   • every Knowledge Check file belongs to a lesson that has a Knowledge Check slide; questions have unique ids, 2+ options,
//     an answer in range and an explanation; at least 8 questions
//   • every Skills Lab pack is well formed for its task types (a bucket, step, field, segment, pair or option the engine can grade)
//   • the answers stay server-side: decks/kc is kept off the web (_redirects, .assetsignore) and functions/_kc-bank.js matches
//     decks/kc/*.json; decks/data/index.json carries each lesson's practice and question count
// Run: node .github/scripts/lessons-practice.mjs   (from the repository root)
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

let failed = 0, passed = 0;
const fail = (what) => { console.log('FAIL ' + what); failed++; };
const ok = (cond, what) => { if (cond) passed++; else fail(what); };
const read = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));

// the tool list, as the browser sees it
const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync('decks/practice-tools.js', 'utf8'), sandbox);
const PT = sandbox.window.VC_PRACTICE_TOOLS;
ok(PT && PT.TOOLS && PT.TOOLS.lab, 'decks/practice-tools.js defines the tool list, with the Skills Lab');

const index = read('decks/data/index.json');
const kcFiles = fs.readdirSync('decks/kc').filter((f) => f.endsWith('.json')).map((f) => f.replace(/\.json$/, ''));
const packs = fs.readdirSync('simulators/lab-packs').filter((f) => f.endsWith('.json') && f !== 'index.json').map((f) => f.replace(/\.json$/, ''));
let withPractice = 0, withKc = 0;

for (const entry of index) {
    const deck = read(path.join('decks/data', entry.slug + '.json'));
    const at = (l) => deck.slides.map((s, i) => (s.layout === l ? i : -1)).filter((i) => i >= 0);
    const pr = at('practice'), kq = at('kc');
    if (pr.length) withPractice++;
    if (kq.length) withKc++;
    ok(kq.length <= 1, `${entry.slug}: at most one Knowledge Check slide`);
    if (pr.length) ok(kq.length === 1 && pr[pr.length - 1] === kq[0] - 1, `${entry.slug}: the Practical is the slide right before the Knowledge Check`);
    if (kq.length) ok(kcFiles.includes(entry.slug), `${entry.slug}: has a Knowledge Check slide but no decks/kc/${entry.slug}.json`);
    for (const i of pr) {
        const p = deck.slides[i].practice || {};
        ok(!!PT.TOOLS[p.tool], `${entry.slug}: the Practical names a known tool (${p.tool})`);
        ok(Array.isArray(deck.slides[i].blocks) && deck.slides[i].blocks.length && deck.slides[i].notes, `${entry.slug}: the Practical says what to do (blocks and notes)`);
        if (p.tool === 'packet') ok(['CM TRAINING', 'MEDSUM AND DEMAND'].includes(entry.track), `${entry.slug}: Packet Assembly is only for Case Management and Medsum & Demand lessons`);
        if (p.tool === 'lab') {
            ok(packs.includes(p.pack), `${entry.slug}: its Skills Lab pack exists (${p.pack})`);
            if (packs.includes(p.pack)) ok(read(`simulators/lab-packs/${p.pack}.json`).lesson === entry.slug, `${entry.slug}: pack ${p.pack} points back at this lesson`);
        }
        const href = PT.hrefOf(p, entry.track);
        // a link to one graded task or one email opens something that is really there
        const task = /^\/simulators\/([a-z]+)-circle\.html\?task=(\d+)/.exec(p.href || ''), mail = /email-replies\.html\?email=(\w+)/.exec(p.href || '');
        if (task) ok(+task[2] >= 1 && +task[2] <= 8 && fs.existsSync(`simulators/${task[1]}-circle.html`) && task[1] === p.tool, `${entry.slug}: ${p.href} opens a task of ${p.tool}`);
        if (mail) ok(read('simulators/reply-packs/emails.json').emails.some((m) => m.id === mail[1]), `${entry.slug}: the practice email ${mail[1]} exists`);
        ok(href.startsWith('/') && !href.startsWith('//'), `${entry.slug}: the Practical opens a same-site address (${href})`);
    }
    // ▶ YouTube "Watch" slides: a real 11-character id, a title and the official channel it's from
    // 🎬 or the lesson's own video, with its captions and first picture beside it
    for (const s of deck.slides) for (const b of (s.blocks || []).filter((x) => x.type === 'video'))
        if (b.file) ok(/^[a-z0-9-]+$/.test(b.file) && b.title && s.notes && ['mp4', 'vtt', 'jpg'].every((x) => fs.existsSync(`decks/video/${entry.slug}/${b.file}.${x}`)), `${entry.slug}: the video on "${s.title}" has a title, notes, its file, captions and picture`);
        else ok(/^[A-Za-z0-9_-]{11}$/.test(b.youtube || '') && b.title && b.channel && s.notes, `${entry.slug}: the video on "${s.title}" has an id, a title, its channel and notes`);
    ok((entry.practice || []).length === pr.length && (kq.length ? entry.kc > 0 : !entry.kc), `${entry.slug}: index.json is up to date (run python3 decks/build-index.py)`);
}

// Knowledge Check files
for (const slug of kcFiles) {
    const k = read(`decks/kc/${slug}.json`);
    const entry = index.find((e) => e.slug === slug);
    ok(!!entry, `decks/kc/${slug}.json belongs to a lesson`);
    if (entry) ok(read(`decks/data/${slug}.json`).slides.some((s) => s.layout === 'kc'), `${slug}: its Knowledge Check file has a Knowledge Check slide to open it`);
    const qs = k.questions || [];
    ok(qs.length >= 8, `${slug}: at least 8 questions (${qs.length})`);
    ok(new Set(qs.map((q) => q.id)).size === qs.length, `${slug}: question ids are unique`);
    for (const q of qs) {
        ok(/^[a-z0-9_-]{1,40}$/i.test(q.id) && q.q && Array.isArray(q.options) && q.options.length >= 2 && q.options.every((o) => typeof o === 'string' && o.trim()), `${slug} ${q.id}: question and options`);
        ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length, `${slug} ${q.id}: answer is one of the options`);
        ok(typeof q.why === 'string' && q.why.length > 20, `${slug} ${q.id}: has an explanation`);
        ok(new Set(q.options).size === q.options.length, `${slug} ${q.id}: no duplicate options`);
    }
}

// Skills Lab packs
const TYPES = {
    sort: (t) => Array.isArray(t.buckets) && t.buckets.length >= 2 && t.items.length >= 3 && t.items.every((i) => i.text && Number.isInteger(i.bucket) && i.bucket >= 0 && i.bucket < t.buckets.length),
    order: (t) => Array.isArray(t.steps) && t.steps.length >= 3 && t.steps.every((s) => typeof s === 'string' && s),
    fields: (t) => Array.isArray(t.fields) && t.fields.length && t.fields.every((f) => f.label && Array.isArray(f.accept) && f.accept.length && (!f.kind || ['text', 'exact', 'number', 'money', 'date'].includes(f.kind))),
    spot: (t) => Array.isArray(t.segments) && t.segments.length >= 3 && t.segments.some((s) => s.bad) && t.segments.some((s) => !s.bad),
    match: (t) => Array.isArray(t.pairs) && t.pairs.length >= 3 && t.pairs.every((p) => p.left && p.right) && new Set(t.pairs.map((p) => p.right)).size === t.pairs.length,
    choose: (t) => Array.isArray(t.options) && t.options.length >= 2 && t.options.filter((o) => o.best).length === 1 && t.options.every((o) => o.text && o.feedback),
    write: (t) => Array.isArray(t.rubric) && t.rubric.length && t.rubric.every((c) => c.criterion && Number(c.points) > 0) && t.model && t.prompt
};
const listed = read('simulators/lab-packs/index.json').map((p) => p.pack);
ok(listed.length === packs.length && packs.every((p) => listed.includes(p)), 'simulators/lab-packs/index.json lists every pack (run python3 decks/build-index.py)');
for (const id of packs) {
    const pk = read(`simulators/lab-packs/${id}.json`);
    ok(/^[a-z0-9-]+$/.test(id) && pk.title && pk.lesson && Array.isArray(pk.tasks) && pk.tasks.length >= 3, `${id}: a title, its lesson and at least 3 tasks`);
    ok(index.some((e) => e.slug === pk.lesson), `${id}: its lesson exists (${pk.lesson})`);
    // marking without the coach: every criterion has words to look for, and the sample answer earns full marks
    for (const [n, t] of pk.tasks.entries()) if (t.type === 'write') for (const c of t.rubric) { const ks = c.keywords || [], hit = ks.filter((x) => t.model.toLowerCase().includes(String(x).toLowerCase())).length;
        ok(ks.length && Math.round(c.points * Math.min(1, hit / Math.max(1, Math.ceil(ks.length / 2)))) === c.points, `${id} task ${n + 1}: "${c.criterion}" has key words, and the sample answer earns it`); }
    for (const [n, t] of pk.tasks.entries()) ok(TYPES[t.type] && TYPES[t.type](t) && t.title && t.prompt, `${id} task ${n + 1} (${t.type}): well formed`);
}

// a practice button opens something the lesson is about: the executive's week for the calendar, never the Backup Drive (it needs Google keys and
// is graded on injury cases); and a retired Suite is hidden on the Hub and never advertised, from the same list
for (const s of index.map((d) => d.slug)) for (const x of read(`decks/data/${s}.json`).slides) if (x.practice) {
    ok(x.practice.tool !== 'drive', `${s}: no lesson sends a trainee to the Folder Blueprint`);
    if (x.practice.tool === 'gcal') ok(/track=/.test(x.practice.href || ''), `${s}: the Calendar Sim opens on a named week`);
}
const listIn = (f, name) => (fs.readFileSync(f, 'utf8').match(new RegExp(name + ' = \\[([^\\]]*)\\]')) || ['', ''])[1].replace(/\s/g, '');
ok(listIn('functions/api/funnel.js', 'RETIRED') && listIn('functions/api/funnel.js', 'RETIRED') === listIn('programs.html', 'ARCHIVED_TOPICS'), 'the retired Suites are the same on the Hub and in the adverts');

// the answers stay server-side
ok(/^\/decks\/kc\/\* \/ 302$/m.test(fs.readFileSync('_redirects', 'utf8')), '_redirects keeps /decks/kc/* off the web');
ok(/^decks\/kc$/m.test(fs.readFileSync('.assetsignore', 'utf8')), '.assetsignore keeps decks/kc out of the deployed files');
const bankSrc = fs.readFileSync('functions/_kc-bank.js', 'utf8');
const bank = JSON.parse(bankSrc.slice(bankSrc.indexOf('{'), bankSrc.lastIndexOf('}') + 1));
ok(Object.keys(bank).sort().join() === kcFiles.slice().sort().join() && kcFiles.every((s) => JSON.stringify(bank[s].questions) === JSON.stringify(read(`decks/kc/${s}.json`).questions)),
    'functions/_kc-bank.js matches decks/kc (run python3 decks/build-index.py)');
const deckJs = fs.readFileSync('decks/deck.js', 'utf8');
ok(!/decks\/kc/.test(deckJs.replace(/\/\*[\s\S]*?\*\//g, '')) && /\/api\/kc/.test(deckJs), 'the player asks /api/kc and never reads decks/kc');

console.log(`\n${withPractice} lessons with a Practical, ${withKc} with a Knowledge Check, ${packs.length} Skills Lab packs, ${index.length} lessons in all.`);
console.log(failed ? `${failed} failed (${passed} passed)` : `Lessons practice check passed (${passed} checks).`);
process.exit(failed ? 1 : 0);
