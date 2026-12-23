// 🎬 The bootcamp's own training videos (VAult: apps/vault/public/videos/, lessons: decks/video/<lesson>/).
//   • every video a page or a lesson shows has its file, captions and first picture, and no file is left over
//   • captions are in order and end with the video; every file is under Cloudflare's 25 MB limit
//   • they are only sent to people who may see them (a lesson's video is locked with its lesson), and in parts when asked
//   • no page or lesson sends anyone to an old Google Drive, Docs, Dropbox, Canva or Loom file
// Run: node .github/scripts/own-videos.mjs   (from the repository root)
import fs from 'node:fs';
import { lessonSlug } from '../../functions/_paywall.js';
import { withRange } from '../../functions/_range.js';
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL ' + m); } };
const text = (f) => fs.readFileSync(f, 'utf8');
const used = new Set(), seeds = ['docs.json', 'tettra.json', 'training.json'].map((f) => [f, text('apps/vault/public/seed/' + f)]);
for (const [, s] of seeds) for (const m of s.matchAll(/\]\(\/videos\/([a-z0-9-]+)\.mp4\)/g)) used.add('apps/vault/public/videos/' + m[1]);
const lessons = fs.readdirSync('decks/data').filter((f) => f.endsWith('.json') && f !== 'index.json');
for (const f of lessons) for (const s of JSON.parse(text('decks/data/' + f)).slides) for (const b of s.blocks || []) if (b.type === 'video' && b.file) used.add(`decks/video/${f.slice(0, -5)}/${b.file}`);
used.add('videos/welcome');   // the welcome video, shown by front-desk.js
const secs = (t) => t.split(':').reduce((a, x) => a * 60 + Number(x), 0);
// how long an mp4 plays: its movie header (mvhd)
const lasts = (f) => { const b = fs.readFileSync(f), i = b.indexOf('mvhd'); return b.readUInt32BE(i + 20) / b.readUInt32BE(i + 16); };
for (const v of used) {
    const have = ['mp4', 'vtt', 'jpg'].filter((x) => fs.existsSync(`${v}.${x}`)); ok(have.length === 3, `${v}: the video, its captions and its picture are there (has ${have.join(', ') || 'nothing'})`);
    if (have.length < 3) continue;
    ok(fs.statSync(v + '.mp4').size < 24e6, `${v}: under Cloudflare's 25 MB limit`);
    const cues = [...text(v + '.vtt').matchAll(/([\d:.]+) --> ([\d:.]+)\n(.+)/g)].map((m) => [secs(m[1]), secs(m[2]), m[3]]), end = lasts(v + '.mp4');
    ok(cues.length > 10 && cues.every((c, i) => c[1] > c[0] && (!i || c[0] >= cues[i - 1][1] - 0.01) && c[2].length <= 90), `${v}: captions in order, none too long`);
    ok(end - cues[cues.length - 1][1] >= 0 && end - cues[cues.length - 1][1] < 3, `${v}: captions end with the video`);
}
const dirs = ['videos', 'apps/vault/public/videos', ...(fs.existsSync('decks/video') ? fs.readdirSync('decks/video').map((d) => 'decks/video/' + d) : [])];
for (const d of dirs) for (const f of fs.readdirSync(d)) ok(used.has(`${d}/${f.replace(/\.\w+$/, '')}`), `${d}/${f} is shown somewhere`);
// the locks
ok(lessonSlug('/decks/video/business-law-training-material/zoom-meetings.mp4') === 'business-law-training-material' && lessonSlug('/decks/video/x/y.vtt') === 'x', 'a lesson’s video is locked with its lesson');
ok(/\/videos\/welcome\.mp4/.test(text('front-desk.js')) && /MEMBER_PAGES = \[[^\n]*videos/.test(text('functions/_middleware.js')), 'the welcome video is shown by the Front Desk, to signed-in people');
const vault = text('apps/vault/src/index.js'), cfg = text('apps/vault/wrangler.jsonc');
ok(/"\/videos\/\*"/.test(cfg) && vault.indexOf("if (!reader) return fail(") > 0 && vault.indexOf("if (!reader) return fail(") < vault.indexOf('await serveVideo('), 'VAult’s videos go through the Worker, after the sign-in check');
// parts
const file = () => new Response(new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7, 8, 9])), ask = async (r) => { const x = await withRange(file(), new Request('https://x.test/', r ? { headers: { range: r } } : {}), { 'Content-Type': 'video/mp4' }); return `${x.status} ${x.headers.get('content-range') || '-'} ${[...new Uint8Array(await x.arrayBuffer())].join('')}`; };
for (const [r, want] of [['', '200 - 0123456789'], ['bytes=0-1', '206 bytes 0-1/10 01'], ['bytes=7-', '206 bytes 7-9/10 789'], ['bytes=-3', '206 bytes 7-9/10 789'], ['bytes=5-99', '206 bytes 5-9/10 56789'], ['bytes=20-', '416 bytes */10 ']]) ok(await ask(r) === want, `asked for "${r}": ${await ask(r)} (want ${want})`);
const part = (f) => text(f).slice(text(f).indexOf('async function withRange')); ok(part('functions/_range.js') === part('apps/vault/src/video.js'), 'the Portal and VAult send parts of a file the same way');
// old outside files
const OLD = /https?:\/\/(?:docs|drive)\.google\.com[^\s)"\\]*|https?:\/\/[^\s)"\\]*(?:dropbox|canva|loom)\.com[^\s)"\\]*/gi;
for (const [f, s] of [...seeds, ...lessons.map((f) => [f, text('decks/data/' + f)])]) for (const m of s.match(OLD) || []) ok(false, `${f} still links to an outside file: ${m}`);
console.log(`${used.size} videos, ${n} checks, ${bad} failed.`); process.exit(bad ? 1 : 0);
