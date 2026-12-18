import { json, requireSession } from '../_utils.js';
import { guardPublicSim } from '../_sim-guard.js';
import { runAi } from '../_ai-gateway.js';

// The AI endpoint for the Portal's own simulators (Call Simulator, Calendaring, Email Replies and the rest).
// Signed-in Portal sessions only (guardPublicSim: site lock, same-origin, per-IP limit). The model call itself, the key pool,
// the US relay and the shared budget all live in the AI gateway (functions/_ai-gateway.js): every call flow draws from the
// same keys and the same daily and per-minute budget, whichever page it comes from.
// Body: { module?, system, messages: [{ role: 'user'|'model', text }], json, maxTokens }. Returns { success, text }.
const MAX_MESSAGES = 60;
const MAX_CHARS = 40000;

// A trainee account is made the moment someone signs up (there is no approval step), and every AI call draws on one
// budget shared by everyone. So an account with no Suite of its own yet (nothing paid, claimed or opened for it by a
// trainer) gets a daily allowance of its own, AI_FREE_ACCOUNT_DAILY requests (default 80, about three practice
// calls): throwaway accounts cannot use up the budget that paying trainees rely on. Trainers and trainees with any
// Suite are not counted. If the count cannot be read, the request goes through (the shared budget still applies).
async function freeAccountOverLimit(env, session) {
    if (!session || session.userType !== 'Trainee') return false;
    const db = env.TRAINING_DB, who = session.username, limit = Math.max(1, Number(env.AI_FREE_ACCOUNT_DAILY) || 80);
    const has = async (sql) => { try { return !!(await db.prepare(sql).bind(who).first()); } catch (e) { return false; } };   // (a table not made yet = none)
    try {
        if (await has(`SELECT 1 AS ok FROM trainee_topic_access WHERE trainee_username = ? AND status IN ('Approved', 'Passed') LIMIT 1`)
            || await has(`SELECT 1 AS ok FROM suite_access WHERE trainee_username = ? AND status = 'Approved' LIMIT 1`)
            || await has(`SELECT 1 AS ok FROM payments WHERE username = ? AND status = 'Verified' LIMIT 1`)) return false;
        const day = new Date().toISOString().slice(0, 10);
        await db.prepare(`CREATE TABLE IF NOT EXISTS ai_free_account_day (day TEXT NOT NULL, username TEXT NOT NULL, calls INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, username))`).run();
        await db.prepare(`INSERT INTO ai_free_account_day (day, username, calls) VALUES (?, ?, 1) ON CONFLICT(day, username) DO UPDATE SET calls = calls + 1`).bind(day, who).run();
        const row = await db.prepare(`SELECT calls FROM ai_free_account_day WHERE day = ? AND username = ?`).bind(day, who).first();
        if (Math.random() < 0.03) await db.prepare(`DELETE FROM ai_free_account_day WHERE day < date(?, '-7 days')`).bind(day).run();
        return !!(row && row.calls > limit);
    } catch (e) { console.error('sim-ai: free-account counter failed', e); return false; }
}

export async function onRequestPost({ request, env }) {
    const auth = await requireSession(request, env);
    if (!auth.ok) {
        const blocked = await guardPublicSim(request, env);
        if (blocked) return blocked;
    }
    let body;
    try { body = await request.json(); } catch (e) { return json({ success: false, error: 'Invalid request body.' }, 400); }
    // only object entries: a stray null/string in the array must be a 400, not a crash in the length count or the gateway
    const messages = (Array.isArray(body.messages) ? body.messages.slice(-MAX_MESSAGES) : []).filter(m => m && typeof m === 'object');
    if (!messages.length) return json({ success: false, error: 'messages is required.' }, 400);
    const total = (body.system || '').length + messages.reduce((a, m) => a + String(m.text || '').length, 0);
    if (total > MAX_CHARS) return json({ success: false, error: 'Request is too long.' }, 413);
    if (auth.ok && await freeAccountOverLimit(env, auth.session)) {
        return json({ success: false, error: 'You have used today\'s free practice with the AI. It opens again tomorrow, and a Suite of your own removes this limit.', scope: 'free-account' }, 429);
    }
    const user = auth.ok ? auth.session.username : (request.headers.get('CF-Connecting-IP') || 'anonymous');
    // (json is the answer's format only: a browser's request never opens the AI-review reserve, which the browser could otherwise
    // claim for any practice chat by sending json: true; the server's own reviews and grading keep it)
    const r = await runAi(env.TRAINING_DB, env, { module: body.module, user, system: body.system, messages, json: !!body.json, maxTokens: body.maxTokens, review: false });
    return json(r.body, r.status);
}
