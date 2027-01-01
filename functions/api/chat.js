// 💬 /api/chat: the Help Chat. A signed-in learner talks with the TVC Help bot (FAQ, their own record, a lesson tutor); anything
// about paying, or anything it can't answer, is handed to a person, who is emailed and can take the conversation over at any time
// from the Chat Inbox (/chat-inbox.html). While a person has it, the bot stays quiet; "Hand back" lets the bot answer again.
//
// Learner (a signed-in Trainee):
//   GET  ?since=<id>                     → { thread: { id, status, agent }, messages (after id), unread }  (their open thread)
//   POST { action: 'SEND', text, lesson?, page? }  → { messages (new), thread }  (the bot answers in the same call unless a
//                                          person has the chat; lesson: the deck they're on, for the tutor, only if unlocked)
//   POST { action: 'HUMAN', text? }      → asks for a person (handoff)
//   POST { action: 'BOT' }               → back to the assistant, while no person has joined yet
//   POST { action: 'NEW' }               → closes their thread and starts a fresh one
// Admins (the Chat Inbox):
//   GET  ?view=waiting                   → { waiting, unread }  (the counts on the admin dashboard; two small queries)
//   GET  ?view=inbox                     → { threads: [{ id, username, name, status, needs_human, agent, last, unread, updated_at }] }
//   GET  ?view=inbox&thread=<id>&since=<id> → { thread, messages, record (the learner's record, as the bot sees it) }
//   POST { action: 'TAKE_OVER' | 'HAND_BACK' | 'CLOSE', thread }    POST { action: 'REPLY', thread, text } (takes it over too)
//
// Visitors who are not signed in have the live chat (functions/api/visitor-chat.js): the same tables and inbox, username 'visitor:<id>',
// always with a person (the bot never answers them, so HAND_BACK is refused).
//
// Statuses: bot (the bot answers) · human (a person has it, or it is waiting for one: needs_human) · closed.
// Emails: CHAT_NOTIFY_EMAIL (default: PAYMENTS_NOTIFY_EMAIL / the LMS address) when a chat is handed to a person, and again for a
// new learner message in a waiting chat at most every CHAT_EMAIL_MINUTES. Limits: MSG_LIMIT messages per learner per 10 minutes,
// BOT_DAILY bot answers per learner per day, MAX_TEXT characters a message. Tables (TRAINING_DB, made on first use): chat_threads,
// chat_messages.
import { salesOf, withSales } from '../_sales.js';
import { json, requireSession, logActivity, buildFullName } from '../_utils.js';
import { runAi } from '../_ai-gateway.js';
import { sendTransactionalEmail, mailProvider } from '../_email.js';
import { notifyAddress } from '../_payment-notify.js';
import { lessonUnlocked, FREE_TRACKS } from '../_paywall.js';
import { RETIRED } from './funnel.js';
import { PORTAL_GUIDE, BOT_RULES } from '../_chat-knowledge.js';

