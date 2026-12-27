// 📨 Law firm outreach (functions/_outreach.js, functions/api/outreach.js, google/outreach-mail.gs): nothing goes out before the set-up is
// whole; its own mailbox, never the LMS one; hours, daily limit, two emails a firm at most; a reply, bounce, stop link or site request ends
// it for good; an unclear answer is never sent twice. The real Apps Script runs against a pretend Gmail. No real email is sent.
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import vm from 'node:vm'; import { pathToFileURL } from 'node:url';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'outreach-')); fs.cpSync('functions', path.join(tmp, 'functions'), { recursive: true }); fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
const load = (p) => import(pathToFileURL(path.join(tmp, 'functions', p)).href);
const o = await load('_outreach.js'), jobs = await load('_growth-jobs.js'), unsub = await load('api/unsubscribe.js'), api = await load('api/outreach.js');
let bad = 0, n = 0; const ok = (m, v) => { n++; if (!v) { bad++; console.error('✗ ' + m); } };
const LMS = 'https://script.google.com/macros/s/LMS/exec', OUT = 'https://script.google.com/macros/s/OUT/exec', B = 'https://lms.example', SECRET = 'outreach-secret-0123456789';
const T = (d) => new Date(d), MON = '2026-12-28T15:00:00Z';   // Monday, 10 am in New York

// a pretend Gmail behind the real script
const box = { sent: [], mail: [], quota: 100, mode: '' };
const gs = vm.createContext({ PropertiesService: { getScriptProperties: () => ({ getProperty: () => SECRET }) }, Session: { getEffectiveUser: () => ({ getEmail: () => 'Outreach@gmail.example' }) }, Logger: { log() {} },
    ContentService: { MimeType: {}, createTextOutput: (t) => ({ setMimeType: () => t }) },
    MailApp: { getRemainingDailyQuota: () => box.quota, sendEmail: (m) => { if (/refuse/.test(m.to)) throw new Error('Invalid email: ' + m.to); box.quota--; box.sent.push(m); } },
    GmailApp: { search: (q) => { if (box.mode === 'noread') throw new Error('Authorization is required'); const a = q.match(/"([^"]+)"/)[1];
        if (/mailer-daemon/.test(q)) return box.mail.filter((m) => m.bounce === a); return box.mail.filter((m) => m.with === a).map((m) => ({ getMessages: () => m.from.map((f) => ({ getFrom: () => f })) })); } } });
vm.runInContext(fs.readFileSync('google/outreach-mail.gs', 'utf8'), gs);
const urls = [];
globalThis.fetch = async (u, q) => { urls.push(String(u)); if (u !== OUT) throw new Error('blocked');
    const isSend = /"messages"/.test(q.body); if (isSend && box.mode === 'gone') { gs.doPost({ postData: { contents: q.body } }); throw new Error('timed out'); }
    if (isSend && box.mode === 'html') return new Response('<html>Sign in</html>');
    return new Response(gs.doPost({ postData: { contents: q.body } })); };

const d1 = (sql) => ({ prepare: (q) => { let a = []; const s = { bind: (...x) => { a = x.map((v) => v === undefined ? null : v); return s; }, run: async () => { const r = sql.prepare(q).run(...a); return { meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } }; }, first: async () => sql.prepare(q).get(...a) ?? null, all: async () => ({ results: sql.prepare(q).all(...a) }) }; return s; } });
const fresh = () => { const sql = new DatabaseSync(':memory:'); sql.exec('CREATE TABLE growth_settings (key TEXT PRIMARY KEY, value TEXT, updated_at TEXT)'); Object.assign(box, { sent: [], mail: [], quota: 100, mode: '' });
    return { sql, env: { TRAINING_DB: d1(sql), DB: d1(sql), SESSION_SECRET: 'test-secret-test-secret-test-secret', GMAIL_SCRIPT_URL: LMS, GMAIL_SCRIPT_SECRET: 'x'.repeat(20), OUTREACH_SCRIPT_URL: OUT, OUTREACH_SCRIPT_SECRET: SECRET, POSTMARK_SERVER_TOKEN: 'p', EMAIL_FROM: 'a@b.example' } }; };
