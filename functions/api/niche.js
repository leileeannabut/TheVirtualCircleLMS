// 🎯 POST /api/niche { track }: the work a trainee wants to do ('' = not sure yet). Opens that Suite's first lesson free, one Suite a
// person (functions/_niche.js). → { success, track, slug }. Reading it back is /api/my-path's job.
import { json, requireSession, originAllowed } from '../_utils.js';
import { chooseNiche } from '../_niche.js';

export async function onRequestPost({ request, env }) {
    const h = { 'Cache-Control': 'no-store' };
    if (!originAllowed(request)) return json({ success: false, error: 'Wrong origin.' }, 403, h);
    const auth = await requireSession(request, env);
    if (!auth.ok) return auth.response;
    if (auth.session.userType !== 'Trainee') return json({ success: false, error: 'This is for trainees.' }, 403, h);
    let b; try { b = await request.json(); } catch (e) { b = null; }
    if (!b || typeof b.track !== 'string' || b.track.length > 80) return json({ success: false, error: 'Invalid request.' }, 400, h);
    try {
        const r = await chooseNiche(env.TRAINING_DB, auth.session.username, b.track);
        return r.ok ? json({ success: true, track: r.track, slug: r.slug }, 200, h) : json({ success: false, error: r.error }, r.status, h);
    } catch (e) { return json({ success: false, error: 'Not saved. Please try again.' }, 500, h); }
}
