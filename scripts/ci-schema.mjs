// Runs in Cloudflare's build only (WORKERS_CI=1): creates the core tables (schema.sql) and the topic list
// (topics_seed.sql) in both D1 databases. Every statement is safe to repeat. On the very first build the
// databases don't exist yet (wrangler creates them during that deploy), so this skips; the next build fills them.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

if (!process.env.WORKERS_CI) process.exit(0);
// Only the production branch may touch the live databases: a branch build (a Preview) skips this.
const branch = process.env.WORKERS_CI_BRANCH || '';
if (branch && branch !== 'main') { console.log(`[ci-schema] skipped on branch ${branch} (only main applies the schema)`); process.exit(0); }
const names = [...readFileSync('wrangler.toml', 'utf8').matchAll(/^database_name\s*=\s*"([^"]+)"/gm)].map((m) => m[1]);
const dir = mkdtempSync(join(tmpdir(), 'schema-'));
const seed = join(dir, 'seed.sql');
writeFileSync(seed, readFileSync('topics_seed.sql', 'utf8').replace(/INSERT INTO/g, 'INSERT OR IGNORE INTO'));
for (const db of names) {
  for (const file of ['schema.sql', seed]) {
    try {
      execFileSync('npx', ['wrangler', 'd1', 'execute', db, '--remote', '--yes', '--file', file], { stdio: 'inherit' });
    } catch {
      console.log(`[ci-schema] skipped ${file} on ${db} (the database is created on the first deploy; the next build applies it)`);
    }
  }
}
