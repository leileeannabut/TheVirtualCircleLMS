// 🧲 /go/<slug>: a published Growth funnel page (built in /growth.html → Funnels), rendered on the server so search engines and AI
// crawlers read all of it. It counts the VCFunnel step funnel_view with src = funnel-<slug> (funnel.js data-src), and its buttons
// carry the visitor's ref / utm_* tags plus utm_campaign=funnel-<slug> (VCFunnel.carry). A draft or unknown slug is a 404.
import { cleanSlug, esc } from '../_growth.js';
import { pageContext, loadCodes, funnelPage } from '../_growth-pages.js';

const html = (body, status, extra = {}) => new Response(body, { status, headers: { 'Content-Type': 'text/html; charset=UTF-8', ...extra } });

export async function onRequestGet({ request, env, params }) {
    const slug = cleanSlug(params.slug);
    try {
        const ctx = await pageContext(env, request);
        const f = slug && await env.TRAINING_DB.prepare(`SELECT * FROM growth_funnels WHERE slug = ? AND status = 'published'`).bind(slug).first();
        if (!f) return html(`<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><meta name="robots" content="noindex"><title>Page not found</title></head><body style="font-family:system-ui,sans-serif;padding:40px;color:#0f1b4d"><h1>This page isn't available</h1><p><a href="/start">Find your VA path</a> · <a href="/">Main page</a></p></body></html>`, 404, { 'Cache-Control': 'no-store' });
        try { f.blocks = JSON.parse(f.blocks || '[]'); } catch (e) { f.blocks = []; }
        await loadCodes(env, ctx, f.blocks);
        return html(funnelPage(ctx, f), 200, { 'Cache-Control': 'public, max-age=300' });
    } catch (e) {
        return html(`<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>Try again</title></head><body><p>This page could not load (${esc(e.message)}). <a href="/start">Find your VA path</a></p></body></html>`, 500, { 'Cache-Control': 'no-store' });
    }
}
