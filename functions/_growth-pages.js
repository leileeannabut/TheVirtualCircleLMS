// 🌐 Growth: the public pages, put together (not a routed endpoint). The routes are thin: functions/go/[slug].js, blog/index.js,
// blog/[slug].js, about.js, index.js and start.js call these.
//
//   pageContext(env, request)        { base, settings, programs, offer, codes } for one page
//   funnelPage(ctx, funnel)          a Funnel Designer page (also the editor's live preview, ctx.preview)
//   aboutPage(ctx)                   /about: the crawlable About / Programs / FAQ knowledge page, with quotable facts
//   blogIndexPage(ctx, articles)     /blog
//   articlePage(ctx, article)        /blog/<slug>
//   rewriteHead(ctx, res, page)      the landing page and the quiz (static files) with the SEO head added on the way out
import { getSettings, baseUrl, programs, activeOffer, esc, peso } from './_growth.js';
import { shell, headTags, funnelBody, LEAD_SCRIPT, orgLd, siteLd, coursesLd, faqLd, articleLd, articleBody, suiteAnchor, fmtDate, fullWas } from './_growth-render.js';
import { KEY_FACTS, FAQS, SITE_NAME, TAGLINE } from './_growth-facts.js';
import { suiteSlug } from './_growth-suites.js';

export async function pageContext(env, request) {
    const db = env.TRAINING_DB;
    const [settings, progs, offer] = await Promise.all([getSettings(db), programs(db), activeOffer(db)]);
    return { base: baseUrl(settings, request), settings, programs: progs, offer, codes: new Set() };
}

// The same for the two busiest pages (/ and /start), which only need it for their <head>: kept in memory, so a visitor never waits for
// the database when this copy of the site has answered before. Over a minute old, it is read again behind the visitor's back.
// A fresh copy of the site (Cloudflare starts many a day) begins from the one in COURSE_KV, written only when something in it changed.
let kept = null;
const HEAD_KEY = 'growth:head-context:1';
export async function headContext({ request, env, waitUntil }) {
    const db = env.TRAINING_DB, kv = env.COURSE_KV, later = (p) => { p = p.catch(() => {}); if (waitUntil) waitUntil(p); };
    const read = () => pageContext(env, null).then((ctx) => {
        const text = JSON.stringify({ ...ctx, codes: undefined }), was = kept && kept.db === db ? kept.text : '';
        kept = { db, at: Date.now(), ctx, text };
        if (kv && text !== was) later(kv.get(HEAD_KEY).then((t) => t === text ? null : kv.put(HEAD_KEY, text, { expirationTtl: 86400 })));
        return ctx;
    });
    let ctx = kept && kept.db === db && Date.now() - kept.at < 3600000 ? kept.ctx : null;
    if (!ctx && kv) try {
        const text = await kv.get(HEAD_KEY);
        if (text) { ctx = JSON.parse(text); kept = { db, at: Date.now(), ctx, text }; later(read()); }
    } catch (e) { ctx = null; }
    if (!ctx) ctx = await read();
    else if (Date.now() - kept.at > 60000) { kept.at = Date.now(); later(read()); }
    return { ...ctx, base: baseUrl(ctx.settings, request), codes: new Set() };
}

// the referral codes a funnel's promo blocks name, that still work (the code's owner is a paying member)
export async function loadCodes(env, ctx, blocks) {
    const want = [...new Set((blocks || []).filter((b) => b.type === 'promo' && b.mode === 'referral' && b.code).map((b) => b.code))];
    for (const c of want) {
        try {
            const r = await env.TRAINING_DB.prepare(`SELECT 1 FROM referral_codes rc WHERE rc.code = ? AND EXISTS (SELECT 1 FROM payments p WHERE p.username = rc.username
                AND p.status = 'Verified' AND p.amount > 0 AND p.method <> 'Promo')`).bind(c).first();
            if (r) ctx.codes.add(c);
        } catch (e) { /* no referral tables yet */ }
    }
}

