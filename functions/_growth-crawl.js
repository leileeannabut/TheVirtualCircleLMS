// 🔎 Growth: what the crawler files list (not a routed endpoint): the page context plus the published funnels and articles.
// Used by robots.txt.js, sitemap.xml.js, llms.txt.js and llms-full.txt.js.
import { pageContext } from './_growth-pages.js';

export async function crawlData(env, request, { bodies = false } = {}) {
    const ctx = await pageContext(env, request), db = env.TRAINING_DB;
    const funnels = (await db.prepare(`SELECT slug, title, seo_desc, updated_at, published_at FROM growth_funnels WHERE status = 'published' ORDER BY published_at DESC`).all()).results || [];
    const articles = (await db.prepare(`SELECT slug, title, description, ${bodies ? 'body, ' : ''}updated_at, published_at FROM growth_blog WHERE status = 'published' ORDER BY published_at DESC LIMIT ${bodies ? 200 : 1000}`).all()).results || [];
    return { ctx, funnels, articles };
}
export const textResponse = (body, type) => new Response(body, { headers: { 'Content-Type': type + '; charset=UTF-8', 'Cache-Control': 'public, max-age=900', 'X-Robots-Tag': 'noindex' } });
