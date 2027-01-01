// 🎓 /suites/<slug>: one Suite's public page (functions/_growth-suites.js). An address that is no Suite goes to the list of them.
import { pageContext } from '../_growth-pages.js';
import { suitePage, suiteSlug, lessonsOf } from '../_growth-suites.js';

export async function onRequestGet({ request, env, params }) {
    try {
        const ctx = await pageContext(env, request), s = ctx.programs.suites.find((x) => suiteSlug(x) === String(params.slug || '').toLowerCase());
        if (!s) return new Response(null, { status: 302, headers: { Location: '/suites' } });
        const arts = (await env.TRAINING_DB.prepare(`SELECT slug, title FROM growth_blog WHERE status = 'published' AND topic LIKE ? ORDER BY published_at DESC LIMIT 6`).bind(s.key + '|%').all()).results || [];
        return new Response(suitePage(ctx, s, await lessonsOf(env, new URL(request.url).origin, s.key), arts), { headers: { 'Content-Type': 'text/html; charset=UTF-8', 'Cache-Control': 'public, max-age=600' } });
    } catch (e) { return new Response('This page could not load. Please try again.', { status: 500, headers: { 'Content-Type': 'text/plain; charset=UTF-8', 'Cache-Control': 'no-store' } }); }
}
