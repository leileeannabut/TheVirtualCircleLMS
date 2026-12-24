// ⚡ The quick checks inside the lessons, and the length giveaway in the Knowledge Checks.
//   1. every quick check decks/quick-check.js plans is sound (3 or 4 different choices, a real answer, the slide it comes from already seen);
//   2. no lesson goes more than 40 slides without asking the learner anything, and none has fewer than one;
//   3. choosing the longest answer every time never passes a Knowledge Check.
// Run: node .github/scripts/quick-checks.mjs
import fs from 'node:fs';
import { createRequire } from 'node:module';
const Q = createRequire(import.meta.url)('../../decks/quick-check.js');
const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const bad = [], stories = []; let checks = 0, asked = 0;
for (const { slug } of read('decks/data/index.json')) {
    const slides = read(`decks/data/${slug}.json`).slides, plan = Q.plan(slides);
    const end = slides.findIndex((s) => s.layout === 'practice' || s.layout === 'kc');
    let last = 0;
    for (const at of [...Object.keys(plan).map(Number), end]) { if (at - last > 40) bad.push(`${slug}: ${at - last} slides without a question (after slide ${last + 1})`); last = at; }
    if (!Object.keys(plan).length) bad.push(`${slug}: no quick check at all`);
    slides.forEach((s, i) => { if (s.check && (!s.check.q || !s.check.why || (s.check.options || []).length < 3 || !s.check.options[s.check.answer])) bad.push(`${slug} slide ${i + 1}: its check is incomplete`); });
    for (const [at, qs] of Object.entries(plan)) {
        checks++;
        for (const q of qs) {
            asked++;
            if (q.options.length < 3 || q.options.length > 4 || new Set(q.options.map((o) => o.toLowerCase())).size !== q.options.length || !q.options[q.answer] || !q.q || q.from > at) bad.push(`${slug} slide ${Number(at) + 1}: ${JSON.stringify(q).slice(0, 160)}`);
        }
    }
    // 🎭 a story is whole, and its best answer isn't always the longest one
    const st = read(`decks/data/${slug}.json`).story;
    if (st) { stories.push(st); if (!st.hook || !st.scene || !st.q || !st.why || st.options.length !== 3 || !st.options[st.best] || st.options.some((o) => !o.text || !o.then) || (st.episode < st.of && !st.next)) bad.push(`${slug}: its story is incomplete`); }
    const kc = read(`decks/kc/${slug}.json`), n = kc.questions.length;
    const longest = kc.questions.filter((q) => q.options.every((o, j) => j === q.answer || o.length <= q.options[q.answer].length)).length;
    if (longest / n * 100 >= (kc.pass || 80)) bad.push(`${slug}: always choosing the longest answer gets ${longest} of ${n}. Make some wrong answers longer`);
}
const longStories = stories.filter((s) => s.options.every((o, i) => i === s.best || o.text.length <= s.options[s.best].text.length)).length;
if (stories.length && longStories / stories.length > 0.5) bad.push(`the longest answer is the best one in ${longStories} of ${stories.length} stories`);
if (bad.length) { console.error('✗ ' + bad.join('\n✗ ')); process.exit(1); }
console.log(`✓ ${checks} quick checks with ${asked} questions, and no Knowledge Check can be passed by answer length`);