export function funnelPage(ctx, f) {
    const { banner, body } = funnelBody(ctx, f);
    const blocks = f.blocks || [];
    const ldList = [orgLd(ctx), { '@type': 'WebPage', name: f.seo_title || f.title, url: ctx.base + '/go/' + f.slug, isPartOf: { '@id': ctx.base + '/#website' } }];
    const faqs = blocks.filter((b) => b.type === 'faq').flatMap((b) => (b.items || []).map((i) => ({ q: i.a, a: i.b }))).filter((x) => x.q && x.a);
    if (faqs.length) ldList.push(faqLd(faqs));
    const pb = blocks.find((b) => b.type === 'programs');
    if (pb) { const all = ctx.programs.suites; ldList.push(coursesLd(ctx, pb.keys && pb.keys.length ? pb.keys.map((k) => all.find((s) => s.key === k)).filter(Boolean) : all)); }
    const hero = blocks.find((b) => b.type === 'hero');
    return shell(ctx, { title: f.seo_title || `${f.title} · ${ctx.settings.site_name || SITE_NAME}`, description: f.seo_desc || (hero && hero.sub) || ctx.settings.default_description,
        path: '/go/' + f.slug, ld: ldList, noindex: ctx.preview || f.status !== 'published', banner, step: ctx.preview ? '' : 'funnel_view', src: 'funnel-' + f.slug, campaign: 'funnel-' + f.slug,
        scripts: LEAD_SCRIPT }, body);
}

export function aboutPage(ctx) {
    const s = ctx.settings, name = s.site_name || SITE_NAME, suites = ctx.programs.suites;
    const full = ctx.programs.full && ctx.programs.full.php ? `<p><b>Full Suite</b> (every Suite with one payment): ${esc(peso(ctx.programs.full.php))}${fullWas(ctx.programs.full)}.</p>` : '';
    const body = `<section class="g-hero"><div class="gw"><span class="g-kicker" style="color:#f5b915">About · Programs · FAQ</span><h1>${esc(name)}</h1><p class="sub">${esc(TAGLINE)}</p>
<div style="display:flex;gap:10px;flex-wrap:wrap"><a class="g-btn gold" href="/start" data-carry>Find my VA path</a><a class="g-btn line" style="color:#fff;box-shadow:inset 0 0 0 2px rgba(255,255,255,.5)" href="/registration.html" data-carry>Register</a></div></div></section>
<section class="g-sec"><div class="gw"><h2 id="facts">Key facts</h2><ul class="g-facts">${KEY_FACTS.map((f) => `<li>${esc(f)}</li>`).join('')}</ul></div></section>
<section class="g-sec alt"><div class="gw"><h2 id="programs">Programs (Suites)</h2><p>Each niche is a Suite: lessons, story videos and practice activities with instant feedback. Pay per Suite, or unlock them all with the Full Suite.</p>
<div class="g-grid">${suites.map((x) => `<article class="g-card" id="${esc(suiteAnchor(x.key))}"><h3><a href="/suites/${esc(suiteSlug(x))}" style="color:#0f1b4d">${esc(x.name)}</a></h3><p>${esc(x.about)}</p>${x.learn && x.learn.length ? `<ul style="margin:10px 0 0;padding-left:18px;color:#434d74;font-size:14.5px">${x.learn.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>` : ''}${x.php ? `<div class="g-price">${esc(peso(x.php))}${x.phpWas ? ` <s>${esc(peso(x.phpWas))}</s>` : ''}</div>` : ''}</article>`).join('')}</div>${full}</div></section>
<section class="g-sec"><div class="gw"><h2 id="faq">Frequently asked questions</h2><div class="g-faq">${FAQS.map((f) => `<details open><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}</div></div></section>
<section class="g-sec g-final"><div class="gw"><h2>Start your VA career at your own pace</h2><p>Answer 3 quick questions and see the Suite that fits you.</p><a class="g-btn gold" href="/start" data-carry>Take the quiz</a></div></section>`;
    return shell(ctx, { title: `About ${name}: programs, prices and FAQ`, description: `What ${name} is, every training Suite it offers, how payment, feedback and certificates work, and answers to common questions.`,
        path: '/about', ld: [orgLd(ctx), siteLd(ctx), coursesLd(ctx, suites), faqLd(FAQS)] }, body);
}

export function blogIndexPage(ctx, articles) {
    const name = ctx.settings.site_name || SITE_NAME;
    const list = articles.length ? articles.map((a) => `<article class="g-card"><h3><a href="/blog/${esc(a.slug)}" style="color:#0f1b4d;text-decoration:none">${esc(a.title)}</a></h3><p>${esc(a.description || '')}</p><p class="g-meta" style="margin:8px 0 0">${esc(fmtDate(a.published_at))}</p></article>`).join('')
        : '<p>New articles are on their way.</p>';
    const body = `<section class="g-hero" style="padding:40px 0 34px"><div class="gw"><span class="g-kicker" style="color:#f5b915">Blog</span><h1>Virtual assistant careers and skills</h1><p class="sub">Practical guides to legal and executive VA work, and how to train for it at your own pace.</p></div></section>