const ME = { sender: 'Lee Sample', address: 'PO Box 12, Cebu City 6000, Philippines', perDay: 5 };
const run = (env, at) => o.runOutreach(env, B, { now: T(at) }), row = (sql, e) => sql.prepare(`SELECT * FROM outreach_firms WHERE email = ?`).get(e);
const ready = async (list) => { const x = fresh(); await o.saveSettings(x.env.TRAINING_DB, ME); x.add = await o.addFirms(x.env.TRAINING_DB, list); x.sql.exec(`UPDATE outreach_firms SET next_at = '2026-12-01T00:00:00.000Z'`); return x; };

{   // not before the set-up is whole
    const { env } = fresh(); await o.addFirms(env.TRAINING_DB, 'Sample Law, office@one.example');
    let r = await run(env, MON); ok('no name or address: nothing goes out', r.status === 'skipped' && /postal address/.test(r.note) && !box.sent.length);
    ok('a postal address that is not one is refused', !(await o.saveSettings(env.TRAINING_DB, { sender: 'L', address: 'Cebu' })).ok);
    await o.saveSettings(env.TRAINING_DB, ME); ok('no mailbox: nothing goes out', /not connected/.test((await run({ ...env, OUTREACH_SCRIPT_URL: '' }, MON)).note));
    r = await run({ ...env, OUTREACH_SCRIPT_URL: LMS + '?' }, MON); ok('the LMS mailbox is refused', /LMS mailbox/.test(r.note) && !box.sent.length);
}
{   // the list
    const { env, sql, add } = await ready('Firm,Email,Name,Area,Role\n"Ash, Birch & Co", Office@Two.example, Sam, immigration, Intake VA\nNo Mail LLP\nTab Law\tb@three.example\nAgain, office@two.example');
    ok('a pasted list: header, quotes, tabs, doubles', add.added === 2 && add.skipped.length === 2 && row(sql, 'office@two.example').firm === 'Ash, Birch & Co');
    // hours
    for (const [t, why] of [['2026-12-26T15:00:00Z', 'Saturday'], ['2026-12-28T13:30:00Z', '8:30 am'], ['2026-12-28T21:00:00Z', '4 pm']]) { await run(env, t); ok('nothing on ' + why, !box.sent.length); }
    urls.length = 0; await run(env, MON); const m = box.sent.find((x) => x.to === 'office@two.example');
    ok('the first emails go out in hours, only through the outreach mailbox', box.sent.length === 2 && urls.every((u) => u === OUT) && m.name === 'Lee Sample');
    ok('it names the job, the address and a stop link', /hiring for this role: Intake VA/.test(m.body) && m.body.includes(ME.address) && m.htmlBody.includes(ME.address) && /unsubscribe\?o=\d+&t=/.test(m.body) && m.subject === 'Training for your new VA');
    ok('no job known: it does not claim one', !/hiring/.test(box.sent.find((x) => x.to === 'b@three.example').body));
    await run(env, '2026-12-31T15:00:00Z'); ok('no second email before 5 days', box.sent.length === 2);
    // one replies from a colleague's address, the other says nothing
    box.mail.push({ with: 'b@three.example', from: ['Outreach <outreach@gmail.example>', 'Dana <dana@three.example>'] }, { with: 'office@two.example', from: ['outreach@gmail.example'] });
    await run(env, '2027-01-04T15:00:00Z'); ok('a reply from a colleague stops the second email; silence gets it, once, with no false "Re:"', box.sent.length === 3 && box.sent[2].to === 'office@two.example' && !/^re:/i.test(box.sent[2].subject) && row(sql, 'b@three.example').status === 'replied');
    await run(env, '2027-02-01T15:00:00Z'); ok('never a third', box.sent.length === 3 && row(sql, 'office@two.example').status === 'done');
    sql.exec(`DELETE FROM outreach_firms`); ok('a firm that replied cannot be added again', (await o.addFirms(env.TRAINING_DB, 'Tab Law, b@three.example')).added === 0);
}
{   // limits, two runs at once, replies that cannot be read
    const { env } = await ready(Array.from({ length: 12 }, (_, i) => `Firm ${i}, f${i}@x${i}.example`).join('\n'));
    await Promise.all([run(env, MON), run(env, MON)]); ok('two runs at once never write to one firm twice', new Set(box.sent.map((m) => m.to)).size === box.sent.length);
    for (let i = 0; i < 8; i++) await run(env, MON); ok('the daily limit holds', box.sent.length === 5);
    box.mode = 'noread'; const r = await run(env, '2026-12-29T15:00:00Z'); ok('replies cannot be read: nothing is sent', r.status === 'error' && box.sent.length === 5);
    box.mode = ''; box.mail = box.sent.slice(0, 2).map((m) => ({ bounce: m.to })); ok('many bounces pause it', /Paused/.test((await run(env, '2026-12-29T15:00:00Z')).note) && box.sent.length === 5);
}
{   // trouble with a send
    const { env, sql } = await ready('A, a@a.example'); box.mode = 'gone'; await run(env, MON); box.mode = ''; await run(env, '2026-12-29T15:00:00Z');
    ok('sent but no answer: not sent again', box.sent.length === 1 && row(sql, 'a@a.example').status === 'unsure');
    const y = await ready('A, a@a.example\nR, refuse@r.example'); box.mode = 'html'; const r = await run(y.env, MON);
    ok('a wrong set-up is said in its own names and tried again', r.status === 'error' && !/(^|[^H])_?GMAIL_SCRIPT/.test(r.note) && row(y.sql, 'a@a.example').step === 0);
    box.mode = ''; box.quota = 0; await run(y.env, '2026-12-28T17:00:00Z'); ok('the mailbox limit reached: it waits', row(y.sql, 'a@a.example').status === 'active' && !box.sent.length);
    box.quota = 50; await run(y.env, '2026-12-28T19:00:00Z'); ok('then it goes; a refused address is dropped', box.sent.length === 1 && row(y.sql, 'refuse@r.example').status === 'bounced');
}
{   // the stop link, a request on the site, stopped by hand
    const { env, sql } = await ready('A, a@a.example\nC, c@c.example\nD, d@d.example'); sql.exec(`CREATE TABLE community_briefs (id INTEGER PRIMARY KEY, email TEXT); INSERT INTO community_briefs (email) VALUES ('C@c.example')`);
    await run(env, MON); const link = box.sent.find((m) => m.to === 'a@a.example').body.match(/https:\S+unsubscribe\S+/)[0];
    ok('a firm that already asked on the site is not written to', !box.sent.some((m) => m.to === 'c@c.example'));
    ok('a changed stop link does nothing', (await unsub.onRequestGet({ request: new Request(link.slice(0, -2) + 'zz'), env })).status === 400 && row(sql, 'a@a.example').status === 'active');
    const p = await unsub.onRequestGet({ request: new Request(link), env }); ok('the stop link works and says so', /not write to this address again/.test(await p.text()) && row(sql, 'a@a.example').status === 'unsubscribed');
    const d = row(sql, 'd@d.example'); await o.stopFirm(env.TRAINING_DB, d.id); const k = box.sent.length; await run(env, '2027-01-05T15:00:00Z'); ok('stopped firms get nothing more', box.sent.length === k);
}
{   // the job and the door
    const { env } = await ready('A, a@a.example'); const r = await jobs.runJob(env, 'outreach', { manual: true, request: new Request(B + '/api/growth') }); ok('it runs as a Growth job', ['ok', 'error'].includes(r.status) && !/Unknown job/.test(r.note));
    ok('nobody else can open it', (await api.onRequestGet({ request: new Request(B + '/api/outreach'), env })).status === 401 && (await api.onRequestPost({ request: new Request(B + '/api/outreach', { method: 'POST', body: '{}' }), env })).status === 401);
}
ok('nothing goes out on a US holiday or the weekday it is observed on', [[2027, 1, 1], [2026, 12, 25], [2026, 11, 26], [2026, 11, 27], [2027, 1, 18], [2027, 5, 31], [2027, 7, 5], [2027, 9, 6]].every((d) => o.usHoliday(...d)) && !o.openNow(new Date('2027-01-01T16:00:00Z')));
ok('and ordinary weekdays stay open', ![[2027, 1, 4], [2026, 11, 19], [2027, 5, 24], [2026, 12, 28]].some((d) => o.usHoliday(...d)) && o.openNow(new Date('2027-01-04T16:00:00Z')));
fs.rmSync(tmp, { recursive: true, force: true });
if (bad) { console.error(`${bad} of ${n} outreach checks failed`); process.exit(1); } console.log(`outreach passed (${n} checks)`);
