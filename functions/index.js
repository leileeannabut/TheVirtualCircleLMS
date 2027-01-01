// 🏠 / (the landing page, index.html): served as it is, with the SEO head added on the way out (canonical, Open Graph, Twitter,
// Search Console / Bing verification metas, EducationalOrganization + WebSite + Course list JSON-LD; the title and description
// from Growth → SEO). Any trouble: the page exactly as the file is.
import { headContext, rewriteHead, homeLd } from './_growth-pages.js';

export async function onRequestGet({ request, env, next, waitUntil }) {
    const res = await next();
    if (res.status !== 200) return res;
    try {
        const ctx = await headContext({ request, env, waitUntil });
        return rewriteHead(ctx, res, { path: '/', ld: homeLd(ctx), replaceTitle: true });
    } catch (e) { return res; }
}
