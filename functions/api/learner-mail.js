// 📬 /api/learner-mail: the automatic emails for current learners (functions/_learner-mail.js). Master Account only.
//
// GET ?view=summary                     → { summary }: read only. Each kind's switch, emails sent (in all and today), queued
//                                         announcements, unsubscribes, refused addresses, whether email is set up, the last run.
// POST { action: 'KIND', kind, on }     switch one kind on or off (welcome | milestone | weekly | inactive | announce)
// POST { action: 'TEST', kind, to }     one test email of that kind, with sample data, to the address typed. Nothing is recorded.
// The job's own switch (all of them at once) is the Growth page's Jobs list (POST /api/growth { action: 'JOB', job: 'learner_mail' }).
import { json, requireSession, isMaster, logActivity } from '../_utils.js';
import { getSettings, baseUrl } from '../_growth.js';
import { summary, sendTest, setKind, SWITCHES } from '../_learner-mail.js';

const noCache = { 'Cache-Control': 'no-store' };
const master = (auth) => auth.ok && isMaster(auth.session);

export async function onRequestGet({ request, env }) {
    const auth = await requireSession(request, env);
    if (!auth.ok) return auth.response;
    if (!master(auth)) return json({ success: false, error: 'For the Master Account only.' }, 403, noCache);
    try { return json({ success: true, summary: await summary(env) }, 200, noCache); }
    catch (e) { return json({ success: false, error: e.message }, 500, noCache); }
}

export async function onRequestPost({ request, env }) {
    const auth = await requireSession(request, env);
    if (!auth.ok) return auth.response;
    if (!master(auth)) return json({ success: false, error: 'For the Master Account only.' }, 403, noCache);
    let body; try { body = await request.json(); } catch (e) { body = null; }
    if (!body || typeof body !== 'object') return json({ success: false, error: 'Invalid request body.' }, 400, noCache);
    try {
        if (body.action === 'KIND') {
            if (!SWITCHES.includes(body.kind)) return json({ success: false, error: 'Unknown kind of email.' }, 400, noCache);
            await setKind(env.TRAINING_DB, body.kind, !!body.on);
            await logActivity(env.TRAINING_DB, auth.session.username, auth.session.batchId, 'LEARNER_MAIL_KIND', { kind: body.kind, on: !!body.on });
            return json({ success: true }, 200, noCache);
        }
        if (body.action === 'TEST') {
            const r = await sendTest(env, baseUrl(await getSettings(env.TRAINING_DB), request), body.to, body.kind);
            if (!r.ok) return json({ success: false, error: r.error }, 400, noCache);
            await logActivity(env.TRAINING_DB, auth.session.username, auth.session.batchId, 'LEARNER_MAIL_TEST', { kind: body.kind });
            return json({ success: true }, 200, noCache);
        }
        return json({ success: false, error: 'Unknown action.' }, 400, noCache);
    } catch (e) { return json({ success: false, error: e.message }, 500, noCache); }
}
