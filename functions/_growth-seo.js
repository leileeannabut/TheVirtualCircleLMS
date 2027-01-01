// 🔎 Growth: the crawler files (not a routed endpoint). The routes robots.txt.js, sitemap.xml.js, llms.txt.js and llms-full.txt.js
// call these; the site address is the canonical URL setting, else the address the request came in on.
//
//   robotsTxt(ctx)      everything public allowed, the member / admin pages and /api/ kept out, the AI crawlers allowed (or not:
//                       settings.ai_crawlers), and the sitemap's address
//   sitemapXml(ctx, …)  the public pages, the published funnels and blog articles (never a member or admin page)
//   llmsTxt(ctx, …)     /llms.txt (llmstxt.org): what the platform is, its programs, its pages, in short
//   llmsFullTxt(ctx, …) /llms-full.txt: the same with every FAQ answer and every article's text
import { peso } from './_growth.js';
import { KEY_FACTS, FAQS, SITE_NAME, TAGLINE } from './_growth-facts.js';
import { plainText, fullWas } from './_growth-render.js';
import { suiteSlug, suitePaths } from './_growth-suites.js';

// the pages a crawler has no business in (member and admin pages, sign-in, the API). The administrators' sign-in is NOT listed:
// robots.txt is public, and naming it here would point at it. It is kept out of search by a noindex header instead (_middleware.js).
export const PRIVATE_PATHS = ['/api/', '/core', '/system', '/progress', '/attendance', '/referrals', '/growth', '/visitors', '/community-admin', '/programs', '/simulators', '/flashcards', '/decks/',
    '/trainee-login', '/paid', '/certificate', '/attendance-sync.gs', '/offline.html'];
// The AI and AI-search crawlers (OpenAI, Anthropic, Google's AI training, Perplexity, Microsoft, Apple, Meta, Amazon, Common Crawl, …)
export const AI_BOTS = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'anthropic-ai', 'Google-Extended', 'GoogleOther',
    'PerplexityBot', 'Perplexity-User', 'Bingbot', 'Applebot', 'Applebot-Extended', 'meta-externalagent', 'Amazonbot', 'CCBot', 'cohere-ai', 'DuckAssistBot', 'MistralAI-User', 'YouBot'];
// the public pages, for the sitemap (path, how often it changes, priority)
export const PUBLIC_PAGES = [['/', 'weekly', '1.0'], ['/start', 'weekly', '0.9'], ['/about', 'weekly', '0.9'], ['/blog', 'daily', '0.7'], ['/registration.html', 'monthly', '0.5'],
    // 🌐 The Circle (the free community): its public pages
    ['/community.html', 'weekly', '0.8'], ['/join-circle.html', 'monthly', '0.7'], ['/jobs.html', 'daily', '0.8'], ['/red-flags.html', 'weekly', '0.7'], ['/hire.html', 'monthly', '0.7'], ['/law-firms.html', 'monthly', '0.8']];

export function robotsTxt(ctx) {
    const dis = PRIVATE_PATHS.map((p) => `Disallow: ${p}`).join('\n');
    const lines = [`# ${ctx.settings.site_name || SITE_NAME}`, '', 'User-agent: *', 'Allow: /', dis, ''];
    if (ctx.settings.ai_crawlers) {
        lines.push('# AI assistants and AI search may read and cite the public pages (/llms.txt summarises the site).');
        for (const b of AI_BOTS) lines.push(`User-agent: ${b}`);
        lines.push('Allow: /', dis, '');
    } else {
        lines.push('# AI crawlers are not allowed (Growth → SEO & AI search → Allow AI crawlers is off).');
        for (const b of AI_BOTS.filter((x) => !['Bingbot', 'Applebot'].includes(x))) lines.push(`User-agent: ${b}`);
        lines.push('Disallow: /', '');
    }
    lines.push(`Sitemap: ${ctx.base}/sitemap.xml`, '');
    return lines.join('\n');
}

