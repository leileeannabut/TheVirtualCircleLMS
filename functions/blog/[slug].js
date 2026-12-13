// 📰 /blog/<slug>: one published article, server-rendered with Article + BreadcrumbList JSON-LD. A draft or unknown slug is a 404.
import { cleanSlug } from '../_growth.js';
import { pageContext, articlePage } from '../_growth-pages.js';

export async function onRequestGet({ request, env, params }) {
    const slug = cleanSlug(params.slug);
    try {
        const ctx = await pageContext(env, request);
        const a = slug && await env.TRAINING_DB.prepare(`SELECT * FROM growth_blog WHERE slug = ? AND status = 'published'`).bind(slug).first();
        if (!a) return new Response(`<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><meta name="robots" content="noindex"><title>Article not found</title></head><body style="font-family:system-ui,sans-serif;padding:40px;color:#0f1b4d"><h1>This article isn't available</h1><p><a href="/blog">All articles</a></p></body></html>`,
            { status: 404, headers: { 'Content-Type': 'text/html; charset=UTF-8', 'Cache-Control': 'no-store' } });
        return new Response(articlePage(ctx, a), { headers: { 'Content-Type': 'text/html; charset=UTF-8', 'Cache-Control': 'public, max-age=300' } });
    } catch (e) {
        return new Response('The article could not load. Please try again.', { status: 500, headers: { 'Content-Type': 'text/plain; charset=UTF-8', 'Cache-Control': 'no-store' } });
    }
}
