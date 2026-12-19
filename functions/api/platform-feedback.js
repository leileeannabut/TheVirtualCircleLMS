import { json, requireSession, logActivity } from '../_utils.js';

// ⭐ Platform Feedback: real ratings and comments from signed-in learners, shown on the home page (#feedback).
// Nothing is shown until its writer agreed to share it AND an administrator approved it, so the page carries
// only genuine feedback, in the writer's own words, under the name they chose to show.
//   GET                public: { items: [{ id, rating, comment, name, role, at }], count, average } (approved only)
//   GET  ?all=1        admins: every entry, newest first, with its status
//   POST { rating 1-5, comment, showName, role, share }   a signed-in learner (one entry each: a new one replaces theirs)
//   PATCH { id, status: 'approved' | 'hidden' }            admins: approve or hide
// The table is made on first use.
const noStore = { 'Cache-Control': 'no-store' };
const MAX_COMMENT = 600;
const clean = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);

async function table(db) {
    await db.prepare(`CREATE TABLE IF NOT EXISTS platform_feedback (
        id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT NOT NULL UNIQUE, rating INTEGER NOT NULL, comment TEXT NOT NULL,
        show_name TEXT, role TEXT, share INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'new',
        created_at TEXT NOT NULL, updated_at TEXT NOT NULL)`).run();
}

export async function onRequestGet({ request, env }) {
    const db = env.DB;
    try {
        await table(db);
        if (new URL(request.url).searchParams.get('all')) {
            const s = await requireSession(request, env, { adminOnly: true });
            if (!s.ok) return s.response;
            const { results } = await db.prepare(`SELECT id, username, rating, comment, show_name AS name, role, share, status, updated_at AS at FROM platform_feedback ORDER BY updated_at DESC LIMIT 500`).all();
            return json({ success: true, items: results || [] }, 200, noStore);
        }
        const { results } = await db.prepare(`SELECT id, rating, comment, show_name AS name, role, updated_at AS at FROM platform_feedback WHERE status = 'approved' AND share = 1 ORDER BY updated_at DESC LIMIT 24`).all();
        const agg = await db.prepare(`SELECT COUNT(*) AS n, AVG(rating) AS avg FROM platform_feedback WHERE status = 'approved' AND share = 1`).first();
        return json({ success: true, items: results || [], count: (agg && agg.n) || 0, average: agg && agg.avg ? Math.round(agg.avg * 10) / 10 : null }, 200, { 'Cache-Control': 'public, max-age=300' });
    } catch (e) {
        return json({ success: false, error: 'Feedback could not be loaded.' }, 500, noStore);
    }
}

export async function onRequestPost({ request, env }) {
    const s = await requireSession(request, env);
    if (!s.ok) return s.response;
    let body; try { body = await request.json(); } catch (e) { return json({ success: false, error: 'Bad request.' }, 400); }
    const rating = Math.round(Number(body.rating));
    const comment = clean(body.comment, MAX_COMMENT);
    if (!(rating >= 1 && rating <= 5)) return json({ success: false, error: 'Please choose 1 to 5 stars.' }, 400);
    if (comment.length < 10) return json({ success: false, error: 'Please write a few words (at least 10 characters).' }, 400);
    const share = body.share === true || body.share === 1 || body.share === '1' ? 1 : 0;
    const showName = clean(body.showName, 60) || 'A Virtual Circle learner';
    const role = clean(body.role, 60);
    const now = new Date().toISOString();
    try {
        await table(env.DB);
        // a learner's new feedback replaces their earlier one, and waits for approval again
        await env.DB.prepare(`INSERT INTO platform_feedback (username, rating, comment, show_name, role, share, status, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, 'new', ?, ?)
            ON CONFLICT(username) DO UPDATE SET rating = excluded.rating, comment = excluded.comment, show_name = excluded.show_name,
                role = excluded.role, share = excluded.share, status = 'new', updated_at = excluded.updated_at`)
            .bind(s.session.username, rating, comment, showName, role, share, now, now).run();
        await logActivity(env.DB, s.session.username, s.session.batchId || null, 'platform-feedback', { rating, share: !!share });
        return json({ success: true }, 200, noStore);
    } catch (e) {
        return json({ success: false, error: 'Your feedback could not be saved. Please try again.' }, 500, noStore);
    }
}

export async function onRequestPatch({ request, env }) {
    const s = await requireSession(request, env, { adminOnly: true });
    if (!s.ok) return s.response;
    let body; try { body = await request.json(); } catch (e) { return json({ success: false, error: 'Bad request.' }, 400); }
    const id = Number(body.id), status = String(body.status || '');
    if (!Number.isInteger(id) || !['approved', 'hidden'].includes(status)) return json({ success: false, error: 'Bad request.' }, 400);
    await table(env.DB);
    const r = await env.DB.prepare(`UPDATE platform_feedback SET status = ? WHERE id = ?`).bind(status, id).run();
    if (!r.meta || !r.meta.changes) return json({ success: false, error: 'Not found.' }, 404);
    return json({ success: true }, 200, noStore);
}
