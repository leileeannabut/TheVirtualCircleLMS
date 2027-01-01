// 🤖 Growth: the Auto Marketer (not a routed endpoint). Four jobs, each switched on or off on the Growth page (/growth.html →
// Auto Marketer), each with a "Run now" and a run log (growth_log):
//
//   social   once a day after social_hour (UTC): a post for each network (Facebook, Instagram, TikTok caption, LinkedIn, X) with
//            hashtags and a tracked link (utm_source=<network>, utm_medium=social, the default funnel or /start). Posted to the
//            networks that are connected (_growth-publish.js); the others are kept as drafts to copy, edit and mark posted.
//   nurture  every run: funnel leads (with consent) get the email sequence (nurture.days after they signed up, editable templates)
//            through Postmark (_email.js). It stops when the lead registers, pays or unsubscribes; never more than nurture.cap a day.
//            Without POSTMARK_SERVER_TOKEN / EMAIL_FROM it sends nothing and says so in the log (the leads wait for it).
//   blog     every blog_every_days days after blog_hour: a new article about one of the real Suites (AI when a key is set, else a
//            template from _growth-facts.js), published (IndexNow pinged) or queued as a draft for approval (blog_mode).
//   promo    every run: the promo windows (growth_windows) switch the launch promo on and off (_promo.js setLaunch), and a referral
//            window makes its code the active offer that the posts, emails and funnel banners carry.
//
// When: the throttled tick (functions/_growth-tick.js: from _middleware.js at most every 15 minutes, or POST /api/growth/tick from
// an outside cron) calls runScheduled(env); the Growth page's "Run now" calls runJob. (The Worker's schedule starts the tick every 15 minutes: scripts/worker-entry.js.)
// AI: the shared AI gateway (_ai-gateway.js, module 'portal'); with no key, or on any AI error, the template is used instead.
import { ensureGrowthTables, getSettings, putSetting, jobStates, logRun, programs, activeOffer, syncLeadStatuses, pingIndexNow, unsubUrl,
    slugify, clip, absUrl, today, nowIso, esc, peso, NETWORKS } from './_growth.js';
import { KEY_FACTS, FAQS, BLOG_ANGLES, SITE_NAME, nicheOf, an, featuredFirst } from './_growth-facts.js';
import { runAi, claudeOn, keyNames, workersAiOn } from './_ai-gateway.js';
import { marketingConfigured, sendMarketingEmail, GMAIL_LIMIT_NOTE } from './_email.js';
import { setLaunch } from './_promo.js';
import { runFollowThrough } from './_follow-through.js';
import { runLearnerMail } from './_learner-mail.js';
import { runVisitorDigest } from './_visitors.js';
import { runOutreach } from './_outreach.js';
import { publish } from './_growth-publish.js';
import { suitePaths } from './_growth-suites.js';

export const aiAvailable = (env) => claudeOn(env) || keyNames(env).length > 0 || !!env.AI_RELAY_SECRET || workersAiOn(env);
const dayNo = (iso) => Math.floor(Date.parse(iso || today()) / 86400000);

// One AI answer as JSON, or null (no key, the budget says wait, an error, or not JSON): the caller then uses its template.
export async function aiJson(env, system, prompt, maxTokens = 1800) {
    if (!aiAvailable(env)) return null;
    try {
        const r = await runAi(env.TRAINING_DB, env, { module: 'portal', user: 'growth', system, messages: [{ role: 'user', text: prompt }], json: true, maxTokens });
        if (r.status !== 200 || !r.body.success) return null;
        const t = String(r.body.text || '').replace(/^```(?:json)?\s*|\s*```$/g, '').trim();
        return JSON.parse(t);
    } catch (e) { return null; }
}

/* ================================================================== the site address the jobs link to */
export async function jobBase(env, settings) {
    return settings.canonical_url || settings.seen_origin || '';
}
const tracked = (base, settings, network, campaign) => {
    const path = settings.default_funnel ? '/go/' + settings.default_funnel : '/start';
    return `${base}${path}?utm_source=${network}&utm_medium=social&utm_campaign=${campaign}`;
};

