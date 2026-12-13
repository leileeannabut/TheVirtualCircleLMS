// ⏱ /api/growth/tick: the Auto Marketer's tick for an outside cron (cron-job.org, a tiny Worker, …), so the scheduled jobs run
// even when nobody visits the site. No sign-in: the header X-Growth-Key must be the key made on the Growth page (Auto Marketer →
// Outside cron; shown once, only its hash is kept). Every 15 minutes is plenty; a tick runs at most once every 5 minutes this way
// and never while another is running (functions/_growth-tick.js).
//
// POST (header X-Growth-Key: gt_…)  → { success, ran, jobs?: [{ job, status, note }], reason? }
// Refused: no key set up yet (501), a wrong or missing key (401).
import { json } from '../../_utils.js';
import { tickKeyOk, tickKeySet } from '../../_growth.js';
import { maybeTick } from '../../_growth-tick.js';

const noCache = { 'Cache-Control': 'no-store' };

export async function onRequestPost({ request, env }) {
    try {
        if (!(await tickKeySet(env))) return json({ success: false, error: 'No tick key yet: make one on the Growth page (Auto Marketer → Outside cron).' }, 501, noCache);
        if (!(await tickKeyOk(env, request.headers.get('X-Growth-Key')))) return json({ success: false, error: 'Not allowed.' }, 401, noCache);
        const out = await maybeTick(env, { by: 'cron', minMinutes: 5 });
        return json({ success: true, ...out }, 200, noCache);
    } catch (e) { return json({ success: false, error: e.message }, 500, noCache); }
}
