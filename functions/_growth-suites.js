// 🎓 Growth: a public page for every Suite (not a routed endpoint; routes: suites/index.js, suites/[slug].js), so someone who
// searches "immigration law VA training" lands on a page about exactly that. Built from the live Suites, prices and lesson list:
// a new Suite gets its page by itself. Listed in sitemap.xml and llms.txt, linked from every public page's footer.
//
//   suiteSlug(s)                     'immigration-law-va-training'
//   suitePaths(suites)               every page's path, for the sitemap and IndexNow
//   lessonsOf(env, base, key)        the Suite's lesson titles (decks/data/index.json)
//   suitesPage(ctx)                  /suites: all of them
//   suitePage(ctx, s, lessons, arts) /suites/<slug>
import { esc, peso, slugify } from './_growth.js';
import { shell, orgLd, courseLd, coursesLd, faqLd } from './_growth-render.js';
import { FREE_TRACKS } from './_paywall.js';
import { FAQS, SITE_NAME, nicheOf, an } from './_growth-facts.js';

export const suiteSlug = (s) => { const n = slugify(nicheOf(s.name).replace(/&/g, ' and ')).slice(0, 44).replace(/-+$/, ''); return n + (/(^|-)va(-|$)/.test(n) ? '-training' : '-va-training'); };
export const suitePaths = (suites) => ['/suites', ...(suites || []).map((s) => '/suites/' + suiteSlug(s))];

export async function lessonsOf(env, base, key) {
    try {
        const r = env.ASSETS ? await env.ASSETS.fetch(new Request(base + '/decks/data/index.json')) : null;
        return r && r.ok ? (await r.json()).filter((d) => d.track === key).sort((a, b) => (a.order || 0) - (b.order || 0)).map((d) => ({ title: d.title, practice: (d.practice || []).map((p) => p.title) })) : [];
    } catch (e) { return []; }
}
const free = (s) => FREE_TRACKS.includes(s.key);
const price = (s) => free(s) ? 'Free' : s.php ? `${esc(peso(s.php))}${s.phpWas ? ` <s>${esc(peso(s.phpWas))}</s>` : ''}` : '';
const buttons = `<div style="display:flex;gap:10px;flex-wrap:wrap"><a class="g-btn gold" href="/registration.html" data-carry>Create my free account</a><a class="g-btn line" style="color:#fff;box-shadow:inset 0 0 0 2px rgba(255,255,255,.5)" href="/start" data-carry>Find my VA path</a></div>`;
const card = (s) => `<article class="g-card"><h3><a href="/suites/${esc(suiteSlug(s))}" style="color:#0f1b4d">${esc(s.name)}</a></h3><p>${esc(s.about)}</p>${price(s) ? `<div class="g-price">${price(s)}</div>` : ''}</article>`;

export function suitesPage(ctx) {
    const name = ctx.settings.site_name || SITE_NAME, suites = ctx.programs.suites;
    return shell(ctx, { title: `Virtual Assistant Training Courses: ${suites.length} Suites · ${name}`, description: `Self-paced virtual assistant training in ${suites.length} niches: legal, medical, executive and business work. Free lessons to start, practice tools and a certificate for every Suite.`,
        path: '/suites', ld: [orgLd(ctx), coursesLd(ctx, suites)] },
    `<section class="g-hero"><div class="gw"><span class="g-kicker" style="color:#f5b915">Training Suites</span><h1>Choose Your VA Niche</h1><p class="sub">Each Suite trains you for one kind of virtual assistant work, at your own pace, from home.</p>${buttons}</div></section>
<section class="g-sec"><div class="gw"><div class="g-grid">${suites.map(card).join('')}</div></div></section>`);
}