/* ================================================================== a. daily social posts */
// (a network its owner has connected is posted to straight away: _growth-publish.js; the others stay drafts to copy)

const TAGS = ['#VirtualAssistant', '#VATraining', '#LegalVA', '#WorkFromHome', '#VirtualAssistantLife', '#RemoteWork', '#OnlineLearning', '#CareerGrowth'];
const tagFor = (name) => '#' + nicheOf(name).replace(/[^A-Za-z0-9]+/g, '') + 'VA';
export const ANGLES = ['suite', 'fact', 'faq', 'how', 'offer'];

export function templatePosts({ suite, fact, faq, offer, link, angle, networks }) {
    const niche = suite ? nicheOf(suite.name) : 'legal VA';
    const offerLine = offer ? offer.text : '';
    const tags = [tagFor(suite ? suite.name : 'Legal'), ...TAGS];
    let hook, body;
    if (angle === 'suite' && suite) { hook = `Want to work as ${an(niche)} virtual assistant?`; body = `The ${suite.name} teaches it step by step: ${suite.about}${suite.learn && suite.learn.length ? ` You learn: ${suite.learn.slice(0, 3).join('; ').toLowerCase()}.` : ''}`; }
    else if (angle === 'faq' && faq) { hook = faq.q; body = faq.a; }
    else if (angle === 'how') { hook = 'Real VA work, practised before your first client.'; body = 'Practise an email inbox, calendaring, docketing and e-filing in REALeX, take AI mock calls in RING CIRCLE, and get instant feedback on every activity. Self-paced, from home.'; }
    else if (angle === 'offer' && offer) { hook = 'A limited offer for new trainees.'; body = offerLine; }
    else { hook = 'Did you know?'; body = fact || KEY_FACTS[0]; }
    const extra = offerLine && angle !== 'offer' ? `\n\n${offerLine}` : '';
    const all = {
        facebook: `${hook}\n\n${body}${extra}\n\nFind your VA path in 3 quick questions: ${link('facebook')}\n\n${tags.slice(0, 5).join(' ')}`,
        instagram: `${hook}\n\n${body}${extra}\n\nTake the 3-question quiz (link in bio): ${link('instagram')}\n\n${tags.join(' ')}`,
        tiktok: `${hook} ${body.split('. ')[0].replace(/\.$/, '')}. Quiz in bio: ${link('tiktok')} ${tags.slice(0, 6).join(' ')}`,
        linkedin: `${hook}\n\n${body}${extra}\n\nThe Virtual Circle VA Bootcamp trains virtual assistants for law firms and executives: self-paced Suites, practice simulators, instant AI feedback and a certificate for every Suite.\n\n${link('linkedin')}\n\n${tags.slice(0, 4).join(' ')}`,
        x: null
    };
    // X: 280 characters, a link counts as 23
    const xl = link('x'), xTags = tags.slice(0, 2).join(' ');
    let xt = `${hook} ${body}`;
    const room = 280 - 23 - xTags.length - 3;
    if (xt.length > room) xt = xt.slice(0, room - 1).replace(/\s+\S*$/, '') + '…';
    all.x = `${xt} ${xl} ${xTags}`;
    return networks.map((n) => ({ network: n, text: all[n] }));
}

