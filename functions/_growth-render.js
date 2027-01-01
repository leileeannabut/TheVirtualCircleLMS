// 🎨 Growth: the public pages' HTML, rendered on the server so search engines and AI crawlers read the whole page without
// running JavaScript (not a routed endpoint). Every value from the database is escaped here (esc) before it is written.
//
//   headTags(ctx, page)        <title>, description, canonical, Open Graph, Twitter, verification metas and JSON-LD
//   shell(ctx, page, body)     a whole public page in the TVC look (navy / blue / gold / lilac), with the site's header and footer
//   funnelBody(ctx, f)         a Funnel Designer page's blocks (BLOCK_TYPES)
//   cleanBlocks(list)          a funnel's blocks from the editor, checked and cut to size (→ { blocks } or { error })
//   article / richText         a blog article and its body (a small, safe text format: ## heading, - list, blank line = paragraph)
//   orgLd / siteLd / coursesLd / faqLd / articleLd   the schema.org JSON-LD objects
//
// ctx = { base, settings, programs: { suites, full }, offer (activeOffer), preview }
import { esc, absUrl, peso, clip } from './_growth.js';
import { SITE_NAME, TAGLINE, FAQS } from './_growth-facts.js';
import { suiteSlug } from './_growth-suites.js';

const ld = (obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`;

/* ------------------------------------------------------------------ JSON-LD */
export const orgLd = (ctx) => ({ '@type': 'EducationalOrganization', '@id': ctx.base + '/#org', name: ctx.settings.site_name || SITE_NAME, url: ctx.base + '/',
    logo: absUrl(ctx.base, '/img/virtual-circle-round.png'), description: ctx.settings.default_description, slogan: TAGLINE,
    knowsAbout: ['Virtual assistant training', 'Legal virtual assistant', 'Personal injury case management', 'Medical records summaries', 'Executive assistant skills', 'Calendaring and docketing'] });
export const siteLd = (ctx) => ({ '@type': 'WebSite', '@id': ctx.base + '/#website', name: ctx.settings.site_name || SITE_NAME, url: ctx.base + '/',
    description: ctx.settings.default_description, publisher: { '@id': ctx.base + '/#org' }, inLanguage: 'en' });
export function courseLd(ctx, s) {
    const c = { '@type': 'Course', name: s.name, description: s.about, url: ctx.base + '/suites/' + suiteSlug(s),
        provider: { '@type': 'EducationalOrganization', name: ctx.settings.site_name || SITE_NAME, sameAs: ctx.base + '/' },
        hasCourseInstance: { '@type': 'CourseInstance', courseMode: 'Online', courseWorkload: 'Self-paced' }, inLanguage: 'en' };
    if (s.php) c.offers = { '@type': 'Offer', category: 'Paid', price: (s.php / 100).toFixed(2), priceCurrency: 'PHP', url: ctx.base + '/start' };
    return c;
}
export const coursesLd = (ctx, suites) => ({ '@type': 'ItemList', name: 'Training Suites', itemListElement: (suites || []).map((s, i) => ({ '@type': 'ListItem', position: i + 1, item: courseLd(ctx, s) })) });
export const faqLd = (items) => ({ '@type': 'FAQPage', mainEntity: items.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) });
export const articleLd = (ctx, a) => ({ '@type': 'Article', headline: a.title, description: a.description || '', datePublished: a.published_at || a.created_at,
    dateModified: a.updated_at || a.published_at || a.created_at, mainEntityOfPage: ctx.base + '/blog/' + a.slug, image: absUrl(ctx.base, ctx.settings.share_image || '/img/virtual-circle-logo.jpg'),
    author: { '@type': 'Organization', name: ctx.settings.site_name || SITE_NAME, url: ctx.base + '/' }, publisher: { '@id': ctx.base + '/#org' } });
export const suiteAnchor = (key) => 'suite-' + String(key || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/* ------------------------------------------------------------------ the <head> */
// page = { title, description, path, type ('website' | 'article'), image, noindex, ld: [objects], keywords }
export function headTags(ctx, page) {
    const s = ctx.settings, url = ctx.base + (page.path || '/'), img = absUrl(ctx.base, page.image || s.share_image || '/img/share-card.jpg');
    const title = page.title || s.default_title, desc = page.description || s.default_description;
    const t = [
        `<title>${esc(title)}</title>`,
        `<meta name="description" content="${esc(desc)}">`,
        page.keywords !== false && s.keywords ? `<meta name="keywords" content="${esc(page.keywords || s.keywords)}">` : '',
        `<link rel="canonical" href="${esc(url)}">`,
        page.noindex ? `<meta name="robots" content="noindex, nofollow">` : `<meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large">`,
        `<meta property="og:site_name" content="${esc(s.site_name || SITE_NAME)}">`,
        `<meta property="og:type" content="${page.type === 'article' ? 'article' : 'website'}">`,
        `<meta property="og:title" content="${esc(title)}">`,
        `<meta property="og:description" content="${esc(desc)}">`,
        `<meta property="og:url" content="${esc(url)}">`,
        `<meta property="og:image" content="${esc(img)}">`,
        /\/img\/share-card\.jpg$/.test(img) ? `<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">` : '',
        `<meta property="og:locale" content="en_US">`,
        `<meta name="twitter:card" content="summary_large_image">`,
        `<meta name="twitter:title" content="${esc(title)}">`,
        `<meta name="twitter:description" content="${esc(desc)}">`,
        `<meta name="twitter:image" content="${esc(img)}">`,
        s.google_verification ? `<meta name="google-site-verification" content="${esc(s.google_verification)}">` : '',
        s.bing_verification ? `<meta name="msvalidate.01" content="${esc(s.bing_verification)}">` : '',
        `<link rel="alternate" type="text/plain" title="LLM summary" href="${esc(ctx.base)}/llms.txt">`,
        page.ld && page.ld.length ? ld({ '@context': 'https://schema.org', '@graph': page.ld }) : ''
    ];
    return t.filter(Boolean).join('\n');
}

