// 🤖 /robots.txt, made from Growth → SEO & AI search: public pages open, member / admin pages and /api/ closed, the AI crawlers
// allowed or not (ai_crawlers), and the sitemap's address on the canonical URL (functions/_growth-seo.js robotsTxt).
import { crawlData, textResponse } from './_growth-crawl.js';
import { robotsTxt } from './_growth-seo.js';

export async function onRequestGet({ request, env }) {
    try {
        const { ctx } = await crawlData(env, request);
        return textResponse(robotsTxt(ctx), 'text/plain');
    } catch (e) {
        return textResponse(`User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ${new URL(request.url).origin}/sitemap.xml\n`, 'text/plain');
    }
}