export async function runSocial(env, settings, base) {
    const db = env.TRAINING_DB, day = today(), n = dayNo(day);
    const progs = await programs(db), offer = await activeOffer(db);
    const suites = featuredFirst(progs.suites);
    const angle = offer && n % 3 === 0 ? 'offer' : ANGLES[n % 4];
    const suite = suites.length ? suites[n % suites.length] : null, fact = KEY_FACTS[n % KEY_FACTS.length], faq = FAQS[n % FAQS.length];
    const networks = (settings.social_networks && settings.social_networks.length ? settings.social_networks : NETWORKS).filter((x) => NETWORKS.includes(x));
    const campaign = 'auto-' + day;
    const link = (net) => tracked(base, settings, net, campaign);
    let posts = templatePosts({ suite, fact, faq, offer, link, angle, networks }), via = 'template';
    const ai = await aiJson(env, 'You write social media posts for an online virtual assistant training platform. Use only the facts given. No invented numbers, testimonials or guarantees. Warm, clear, plain English. Answer with JSON only.',
        `Platform: ${settings.site_name || SITE_NAME}.\nFacts:\n- ${KEY_FACTS.join('\n- ')}\nToday's angle: ${angle}${suite ? `; spotlight the ${suite.name}: ${suite.about}` : ''}${offer ? `\nActive offer (mention it): ${offer.text}` : ''}\n` +
        `Write one post for each of: ${networks.join(', ')}. Each must include the exact link given for it and relevant hashtags. X must be under 250 characters including the link. TikTok is a short caption.\n` +
        `Links: ${JSON.stringify(Object.fromEntries(networks.map((x) => [x, link(x)])))}\nAnswer as JSON: {"facebook": "...", "instagram": "...", ...}`);
    if (ai && typeof ai === 'object' && networks.every((x) => typeof ai[x] === 'string' && ai[x].length > 20 && ai[x].includes(link(x)))) {
        posts = networks.map((x) => ({ network: x, text: clip(ai[x], x === 'x' ? 280 : 2200) })); via = 'AI';
    }
    const sent = [], failed = [];
    for (const p of posts) {
        const r = await db.prepare(`INSERT INTO growth_posts (day, network, angle, text, link, status) VALUES (?, ?, ?, ?, ?, 'draft')`).bind(day, p.network, angle, p.text, link(p.network)).run();
        const out = await publish(env, { ...p, day, link: link(p.network), image: absUrl(base, settings.share_image || '/img/share-card.jpg') });
        if (out && out.ok) { sent.push(p.network); await db.prepare(`UPDATE growth_posts SET status = 'posted', posted_at = datetime('now') WHERE id = ?`).bind(r.meta.last_row_id).run(); }
        else if (out) failed.push(`${p.network}: ${out.error}`);   // (stays a draft to copy)
    }
    return { status: failed.length ? 'error' : 'ok', note: `${posts.length} posts for ${day} (${angle}${suite ? ': ' + suite.name : ''}, ${via}).${sent.length ? ' Posted to ' + sent.join(', ') + '.' : ''}${failed.length ? ' Not posted: ' + failed.join('; ') : ''}` };
}

/* ================================================================== b. email nurture */
export function fillTemplate(t, vars) { return String(t || '').replace(/\{\{\s*([a-z_]+)\s*\}\}/g, (m, k) => (k in vars ? vars[k] : '')); }
const linkify = (s) => s.replace(/(https?:\/\/[^\s<]+)/g, (u) => `<a href="${u}">${u}</a>`);
export function emailHtml(text, unsub, siteName) {
    const paras = esc(text).split(/\n{2,}/).map((p) => `<p style="margin:0 0 14px">${linkify(p).replace(/\n/g, '<br>')}</p>`).join('');
    return `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.55;color:#16214f;max-width:560px">${paras}
<hr style="border:0;border-top:1px solid #e4e2f0;margin:22px 0 12px"><p style="font-size:12px;color:#6b7394">You are receiving this because you asked ${esc(siteName)} to email you. <a href="${esc(unsub)}">Unsubscribe with one click</a>.</p></div>`;
}
// When the lead's next email is due: days[step] after they signed up (null: the sequence is done)
export function nextDue(createdAt, days, step) {
    if (step >= days.length) return null;
    const t = Date.parse(String(createdAt || '').replace(' ', 'T') + (/Z|[+-]\d\d:?\d\d$/.test(createdAt || '') ? '' : 'Z'));
    return new Date((Number.isFinite(t) ? t : Date.now()) + days[step] * 86400000).toISOString();
}

