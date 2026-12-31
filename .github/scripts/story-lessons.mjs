// 🔎 The story lessons (decks/story.js): every clue is found once and in order, each choice says something back, the message a learner
// writes can turn every light green (and an empty or careless one can't), and the story starts and ends as promised.
// Run: node .github/scripts/story-lessons.mjs
import fs from 'node:fs';
import { createRequire } from 'node:module';
const ST = createRequire(import.meta.url)('../../decks/story.js');
const bad = []; let n = 0, lessons = 0; const ok = (c, m) => { n++; if (!c) bad.push(m); };
for (const f of fs.readdirSync('decks/data').filter((x) => x.endsWith('.json') && x !== 'index.json')) {
    const d = JSON.parse(fs.readFileSync('decks/data/' + f, 'utf8')), at = (i) => `${f} slide ${i + 1}`, told = d.slides.some((s) => ST.LAYOUTS.includes(s.layout));
    if (!d.story) { ok(!told, `${f}: story slides without a "story"`); continue; }
    lessons++;
    const clues = d.story.clues || [], found = d.slides.map((s, i) => (s.clue ? [s.clue, i] : null)).filter(Boolean);
    ok(d.story.question && clues.length >= 3, `${f}: a question and at least three clues`);
    ok(found.map((x) => x[0]).join() === clues.map((_, k) => k + 1).join(), `${f}: each clue is found once, in order (${found.map((x) => x[0]).join()})`);
    ok(d.slides.some((s) => s.layout === 'choose' && s.guess), `${f}: the learner is asked for a guess`);
    ok(d.slides.filter((s) => s.layout === 'choose' && !s.guess).length >= 4, `${f}: at least four choices`);
    ok(d.slides[d.slides.length - 1].layout === 'scene', `${f}: ends on a scene that leads to the next lesson`);
    d.slides.forEach((s, i) => {
        if (ST.LAYOUTS.includes(s.layout)) ok(s.title && s.notes, `${at(i)}: a title and narration`);
        if (s.layout === 'scene') ok(s.art && ST.PEOPLE[s.art.who] && (s.blocks || []).length && (s.say || []).every((m) => ST.PEOPLE[m.who] && m.text), `${at(i)}: known people, and something told`);
        if (s.layout === 'choose') {
            const o = s.options || []; ok(o.length >= 2 && o.length <= 4 && o.every((x) => x.text && x.say), `${at(i)}: two to four choices, each with a reply`);
            ok(o.filter((x) => x.ok).length === (s.guess ? 0 : 1), `${at(i)}: ${s.guess ? 'a guess gives no answer away' : 'one right choice'}`);
        }
        if (s.layout === 'write') {
            ok((s.checks || []).length >= 2 && ST.test(s, s.model).every(Boolean), `${at(i)}: the model message turns every light green`);
            ok(!ST.test(s, '').some(Boolean) && !ST.test(s, 'Hi, sorry, I will explain later.').some(Boolean), `${at(i)}: a message that says nothing turns none green`);
        }
        ok(!/undefined|NaN/.test(ST.LAYOUTS.includes(s.layout) ? (s.layout === 'scene' ? ST.sceneBody(s, () => '') : s.layout === 'choose' ? ST.chooseBody(s, 0) : ST.writeBody(s, {})) : ''), `${at(i)}: draws cleanly`);
    });
}
if (bad.length) { console.error('✗ ' + bad.join('\n✗ ')); process.exit(1); }
console.log(`✓ ${lessons} story lesson${lessons === 1 ? '' : 's'}, ${n} checks`);
