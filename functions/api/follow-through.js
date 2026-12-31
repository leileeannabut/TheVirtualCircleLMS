// 🔔 /api/follow-through: the sign-up follow-through (functions/_follow-through.js).
//
// GET                         (any signed-in person) → { show, track, lesson, slugs, key }: show is true only for a trainee who is
//                             allowed in and has not started yet. The course menu (follow-through.js on programs.html) shows its
//                             small "start here" strip from it. An admin, a visitor and anyone who has started get show: false.
// GET ?view=summary           (Master Account) → { summary }: read only. How many are in the sequence, sent per email, came back,
//                             stopped and why, whether email is set up, when it last ran.
// GET ?view=people&q=&status= (Master Account) → { people }: one row a person, where they are in it and each email (see people()).
// POST { action: 'TEST', to, step }   (Master Account) one test email (1 to 4) to the address typed. Nothing is recorded.
// POST { action: 'COMPOSE' | 'SEND_ONE' | 'MARK_SENT', username, step }   (Master Account) one person's next email by hand (see
//                             oneByHand()): its text to send from your own Gmail, send it now, or record that you sent it yourself.
// The on / off switch is the job's own switch on the Growth page (POST /api/growth { action: 'JOB', job: 'followup' }).
import { json, requireSession, isMaster, logActivity } from '../_utils.js';
import { getSettings, baseUrl } from '../_growth.js';
import { nudgeFor, summary, sendTest, people, oneByHand } from '../_follow-through.js';

const noCache = { 'Cache-Control': 'no-store' };

export async function onRequestGet({ request, env }) {
    const auth = await requireSession(request, env);
    if (!auth.ok) return auth.response;
    try {
        if (new URL(request.url).searchParams.get('view') === 'summary') {
            if (!isMaster(auth.session)) return json({ success: false, error: 'For the Master Account only.' }, 403, noCache);
            return json({ success: true, summary: await summary(env) }, 200, noCache);
        }
        if (new URL(request.url).searchParams.get('view') === 'people') {
            if (!isMaster(auth.session)) return json({ success: false, error: 'For the Master Account only.' }, 403, noCache);
            const sp = new URL(request.url).searchParams;
            return json({ success: true, people: await people(env, { q: sp.get('q') || '', status: sp.get('status') || '' }) }, 200, noCache);
        }
        return json({ success: true, ...(await nudgeFor(env, auth.session)) }, 200, noCache);
    } catch (e) { return json({ success: false, show: false, error: e.message }, 500, noCache); }
}

export async function onRequestPost({ request, env }) {
    const auth = await requireSession(request, env);
    if (!auth.ok) return auth.response;
    if (!isMaster(auth.session)) return json({ success: false, error: 'For the Master Account only.' }, 403, noCache);
    let body; try { body = await request.json(); } catch (e) { body = null; }
    if (!body || typeof body !== 'object') return json({ success: false, error: 'Invalid request body.' }, 400, noCache);
    try {
        if (body.action === 'TEST') {
            const r = await sendTest(env, baseUrl(await getSettings(env.TRAINING_DB), request), body.to, body.step);
            if (!r.ok) return json({ success: false, error: r.error }, 400, noCache);
            await logActivity(env.TRAINING_DB, auth.session.username, auth.session.batchId, 'FOLLOWUP_TEST', { step: parseInt(body.step, 10) || 1 });
            return json({ success: true }, 200, noCache);
        }
        const how = { COMPOSE: 'compose', SEND_ONE: 'send', MARK_SENT: 'mark' }[body.action];
        if (how) {
            const r = await oneByHand(env, baseUrl(await getSettings(env.TRAINING_DB), request), body.username, how, { step: body.step });
            if (!r.ok) return json({ success: false, error: r.error }, 400, noCache);
            if (how !== 'compose') await logActivity(env.TRAINING_DB, auth.session.username, auth.session.batchId, 'FOLLOWUP_BY_HAND', { username: String(body.username), step: r.step, how });
            return json({ success: true, ...r }, 200, noCache);
        }
        return json({ success: false, error: 'Unknown action.' }, 400, noCache);
    } catch (e) { return json({ success: false, error: e.message }, 500, noCache); }
}