export async function runNurture(env, settings, base, { onlyLead } = {}) {
    const db = env.TRAINING_DB;
    await ensureGrowthTables(db);
    const n = settings.nurture && settings.nurture.templates ? settings.nurture : null;
    if (!n || !n.templates.length) return { status: 'skipped', note: 'No email templates.' };
    if (!marketingConfigured(env)) {
        const w = await db.prepare(`SELECT COUNT(*) AS n FROM growth_leads WHERE status = 'active' AND next_send_at IS NOT NULL`).first();
        return { status: 'skipped', note: `Email is not configured (add the Gmail script in Cloudflare: GMAIL_SCRIPT_URL and GMAIL_SCRIPT_SECRET; or Postmark), so nothing was sent. ${(w && w.n) || 0} lead(s) are waiting and get the sequence once it is.` };
    }
    if (!base) return { status: 'skipped', note: 'No site address yet: set the canonical URL (SEO tab) or open the Growth page once, so the emails can link back.' };
    const day = today(), sent = await db.prepare(`SELECT n FROM growth_sends WHERE day = ?`).bind(day).first();
    const room = Math.max(0, n.cap - ((sent && sent.n) || 0));
    if (!room) return { status: 'skipped', note: `Today's cap (${n.cap}) is reached; the rest go tomorrow.` };
    const q = onlyLead ? db.prepare(`SELECT * FROM growth_leads WHERE id = ? AND status = 'active' AND next_send_at <= ?`).bind(onlyLead, nowIso())
        : db.prepare(`SELECT * FROM growth_leads WHERE status = 'active' AND next_send_at IS NOT NULL AND next_send_at <= ? ORDER BY next_send_at LIMIT ?`).bind(nowIso(), Math.min(room, 50));
    const due = (await q.all()).results || [];
    if (!due.length) return { status: 'ok', note: 'No emails due.' };
    await syncLeadStatuses(env, due);   // registered or paid since: the sequence stops
    const progs = await programs(db), offer = await activeOffer(db);
    const list = progs.suites.slice(0, 5).map((s) => `- ${s.name}: ${s.about}`).join('\n');
    let ok = 0, stopped = 0, refused = 0, failed = '', inARow = 0, quotaFull = false;
    for (const l of due) {
        if (l.status !== 'active') { stopped++; continue; }
        const step = l.seq_step || 0, t = n.templates[step];
        if (!t) { await db.prepare(`UPDATE growth_leads SET status = 'completed', next_send_at = NULL, updated_at = datetime('now') WHERE id = ?`).bind(l.id).run(); continue; }
        // the step is taken before the email goes, so two runs at once can never send it twice; it is given back if the send fails.
        // The next one waits its full gap from this send, so a late email is never followed by another in the same minute.
        const gap = step + 1 < n.days.length ? new Date(Date.now() + Math.max(0, n.days[step + 1] - n.days[step]) * 86400000).toISOString() : null;
        const planned = nextDue(l.created_at, n.days, step + 1), next = planned && gap && gap > planned ? gap : planned;
        const took = await db.prepare(`UPDATE growth_leads SET seq_step = ?, next_send_at = ?, updated_at = datetime('now') WHERE id = ? AND status = 'active' AND COALESCE(seq_step, 0) = ? AND next_send_at = ?`)
            .bind(step + 1, next, l.id, step, l.next_send_at).run();
        if (!(took && took.meta && took.meta.changes)) continue;
        const giveBack = (at) => db.prepare(`UPDATE growth_leads SET seq_step = ?, next_send_at = ? WHERE id = ? AND status = 'active'`).bind(step, at, l.id).run();
        const unsub = await unsubUrl(env, base, l);
        const link = `${base}${settings.default_funnel ? '/go/' + settings.default_funnel : '/start'}?utm_source=email&utm_medium=nurture&utm_campaign=nurture-${step + 1}${l.ref ? '&ref=' + encodeURIComponent(l.ref) : offer && offer.code ? '&ref=' + offer.code : ''}`;
        const vars = { first_name: l.first_name || 'there', site_name: settings.site_name || SITE_NAME, link, offer: offer ? offer.text : '', programs: list, unsubscribe: unsub };
        const subject = fillTemplate(t.subject, vars).replace(/\s+/g, ' ').trim(), body = fillTemplate(t.body, vars).replace(/\n{3,}/g, '\n\n').trim();
        const text = `${body}\n\n--\nYou are receiving this because you asked ${vars.site_name} to email you. Unsubscribe: ${unsub}`;
        const r = await sendMarketingEmail(env, { to: l.email, subject, text, html: emailHtml(body, unsub, vars.site_name), unsubscribeUrl: unsub, log: { kind: 'growth-nurture', ref: 'email ' + (step + 1) } });
        if (!r.ok && r.quota) { await giveBack(l.next_send_at); quotaFull = true; break; }   // (the Gmail script's day is used up: the rest wait, not an error)
        // one address the mail service refuses is stopped and the rest go on; three failures in a row means the service itself is down
        if (!r.ok && r.refused) { await db.prepare(`UPDATE growth_leads SET status = 'refused', seq_step = ?, next_send_at = NULL, updated_at = datetime('now') WHERE id = ?`).bind(step, l.id).run(); refused++; inARow = 0; continue; }
        if (!r.ok) { await giveBack(new Date(Date.now() + 6 * 3600000).toISOString()); failed = r.error; if (++inARow >= 3) break; continue; }
        inARow = 0;
        await db.prepare(`UPDATE growth_leads SET last_sent_at = datetime('now'), status = CASE WHEN ? IS NULL AND status = 'active' THEN 'completed' ELSE status END, updated_at = datetime('now') WHERE id = ?`).bind(next, l.id).run();
        await db.prepare(`INSERT INTO growth_sends (day, n) VALUES (?, 1) ON CONFLICT(day) DO UPDATE SET n = n + 1`).bind(day).run();
        ok++;
    }
    const note = `${ok} email(s) sent${stopped ? `, ${stopped} stopped (registered or paid)` : ''}${refused ? `, ${refused} address(es) refused by the mail service and stopped` : ''}${failed ? `. ${inARow >= 3 ? 'Stopped on an error' : 'Some could not be sent and are tried again later'}: ${failed}` : ''}.${quotaFull ? ' ' + GMAIL_LIMIT_NOTE : ''}`;
    return { status: failed ? 'error' : 'ok', note };
}