export const MAX_TEXT = 1000, MSG_LIMIT = 20, BOT_DAILY = 120, CHAT_EMAIL_MINUTES = 30, HISTORY = 16, LESSON_CHARS = 14000;
const noCache = { 'Cache-Control': 'no-store' };
// a question about paying (not about a price): straight to a person, without asking the AI
export const PAYMENT_RE = /\b(how (do|can|should) i pay|where (do|can|should) i (pay|send)|pay(ing)? (by|with|through|via|using)|send (the |my )?payment|account (number|no)|gcash (number|no|qr)|qr ?code|refund|reference (number|no)|receipt|i (already )?paid|nag ?bayad|magbayad|paano (mag)?bayad|bayaran|wrong amount|double (paid|payment|charged)|fake payment|payment (problem|issue|failed|pending|not))\b/i;
// On a lesson, "refund", "receipt" or "QR code" is usually the lesson's own subject (Bookkeeping, E-commerce, Customer Support):
// there only a question about the learner's OWN payment goes to a person.
export const OWN_PAYMENT_RE = /\b(how (do|can|should) i pay|where (do|can|should) i (pay|send)|i (already |have |just )*(paid|pay|sent)|i'?ve (already |just )*paid|my (\w+ )?(payment|receipt|refund|reference|gcash|gotyme)|refund me|(want|get|need|like) (a|my) refund|(your|the) (gcash|account) (number|no|qr)|nag ?bayad|magbayad|paano (mag)?bayad|bayaran|double (paid|payment|charged))\b/i;
export const isPaymentQuestion = (text, onLesson) => PAYMENT_RE.test(text) && (!onLesson || OWN_PAYMENT_RE.test(text));
export const HUMAN_RE = /\b(talk|speak|chat) (to|with) (a |an )?(person|human|agent|admin|someone|staff|lei)\b|\b(real person|human please|customer service|live agent)\b/i;
export const HANDOFF_NOTE = 'I\'ve passed this to our team. A person from The Virtual Circle will reply right here in this chat, usually within the day, and you\'ll see it when you open the chat.';

let ok = false;
export async function ensureChatTables(db) {
    if (ok) return;
    for (const q of [
        `CREATE TABLE IF NOT EXISTS chat_threads (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'bot', needs_human INTEGER NOT NULL DEFAULT 0, reason TEXT, agent TEXT, agent_name TEXT, created_at TEXT DEFAULT (datetime('now')), updated_at TEXT DEFAULT (datetime('now')), emailed_at TEXT, learner_seen INTEGER NOT NULL DEFAULT 0, admin_seen INTEGER NOT NULL DEFAULT 0)`,
        `CREATE INDEX IF NOT EXISTS chat_threads_user ON chat_threads (username, status)`,
        `CREATE TABLE IF NOT EXISTS chat_messages (id INTEGER PRIMARY KEY AUTOINCREMENT, thread_id INTEGER NOT NULL, role TEXT NOT NULL, text TEXT NOT NULL, author TEXT, lesson TEXT, created_at TEXT DEFAULT (datetime('now')))`,
        `CREATE INDEX IF NOT EXISTS chat_messages_thread ON chat_messages (thread_id, id)`
    ]) await db.prepare(q).run();
    ok = true;
}
export const clip = (s, n) => String(s == null ? '' : s).replace(/\u0000/g, '').trim().slice(0, n);

export async function openThread(db, username, make = true) {
    let t = await db.prepare(`SELECT * FROM chat_threads WHERE username = ? AND status != 'closed' ORDER BY id DESC LIMIT 1`).bind(username).first();
    if (!t && make) {
        const r = await db.prepare(`INSERT INTO chat_threads (username) VALUES (?)`).bind(username).run();
        t = await db.prepare(`SELECT * FROM chat_threads WHERE id = ?`).bind(r.meta.last_row_id).first();
    }
    return t;
}
export async function addMsg(db, thread, role, text, author, lesson) {
    const r = await db.prepare(`INSERT INTO chat_messages (thread_id, role, text, author, lesson) VALUES (?, ?, ?, ?, ?)`).bind(thread.id, role, text, author || null, lesson || null).run();
    await db.prepare(`UPDATE chat_threads SET updated_at = datetime('now') WHERE id = ?`).bind(thread.id).run();
    return { id: r.meta.last_row_id, role, text, author: author || null, created_at: new Date().toISOString().replace('T', ' ').slice(0, 19) };
}
export const pub = (t) => t ? { id: t.id, status: t.status, waiting: !!t.needs_human && !t.agent, agent: t.agent_name || null } : null;
// a visitor's chat (functions/api/visitor-chat.js): who they said they are
export const isVisitor = (username) => String(username || '').startsWith('visitor:');
async function visitorOf(env, username) {
    try { return await env.TRAINING_DB.prepare(`SELECT name, email, page FROM chat_visitors WHERE id = ?`).bind(username).first(); } catch (e) { return null; }
}
async function nameOf(env, username) {
    if (isVisitor(username)) { const v = await visitorOf(env, username); return `${v ? v.name : 'Someone'} (website visitor)`; }
    try { return buildFullName(await env.DB.prepare(`SELECT first_name, mi, last_name, suffix FROM users WHERE username = ?`).bind(username).first()) || username; } catch (e) { return username; }
}

// ---------- what the bot is told ----------
async function liveFacts(env, request) {
    const db = env.TRAINING_DB, out = [];
    try {
        const { results: topics } = await db.prepare(`SELECT key, name FROM topics ORDER BY sort_order, name`).all();
        let prices = {};
        try { prices = Object.fromEntries(((await db.prepare(`SELECT item, php, usd FROM prices`).all()).results || []).map((p) => [p.item, p])); } catch (e) { /* no prices yet */ }
        prices = withSales(prices, await salesOf(db));
        const money = (p) => [p && p.php ? '₱' + (p.php / 100).toLocaleString('en-US') : '', p && p.usd ? '$' + (p.usd / 100).toFixed(2) : ''].filter(Boolean).join(' / ');
        let lessons = [];
        try { const r = env.ASSETS ? await env.ASSETS.fetch(new URL('/decks/data/index.json', request.url)) : null; if (r && r.ok) lessons = await r.json(); } catch (e) { /* the list is a courtesy */ }
        const byTrack = {}; for (const l of lessons) (byTrack[l.track] = byTrack[l.track] || []).push(l.title);
        out.push('SUITES (name · price · lessons):');
        for (const t of topics || []) {
            if (['FLASH CARDS', 'HANDOUTS', 'OTHER RESOURCES', 'TRAINING TOOLS AND RESOURCES', ...RETIRED].includes(t.key)) continue;
            const ls = byTrack[t.key] || [];
            out.push(`- ${t.name} · ${FREE_TRACKS.includes(t.key) ? 'free' : money(prices['topic:' + t.key]) || 'price not set'} · ${ls.length ? ls.length + ' lessons: ' + ls.slice(0, 14).join('; ') + (ls.length > 14 ? '; …' : '') : 'lessons coming'}`);
        }
        if (prices.suite) out.push(`- Full Suite (everything) · ${money(prices.suite)}${prices.suite.sale ? ` (${prices.suite.sale.label}; the regular price is ${money({ php: prices.suite.phpWas, usd: prices.suite.usdWas })})` : ''}`);
    } catch (e) { out.push('(The Suite list could not be read right now.)'); }
    return out.join('\n');
}
// the learner's own record, as the bot (and the person who takes over) sees it
export async function learnerRecord(env, username) {
    if (isVisitor(username)) {
        const v = await visitorOf(env, username);
        return v ? `A visitor to the website, not signed in. The name and email are what they typed; nothing here is checked.\nEmail: ${v.email}\nStarted the chat on: ${v.page || '/'}` : 'A visitor to the website, not signed in.';
    }
    const db = env.TRAINING_DB, q = async (sql, ...a) => { try { return (await db.prepare(sql).bind(...a).all()).results || []; } catch (e) { return []; } };
    const [topics, suite, pays, kc, sims] = await Promise.all([
        q(`SELECT a.topic_key, a.status, t.name FROM trainee_topic_access a LEFT JOIN topics t ON t.key = a.topic_key WHERE a.trainee_username = ?`, username),
        q(`SELECT status FROM suite_access WHERE trainee_username = ?`, username),
        q(`SELECT item_label, item, currency, amount, method, status, submitted_at FROM payments WHERE username = ? ORDER BY id DESC LIMIT 6`, username),
        q(`SELECT slug, MAX(score) AS best, COUNT(*) AS n, MAX(passed) AS passed FROM kc_attempts WHERE username = ? GROUP BY slug ORDER BY MAX(id) DESC LIMIT 12`, username),
        q(`SELECT simulator, scenario, score, created_at FROM simulator_results WHERE username = ? AND simulator != 'Knowledge Check' ORDER BY id DESC LIMIT 6`, username)]);
    const lines = [];
    const open = topics.filter((t) => ['Approved', 'Passed'].includes(t.status));
    lines.push('Unlocked Suites: ' + (suite.some((s) => s.status === 'Approved') ? 'the Full Suite (everything)' : open.length ? open.map((t) => (t.name || t.topic_key) + (t.status === 'Passed' ? ' (completed)' : '')).join(', ') : 'none yet'));
    const other = topics.filter((t) => !['Approved', 'Passed'].includes(t.status));
    if (other.length) lines.push('Other Suite requests: ' + other.map((t) => `${t.name || t.topic_key}: ${t.status}`).join(', '));
    lines.push('Payments on record: ' + (pays.length ? pays.map((p) => `${p.item_label || p.item} · ${p.currency === 'USD' ? '$' : '₱'}${(p.amount / 100).toFixed(2)} by ${p.method} · ${p.status === 'Submitted' ? 'waiting to be checked' : p.status}`).join('; ') : 'none'));
    lines.push('Knowledge Checks: ' + (kc.length ? kc.map((k) => `${k.slug}: best ${k.best}% in ${k.n} attempt(s)${k.passed ? ', passed' : ''}`).join('; ') : 'none taken yet'));
    lines.push('Recent simulator practice: ' + (sims.length ? sims.map((s) => `${s.simulator}${s.scenario ? ' (' + s.scenario + ')' : ''}: ${s.score == null ? '—' : s.score + '%'}`).join('; ') : 'none yet'));
    return lines.join('\n');
}
async function lessonContent(env, request, session, slug) {
    if (!/^[a-z0-9-]{1,120}$/.test(String(slug || '')) || !env.ASSETS) return null;
    if (!(await lessonUnlocked(env, session, slug))) return null;
    try {
        const r = await env.ASSETS.fetch(new URL('/decks/data/' + slug + '.json', request.url));
        if (!r.ok) return null;
        const d = await r.json(), parts = [`LESSON: ${d.title}`];
        for (const s of d.slides || []) {
            if (s.layout === 'kc') continue;   // (the Knowledge Check's questions are never here anyway)
            const body = (s.blocks || []).map((b) => b.text || (b.items || []).map((i) => typeof i === 'string' ? i : [i.title, i.text].filter(Boolean).join(': ')).join('; ')).join(' ');
            parts.push(`## ${s.title || ''}\n${body}\n${s.notes || ''}`);
        }
        return parts.join('\n').slice(0, LESSON_CHARS);
    } catch (e) { return null; }
}
// The assistant's answer as { reply, handoff, reason }. An answer cut off at the length limit, or with words around its JSON, still
// gives its sentence: the learner never sees raw JSON.
export function readAnswer(raw) {
    const s = String(raw || '').trim().replace(/^```(json)?\s*/i, '').replace(/```\s*$/, ''), a = s.indexOf('{'), b = s.lastIndexOf('}');
    if (a >= 0 && b > a) try { const o = JSON.parse(s.slice(a, b + 1)); if (o && typeof o === 'object') return o; } catch (e) { /* read it by hand */ }
    const m = /"reply"\s*:\s*"((?:[^"\\]|\\.)*)/s.exec(s);
    if (m) {
        let reply = m[1];
        try { reply = JSON.parse('"' + reply.replace(/\r?\n/g, '\\n').replace(/\t/g, '\\t') + '"'); } catch (e) { reply = reply.replace(/\\n/g, '\n').replace(/\\(.)/g, '$1'); }
        return { reply, handoff: /"handoff"\s*:\s*true/.test(s), reason: (/"reason"\s*:\s*"([^"]*)"/.exec(s) || [])[1] };
    }
    return { reply: a === 0 ? '' : s.slice(0, 2000), handoff: false };
}
async function botAnswer(env, request, session, thread, lesson) {
    const db = env.TRAINING_DB;
    const { results: hist } = await db.prepare(`SELECT role, text FROM chat_messages WHERE thread_id = ? AND role IN ('user', 'bot', 'admin') ORDER BY id DESC LIMIT ?`).bind(thread.id, HISTORY).all();
    const messages = (hist || []).reverse().map((m) => ({ role: m.role === 'user' ? 'user' : 'model', text: m.text }));
    const [facts, record, content] = await Promise.all([liveFacts(env, request), learnerRecord(env, session.username), lesson ? lessonContent(env, request, session, lesson) : null]);
    const system = [BOT_RULES, 'PORTAL GUIDE:' + PORTAL_GUIDE, 'LIVE FACTS:\n' + facts, `LEARNER RECORD (${session.fullName || session.username}):\n` + record,
        content ? 'LESSON CONTENT (the lesson the learner has open; tutor from this):\n' + content : 'LESSON CONTENT: none (the learner is not on a lesson page, or it is locked for them).'].join('\n\n');
    const r = await runAi(db, env, { module: 'portal', user: session.username, system, messages, json: true, maxTokens: 700, review: false });
    if (r.status !== 200) return { reply: 'Sorry, I can\'t answer right now. Try again in a minute, or tap "Talk to a person" and our team will reply here.', handoff: false, failed: true };
    const out = readAnswer(r.body.text);
    return { reply: clip(out.reply, 3000) || 'Could you say that another way?', handoff: !!out.handoff, reason: clip(out.reason, 200) };
}

