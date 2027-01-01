// 👀 Page visitors (functions/api/visits.js, /visitors.html) and the daily summary email of visitors and leads.
//
// Anonymous by design, like the sales funnel: a browser is the random id it made itself (funnel.js, tvc_fsid). No name, email,
// username or IP address is kept with a visit: only the day, the page, that id, a short source tag and the country Cloudflare saw.
// One row per (day, page, id), with how many times it was opened that day.
//
// A visitor only becomes a lead by typing their email into a form and ticking the box (api/lead.js). The lead keeps the page it
// signed up on, never the visitor's id, so what somebody looked at is not tied to their name.
//
// Days are Manila days, like the ledger's.
import { ensureGrowthTables } from './_growth.js';
import { ensureFunnelTables } from './api/funnel.js';
import { sendTransactionalEmail, mailProvider, NOT_SET_UP } from './_email.js';
import { notifyAddress } from './_payment-notify.js';
import { journeyReport } from './_journeys.js';

export const KEEP_DAYS = 400;
let ok = false;
export async function ensureVisitTables(db) {
    if (ok) return;
    await db.prepare(`CREATE TABLE IF NOT EXISTS page_visits (day TEXT NOT NULL, path TEXT NOT NULL, sid TEXT NOT NULL, views INTEGER NOT NULL DEFAULT 1,
        src TEXT NOT NULL DEFAULT 'direct', country TEXT, PRIMARY KEY (day, path, sid))`).run();
    ok = true;
}

const MANILA = 8 * 3600000;
export const manilaDay = (t = Date.now()) => new Date(t + MANILA).toISOString().slice(0, 10);
export const dayBefore = (day, n) => new Date(Date.parse(day + 'T00:00:00Z') - n * 86400000).toISOString().slice(0, 10);