/* ================================================================== c. the auto SEO blog */
export function templateArticle(suite, angle, facts = KEY_FACTS) {
    const niche = nicheOf(suite.name), title = angle.title(niche);
    const learn = (suite.learn || []).map((l) => `- ${l}`).join('\n');
    const body = [
        `${an(niche.toLowerCase()).replace(/^a/, 'A')} virtual assistant (VA) supports a law firm or a busy professional remotely. ${suite.about} It is steady, in-demand work that can be done from home, and it can be learned step by step.`,
        `## What the work looks like`,
        `Most days mix client communication, careful documentation and follow-ups. A good ${niche.toLowerCase()} VA keeps files complete, deadlines visible and the people they support informed without being asked.`,
        learn ? `Typical tasks you train for:\n${learn}` : '',
        `## Skills that matter`,
        `- Clear, professional written and spoken English\n- Attention to detail with documents and dates\n- Comfort with email, calendars and case or task systems\n- Following a firm's standard operating procedures\n- Knowing when to ask, and keeping a record of what was done`,
        `## How to train for it at your own pace`,
        `${facts[1]} ${facts[2]}`,
        `${facts[3]} ${facts[4]}`,
        `## A simple way to start`,
        `- Pick the Suite that matches the work you want (the [3-question quiz](/start) helps)\n- Work through its lessons and story videos\n- Practise until the feedback is clean, then earn the Suite's certificate\n- Add another Suite later, or unlock every niche with the Full Suite`,
        `## Frequently asked`,
        `**Do I need experience?** No. Beginners start with the foundations; people from admin, customer service or healthcare often move faster.`,
        `**How long does it take?** It is self-paced, with no batches or fixed schedules. Start any day.`,
        `**What does it cost?** You pay per Suite${suite.php ? ` (the ${suite.name} is ${peso(suite.php)})` : ''}, or unlock every Suite with the Full Suite.`
    ].filter(Boolean).join('\n\n');
    return { title, description: `${title.replace(/\?$/, '')}: the tasks, the skills and a self-paced way to train for ${niche.toLowerCase()} VA work, with practice simulators and instant feedback.`.slice(0, 300), body };
}

