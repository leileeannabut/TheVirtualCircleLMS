// 🗺 /sitemap.xml: the public pages, every published Growth funnel (/go/<slug>) and blog article (/blog/<slug>), on the canonical
// URL (functions/_growth-seo.js sitemapXml). No member or admin page is ever listed.
import { crawlData } from './_growth-crawl.js';
import { sitemapXml } from './_growth-seo.js';

export async function onRequestGet({ request, env }) {
    try {
        const { ctx, funnels, articles } = await crawlData(env, request);
        return new Response(sitemapXml(ctx, funnels, articles), { headers: { 'Content-Type': 'application/xml; charset=UTF-8', 'Cache-Control': 'public, max-age=900' } });
    } catch (e) {
        return new Response('The sitemap could not be made just now.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=UTF-8', 'Retry-After': '600' } });
    }
}
