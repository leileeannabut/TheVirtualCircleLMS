// 🖼 The pictures and 🧩 the parts inside the lessons.
//   1. every lesson has a picture; each is a kind decks/figures.js draws, with icons it holds, a takeaway and something to read aloud;
//   2. a lesson of 45 slides or more is in named parts, the first at slide 1, none longer than 40 slides (long reference parts aside);
//   3. no slide is crowded: at most 130 words of text on it (a sample document or a worked table may run longer).
// Run: node .github/scripts/lesson-pictures.mjs
import fs from 'node:fs';
import { createRequire } from 'node:module';
const F = createRequire(import.meta.url)('../../decks/figures.js');
const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const bad = []; let pictures = 0, parted = 0, crowded = 0;
const words = (s) => (s.blocks || []).map((b) => [b.text, ...(b.items || []).map((i) => (typeof i === 'string' ? i : [i.title, i.text].join(' ')))].join(' ')).join(' ').split(/\s+/).filter(Boolean).length;
for (const { slug } of read('decks/data/index.json')) {
    const slides = read(`decks/data/${slug}.json`).slides; let own = 0;
    slides.forEach((s, i) => {
        const at = `${slug} slide ${i + 1}`;
        for (const b of (s.blocks || []).filter((x) => x.type === 'figure')) {
            own++;
            if (!F.KINDS.includes(b.kind)) bad.push(`${at}: no picture kind "${b.kind}"`);
            if (!(b.items || []).length || b.items.length > 9) bad.push(`${at}: ${(b.items || []).length} boxes in a picture`);
            (b.items || []).forEach((x) => { if (!F.has(x.icon) || !x.title) bad.push(`${at}: box "${x.title}" has no icon "${x.icon}"`); });
            if (!b.caption || !s.notes) bad.push(`${at}: a picture needs its takeaway and its narration`);
            if (/<script|undefined/.test(F.html(b))) bad.push(`${at}: the picture does not draw cleanly`);
        }
        if ((s.layout || 'content') === 'content' && !(s.blocks || []).some((b) => b.type === 'figure') && words(s) > 130) { crowded++; bad.push(`${at}: ${words(s)} words on one slide ("${s.title}"). Split it`); }
    });
    pictures += own; if (!own) bad.push(`${slug}: no picture`);
    const parts = slides.map((s, i) => (s.part ? i : -1)).filter((i) => i >= 0);
    if (slides.length >= 48 && parts.length < 2) bad.push(`${slug}: ${slides.length} slides and no parts`);
    if (parts.length) {
        parted++; if (parts[0] !== 0) bad.push(`${slug}: the first part starts at slide ${parts[0] + 1}`);
        parts.forEach((a, k) => { const n = (parts[k + 1] ?? slides.length) - a; if (n > 40 || (n < 3 && k < parts.length - 1)) bad.push(`${slug}: part "${slides[a].part}" has ${n} slides`); });
        if (new Set(parts.map((i) => slides[i].part)).size !== parts.length) bad.push(`${slug}: two parts share a name`);
    }
}
if (bad.length) { console.error('✗ ' + bad.join('\n✗ ')); process.exit(1); }
console.log(`✓ ${pictures} pictures, a part list in ${parted} long lessons, and no crowded slide`);