async function uniqueSlug(db, base) {
    let s = slugify(base) || 'article', i = 1;
    while (await db.prepare(`SELECT 1 FROM growth_blog WHERE slug = ?`).bind(i === 1 ? s : `${s}-${i}`).first()) i++;
    return i === 1 ? s : `${s}-${i}`.slice(0, 60);
}

export async function publishArticle(env, settings, id, base) {
    const db = env.TRAINING_DB;
    await db.prepare(`UPDATE growth_blog SET status = 'published', published_at = COALESCE(published_at, datetime('now')), updated_at = datetime('now') WHERE id = ?`).bind(id).run();
    const a = await db.prepare(`SELECT slug FROM growth_blog WHERE id = ?`).bind(id).first();
    if (a && base) await pingIndexNow(env, settings, base, ['/blog/' + a.slug, '/blog', '/llms.txt', '/llms-full.txt', ...suitePaths((await programs(db)).suites)]);
    return a;
}

// Publishing is automatic: an article the job wrote while approval was on goes out too, the oldest first, one a day. (Never one an
// admin took down, wrote or edited: those have a published_at, or are theirs.)
const WAITING = `status = 'draft' AND source IN ('ai', 'template') AND published_at IS NULL AND COALESCE(updated_at, created_at) = created_at`;
export async function releaseWaiting(env, settings, base) {
    const a = await env.TRAINING_DB.prepare(`SELECT id, title FROM growth_blog WHERE ${WAITING} ORDER BY id LIMIT 1`).first();
    if (!a) return null;
    await publishArticle(env, settings, a.id, base);
    return { status: 'ok', note: `Published "${a.title}", which was waiting.` };
}
export async function runBlog(env, settings, base) {
    const db = env.TRAINING_DB;
    await ensureGrowthTables(db);
    if (settings.blog_mode === 'publish') { const w = await releaseWaiting(env, settings, base); if (w) return w; }
    const progs = await programs(db);
    if (!progs.suites.length) return { status: 'skipped', note: 'No Suites in the topics table to write about.' };
    progs.suites = featuredFirst(progs.suites);
    // the next (Suite, angle) not written about yet
    const written = ((await db.prepare(`SELECT topic FROM growth_blog`).all()).results) || [];
    const used = new Set(written.map((r) => r.topic));
    let suite = null, angle = null;
    for (const a of BLOG_ANGLES) { for (const s of progs.suites) { if (!used.has(s.key + '|' + a.id)) { suite = s; angle = a; break; } } if (suite) break; }
    // (every pair written about: go round them all again, in order)
    if (!suite) { const S = progs.suites.length, c = written.length % (S * BLOG_ANGLES.length); suite = progs.suites[c % S]; angle = BLOG_ANGLES[Math.floor(c / S)]; }
    const niche = nicheOf(suite.name);
    let art = templateArticle(suite, angle), via = 'template';
    const ai = await aiJson(env, 'You write helpful, accurate SEO blog articles for an online virtual assistant training platform. Use only the facts given about the platform; no invented statistics, salaries, testimonials or guarantees. Plain English, practical, 700 to 1000 words. Answer with JSON only.',
        `Platform: ${settings.site_name || SITE_NAME}.\nPlatform facts:\n- ${KEY_FACTS.join('\n- ')}\nSuite: ${suite.name}: ${suite.about}\nWhat it teaches: ${(suite.learn || []).join('; ')}\n` +
        `Write an article titled close to "${angle.title(niche)}" targeting the search phrase "${angle.kw(niche)}". Body format: paragraphs separated by a blank line, "## " for section headings, "- " for list items, **bold** allowed, and link the quiz as [the 3-question quiz](/start). End with a short FAQ section.\n` +
        `Answer as JSON: {"title": "...", "description": "a 150-character meta description", "body": "..."}`, 3500);
    if (ai && typeof ai.title === 'string' && typeof ai.body === 'string' && ai.body.length > 800 && ai.title.length > 10) {
        art = { title: clip(ai.title, 140), description: clip(ai.description || art.description, 300), body: clip(ai.body, 20000) }; via = 'AI';
    }
    const slug = await uniqueSlug(db, art.title);
    const r = await db.prepare(`INSERT INTO growth_blog (slug, title, description, body, topic, status, source, updated_at) VALUES (?, ?, ?, ?, ?, 'draft', ?, datetime('now'))`)
        .bind(slug, art.title, art.description, art.body, suite.key + '|' + angle.id, via === 'AI' ? 'ai' : 'template').run();
    if (settings.blog_mode === 'publish') { await publishArticle(env, settings, r.meta.last_row_id, base); return { status: 'ok', note: `Published "${art.title}" (/blog/${slug}, ${via}).` }; }
    return { status: 'ok', note: `Drafted "${art.title}" (${via}): waiting for approval in Auto Marketer → Blog.` };
}

