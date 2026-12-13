// 📰 /blog: the published articles (the Auto Marketer's SEO blog, /growth.html → Auto Marketer → Blog), newest first, server-rendered.
import { pageContext, blogIndexPage } from '../_growth-pages.js';

export async function onRequestGet({ request, env }) {
    try {
        const ctx = await pageContext(env, request);
        const rows = (await env.TRAINING_DB.prepare(`SELECT slug, title, description, published_at FROM growth_blog WHERE status = 'published' ORDER BY published_at DESC LIMIT 200`).all()).results || [];
        return new Response(blogIndexPage(ctx, rows), { headers: { 'Content-Type': 'text/html; charset=UTF-8', 'Cache-Control': 'public, max-age=300' } });
    } catch (e) {
        return new Response('The blog could not load. Please try again.', { status: 500, headers: { 'Content-Type': 'text/plain; charset=UTF-8', 'Cache-Control': 'no-store' } });
    }
}
