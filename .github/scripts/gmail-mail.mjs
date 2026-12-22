// 📮 Email through the LMS Gmail (functions/_email.js with GMAIL_SCRIPT_URL / GMAIL_SCRIPT_SECRET, and google/send-mail.gs).
// The real Apps Script runs here against a pretend Gmail (MailApp with a daily allowance), and the site's mail helper talks to it
// as it would on the live site. Checks: which service is used; the script's password; one email, a receipt, a batch; the day's
// limit (a reserve kept for payment emails, the rest "unsent" and given back); a bad address refused; any other trouble is a
// failure, never a refusal; the payment email to the owner goes through it; the script answers a browser.
// Run: node --no-warnings .github/scripts/gmail-mail.mjs   (from the repository root)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { pathToFileURL } from 'node:url';

let failed = 0;
const check = (ok, what) => { console.log((ok ? 'PASS ' : 'FAIL ') + what); if (!ok) failed++; };

// ---- the Apps Script, in a pretend Google
const gs = fs.readFileSync('google/send-mail.gs', 'utf8');
const G = { quota: 100, sent: [], props: { SECRET: 'a-long-secret-1234567890' }, throwFor: {} };
const sandbox = {
    MailApp: {
        getRemainingDailyQuota: () => G.quota,
        sendEmail: (o) => { if (G.throwFor[o.to]) throw new Error(G.throwFor[o.to]); if (G.quota <= 0) throw new Error('Service invoked too many times for one day: email.'); G.quota--; G.sent.push(o); }
    },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => G.props[k] ?? null }) },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (t) => ({ setMimeType: () => ({ text: t }) }) },
    HtmlService: { createHtmlOutput: (t) => ({ text: t, setTitle() { return this; } }) },
    ScriptApp: { AuthMode: { FULL: 'FULL' }, getAuthorizationInfo: () => ({ getAuthorizationStatus: () => G.needsAllow ? 'REQUIRED' : 'NOT_REQUIRED', getAuthorizationUrl: () => G.needsAllow ? 'https://google.example/allow' : null }), requireAllScopes: () => { G.asked = true; } },
    Session: { getEffectiveUser: () => ({ getEmail: () => 'lms@gmail.example' }) },
    Logger: { log: () => {} }
};
vm.createContext(sandbox);
vm.runInContext(gs, sandbox);
const SCRIPT = 'https://script.google.example/macros/s/abc/exec';
let calls = 0, down = false, google = null;
globalThis.fetch = async (url, init) => {
    if (google) { const r = new Response(google.html, { status: google.status || 200 }); Object.defineProperty(r, "url", { value: google.at || String(url) }); google.asked = String(url); return r; }
    if (String(url) !== SCRIPT) throw new Error('unexpected request to ' + url);
    calls++;
    if (down) throw new Error('network down');
    if (!init || init.method !== 'POST') return new Response(sandbox.doGet().text, { status: 200 });
    return new Response(sandbox.doPost({ postData: { contents: init.body } }).text, { status: 200 });
};

// ---- the site's helper (copied, so its imports resolve as they do on the site)
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gmail-mail-'));
fs.cpSync('functions', path.join(tmp, 'functions'), { recursive: true });
fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
const em = await import(pathToFileURL(path.join(tmp, 'functions', '_email.js')).href);
const pn = await import(pathToFileURL(path.join(tmp, 'functions', '_payment-notify.js')).href);

const env = { GMAIL_SCRIPT_URL: SCRIPT, GMAIL_SCRIPT_SECRET: G.props.SECRET };
const msg = (to, i = 0) => ({ to, subject: 'Hello ' + i, text: 'Body ' + i, html: '<p>Body ' + i + '</p>' });

/* 1. which service */
check(em.mailProvider({}) === null && !em.marketingConfigured({}), 'nothing set: no email, and the senders say how to set it up');
check(/GMAIL_SCRIPT_URL/.test(em.NOT_SET_UP) && /Email is not set up yet/.test(em.NOT_SET_UP), 'the "not set up" note names the Gmail script settings');
check(em.mailProvider(env) === 'gmail' && em.marketingConfigured(env), 'the Gmail script alone is enough');
check(em.mailProvider({ ...env, POSTMARK_SERVER_TOKEN: 'x', EMAIL_FROM: 'a@b.example' }) === 'postmark', 'with Postmark set as well, Postmark is used');
check(em.mailProvider({ GMAIL_SCRIPT_URL: SCRIPT }) === null, 'a script address without its password is not set up');