<section class="g-sec"><div class="gw"><div class="g-grid">${list}</div></div></section>`;
    return shell(ctx, { title: `Blog · ${name}`, description: 'Guides to virtual assistant work: legal VA niches, the skills that matter and how to train for them.', path: '/blog',
        ld: [orgLd(ctx), { '@type': 'Blog', name: `${name} blog`, url: ctx.base + '/blog', blogPost: articles.slice(0, 30).map((a) => ({ '@type': 'BlogPosting', headline: a.title, url: ctx.base + '/blog/' + a.slug, datePublished: a.published_at })) }] }, body);
}

export function articlePage(ctx, a) {
    return shell(ctx, { title: `${a.title} · ${ctx.settings.site_name || SITE_NAME}`, description: a.description, path: '/blog/' + a.slug, type: 'article', noindex: ctx.preview || a.status !== 'published',
        ld: [orgLd(ctx), articleLd(ctx, a), { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Blog', item: ctx.base + '/blog' }, { '@type': 'ListItem', position: 2, name: a.title, item: ctx.base + '/blog/' + a.slug }] }] },
        articleBody(ctx, a));
}

// The landing page (/) and the quiz (/start) are static files: their own <title> and description stay, and the canonical link,
// Open Graph, Twitter, verification metas and JSON-LD are added (any og:/twitter: tags already there are replaced).
export function rewriteHead(ctx, res, page) {
    if (typeof HTMLRewriter === 'undefined' || !/text\/html/i.test(res.headers.get('Content-Type') || '')) return res;
    const tags = headTags(ctx, page).split('\n').filter((t) => !/^<title>|^<meta name="description"|^<meta name="keywords"/.test(t) || page.replaceTitle).join('\n');
    let rw = new HTMLRewriter()
        .on('meta[property^="og:"], meta[name^="twitter:"], link[rel="canonical"], meta[name="google-site-verification"], meta[name="msvalidate.01"]', { element(e) { e.remove(); } })
        .on('head', { element(e) { e.append(tags, { html: true }); } });
    if (page.replaceTitle) rw = rw.on('title', { element(e) { e.remove(); } }).on('meta[name="description"]', { element(e) { e.remove(); } });
    const out = rw.transform(res);
    const h = new Response(out.body, out);
    h.headers.delete('Content-Length');
    return h;
}

// (no FAQPage here: the home page's own FAQ is different text; the FAQPage is on /about, where its questions are shown)
export const homeLd = (ctx) => [orgLd(ctx), siteLd(ctx), coursesLd(ctx, ctx.programs.suites)];
export const startLd = (ctx) => [orgLd(ctx), coursesLd(ctx, ctx.programs.suites)];