// The pages counted, by their address without .html. Anything else (an admin page, a made-up address) is not.
export const PAGES = {
    '/': 'Main page', '/start': 'Find your VA path (quiz)', '/bootcamp': 'Bootcamp', '/registration': 'Register', '/trainee-login': 'Trainee login',
    '/community': 'The Circle', '/join-circle': 'Join The Circle', '/jobs': 'Verified jobs', '/red-flags': 'Red-Flag Radar', '/about': 'About & FAQ', '/blog': 'Blog', '/suites': 'Training Suites',
    '/employers': 'For employers', '/hire': 'Hire a VA', '/law-firms': 'For law firms',
    '/blueprint': 'Blueprint', '/certificate': 'Certificate page', '/programs': 'Training Hub (signed in)', '/simulators': 'Simulators menu (signed in)', '/community-chat': 'Community Chat (signed in)', '/flashcards': 'Flash cards (signed in)', '/decks': 'Lessons (signed in)', '/paid': 'Payment page',
    // the simulators (signed in): each by its page's own title
    '/simulators/calendar': 'Calendaring', '/simulators/call': 'Call Sim', '/simulators/calsim': 'Schedule Board', '/simulators/campaign-circle': 'Campaign Circle',
    '/simulators/care-circle': 'Care Circle', '/simulators/claimant-circle': 'Claimant Circle', '/simulators/client-circle': 'Client Circle', '/simulators/closing-circle': 'Closing Circle',
    '/simulators/decree-circle': 'Decree Circle', '/simulators/demand-packet': 'Packet Assembly', '/simulators/docket': 'Due Date Workshop', '/simulators/drafting': 'Letter Workbench',
    '/simulators/drive': 'Folder Blueprint', '/simulators/efiling': 'Filing Counter', '/simulators/email-replies': 'Email Replies', '/simulators/email': 'Mail Sorting Room',
    '/simulators/estate-circle': 'Estate Circle', '/simulators/gcal-review': 'Trainee Evaluations', '/simulators/gcal': 'Basic Calendaring', '/simulators/lab': 'Skills Lab',
    '/simulators/lead-circle': 'Lead Circle', '/simulators/ledger-circle': 'Ledger Circle', '/simulators/lemon-circle': 'Lemon Circle', '/simulators/lien-circle': 'Lien Circle',
    '/simulators/mark-circle': 'Mark Circle', '/simulators/matter-circle': 'Matter Circle', '/simulators/my-evaluations': 'My Feedback', '/simulators/order-circle': 'Order Circle',
    '/simulators/petition-circle': 'Petition Circle', '/simulators/realty-circle': 'Realty Circle', '/simulators/records': 'Records Chase', '/simulators/site-circle': 'Site Circle',
    '/simulators/support-circle': 'Support Circle', '/simulators/talent-circle': 'Talent Circle'
};
export function cleanPath(v) {
    let p = String(v || '').toLowerCase().split(/[?#]/)[0];
    if (p.length > 120 || !/^\/[a-z0-9/_.-]*$/.test(p)) return '';
    p = p.replace(/\.html$/, '').replace(/\/+/g, '/').replace(/(.)\/$/, '$1');
    if (p === '/index') p = '/';
    if (p === '/decks/index' || p === '/decks/deck') p = '/decks';
    if (Object.hasOwn(PAGES, p)) return p;
    return /^\/(go|blog)\/[a-z0-9][a-z0-9-]{0,59}$/.test(p) ? p : '';
}
export const pageName = (p) => PAGES[p] || (p.startsWith('/go/') ? 'Funnel: ' + p.slice(4) : p.startsWith('/suites/') ? 'Suite: ' + p.slice(8).replace(/-/g, ' ') : p.startsWith('/blog/') ? 'Blog: ' + p.slice(6).replace(/-/g, ' ') : p);

const all = async (q) => (await q.all()).results || [];
const rate = (n, of) => of > 0 ? Math.round((n / of) * 1000) / 10 : null;
// a lead's created_at is UTC ('YYYY-MM-DD HH:MM:SS'): its Manila day, in SQL
const LEAD_DAY = `date(created_at, '+8 hours')`;

// The numbers from one Manila day to another (both included).
export async function visitReport(db, from, to) {
    await ensureVisitTables(db); await ensureGrowthTables(db); await ensureFunnelTables(db);
    const [total, pages, daily, sources, countries, leadsBy, leadDays, leadKinds] = await Promise.all([
        db.prepare(`SELECT COUNT(DISTINCT sid) AS visitors, SUM(views) AS views FROM page_visits WHERE day BETWEEN ? AND ?`).bind(from, to).first(),
        // registered: of the visitors who saw this page, how many made an account (the funnel's own step, by the same random id)
        all(db.prepare(`SELECT v.path, COUNT(DISTINCT v.sid) AS visitors, SUM(v.views) AS views, COUNT(DISTINCT f.sid) AS registered
            FROM page_visits v LEFT JOIN funnel_events f ON f.sid = v.sid AND f.step = 'registered' WHERE v.day BETWEEN ? AND ? GROUP BY v.path ORDER BY visitors DESC, v.path LIMIT 200`).bind(from, to)),
        all(db.prepare(`SELECT day, COUNT(DISTINCT sid) AS visitors, SUM(views) AS views FROM page_visits WHERE day BETWEEN ? AND ? GROUP BY day`).bind(from, to)),
        all(db.prepare(`SELECT src, COUNT(DISTINCT sid) AS visitors FROM page_visits WHERE day BETWEEN ? AND ? GROUP BY src ORDER BY visitors DESC, src LIMIT 15`).bind(from, to)),
        all(db.prepare(`SELECT country, COUNT(DISTINCT sid) AS visitors FROM page_visits WHERE day BETWEEN ? AND ? AND country IS NOT NULL GROUP BY country ORDER BY visitors DESC, country LIMIT 15`).bind(from, to)),
        all(db.prepare(`SELECT COALESCE(page, CASE WHEN source <> 'site' THEN '/go/' || source END) AS path, COUNT(*) AS n FROM growth_leads WHERE ${LEAD_DAY} BETWEEN ? AND ? GROUP BY 1`).bind(from, to)),
        all(db.prepare(`SELECT ${LEAD_DAY} AS day, COUNT(*) AS n FROM growth_leads WHERE ${LEAD_DAY} BETWEEN ? AND ? GROUP BY 1`).bind(from, to)),
        all(db.prepare(`SELECT kind, COUNT(*) AS n FROM growth_leads WHERE ${LEAD_DAY} BETWEEN ? AND ? GROUP BY kind`).bind(from, to))]);
    const leadsOn = Object.fromEntries(leadsBy.filter((r) => r.path).map((r) => [r.path, r.n]));
    const list = pages.map((r) => ({ path: r.path, name: pageName(r.path), visitors: r.visitors, views: r.views, leads: leadsOn[r.path] || 0, registered: r.registered, leadRate: rate(leadsOn[r.path] || 0, r.visitors) }));
    // (a page with a lead and no visit counted, e.g. a browser that blocks the counter, still shows its lead)
    for (const [path, n] of Object.entries(leadsOn)) if (!list.some((p) => p.path === path)) list.push({ path, name: pageName(path), visitors: 0, views: 0, leads: n, registered: 0, leadRate: null });
    const kinds = Object.fromEntries(leadKinds.map((r) => [r.kind, r.n])), leads = leadKinds.reduce((a, r) => a + r.n, 0);
    const byDay = Object.fromEntries(daily.map((r) => [r.day, r])), leadDay = Object.fromEntries(leadDays.map((r) => [r.day, r.n])), days = [];
    for (let d = from; d <= to; d = dayBefore(d, -1)) days.push({ day: d, visitors: (byDay[d] || {}).visitors || 0, views: (byDay[d] || {}).views || 0, leads: leadDay[d] || 0 });
    const visitors = (total && total.visitors) || 0;
    return { from, to, visitors, views: (total && total.views) || 0, leads, vaLeads: kinds.va || 0, clientLeads: kinds.client || 0, leadRate: rate(leads, visitors), pages: list, daily: days, sources, countries };
}

// 📬 The daily summary (the visitor_digest job): yesterday's visitors, top pages and new leads, to the owner's address.
export async function runVisitorDigest(env, base) {
    const db = env.TRAINING_DB;
    await ensureVisitTables(db);
    await db.prepare(`DELETE FROM page_visits WHERE day < ?`).bind(dayBefore(manilaDay(), KEEP_DAYS)).run();
    if (!mailProvider(env)) return { status: 'skipped', note: NOT_SET_UP };
    const day = dayBefore(manilaDay(), 1), r = await visitReport(db, day, day), before = await visitReport(db, dayBefore(day, 1), dayBefore(day, 1));
    if (!r.visitors && !r.leads) return { status: 'ok', note: `No visitors or leads on ${day}, so no summary was sent.` };
    const fresh = await all(db.prepare(`SELECT first_name, email, kind, page, note FROM growth_leads WHERE ${LEAD_DAY} = ? ORDER BY id DESC LIMIT 25`).bind(day));
    // 🧭 the week's biggest reasons people stop (one day is too few to say)
    let stops = []; try { stops = (await journeyReport(db, dayBefore(day, 6), day)).findings.slice(0, 3); } catch (e) { /* the summary goes out without them */ }
    const text = [`${day} (Manila time)`, '', `Visitors: ${r.visitors} (the day before: ${before.visitors})`, `Page views: ${r.views}`,
        `New leads: ${r.leads}${r.leads ? ` (${r.vaLeads} VA, ${r.clientLeads} client)` : ''}`,
        '', 'Top pages', ...r.pages.filter((p) => p.visitors).slice(0, 8).map((p) => `- ${p.name}: ${p.visitors} visitor${p.visitors === 1 ? '' : 's'}${p.leads ? `, ${p.leads} lead${p.leads === 1 ? '' : 's'}` : ''}`),
        ...(stops.length ? ['', 'Where visitors stop (last 7 days)', ...stops.map((f) => `- ${f.title}. ${f.why} ${f.fix}`)] : []),
        ...(fresh.length ? ['', 'New leads', ...fresh.map((l) => `- ${l.kind === 'client' ? 'Client' : 'VA'}: ${l.first_name || 'No name'}, ${l.email}${l.page ? `, from ${pageName(l.page)}` : ''}${l.note ? `\n  "${String(l.note).replace(/\s+/g, ' ').slice(0, 200)}"` : ''}`)] : []),
        ...(base ? ['', 'Open the dashboard:', base + '/visitors.html'] : [])].join('\n');
    const sent = await sendTransactionalEmail(env, { to: notifyAddress(env), tag: 'visitor-digest', log: { kind: 'visitor-digest', ref: day }, text,
        subject: `${r.visitors} visitor${r.visitors === 1 ? '' : 's'}, ${r.leads} new lead${r.leads === 1 ? '' : 's'} on ${day}` });
    return sent.ok ? { status: 'ok', note: `Summary for ${day} sent.` } : { status: 'error', note: `The summary for ${day} was not sent: ${sent.error}` };
}