/* 2. one email */
let r = await em.sendMarketingEmail(env, { ...msg('ana@example.com'), unsubscribeUrl: 'https://x/u', tag: 't' });
const last = G.sent[G.sent.length - 1];
check(r.ok && G.sent.length === 1 && last.to === 'ana@example.com' && last.subject === 'Hello 0' && last.body === 'Body 0' && last.htmlBody === '<p>Body 0</p>' && last.name === 'The Virtual Circle',
    'one email goes out from the Gmail account, with its text, its HTML and the sender name');
r = await em.sendMarketingEmail({ ...env, EMAIL_FROM_NAME: 'TVC Bootcamp', EMAIL_REPLY_TO: 'help@example.com' }, msg('ben@example.com'));
check(r.ok && G.sent.at(-1).name === 'TVC Bootcamp' && G.sent.at(-1).replyTo === 'help@example.com', 'the shown name and the reply-to address can be set');
r = await em.sendMarketingEmail({ ...env, GMAIL_SCRIPT_SECRET: 'wrong-wrong-wrong-wrong' }, msg('cy@example.com'));
check(!r.ok && !r.refused && !r.quota && /Wrong password/.test(r.error) && G.sent.length === 2, 'a wrong password sends nothing and says why (a failure, not a refused address)');
G.props.SECRET = 'short';
r = await em.sendMarketingEmail({ ...env, GMAIL_SCRIPT_SECRET: 'short' }, msg('cy@example.com'));
check(!r.ok && /at least 16/.test(r.error), 'a script with no proper SECRET refuses to send');
G.props.SECRET = env.GMAIL_SCRIPT_SECRET;
r = await em.sendMarketingEmail(env, msg('not an address'));
check(!r.ok && r.refused === true, 'a bad address is refused (that address only)');
G.throwFor['dd@example.com'] = 'Something broke at Google';
r = await em.sendMarketingEmail(env, msg('dd@example.com'));
check(!r.ok && !r.refused && !r.quota && /Something broke/.test(r.error), 'any other trouble is a failure to try again later, never a refused address');
delete G.throwFor['dd@example.com'];
down = true;
r = await em.sendMarketingEmail(env, msg('ee@example.com'));
check(!r.ok && !r.refused && /could not be reached/.test(r.error), 'the script cannot be reached: a failure, nothing marked refused');
down = false;

/* 3. the day's limit and the reserve for payment emails */
G.quota = em.GMAIL_RESERVE + 1;
r = await em.sendMarketingEmail(env, msg('ff@example.com'));
check(r.ok, 'marketing email goes while more than the reserve is left');
r = await em.sendMarketingEmail(env, msg('gg@example.com'));
check(!r.ok && r.quota === true && !r.refused && r.error === em.GMAIL_LIMIT_NOTE && G.quota === em.GMAIL_RESERVE, 'then it stops short of the reserve: { quota }, nothing sent');
r = await em.sendTransactionalEmail(env, { to: 'owner@example.com', subject: 'Payment', text: 'Check it' });
check(r.ok && G.quota === em.GMAIL_RESERVE - 1, 'a payment email still goes, from the reserve');
G.quota = 0;
r = await em.sendTransactionalEmail(env, { to: 'owner@example.com', subject: 'Payment', text: 'Check it' });
check(!r.ok && r.quota === true, 'with nothing left even a payment email waits, marked as the limit');

/* 4. a batch */
G.quota = 100; G.sent.length = 0;
const many = Array.from({ length: 25 }, (x, i) => msg(`p${i}@example.com`, i));
many[3] = msg('bad address', 3);
r = await em.sendMarketingBatch(env, many, 'circle');
check(r.ok && r.unsent === 25 - em.GMAIL_BATCH && r.sent === em.GMAIL_BATCH - 1 && r.refused.join() === '3' && G.sent.length === em.GMAIL_BATCH - 1,
    `a batch sends the first ${em.GMAIL_BATCH} (a bad address refused), and says how many at the end are left for the next call`);
G.quota = em.GMAIL_RESERVE + 4;
r = await em.sendMarketingBatch(env, many.slice(10), 'circle');
check(r.ok && r.sent === 4 && r.unsent === 15 - 4 && r.refused.length === 0, 'the day runs out part way: those sent are counted, the rest are unsent (given back)');
r = await em.sendMarketingBatch(env, many.slice(14), 'circle');
check(!r.ok && r.quota === true && r.sent === 0, 'none can go: { quota }, nothing sent');
G.quota = 100;
G.throwFor['p20@example.com'] = 'Something broke at Google';
r = await em.sendMarketingBatch(env, many.slice(20), 'circle');
check(!r.ok && !r.quota && /Something broke/.test(r.error), 'trouble on the first one: the batch fails (tried again later), nothing refused');
r = await em.sendMarketingBatch(env, [msg('q1@example.com'), msg('p20@example.com'), msg('q2@example.com')], 'circle');
check(r.ok && r.sent === 1 && r.unsent === 2 && r.refused.length === 0, 'trouble part way: the ones before it are sent, it and the rest are given back');
delete G.throwFor['p20@example.com'];

