// The fingerprint of every .js and .css file the site serves, for functions/_keep.js → .wrangler/asset-versions.js (wrangler.toml [build] runs
// this at every deploy; scripts/worker-entry.js reads it).   node scripts/asset-versions.mjs [the site's folder]
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), '..'));
const SKIP = new Set(['node_modules', 'functions', 'scripts', 'apps', 'programs', 'crawl-report', 'decks/pptx', 'decks/pptx-assets', 'decks/kc']);   // (.assetsignore: not served)
const out = {};
(function walk(dir) {
    for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
        const f = dir ? dir + '/' + e.name : e.name;
        if (e.name.startsWith('.') || SKIP.has(f)) continue;
        if (e.isDirectory()) walk(f);
        else if (/\.(js|css)$/i.test(e.name)) out['/' + f] = createHash('sha256').update(fs.readFileSync(path.join(ROOT, f))).digest('hex').slice(0, 10);
    }
})('');
fs.mkdirSync(path.join(ROOT, '.wrangler'), { recursive: true });
fs.writeFileSync(path.join(ROOT, '.wrangler/asset-versions.js'), 'export default ' + JSON.stringify(out) + ';\n');
console.log(`asset versions: ${Object.keys(out).length} files`);