// ---------- handing a chat to a person ----------
async function handoff(env, request, thread, username, reason, lastText) {
    const db = env.TRAINING_DB;
    await db.prepare(`UPDATE chat_threads SET status = 'human', needs_human = 1, reason = ? WHERE id = ?`).bind(clip(reason, 200) || 'Asked for a person', thread.id).run();
    await logActivity(db, username, null, 'CHAT_HANDOFF', { thread: thread.id, reason });
    await tellTeam(env, request, { ...thread, reason }, username, lastText, true);
}
// an email to the team: on a handoff, and for a new message in a waiting chat at most every CHAT_EMAIL_MINUTES
export async function tellTeam(env, request, thread, username, lastText, force) {
    try {
        const db = env.TRAINING_DB;
        if (!mailProvider(env)) return;
        if (!force) {
            const t = await db.prepare(`SELECT 1 FROM chat_threads WHERE id = ? AND emailed_at > datetime('now', ?)`).bind(thread.id, '-' + CHAT_EMAIL_MINUTES + ' minutes').first();
            if (t) return;
        }
        await db.prepare(`UPDATE chat_threads SET emailed_at = datetime('now') WHERE id = ?`).bind(thread.id).run();
        const v = isVisitor(username) ? await visitorOf(env, username) : null;
        const name = await nameOf(env, username), link = new URL('/chat-inbox.html?thread=' + thread.id, request.url).href;
        const to = String(env.CHAT_NOTIFY_EMAIL || '').trim() || notifyAddress(env);
        const text = [`${name} (${v ? v.email : username}) ${force ? (v ? 'started a live chat on the website' : 'needs a person in the Help Chat') : 'wrote again in a chat waiting for you'}.`, force && thread.reason ? `Why: ${thread.reason}` : '', '', `Their message: "${clip(lastText, 600)}"`, '',
            `Open the chat and take it over: ${link}`, '', v ? 'They see your reply in the chat on the website. If they have left, write to their email address instead.' : 'While you have the chat, the bot stays quiet. Hand it back when you are done.', '', 'The Virtual Circle VA Bootcamp'].filter((x) => x !== null).join('\n');
        await sendTransactionalEmail(env, { to, subject: `💬 ${v ? 'Live chat' : 'Help Chat'}: ${name} ${force ? 'needs a person' : 'is waiting'}`, text, tag: 'chat-handoff', log: { kind: 'chat-handoff', username, ref: 'chat #' + thread.id } });
    } catch (e) { /* the inbox still shows it */ }
}