export function suitePage(ctx, s, lessons = [], articles = []) {
    const name = ctx.settings.site_name || SITE_NAME, niche = nicheOf(s.name), all = ctx.programs.suites, i = all.findIndex((x) => x.key === s.key);
    const near = all.length > 1 ? [1, 2, 3].map((d) => all[(i + d) % all.length]).filter((x, k, l) => x.key !== s.key && l.indexOf(x) === k) : [];
    const practice = [...new Set(lessons.flatMap((l) => l.practice))].slice(0, 8);
    const faq = [
        { q: `Do I need experience to train as ${an(niche)} VA?`, a: 'No. The lessons start from the basics, in plain English, and you practise each skill before you use it with a client.' },
        { q: `How long does the ${s.name} take?`, a: `It is self-paced${lessons.length ? `, with ${lessons.length} lesson${lessons.length > 1 ? 's' : ''}` : ''}. There are no batches or fixed schedules, so you can start any day.` },
        ...(free(s) ? [{ q: `How much is the ${s.name}?`, a: 'It is free with every account. No card is needed.' }] : s.php ? [{ q: `How much is the ${s.name}?`, a: `${peso(s.php)} for the whole Suite, paid once. Creating an account is free, and no card is needed.` }] : []),
        ...FAQS.filter((f) => /certificate|special software/i.test(f.q))];
    const list = (items) => `<ul class="g-facts">${items.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
    return shell(ctx, { title: `${niche}${/\bVA\b/.test(niche) ? '' : ' VA'} Training Online (Self-Paced) · ${name}`.slice(0, 110), description: `${s.about} ${lessons.length ? lessons.length + ' self-paced lessons, ' : 'Self-paced lessons, '}hands-on practice, instant feedback and a certificate.`.slice(0, 300),
        keywords: `${niche.toLowerCase()} virtual assistant, ${niche.toLowerCase()} VA training, ${niche.toLowerCase()} VA course`, path: '/suites/' + suiteSlug(s),
        ld: [orgLd(ctx), courseLd(ctx, s), faqLd(faq), { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Training Suites', item: ctx.base + '/suites' }, { '@type': 'ListItem', position: 2, name: s.name, item: ctx.base + '/suites/' + suiteSlug(s) }] }] },
    `<section class="g-hero"><div class="gw"><p class="g-crumb"><a href="/suites">Training Suites</a> /</p><h1>${esc(s.name)}</h1><p class="sub">${esc(s.about)}</p>${price(s) ? `<p class="sub"><b>${price(s)}</b>${free(s) ? ' with every account' : ' for the whole Suite, paid once'}</p>` : ''}${buttons}</div></section>
${s.learn && s.learn.length ? `<section class="g-sec"><div class="gw"><h2>What You Learn</h2>${list(s.learn)}</div></section>` : ''}
${lessons.length ? `<section class="g-sec alt"><div class="gw"><h2>The Lessons</h2><p>Listen or read, practise the job, then pass a short check.</p><ol style="padding-left:22px;line-height:1.9">${lessons.map((l) => `<li><b>${esc(l.title)}</b></li>`).join('')}</ol></div></section>` : ''}
${practice.length ? `<section class="g-sec"><div class="gw"><h2>What You Practise</h2>${list(practice)}</div></section>` : ''}
<section class="g-sec alt"><div class="gw"><h2>Common Questions</h2><div class="g-faq">${faq.map((f) => `<details open><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}</div></div></section>
${articles.length ? `<section class="g-sec"><div class="gw"><h2>Read More</h2><ul class="g-facts">${articles.map((a) => `<li><a href="/blog/${esc(a.slug)}">${esc(a.title)}</a></li>`).join('')}</ul></div></section>` : ''}
${near.length ? `<section class="g-sec"><div class="gw"><h2>Other Suites</h2><div class="g-grid">${near.map(card).join('')}</div></div></section>` : ''}
<section class="g-sec g-final"><div class="gw"><h2>Start Free Today</h2><p>Your account is free and opens the free lessons straight away. No card needed.</p><a class="g-btn gold" href="/registration.html" data-carry>Create my free account</a></div></section>`);
}