/* ================================================================== d. promo windows */
export async function runPromo(env) {
    const db = env.TRAINING_DB;
    await ensureGrowthTables(db);
    const now = nowIso(), notes = [];
    const rows = (await db.prepare(`SELECT * FROM growth_windows WHERE state <> 'done' ORDER BY starts_at`).all()).results || [];
    for (const w of rows) {
        if (w.ends_at <= now) {
            if (w.state === 'active' && w.kind === 'launch') await setLaunch(db, false);
            await db.prepare(`UPDATE growth_windows SET state = 'done' WHERE id = ?`).bind(w.id).run();
            notes.push(`${w.state === 'active' ? 'Ended' : 'Skipped (its time passed)'}: ${w.label || w.kind}`);
        } else if (w.state === 'scheduled' && w.starts_at <= now) {
            if (w.kind === 'launch') await setLaunch(db, true, { slots: w.slots || undefined, days: Math.max(1, Math.ceil((Date.parse(w.ends_at) - Date.now()) / 86400000)), item: w.code || undefined, endsAt: w.ends_at });
            await db.prepare(`UPDATE growth_windows SET state = 'active' WHERE id = ?`).bind(w.id).run();
            notes.push(`Started: ${w.label || w.kind}${w.code ? ' (' + w.code.replace(/^topic:/, '') + ')' : ''}`);
        }
    }
    return { status: 'ok', note: notes.length ? notes.join('; ') : 'No promo window starts or ends now.', changed: notes.length };
}

