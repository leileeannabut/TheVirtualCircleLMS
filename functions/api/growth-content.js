// ✍️ /api/growth-content: what the Auto Marketer writes (/growth.html → Auto Marketer). Master Account only.
//
// GET ?view=posts&days=14   → { posts: [{ id, day, network, angle, text, link, status, posted_at }] }   the social content calendar
// GET ?view=blog            → { articles: [{ id, slug, title, description, body, status, source, created_at, published_at }] }
// POST { action: 'POST_EDIT', id, text } | { action: 'POST_MARK', id, posted } | { action: 'POST_DELETE', id }
// POST { action: 'BLOG_SAVE', id?, title, slug?, description, body }   edit an article (or write one by hand: no id)
// POST { action: 'BLOG_PUBLISH' | 'BLOG_UNPUBLISH' | 'BLOG_DELETE', id }   publishing pings IndexNow
// POST { action: 'BLOG_PREVIEW', article }   → { html }
import { json, requireSession, isMaster, logActivity } from '../_utils.js';
import { ensureGrowthTables, getSettings, baseUrl, cleanSlug, slugify, clip } from '../_growth.js';
import { publishArticle } from '../_growth-jobs.js';
import { pageContext, articlePage } from '../_growth-pages.js';

const noCache = { 'Cache-Control': 'no-store' };
const MAX_BODY = 96 * 1024;

async function master(request, env) {
    const auth = await requireSession(request, env);
    if (!auth.ok) return { res: auth.response };
    if (!isMaster(auth.session)) return { res: json({ success: false, error: 'For the Master Account only.' }, 403, noCache) };
    return { me: auth.session };
}

export async function onRequestGet({ request, env }) {
    const m = await master(request, env);
    if (m.res) return m.res;
    const db = env.TRAINING_DB, q = new URL(request.url).searchParams;
    try {
        await ensureGrowthTables(db);
        if (q.get('view') === 'posts') {
            const days = Math.min(120, Math.max(1, parseInt(q.get('days'), 10) || 14)), from = new Date(Date.now() - (days - 1) * 86400000).toISOString().slice(0, 10);
            const posts = (await db.prepare(`SELECT * FROM growth_posts WHERE day >= ? ORDER BY day DESC, id LIMIT 600`).bind(from).all()).results || [];
            return json({ success: true, days, posts }, 200, noCache);
        }
        if (q.get('view') === 'blog') {
            const articles = (await db.prepare(`SELECT * FROM growth_blog ORDER BY status = 'published', COALESCE(published_at, created_at) DESC LIMIT 300`).all()).results || [];
            return json({ success: true, articles }, 200, noCache);
        }
        return json({ success: false, error: 'Unknown view.' }, 400, noCache);
    } catch (e) { return json({ success: false, error: e.message }, 500, noCache); }
}

export async function onRequestPost({ request, env }) {
    const m = await master(request, env);
    if (m.res) return m.res;
    const db = env.TRAINING_DB, me = m.me;
    let body; try { const t = await request.text(); if (t.length > MAX_BODY) return json({ success: false, error: 'Too large.' }, 413, noCache); body = JSON.parse(t); }
    catch (e) { return json({ success: false, error: 'Invalid request body.' }, 400, noCache); }
    if (!body || typeof body !== 'object') return json({ success: false, error: 'Invalid request body.' }, 400, noCache);
    const id = parseInt(body.id, 10) || 0;
    try {
        await ensureGrowthTables(db);
        if (body.action === 'POST_EDIT') {
            const text = clip(body.text, 3000);
            if (!text) return json({ success: false, error: 'A post needs its text.' }, 400, noCache);
            await db.prepare(`UPDATE growth_posts SET text = ? WHERE id = ?`).bind(text, id).run();
            return json({ success: true }, 200, noCache);
        }
        if (body.action === 'POST_MARK') {
            await db.prepare(`UPDATE growth_posts SET status = ?, posted_at = CASE WHEN ? THEN datetime('now') ELSE NULL END WHERE id = ?`).bind(body.posted ? 'posted' : 'draft', body.posted ? 1 : 0, id).run();
            return json({ success: true }, 200, noCache);
        }
        if (body.action === 'POST_DELETE') { await db.prepare(`DELETE FROM growth_posts WHERE id = ?`).bind(id).run(); return json({ success: true }, 200, noCache); }

        if (body.action === 'BLOG_PREVIEW') {
            const a = body.article || {};
            const ctx = await pageContext(env, request); ctx.preview = true;
            return json({ success: true, html: articlePage(ctx, { title: clip(a.title, 140) || 'Untitled', slug: cleanSlug(a.slug) || 'preview', description: clip(a.description, 300), body: clip(a.body, 30000), status: 'draft', created_at: new Date().toISOString() }) }, 200, noCache);
        }
        if (body.action === 'BLOG_SAVE') {
            const title = clip(body.title, 140), text = clip(body.body, 30000), slug = cleanSlug(body.slug || slugify(title));
            if (!title || !text) return json({ success: false, error: 'An article needs a title and its text.' }, 400, noCache);
            if (!slug) return json({ success: false, error: 'The address is 2 to 60 letters, numbers and dashes.' }, 400, noCache);
            const clash = await db.prepare(`SELECT id FROM growth_blog WHERE slug = ?`).bind(slug).first();
            if (clash && clash.id !== id) return json({ success: false, error: `Another article already uses /blog/${slug}.` }, 409, noCache);
            if (id) await db.prepare(`UPDATE growth_blog SET title = ?, slug = ?, description = ?, body = ?, updated_at = datetime('now') WHERE id = ?`).bind(title, slug, clip(body.description, 300), text, id).run();
            else await db.prepare(`INSERT INTO growth_blog (title, slug, description, body, topic, status, source, updated_at) VALUES (?, ?, ?, ?, 'manual', 'draft', 'manual', datetime('now'))`).bind(title, slug, clip(body.description, 300), text).run();
            await logActivity(db, me.username, me.batchId, 'GROWTH_BLOG_SAVE', { slug });
            return json({ success: true }, 200, noCache);
        }
        const a = await db.prepare(`SELECT * FROM growth_blog WHERE id = ?`).bind(id).first();
        if (!a) return json({ success: false, error: 'No such article.' }, 404, noCache);
        if (body.action === 'BLOG_PUBLISH') {
            const settings = await getSettings(db);
            await publishArticle(env, settings, a.id, baseUrl(settings, request));
            await logActivity(db, me.username, me.batchId, 'GROWTH_BLOG_PUBLISH', { slug: a.slug });
            return json({ success: true }, 200, noCache);
        }
        if (body.action === 'BLOG_UNPUBLISH') { await db.prepare(`UPDATE growth_blog SET status = 'draft', updated_at = datetime('now') WHERE id = ?`).bind(a.id).run(); return json({ success: true }, 200, noCache); }
        if (body.action === 'BLOG_DELETE') { await db.prepare(`DELETE FROM growth_blog WHERE id = ?`).bind(a.id).run(); return json({ success: true }, 200, noCache); }
        return json({ success: false, error: 'Unknown action.' }, 400, noCache);
    } catch (e) { return json({ success: false, error: e.message }, 500, noCache); }
}