// ---------- the learner ----------
export async function learnerGet(env, session, url) {
    const db = env.TRAINING_DB;
    // A reply sent just before the team closed the chat still has to be read: that chat stays in view until it has been, and for a day after.
    const t = await openThread(db, session.username, false) || await db.prepare(`SELECT t.* FROM chat_threads t WHERE t.username = ? AND t.status = 'closed'
        AND EXISTS (SELECT 1 FROM chat_messages m WHERE m.thread_id = t.id AND m.role = 'admin' AND (m.id > t.learner_seen OR m.created_at > datetime('now', '-1 day'))) AND t.id = (SELECT MAX(id) FROM chat_threads WHERE username = t.username) LIMIT 1`).bind(session.username).first();
    if (!t) return json({ success: true, thread: null, messages: [] }, 200, noCache);
    const since = Math.max(0, parseInt(url.searchParams.get('since'), 10) || 0);
    // the newest 200, in order (the oldest 200 would hide the latest replies of a long chat)
    const results = ((await db.prepare(`SELECT id, role, text, author, created_at FROM chat_messages WHERE thread_id = ? AND id > ? ORDER BY id DESC LIMIT 200`).bind(t.id, since).all()).results || []).reverse();
    const last = (results || []).length ? results[results.length - 1].id : since;
    const unread = (await db.prepare(`SELECT COUNT(*) AS n FROM chat_messages WHERE thread_id = ? AND role = 'admin' AND id > ?`).bind(t.id, t.learner_seen).first()).n;
    if (url.searchParams.get('seen') === '1' && last > t.learner_seen) await db.prepare(`UPDATE chat_threads SET learner_seen = ? WHERE id = ?`).bind(last, t.id).run();
    return json({ success: true, thread: pub(t), messages: results || [], unread: url.searchParams.get('seen') === '1' ? 0 : unread }, 200, noCache);
}
async function learnerPost(env, request, session, body) {
    const db = env.TRAINING_DB, action = String(body.action || 'SEND');
    if (action === 'NEW') {
        await db.prepare(`UPDATE chat_threads SET status = 'closed' WHERE username = ? AND status != 'closed'`).bind(session.username).run();
        const t = await openThread(db, session.username);
        return json({ success: true, thread: pub(t), messages: [] });
    }
    if (action === 'BOT') {   // nobody has joined yet: the learner can go on with the assistant meanwhile
        let t = await openThread(db, session.username, false);
        if (!t || t.status !== 'human') return json({ success: true, thread: pub(t), messages: [] });
        const back = await db.prepare(`UPDATE chat_threads SET status = 'bot', needs_human = 0 WHERE id = ? AND status = 'human' AND agent IS NULL`).bind(t.id).run();
        if (!back.meta.changes) return json({ success: true, thread: pub(await openThread(db, session.username, false)), messages: [] });   // someone joined just now
        const m = await addMsg(db, t, 'system', 'You\'re back with the assistant. Our team still has your message and can reply here. Tap "Talk to a person" any time.');
        t = await openThread(db, session.username, false);
        return json({ success: true, thread: pub(t), messages: [m] });
    }
    const text = clip(body.text, MAX_TEXT);
    if (action === 'SEND' && !text) return json({ success: false, error: 'Type a message first.' }, 400);
    const recent = await db.prepare(`SELECT COUNT(*) AS n FROM chat_messages m JOIN chat_threads t ON t.id = m.thread_id WHERE t.username = ? AND m.role = 'user' AND m.created_at > datetime('now', '-10 minutes')`).bind(session.username).first();
    if (recent && recent.n >= MSG_LIMIT) return json({ success: false, error: 'That\'s a lot of messages in a short time. Please wait a few minutes.' }, 429);
    let t = await openThread(db, session.username);
    const lesson = /^[a-z0-9-]{1,120}$/.test(String(body.lesson || '')) ? body.lesson : null;
    const out = [];
    if (text) out.push(await addMsg(db, t, 'user', text, null, lesson));
    // a person has it (or it's waiting for one): the bot stays quiet; the team is told about the new message
    if (t.status === 'human') {
        if (!t.agent) await tellTeam(env, request, t, session.username, text, false);
        return json({ success: true, thread: pub(t), messages: out });
    }
    const wantsHuman = action === 'HUMAN' || HUMAN_RE.test(text), payment = isPaymentQuestion(text, !!lesson);
    if (wantsHuman || payment) {
        await handoff(env, request, t, session.username, wantsHuman ? 'Asked for a person' : 'A question about paying', text || '(asked for a person)');
        out.push(await addMsg(db, t, 'bot', (payment && !wantsHuman ? 'Payments are handled by our team directly, so I won\'t guess on that. ' : '') + HANDOFF_NOTE));
        t = await openThread(db, session.username, false);
        return json({ success: true, thread: pub(t), messages: out });
    }
    const today = await db.prepare(`SELECT COUNT(*) AS n FROM chat_messages m JOIN chat_threads t ON t.id = m.thread_id WHERE t.username = ? AND m.role = 'bot' AND m.created_at > datetime('now', '-1 day')`).bind(session.username).first();
    if (today && today.n >= BOT_DAILY) {
        out.push(await addMsg(db, t, 'bot', 'I\'ve answered a lot today, so let\'s pick this up tomorrow. If it can\'t wait, tap "Talk to a person".'));
        return json({ success: true, thread: pub(t), messages: out });
    }
    const a = await botAnswer(env, request, session, t, lesson);
    if (a.handoff) {
        await handoff(env, request, t, session.username, a.reason || 'The bot could not answer', text);
        out.push(await addMsg(db, t, 'bot', (a.reply ? a.reply.replace(/\s*$/, ' ') : '') + HANDOFF_NOTE));
        t = await openThread(db, session.username, false);
    } else out.push(await addMsg(db, t, 'bot', a.reply));
    return json({ success: true, thread: pub(t), messages: out });
}