/* ------------------------------------------------------------------ the page shell */
const CSS = `
*,*::before,*::after{box-sizing:border-box}
html,body{margin:0;overflow-x:hidden}
body{font-family:'Plus Jakarta Sans',system-ui,-apple-system,Segoe UI,sans-serif;color:#16214f;background:#fff;font-size:16.5px;line-height:1.6}
a{color:#2545d3}
.gw{width:100%;max-width:1080px;margin:0 auto;padding:0 16px}
.gh{position:sticky;top:0;z-index:20;background:linear-gradient(90deg,#0a1442,#0f1b4d 55%,#182a7a);color:#fff;box-shadow:0 1px 0 rgba(245,185,21,.45)}
.gh .gw{display:flex;align-items:center;gap:10px;min-height:60px}
.gh-brand{display:flex;align-items:center;gap:10px;text-decoration:none;color:#fff;min-width:0}
.gh-brand img{width:36px;height:36px;border-radius:50%;flex:none}
.gh-brand span{display:flex;flex-direction:column;line-height:1.05;min-width:0}
.gh-brand small{font:700 10px 'Plus Jakarta Sans',sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#f5b915;white-space:nowrap}
.gh-brand b{font:800 17px Outfit,sans-serif;white-space:nowrap}
.gh nav{margin-left:auto;display:flex;gap:6px;align-items:center}
.gh nav a{text-decoration:none;font-weight:700;font-size:13.5px;padding:8px 12px;border-radius:999px;white-space:nowrap;color:#fff}
.gh nav a.ghost{box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.28)}
.gh nav a.gold{background:#f5b915;color:#0f1b4d}
@media (max-width:560px){.gh nav a.hide-sm{display:none}}
.g-sec{padding:44px 0}
.g-sec.alt{background:#f6f3ff}
.g-kicker{display:inline-block;font-size:12.5px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:#5b3fc4;margin-bottom:6px}
h1,h2,h3{font-family:Outfit,'Plus Jakarta Sans',sans-serif;color:#0f1b4d;letter-spacing:-.01em;line-height:1.15}
h1{font-size:clamp(30px,5.4vw,52px);margin:0 0 14px}
h2{font-size:clamp(24px,3.6vw,34px);margin:0 0 14px}
h3{font-size:19px;margin:0 0 6px}
.g-hero{background:radial-gradient(1200px 500px at 85% -10%,rgba(91,63,196,.55),transparent 60%),linear-gradient(135deg,#0a1442,#0f1b4d 50%,#2545d3);color:#fff;padding:56px 0 52px}
.g-hero h1{color:#fff}.g-hero h1 em{font-style:normal;color:#f5b915}
.g-hero p.sub{font-size:clamp(17px,2.2vw,20px);color:#dfe5ff;max-width:720px;margin:0 0 22px}
.g-btn{display:inline-flex;align-items:center;gap:8px;padding:14px 22px;border-radius:14px;font-weight:800;font-size:16px;text-decoration:none;border:0;cursor:pointer;font-family:inherit}
.g-btn.gold{background:#f5b915;color:#0f1b4d;box-shadow:0 12px 24px -12px rgba(245,185,21,.8)}
.g-btn.navy{background:#0f1b4d;color:#fff}
.g-btn.line{background:transparent;color:#0f1b4d;box-shadow:inset 0 0 0 2px #0f1b4d}
.g-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:14px}
.g-card{background:#fff;border:1px solid #e4e2f0;border-radius:16px;padding:18px;box-shadow:0 1px 2px rgba(15,27,77,.05)}
.g-card p{margin:0;color:#434d74;font-size:15px}
.g-list{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:10px}
.g-list li{position:relative;padding:12px 14px 12px 42px;background:#fff;border:1px solid #e4e2f0;border-radius:14px;font-weight:600}
.g-list li::before{content:"✓";position:absolute;left:14px;top:11px;width:20px;height:20px;border-radius:50%;background:#2545d3;color:#fff;font-size:12px;display:grid;place-items:center}
.g-quote{font-size:16px;color:#16214f;margin:0 0 10px}.g-quote+b{color:#5b3fc4;font-size:14px}
.g-price{display:flex;align-items:baseline;gap:8px;margin:10px 0 0;font-weight:800;color:#0f1b4d}.g-price s{color:#8a90ad;font-weight:600}
.g-faq details{background:#fff;border:1px solid #e4e2f0;border-radius:14px;margin:0 0 10px;padding:0 18px}
.g-faq summary{cursor:pointer;font-weight:800;color:#0f1b4d;padding:16px 0;list-style:none}
.g-faq summary::-webkit-details-marker{display:none}
.g-faq details[open] summary{color:#2545d3}
.g-faq details p{margin:0 0 16px;color:#434d74}
.g-promo{background:linear-gradient(90deg,#0f1b4d,#2545d3);color:#fff;text-align:center;padding:12px 16px;font-weight:700}
.g-promo b{color:#f5b915}.g-promo .cd{display:inline-block;margin-left:8px;padding:2px 10px;border-radius:999px;background:rgba(255,255,255,.16);font-variant-numeric:tabular-nums}
.g-lead{max-width:640px;margin:0 auto;background:#fff;border:1px solid #e4e2f0;border-radius:20px;padding:24px;box-shadow:0 20px 40px -28px rgba(15,27,77,.45)}
.g-lead form{display:grid;gap:12px}
.g-lead label{font-weight:700;font-size:14px;color:#0f1b4d;display:grid;gap:6px}
.g-lead input[type=email],.g-lead input[type=text]{width:100%;padding:12px 14px;border:1.5px solid #d9d5ec;border-radius:12px;font:inherit;font-size:16px}
.g-lead .consent{display:flex;gap:10px;align-items:flex-start;font-weight:600;font-size:13.5px;color:#434d74}
.g-lead .consent input{margin-top:4px;width:18px;height:18px;flex:none}
.g-lead .msg{min-height:1.4em;font-weight:700;margin:0}.g-lead .msg.ok{color:#127a52}.g-lead .msg.err{color:#b42318}
.g-hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}
.g-final{background:linear-gradient(135deg,#0f1b4d,#5b3fc4);color:#fff;text-align:center}
.g-final h2{color:#fff}.g-final p{color:#e4e9ff;max-width:640px;margin:0 auto 20px}
.g-foot{background:#0a1442;color:#c7d0f5;padding:28px 0;font-size:14px}
.g-foot a{color:#fff;text-decoration:none;font-weight:700;margin-right:14px}
.g-foot p{margin:10px 0 0}
.g-article{max-width:760px}
.g-article h2{font-size:26px;margin-top:30px}
.g-article ul{padding-left:22px}
.g-meta{color:#5b6487;font-size:14px;margin:0 0 20px}
.g-facts li{margin:0 0 8px}
.g-crumb{font-size:14px;margin:0 0 10px}.g-crumb a{color:#c7d0f5}
.g-draft{background:#fff0bf;color:#0f1b4d;text-align:center;padding:8px;font-weight:800;font-size:14px}
`;
export const FONTS = `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Outfit:wght@700;800;900&family=Plus+Jakarta+Sans:wght@700;800&display=swap" rel="stylesheet">`;