/* 5. the owner's "payment to check" email goes through it */
G.sent.length = 0; G.quota = 100;
const signing = { ...env, SESSION_SECRET: 'test-secret-test-secret-test-secret', PAYMENTS_NOTIFY_EMAIL: 'owner@example.com' };
r = await pn.notifyOwnerOfPayment(signing, 'https://portal.example', { id: 7, username: 'ana', amount: 1500, currency: 'PHP', method: 'GCash', reference: 'R1', topic_key: 'CM TRAINING' }, { username: 'ana', fullName: 'Ana Cruz' });
check(r && r.ok && G.sent.length === 1 && G.sent[0].to === 'owner@example.com', 'the payment email to the owner is sent through the Gmail script');

/* 6. the script itself */
let page = sandbox.doGet().text;
check(/Ready/.test(page) && !/Allow</.test(page) && !/SECRET|quota/i.test(page), 'opening the script in a browser says it is ready, and shows nothing private');
G.needsAllow = true; page = sandbox.doGet().text;
check(/href="https:\/\/google\.example\/allow">Allow</.test(page) && !/Ready:/.test(page), 'a script not yet allowed to send shows the Allow button instead');
G.needsAllow = false;
check(JSON.parse(sandbox.doPost({ postData: { contents: 'not json' } }).text).error, 'a request that is not JSON is turned away');
const big = JSON.parse(sandbox.doPost({ postData: { contents: JSON.stringify({ secret: env.GMAIL_SCRIPT_SECRET, messages: Array.from({ length: 50 }, (x, i) => msg(`z${i}@example.com`)) }) } }).text);
check(big.results.length === 20, 'one request sends at most 20');
check(!/—/.test(gs) && /checkSetUp/.test(gs) && /Anyone/.test(gs), 'the script carries its own set-up steps');

// Google answers a wrong set-up with a web page and a 200: the status names the step to fix, never the address or the password
const real = 'https://script.google.com/macros/s/AKfyTEST/exec';
const err = (m) => `<html><head><title>Error</title><style>b{}</style></head><body><div>${m}</div></body></html>`;
for (const [what, url, p, re] of [
    ['old or empty script', real, { html: err('Script function not found: doPost') }, /no doPost.*New version/],
    ['only signed-in people', real, { html: '<html><head><title>Sign in - Google Accounts</title></head><body>Sign in Use your Google Account</body></html>', at: 'https://accounts.google.com/v3/signin' }, /asks for a sign-in.*Anyone/],
    ['no right to send', real, { html: err('Authorization is required to perform that action.') }, /Run checkSetUp/],
    ['a wrong id', real, { html: err('Sorry, unable to open the file at this time.') }, /finds no script/],
    ['the /dev address', real.replace('/exec', '/dev'), { html: 'Sign in', at: 'https://accounts.google.com/' }, /ends in \/dev/],
    ['the editor address', 'https://script.google.com/home/projects/1abc/edit', { html: 'Sign in' }, /script editor/],
    ['something else', real, { html: err('TypeError: Cannot read properties of undefined (line 9)') }, /TypeError: Cannot read/],
    ['another script', real, { html: '{"ok":true,"about":"hello"}' }, /another script or an old version/]
]) { google = p; const r = await em.sendMarketingEmail({ ...env, GMAIL_SCRIPT_URL: url }, msg('a@b.example')); check(!r.ok && !r.quota && !r.refused && re.test(r.error) && !/AKfy|1abc|a-long-secret/.test(r.error), `${what}: ${r.error}`); }
google = { html: '{"results":[{"ok":true}]}' };
check((await em.sendMarketingEmail({ ...env, GMAIL_SCRIPT_URL: ' "https://script.google.com/macros/u/1/s/AKfyTEST/exec"\n' }, msg('a@b.example'))).ok && google.asked === real, 'a pasted address with quotes, spaces or /u/1/ is put right');
google = null;

console.log(failed ? `\n${failed} check(s) FAILED` : '\nAll Gmail email checks passed.');
process.exit(failed ? 1 : 0);