const xesc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const isoDay = (t) => { const d = Date.parse(String(t || '').replace(' ', 'T') + (/[zZ]|[+-]\d\d:?\d\d$/.test(String(t || '')) ? '' : 'Z')); return Number.isFinite(d) ? new Date(d).toISOString().slice(0, 10) : null; };
export function sitemapXml(ctx, funnels, articles) {
    const u = (path, mod, freq, pri) => `<url><loc>${xesc(ctx.base + path)}</loc>${mod ? `<lastmod>${mod}</lastmod>` : ''}<changefreq>${freq}</changefreq><priority>${pri}</priority></url>`;
    const newest = articles.length ? isoDay(articles[0].published_at) : null;
    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[
        ...PUBLIC_PAGES.map(([p, f, pr]) => u(p, p === '/blog' ? newest : null, f, pr)),
        ...suitePaths(ctx.programs.suites).map((p) => u(p, null, 'weekly', '0.9')),
        ...funnels.map((f) => u('/go/' + f.slug, isoDay(f.updated_at || f.published_at), 'weekly', '0.8')),
        ...articles.map((a) => u('/blog/' + a.slug, isoDay(a.updated_at || a.published_at), 'monthly', '0.6'))].join('\n')}\n</urlset>\n`;
}

function programsList(ctx) {
    return ctx.programs.suites.map((s) => `- [${s.name}](${ctx.base}/suites/${suiteSlug(s)}): ${s.about}${s.php ? ` Price: ${peso(s.php)} per Suite.` : ''}`).join('\n');
}
export function llmsTxt(ctx, funnels, articles) {
    const name = ctx.settings.site_name || SITE_NAME, b = ctx.base;
    return [`# ${name}`, '', `> ${TAGLINE}`, '', ...KEY_FACTS.map((f) => `- ${f}`), '',
        '## Programs', '', programsList(ctx) || '- The Suites are listed at ' + b + '/about', ctx.programs.full && ctx.programs.full.php ? `- Full Suite: every Suite with one payment, ${peso(ctx.programs.full.php)}${fullWas(ctx.programs.full)}.` : '', '',
        '## Pages', '', `- [Home](${b}/): the main page`, `- [Find your VA path](${b}/start): a 3-question quiz that recommends a Suite, with its price`,
        `- [About, programs and FAQ](${b}/about): the facts, every Suite and the common questions`, `- [Blog](${b}/blog): guides to virtual assistant work and training`,
        `- [Register](${b}/registration.html): create a trainee account`,
        ...(funnels.length ? ['', '## Landing pages', '', ...funnels.map((f) => `- [${f.title}](${b}/go/${f.slug})${f.seo_desc ? ': ' + f.seo_desc : ''}`)] : []),
        ...(articles.length ? ['', '## Articles', '', ...articles.slice(0, 50).map((a) => `- [${a.title}](${b}/blog/${a.slug})${a.description ? ': ' + a.description : ''}`)] : []),
        '', '## Optional', '', `- [Full text for language models](${b}/llms-full.txt): every FAQ answer and article in full`, ''].filter((l) => l !== null).join('\n');
}
export function llmsFullTxt(ctx, funnels, articles) {
    const head = llmsTxt(ctx, funnels, []).replace(/\n## Optional[\s\S]*$/, '');
    const suites = ctx.programs.suites.map((s) => `### ${s.name}\n\n${s.about}${s.learn && s.learn.length ? '\n\nWhat it teaches:\n' + s.learn.map((l) => `- ${l}`).join('\n') : ''}${s.php ? `\n\nPrice: ${peso(s.php)}${s.phpWas ? ` (was ${peso(s.phpWas)})` : ''}.` : ''}`).join('\n\n');
    return [head, '', '## Program details', '', suites, '', '## Frequently asked questions', '', ...FAQS.map((f) => `### ${f.q}\n\n${f.a}\n`),
        ...(articles.length ? ['## Articles', '', ...articles.map((a) => `### ${a.title}\n\nURL: ${ctx.base}/blog/${a.slug}\n\n${plainText(a.body)}\n`)] : []), ''].join('\n');
}

// /feed.xml: the newest 50 articles
export function rssXml(ctx, articles) {
    const name = xesc(ctx.settings.site_name || SITE_NAME), at = (t) => new Date(String(t || '').replace(' ', 'T') + (/[zZ]$/.test(String(t || '')) ? '' : 'Z')).toUTCString();
    return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${name}</title><link>${xesc(ctx.base)}/blog</link><description>${xesc(ctx.settings.default_description)}</description><language>en</language><atom:link href="${xesc(ctx.base)}/feed.xml" rel="self" type="application/rss+xml"/>\n${articles.slice(0, 50).map((a) =>
        `<item><title>${xesc(a.title)}</title><link>${xesc(ctx.base)}/blog/${a.slug}</link><guid isPermaLink="true">${xesc(ctx.base)}/blog/${a.slug}</guid><description>${xesc(a.description || '')}</description><pubDate>${at(a.published_at)}</pubDate></item>`).join('\n')}\n</channel></rss>\n`;
}
