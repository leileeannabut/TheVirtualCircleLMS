import { json, requireSession, logActivity } from '../_utils.js';
import { queueAnnouncement } from '../_learner-mail.js';

// Bug fix: GET previously queried env.TRAINING_TRAINING_DB (a typo — no such
// binding exists), so it always threw, was caught by the try/catch below,
// and silently fell back to DEFAULT_TEXT. POST/DELETE already used the
// correct env.TRAINING_DB, so an admin's announcement was actually being
// saved — it just never displayed, since GET could never see it.

const DEFAULT_TEXT = 'Welcome to The Virtual Circle VA Bootcamp.';

// GET is deliberately public (no requireSession) — the ticker shows in the
// top bar on the login screen too, before anyone has a session.
export async function onRequestGet({ request, env }) {
    try {
        const row = await env.TRAINING_DB.prepare(
            "SELECT value FROM site_settings WHERE key = 'announcement'"
        ).first();
        return json({ success: true, text: (row && row.value) || DEFAULT_TEXT });
    } catch (err) {
        // site_settings may not exist yet on a fresh TRAINING_DB — fail soft to the default line
        // rather than breaking the login screen the ticker sits on.
        return json({ success: true, text: DEFAULT_TEXT });
    }
}

export async function onRequestPost({ request, env }) {
    const auth = await requireSession(request, env, { adminOnly: true });
    if (!auth.ok) return auth.response;

    try {
        const { text, email } = (await request.json().catch(() => null)) || {};
        const clean = String(text || '').trim().slice(0, 500);
        if (!clean) return json({ success: false, error: 'Announcement text is required.' }, 400);

        await env.TRAINING_DB.prepare(
            `INSERT INTO site_settings (key, value, updated_by, updated_at)
             VALUES ('announcement', ?, ?, datetime('now'))
             ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_by = excluded.updated_by, updated_at = excluded.updated_at`
        ).bind(clean, auth.session.username).run();

        // 📬 "Also email to learners" (ticked unless the admin unticks it): queued here, sent in batches by the Auto Marketer's
        // learner_mail job (functions/_learner-mail.js) to every approved trainee who has not turned it off. Never twice.
        let emailed = { queued: false };
        if (email !== false) {
            try { emailed = await queueAnnouncement(env, clean, auth.session.username); }
            catch (e) { emailed = { queued: false, error: 'The announcement is up, but it could not be queued for email: ' + e.message }; }
        }

        await logActivity(env.DB, auth.session.username, auth.session.batchId, 'ANNOUNCEMENT_SET', { text: clean, email: !!emailed.queued });

        return json({ success: true, text: clean, email: emailed });
    } catch (err) {
        return json({ success: false, error: err.message }, 500);
    }
}

export async function onRequestDelete({ request, env }) {
    const auth = await requireSession(request, env, { adminOnly: true });
    if (!auth.ok) return auth.response;

    try {
        await env.TRAINING_DB.prepare("DELETE FROM site_settings WHERE key = 'announcement'").run();
        await logActivity(env.DB, auth.session.username, auth.session.batchId, 'ANNOUNCEMENT_CLEARED', {});
        return json({ success: true, text: DEFAULT_TEXT });
    } catch (err) {
        return json({ success: false, error: err.message }, 500);
    }
}