/* ================================================================== running them */
export async function runJob(env, job, { manual = false, request } = {}) {
    const db = env.TRAINING_DB;
    await ensureGrowthTables(db);
    const settings = await getSettings(db);
    let base = await jobBase(env, settings);
    if (!base && request) { try { base = new URL(request.url).origin; } catch (e) { /* none */ } }
    let out;
    try {
        if (job === 'social') out = base ? await runSocial(env, settings, base) : { status: 'skipped', note: 'No site address yet: set the canonical URL (SEO tab) or open the Growth page once.' };
        else if (job === 'nurture') out = await runNurture(env, settings, base);
        else if (job === 'blog') out = await runBlog(env, settings, base);
        else if (job === 'promo') out = await runPromo(env);
        else if (job === 'followup') out = await runFollowThrough(env, base, { manual });   // 🔔 sign-ups with no progress yet (_follow-through.js)
        else if (job === 'learner_mail') out = await runLearnerMail(env, base, { manual });   // 📬 current learners (_learner-mail.js)
        else if (job === 'outreach') out = await runOutreach(env, base, { manual });   // 📨 law firms (_outreach.js)
        else if (job === 'visitor_digest') out = await runVisitorDigest(env, base);   // 👀 yesterday's visitors and leads, to the owner (_visitors.js)
        else return { status: 'error', note: 'Unknown job.' };
    } catch (e) { out = { status: 'error', note: e.message }; }
    // (a scheduled promo or nurture run that did nothing is not logged: the log keeps what happened)
    // (and a skip that says the same as the last run today, e.g. "Email is not configured", is logged once a day, not every hour)
    let quiet = !manual && ((job === 'promo' && !out.changed) || (job === 'nurture' && /^No emails due|^Today's cap/.test(out.note))
        || ((job === 'followup' || job === 'learner_mail' || job === 'outreach') && out.status === 'ok' && !out.changed));
    // (the same for the follow-through's errors: a mail service that stays down is one line a day, not one every half hour)
    if (!manual && !quiet && (out.status === 'skipped' || ((job === 'followup' || job === 'learner_mail' || job === 'outreach') && out.status === 'error'))) {
        const last = (await jobStates(db)).find((j) => j.job === job);
        quiet = !!last && String(last.lastRun || '').slice(0, 10) === today() && String(last.lastNote || '').replace(/^\[Run now\] /, '') === out.note;
    }
    if (!quiet) await logRun(db, job, out.status, (manual ? '[Run now] ' : '') + out.note);
    return out;
}

const dayOf = (sqlTime) => String(sqlTime || '').slice(0, 10);
// One tick (_growth-tick.js): each switched-on job that is due. → [{ job, status, note }]
export async function runScheduled(env, now = new Date()) {
    const db = env.TRAINING_DB;
    await ensureGrowthTables(db);
    const settings = await getSettings(db), states = await jobStates(db), hour = now.getUTCHours(), d = now.toISOString().slice(0, 10);
    await putSetting(db, 'last_tick', now.toISOString()).catch(() => {});
    const out = [];
    // (the sign-up follow-through goes first and the learner emails second: they are short and send email, so they must not
    // wait behind the AI jobs in a tick that the host may cut off: _follow-through.js, _learner-mail.js)
    const first = (s) => (s.job === 'followup' ? 0 : s.job === 'learner_mail' ? 1 : s.job === 'outreach' ? 2 : 3);
    for (const s of [...states].sort((a, b) => first(a) - first(b))) {
        if (!s.enabled) continue;
        let due = s.job === 'promo' || s.job === 'nurture' || s.job === 'followup' || s.job === 'learner_mail' || s.job === 'outreach';   // (followup and learner_mail space their own runs)
        if (s.job === 'visitor_digest') due = dayOf(s.lastRun) !== d;   // (a new UTC day is 8 AM in Manila)
        if (s.job === 'social') due = hour >= settings.social_hour && dayOf(s.lastRun) !== d;
        if (s.job === 'blog') {
            const last = await db.prepare(`SELECT MAX(created_at) AS t FROM growth_blog`).first();
            const age = last && last.t ? (now.getTime() - Date.parse(last.t.replace(' ', 'T') + 'Z')) / 86400000 : Infinity;
            const waiting = settings.blog_mode === 'publish' && await db.prepare(`SELECT 1 AS y FROM growth_blog WHERE ${WAITING} LIMIT 1`).first();
            due = hour >= settings.blog_hour && dayOf(s.lastRun) !== d && (!!waiting || age >= settings.blog_every_days - 0.05);
        }
        if (due) out.push({ job: s.job, ...(await runJob(env, s.job)) });
    }
    return out;
}