// ---------- the team (the Chat Inbox) ----------
async function inboxGet(env, url) {
    const db = env.TRAINING_DB, id = parseInt(url.searchParams.get('thread'), 10) || 0;
    if (id) {
        const t = await db.prepare(`SELECT * FROM chat_threads WHERE id = ?`).bind(id).first();
        if (!t) return json({ success: false, error: 'No such chat.' }, 404, noCache);
        const since = Math.max(0, parseInt(url.searchParams.get('since'), 10) || 0);
        const { results } = await db.prepare(`SELECT id, role, text, author, lesson, created_at FROM chat_messages WHERE thread_id = ? AND id > ? ORDER BY id LIMIT 500`).bind(id, since).all();
        const last = (results || []).length ? results[results.length - 1].id : since;
        if (last > t.admin_seen) await db.prepare(`UPDATE chat_threads SET admin_seen = ? WHERE id = ?`).bind(last, id).run();
        return json({ success: true, thread: { ...pub(t), username: t.username, visitor: isVisitor(t.username), email: isVisitor(t.username) ? ((await visitorOf(env, t.username)) || {}).email : undefined, name: await nameOf(env, t.username), reason: t.reason, needs_human: !!t.needs_human, created_at: t.created_at },
            messages: results || [], record: since ? undefined : await learnerRecord(env, t.username) }, 200, noCache);
    }
    const { results } = await db.prepare(`SELECT t.*, (SELECT text FROM chat_messages m WHERE m.thread_id = t.id ORDER BY m.id DESC LIMIT 1) AS last,
            (SELECT COUNT(*) FROM chat_messages m WHERE m.thread_id = t.id AND m.role = 'user' AND m.id > t.admin_seen) AS unread
        FROM chat_threads t WHERE t.status != 'closed' OR t.updated_at > datetime('now', '-14 days') ORDER BY (t.status = 'human' AND t.agent IS NULL) DESC, t.updated_at DESC LIMIT 300`).all();
    const threads = [];
    for (const t of results || []) threads.push({ id: t.id, username: t.username, name: await nameOf(env, t.username), status: t.status, needs_human: !!t.needs_human, waiting: t.status === 'human' && !t.agent,
        agent: t.agent_name, reason: t.reason, last: clip(t.last, 140), unread: Number(t.unread) || 0, updated_at: t.updated_at });
    return json({ success: true, threads, waiting: threads.filter((t) => t.waiting).length }, 200, noCache);
}
async function inboxPost(env, session, body) {
    const db = env.TRAINING_DB, id = parseInt(body.thread, 10) || 0, action = String(body.action || '');
    const t = await db.prepare(`SELECT * FROM chat_threads WHERE id = ?`).bind(id).first();
    if (!t) return json({ success: false, error: 'No such chat.' }, 404);
    const me = session.fullName || session.username, out = [];
    // a closed chat the learner has since replaced: an answer here would never be seen
    if (t.status === 'closed' && ['TAKE_OVER', 'REPLY', 'HAND_BACK'].includes(action)) {
        const now = await openThread(db, t.username, false);
        if (now) return json({ success: false, error: 'This chat is closed and they have a newer one open. Answer them there.', newer: now.id }, 409);
    }
    const take = async () => {
        if (t.agent === session.username && t.status === 'human') return;
        await db.prepare(`UPDATE chat_threads SET status = 'human', agent = ?, agent_name = ? WHERE id = ?`).bind(session.username, me, id).run();
        out.push(await addMsg(db, t, 'system', `${me} from The Virtual Circle joined the chat.`, session.username));
        await logActivity(db, session.username, session.batchId, 'CHAT_TAKE_OVER', { thread: id, learner: t.username });
    };
    if (action === 'TAKE_OVER') await take();
    else if (action === 'REPLY') {
        const text = clip(body.text, 2000);
        if (!text) return json({ success: false, error: 'Type a reply first.' }, 400);
        await take();
        out.push(await addMsg(db, t, 'admin', text, me));
    } else if (action === 'HAND_BACK') {
        if (isVisitor(t.username)) return json({ success: false, error: 'The assistant only answers signed-in learners. Reply to this visitor, or close the chat.' }, 400);
        await db.prepare(`UPDATE chat_threads SET status = 'bot', needs_human = 0, agent = NULL, agent_name = NULL WHERE id = ?`).bind(id).run();
        out.push(await addMsg(db, t, 'system', `${me} handed the chat back to TVC Help (the assistant). Tap "Talk to a person" any time.`, session.username));
    } else if (action === 'CLOSE') {
        await db.prepare(`UPDATE chat_threads SET status = 'closed', needs_human = 0 WHERE id = ?`).bind(id).run();
        out.push(await addMsg(db, t, 'system', `${me} closed this chat. Send a new message any time to start again.`, session.username));
        await logActivity(db, session.username, session.batchId, 'CHAT_CLOSED', { thread: id, learner: t.username });
    } else return json({ success: false, error: 'Unknown action.' }, 400);
    const nt = await db.prepare(`SELECT * FROM chat_threads WHERE id = ?`).bind(id).first();
    return json({ success: true, thread: pub(nt), messages: out });
}