// page: as headTags, + scripts (extra HTML at the end of <body>), banner (HTML above the header)
export function shell(ctx, page, body) {
    const s = ctx.settings;
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
${headTags(ctx, page)}
<link rel="icon" type="image/png" href="/favicon.png">
<link rel="alternate" type="application/rss+xml" title="Blog" href="/feed.xml">
${FONTS}
<link rel="manifest" href="/manifest.webmanifest">
<meta name="theme-color" content="#0f1b4d">
<link rel="apple-touch-icon" href="/img/app/apple-touch-icon.png">
<style>${CSS}
/* titles and bold type, as on every page (theme.css) */
body{font-weight:700}body :is(h1,h2,h3){text-transform:capitalize;font-weight:800}</style>
</head>
<body>
${ctx.preview ? '<div class="g-draft">Preview: this is how the page looks once published.</div>' : ''}${page.banner || ''}
<header class="gh"><div class="gw">
<a class="gh-brand" href="/" aria-label="${esc(s.site_name || SITE_NAME)}, main page"><img src="/img/virtual-circle-round.png" alt="" width="36" height="36"><span><small>The Virtual Circle</small><b>VA Bootcamp</b></span></a>
<nav aria-label="Site"><a class="ghost hide-sm" href="/suites">Suites</a><a class="ghost hide-sm" href="/about">About</a><a class="ghost hide-sm" href="/blog">Blog</a><a class="gold" href="/registration.html" data-carry>Register</a></nav>
</div></header>
<main>
${body}
</main>
<footer class="g-foot"><div class="gw">
<nav aria-label="More"><a href="/">Home</a><a href="/start">Find your VA path</a><a href="/suites">Training Suites</a><a href="/about">About &amp; FAQ</a><a href="/blog">Blog</a><a href="/trainee-login.html">Log in</a></nav>
<p>${esc(s.site_name || SITE_NAME)}: ${esc(TAGLINE)}</p>
</div></footer>
<script src="/funnel.js"${page.step ? ` data-step="${esc(page.step)}"` : ''}${page.src ? ` data-src="${esc(page.src)}"` : ''}></script>
<script src="/promo.js"></script>
<script>
(function(){var F=window.VCFunnel,tag=${JSON.stringify(page.campaign || '')};
document.querySelectorAll('[data-carry]').forEach(function(a){try{var u=new URL(a.getAttribute('href'),location.href);if(tag&&!u.searchParams.has('utm_campaign'))u.searchParams.set('utm_campaign',tag);a.href=F?F.carry(u.pathname+u.search+u.hash):u.pathname+u.search;}catch(e){}});
document.querySelectorAll('[data-countdown]').forEach(function(el){var end=Date.parse(el.getAttribute('data-countdown'));function t(){var ms=end-Date.now();if(!(ms>0)){var box=el.closest('[data-promo]');if(box)box.hidden=true;return;}var d=Math.floor(ms/864e5),h=Math.floor(ms/36e5)%24,m=Math.floor(ms/6e4)%60,s=Math.floor(ms/1e3)%60;el.textContent=(d?d+'d ':'')+h+'h '+('0'+m).slice(-2)+'m '+('0'+s).slice(-2)+'s';}t();setInterval(t,1000);});
})();
</script>
${page.scripts || ''}
${ctx.preview ? '' : `<script src="/visit.js" defer${page.src ? '' : ' data-form="va" data-popup'}></script>`}
<script src="/pwa.js" defer></script>
</body>
</html>`;
}

/* ------------------------------------------------------------------ funnel blocks */
// type → the fields it keeps ([name, max length]); list fields hold short items
export const BLOCK_TYPES = {
    promo: { label: 'Countdown / promo banner', fields: [['mode', 20], ['code', 6], ['text', 200], ['endsAt', 40]] },
    hero: { label: 'Hero', fields: [['eyebrow', 80], ['headline', 140], ['sub', 400], ['cta', 60], ['href', 200], ['cta2', 60], ['href2', 200]] },
    benefits: { label: 'Benefits list', fields: [['title', 120], ['intro', 300]], list: ['items', 12, 200] },
    proof: { label: 'Proof / testimonials', fields: [['title', 120]], list: ['items', 8, 400], pairs: true },
    programs: { label: 'Program / Suite showcase', fields: [['title', 120], ['intro', 300], ['showPrices', 5]], list: ['keys', 20, 60] },
    faq: { label: 'FAQ', fields: [['title', 120]], list: ['items', 12, 600], pairs: true },
    lead: { label: 'Email sign-up form', fields: [['title', 120], ['sub', 300], ['button', 40], ['thanks', 200]] },
    cta: { label: 'Final call to action', fields: [['headline', 140], ['sub', 300], ['button', 60], ['href', 200]] }
};
const okHref = (h) => { const v = String(h || '').trim(); return /^\/(?![\/\\])[^\s"'<>]*$/.test(v) || /^https:\/\/[^\s"'<>]+$/.test(v) ? v : ''; };
// → { blocks } or { error }
export function cleanBlocks(list) {
    if (!Array.isArray(list)) return { error: 'Blocks must be a list.' };
    if (list.length > 20) return { error: 'A funnel has at most 20 blocks.' };
    const out = [];
    for (const b of list) {
        const t = b && BLOCK_TYPES[b.type];
        if (!t) return { error: 'Unknown block type: ' + clip(b && b.type, 30) };
        const c = { type: b.type };
        for (const [k, n] of t.fields) c[k] = clip(b[k], n);
        for (const k of ['href', 'href2']) if (k in c && c[k]) c[k] = okHref(c[k]);
        if (t.list) {
            const [k, max, n] = t.list, raw = Array.isArray(b[k]) ? b[k].slice(0, max) : [];
            c[k] = t.pairs ? raw.map((x) => ({ a: clip(x && x.a, n), b: clip(x && x.b, n) })).filter((x) => x.a || x.b) : raw.map((x) => clip(x, n)).filter(Boolean);
        }
        if (b.type === 'promo') { c.mode = ['auto', 'launch', 'referral', 'custom'].includes(c.mode) ? c.mode : 'auto'; c.code = c.code.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.endsAt && !Number.isFinite(Date.parse(c.endsAt))) c.endsAt = ''; }
        if (b.type === 'programs') c.showPrices = c.showPrices === 'no' ? 'no' : 'yes';
        out.push(c);
    }
    return { blocks: out };
}

// A new funnel's starting blocks (every type, filled with the platform's own facts)
export function starterBlocks() {
    return [
        { type: 'promo', mode: 'auto', code: '', text: '', endsAt: '' },
        { type: 'hero', eyebrow: 'Legal VA Bootcamp · Self-paced · From home', headline: 'Become a legal virtual assistant, from home.', sub: 'Learn the exact work law firms hire VAs for, at your own pace, with instant AI feedback on every activity and a certificate for every Suite.', cta: 'Find my VA path', href: '/start', cta2: 'Register now', href2: '/registration.html' },
        { type: 'benefits', title: 'Why trainees choose The Virtual Circle', intro: '', items: ['Self-paced: no batches, start today', 'Instant AI feedback on every activity', 'Practice simulators for email, calls, calendaring and e-filing', 'A certificate for every Suite you complete', 'Pay per Suite by GCash, bank, Wise or PayPal', 'Works on your phone'] },
        { type: 'programs', title: 'Pick your Suite', intro: 'Each niche is its own Suite. Enrol in one, or unlock every Suite with the Full Suite.', showPrices: 'yes', keys: [] },
        { type: 'proof', title: 'What you practise on', items: [{ a: 'REALeX: an email inbox, calendaring, docketing, records requests and e-filing, scored as you go.', b: 'Practice simulators' }, { a: 'RING CIRCLE: an AI caller rings you for mock client calls, and every call comes back with feedback.', b: 'Mock calls' }] },
        { type: 'faq', title: 'Questions, answered', items: FAQS.slice(2, 7).map((f) => ({ a: f.q, b: f.a })) },
        { type: 'lead', title: 'Get the free VA starter guide by email', sub: 'A short series on how the Suites work and how to choose yours. Unsubscribe any time.', button: 'Send it to me', thanks: 'Thanks! Check your inbox.' },
        { type: 'cta', headline: 'Ready to start your VA career?', sub: 'Registration takes a few minutes. Start any day, learn at your own pace.', button: 'Register and start', href: '/registration.html' }
    ];
}

function promoBlock(ctx, b) {
    let text = b.text, endsAt = b.endsAt, code = '';
    const o = ctx.offer;
    if (b.mode === 'auto' || b.mode === 'launch') {
        if (!o || (b.mode === 'launch' && o.kind !== 'launch')) return '';
        text = text || o.text; endsAt = o.endsAt; code = o.code || '';
    } else if (b.mode === 'referral') {
        if (!b.code || !ctx.codes || !ctx.codes.has(b.code)) return '';
        code = b.code; text = text || `Use code ${b.code}: 50% off your first Suite.`;
    } else if (!text || (endsAt && Date.parse(endsAt) < Date.now())) return '';
    const link = code ? `/registration.html?ref=${encodeURIComponent(code)}` : '/registration.html';
    return `<div class="g-promo" data-promo>${esc(text)}${endsAt ? ` <span class="cd" data-countdown="${esc(endsAt)}" aria-label="time left"></span>` : ''} <a class="g-btn gold" style="padding:6px 14px;font-size:14px;margin-left:8px" href="${esc(link)}" data-carry>Claim it</a></div>`;
}

const btn = (label, href, cls) => label ? `<a class="g-btn ${cls}" href="${esc(href || '/registration.html')}" data-carry>${esc(label)}</a>` : '';
// the Full Suite's regular price and until when, while it is on sale (as on the home page): " (regular price ₱5,999; 50% off until February 28)"
export const fullWas = (f) => (f.phpWas && f.phpWas > f.php ? ` (regular price ${peso(f.phpWas)}${f.sale && f.sale.label ? `; ${f.sale.label}` : ''})` : '');

function programsBlock(ctx, b) {
    const all = (ctx.programs && ctx.programs.suites) || [];
    const pick = b.keys && b.keys.length ? b.keys.map((k) => all.find((s) => s.key === k)).filter(Boolean) : all;
    const cards = pick.map((s) => `<article class="g-card" id="${esc(suiteAnchor(s.key))}"><h3>${esc(s.name)}</h3><p>${esc(s.about)}</p>${
        b.showPrices !== 'no' && s.php ? `<div class="g-price">${esc(peso(s.php))}${s.phpWas ? ` <s>${esc(peso(s.phpWas))}</s>` : ''}</div>` : ''}</article>`).join('');
    const full = ctx.programs && ctx.programs.full && ctx.programs.full.php && b.showPrices !== 'no'
        ? `<p style="margin:18px 0 0;font-weight:700">Full Suite (every Suite, one payment): ${esc(peso(ctx.programs.full.php))}${ctx.programs.full.phpWas ? ` <s>${esc(peso(ctx.programs.full.phpWas))}</s>` : ''}</p>` : '';
    return `<section class="g-sec"><div class="gw">${b.title ? `<h2>${esc(b.title)}</h2>` : ''}${b.intro ? `<p>${esc(b.intro)}</p>` : ''}<div class="g-grid">${cards || '<p>The Suites are listed on the main page.</p>'}</div>${full}</div></section>`;
}

export function funnelBody(ctx, f) {
    const blocks = Array.isArray(f.blocks) ? f.blocks : [];
    let alt = false;
    const sec = (inner, cls = '') => { alt = !alt; return `<section class="g-sec${alt ? ' alt' : ''}${cls}"><div class="gw">${inner}</div></section>`; };
    const parts = [];
    let banner = '';
    for (const b of blocks) {
        if (b.type === 'promo') { banner += promoBlock(ctx, b); continue; }
        if (b.type === 'hero') parts.push(`<section class="g-hero"><div class="gw">${b.eyebrow ? `<span class="g-kicker" style="color:#f5b915">${esc(b.eyebrow)}</span>` : ''}<h1>${esc(b.headline || f.title)}</h1>${b.sub ? `<p class="sub">${esc(b.sub)}</p>` : ''}<div style="display:flex;gap:10px;flex-wrap:wrap">${btn(b.cta, b.href, 'gold')}${btn(b.cta2, b.href2, 'line" style="color:#fff;box-shadow:inset 0 0 0 2px rgba(255,255,255,.5)')}</div></div></section>`);
        else if (b.type === 'benefits') parts.push(sec(`${b.title ? `<h2>${esc(b.title)}</h2>` : ''}${b.intro ? `<p>${esc(b.intro)}</p>` : ''}<ul class="g-list">${(b.items || []).map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`));
        else if (b.type === 'proof') parts.push(sec(`${b.title ? `<h2>${esc(b.title)}</h2>` : ''}<div class="g-grid">${(b.items || []).map((i) => `<figure class="g-card" style="margin:0"><blockquote class="g-quote">${esc(i.a)}</blockquote>${i.b ? `<b>${esc(i.b)}</b>` : ''}</figure>`).join('')}</div>`));
        else if (b.type === 'programs') { alt = !alt; parts.push(programsBlock(ctx, b).replace('class="g-sec"', `class="g-sec${alt ? ' alt' : ''}"`)); }
        else if (b.type === 'faq') parts.push(sec(`${b.title ? `<h2>${esc(b.title)}</h2>` : ''}<div class="g-faq">${(b.items || []).map((i) => `<details><summary>${esc(i.a)}</summary><p>${esc(i.b)}</p></details>`).join('')}</div>`));
        else if (b.type === 'lead') parts.push(sec(`<div class="g-lead"><h2 style="font-size:26px">${esc(b.title || 'Stay in touch')}</h2>${b.sub ? `<p>${esc(b.sub)}</p>` : ''}
<form method="post" action="/api/lead" data-lead data-thanks="${esc(b.thanks || 'Thanks! Check your inbox.')}">
<input type="hidden" name="funnel" value="${esc(f.slug)}">
<label>First name<input type="text" name="firstName" autocomplete="given-name" maxlength="60" required></label>
<label>Email<input type="email" name="email" autocomplete="email" maxlength="254" required></label>
<div class="g-hp" aria-hidden="true"><label>Leave this empty<input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>
<label class="consent"><input type="checkbox" name="consent" value="yes" required><span>Yes, email me about ${esc(ctx.settings.site_name || SITE_NAME)}: a few emails about the Suites and offers. I can unsubscribe at any time with one click.</span></label>
<button class="g-btn gold" type="submit">${esc(b.button || 'Sign me up')}</button>
<p class="msg" role="status" aria-live="polite"></p>
</form></div>`));
        else if (b.type === 'cta') parts.push(`<section class="g-sec g-final"><div class="gw"><h2>${esc(b.headline)}</h2>${b.sub ? `<p>${esc(b.sub)}</p>` : ''}${btn(b.button || 'Register', b.href, 'gold')}</div></section>`);
    }
    return { banner, body: parts.join('\n') };
}

// The funnel page's lead form, sent without leaving the page (the form also works without JavaScript)
export const LEAD_SCRIPT = `<script>
(function(){var q=new URLSearchParams(location.search),m=document.querySelector('form[data-lead] .msg');if(!m)return;
if(q.get('thanks')==='1'){m.className='msg ok';m.textContent=m.closest('form').getAttribute('data-thanks');}else if(q.get('error')){m.className='msg err';m.textContent=q.get('error').slice(0,200);}
if(q.has('thanks')||q.has('error'))m.closest('form').scrollIntoView({block:'center'});})();
document.querySelectorAll('form[data-lead]').forEach(function(f){f.addEventListener('submit',function(e){e.preventDefault();var m=f.querySelector('.msg'),b=f.querySelector('button');
var d={email:f.email.value,firstName:f.firstName.value,consent:f.consent.checked,funnel:f.funnel.value,website:f.website.value,src:window.VCFunnel?VCFunnel.src():'',ref:(function(){try{return localStorage.getItem('tvc_ref')||''}catch(x){return ''}})()};
b.disabled=true;m.className='msg';m.textContent='Sending…';
fetch('/api/lead',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(d)}).then(function(r){return r.json().then(function(j){return {ok:r.ok,j:j}})}).then(function(x){
if(x.ok&&x.j.success){m.className='msg ok';m.textContent=f.getAttribute('data-thanks');f.reset();if(window.VCFunnel)VCFunnel.track('lead_captured','funnel-'+d.funnel);}else{m.className='msg err';m.textContent=x.j.error||'That did not go through. Please try again.';}}).catch(function(){m.className='msg err';m.textContent='No connection. Please try again.';}).finally(function(){b.disabled=false;});});});
</script>`;

/* ------------------------------------------------------------------ the blog's text format */
// ## heading / ### subheading, "- " list items, a blank line between paragraphs, **bold**, and [text](/path or https://…) links.
function inline(t) {
    return esc(t).replace(/\*\*([^*]{1,200})\*\*/g, '<b>$1</b>')
        .replace(/\[([^\]]{1,120})\]\((\/[^\s)"'<>]*|https:\/\/[^\s)"'<>]+)\)/g, (m, a, h) => `<a href="${h}">${a}</a>`);
}
export function richText(src) {
    const out = [];
    let list = null;
    const flush = () => { if (list) { out.push(`<ul>${list.map((i) => `<li>${inline(i)}</li>`).join('')}</ul>`); list = null; } };
    for (const block of String(src || '').replace(/\r/g, '').split(/\n{2,}/)) {
        for (const line of block.split('\n')) {
            const l = line.trim();
            if (!l) continue;
            if (/^[-*] /.test(l)) { (list = list || []).push(l.slice(2)); continue; }
            flush();
            if (/^### /.test(l)) out.push(`<h3>${inline(l.slice(4))}</h3>`);
            else if (/^## /.test(l)) out.push(`<h2>${inline(l.slice(3))}</h2>`);
            else if (/^# /.test(l)) out.push(`<h2>${inline(l.slice(2))}</h2>`);
            else out.push(`<p>${inline(l)}</p>`);
        }
        flush();
    }
    return out.join('\n');
}
export const plainText = (src) => String(src || '').replace(/^#{1,3} /gm, '').replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1 ($2)');
export const fmtDate = (iso) => { const t = Date.parse(iso || ''); return Number.isFinite(t) ? new Date(t).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }) : ''; };

export function articleBody(ctx, a) {
    return `<section class="g-hero" style="padding:40px 0 34px"><div class="gw g-article"><p class="g-crumb"><a href="/blog">Blog</a> /</p><h1 style="font-size:clamp(28px,4.6vw,44px)">${esc(a.title)}</h1>${a.description ? `<p class="sub">${esc(a.description)}</p>` : ''}</div></section>
<section class="g-sec"><div class="gw g-article"><p class="g-meta">${esc(fmtDate(a.published_at || a.created_at))} · ${esc(ctx.settings.site_name || SITE_NAME)}</p>${richText(a.body)}
<div class="g-card" style="margin-top:30px;background:#f6f3ff"><h3>Train for it at your own pace</h3><p>Take the 3-question quiz to find the Suite that fits you, then start the same day.</p><p style="margin-top:12px"><a class="g-btn gold" href="/start" data-carry>Find my VA path</a></p></div></div></section>`;
}


