import { json, requireSession, buildFullName } from '../_utils.js';

// GET /api/pending-registrations: the registrations still waiting for a decision, for the small "waiting" note
// a trainer sees on Portal pages (portal.js, PendingNote; not the public landing page, which trainees see).
// A trainee who signs up is let in straight away (api/register.js), so this list is normally empty. What can
// still be in it: registrations from before that change, an older Admin / Trainer sign-up (the public form no longer takes those),
// and a sign-up that was held back. Trainers only. Any trainer decides any of them (api/update-status.js),
// so every trainer is shown them all.
// Asked through /api/live (?pending=1), never on its own, so it costs no extra request.
export async function onRequestGet({ request, env }) {
    const auth = await requireSession(request, env, { adminOnly: true });
    if (!auth.ok) return auth.response;
    try {
        const { results } = await env.DB.prepare(`
            SELECT id, first_name, mi, last_name, suffix, email, user_type, training_start_date, created_at
            FROM users WHERE status = 'Pending'
            ORDER BY created_at ASC LIMIT 50
        `).all();
        const pending = (results || [])
            .map(u => ({
                id: u.id,
                fullName: buildFullName(u),
                email: u.email || '',
                userType: u.user_type || 'Trainee',
                trainingStartDate: u.training_start_date || null,
                createdAt: u.created_at || null
            }));
        return json({ success: true, pending });
    } catch (err) {
        return json({ success: false, error: 'Failed to read registrations: ' + err.message }, 500);
    }
}