export async function onRequestGet({ request, env }) {
    const auth = await requireSession(request, env);
    if (!auth.ok) return auth.response;
    try {
        await ensureChatTables(env.TRAINING_DB);
        const url = new URL(request.url), s = auth.session;
        if (url.searchParams.get('view') === 'waiting') {
            if (s.userType !== 'Admin') return json({ success: false, error: 'The Chat Inbox is for the team.' }, 403, noCache);
            const [w, u] = await Promise.all([env.TRAINING_DB.prepare(`SELECT COUNT(*) AS n FROM chat_threads WHERE status = 'human' AND agent IS NULL`).first(),
                env.TRAINING_DB.prepare(`SELECT COUNT(*) AS n FROM chat_threads t WHERE t.status = 'human' AND t.agent IS NOT NULL AND EXISTS (SELECT 1 FROM chat_messages m WHERE m.thread_id = t.id AND m.role = 'user' AND m.id > t.admin_seen)`).first()]);
            return json({ success: true, waiting: Number(w.n) || 0, unread: Number(u.n) || 0 }, 200, noCache);
        }
        if (url.searchParams.get('view') === 'inbox') return s.userType === 'Admin' ? inboxGet(env, url) : json({ success: false, error: 'The Chat Inbox is for the team.' }, 403, noCache);
        if (s.userType !== 'Trainee') return json({ success: true, thread: null, messages: [], team: true }, 200, noCache);
        return learnerGet(env, s, url);
    } catch (e) { return json({ success: false, error: e.message }, 500, noCache); }
}
export async function onRequestPost({ request, env }) {
    const auth = await requireSession(request, env);
    if (!auth.ok) return auth.response;
    let body; try { body = await request.json(); } catch (e) { return json({ success: false, error: 'Invalid request body.' }, 400); }
    try {
        await ensureChatTables(env.TRAINING_DB);
        const s = auth.session;
        if (['TAKE_OVER', 'REPLY', 'HAND_BACK', 'CLOSE'].includes(body.action)) return s.userType === 'Admin' ? inboxPost(env, s, body) : json({ success: false, error: 'Only the team can do that.' }, 403);
        if (s.userType !== 'Trainee') return json({ success: false, error: 'The Help Chat is for learners. Use the Chat Inbox to answer them.' }, 403);
        return learnerPost(env, request, s, body);
    } catch (e) { return json({ success: false, error: e.message }, 500); }
}
