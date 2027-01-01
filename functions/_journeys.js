// 🧭 Visitor journeys: how far each visit got, and where it stopped (the client is /journey.js, loaded by /visit.js; the API is
// functions/api/journey.js; the page is /visitors.html).
//
// Anonymous, like the visit counter: a browser is the random id it made itself (funnel.js, tvc_fsid). Kept for a visit: the pages
// opened, how long and how far down each was read, which buttons and links were pressed (the words on them), which boxes of a form
// were reached (their names) and the message the form showed. NEVER kept: what somebody types, their name, email or IP address.
// Once somebody signs in, only which step they reached is kept here. Journeys are deleted after KEEP_JOURNEYS days.
//
// Tables (TRAINING_DB, made on first use)
//   visitor_pages   one row a page opened: pv (its random id), visit, sid, day (Manila), at, seen (last heard from, UTC), path, src,
//                   device, country, member, secs, depth (% of the page), section (the last one on screen), sections (furthest),
//                   field (the last box reached), tried (times the form was sent), err (its last message), press (the last button)
//   visitor_acts    the small things in order, for one visit's timeline: pv, n, t (seconds into the page), kind, what
import { PAGES, cleanPath, pageName, manilaDay, dayBefore } from './_visitors.js';
import { ensureFunnelTables } from './api/funnel.js';

export const KEEP_JOURNEYS = 90, MAX_ACTS = 80, KINDS = ['press', 'section', 'field', 'send', 'error', 'popup', 'lesson'];
export { PAGES, cleanPath, pageName, manilaDay, dayBefore };
let ok = false;
export async function ensureJourneyTables(db) {
    if (ok) return;
    await db.prepare(`CREATE TABLE IF NOT EXISTS visitor_pages (pv TEXT PRIMARY KEY, visit TEXT NOT NULL, sid TEXT NOT NULL, day TEXT NOT NULL, at TEXT NOT NULL, seen TEXT NOT NULL,
        path TEXT NOT NULL, src TEXT NOT NULL DEFAULT 'direct', device TEXT, country TEXT, member INTEGER NOT NULL DEFAULT 0, secs INTEGER NOT NULL DEFAULT 0, depth INTEGER NOT NULL DEFAULT 0,
        section TEXT, sections INTEGER NOT NULL DEFAULT 0, field TEXT, tried INTEGER NOT NULL DEFAULT 0, err TEXT, press TEXT, lesson INTEGER NOT NULL DEFAULT 0)`).run();
    await db.prepare(`CREATE INDEX IF NOT EXISTS visitor_pages_day ON visitor_pages (day, path)`).run();
    await db.prepare(`CREATE INDEX IF NOT EXISTS visitor_pages_visit ON visitor_pages (visit)`).run();
    await db.prepare(`CREATE INDEX IF NOT EXISTS visitor_pages_sid ON visitor_pages (sid)`).run();
    await db.prepare(`CREATE TABLE IF NOT EXISTS visitor_acts (pv TEXT NOT NULL, n INTEGER NOT NULL, t INTEGER NOT NULL DEFAULT 0, kind TEXT NOT NULL, what TEXT, PRIMARY KEY (pv, n))`).run();
    ok = true;
}

// words off a page, made safe to keep: one line, short, and nothing that could be an email address, a phone number or a long number
export const words = (v, max = 80) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f\s]+/g, ' ').replace(/\S+@\S+/g, '(email)').replace(/\+?\d[\d ().-]{6,}\d/g, '(number)').trim().slice(0, max);

const all = async (q) => (await q.all()).results || [];
const pct = (n, of) => of > 0 ? Math.round((n / of) * 100) : 0;

// A browser's story over the period, one row each. "fresh": a person who could still sign up. Somebody who already had an account
// (signed in here without registering, or registered before) is counted apart, so they never look like a visitor who gave up.
const PEOPLE = `WITH p AS (SELECT sid, MIN(at) AS first, MAX(path = '/registration') AS opened, MAX(path = '/registration' AND field IS NOT NULL) AS began, MAX(path = '/registration' AND tried > 0) AS sent,
        MAX(path = '/trainee-login') AS login, MAX(member) AS member, MAX(member = 1 AND path = '/programs') AS hub, MAX(lesson) AS lesson, MAX(device = 'Phone') AS phone, MIN(src) AS src,
        COUNT(*) AS pages, SUM(secs) AS secs, MAX(depth) AS depth FROM visitor_pages WHERE day BETWEEN ? AND ? GROUP BY sid),
    r AS (SELECT p.*, (f.sid IS NOT NULL) AS joined, (f.sid IS NULL AND p.member = 1) OR (f.sid IS NOT NULL AND f.created_at < datetime(p.first, '-1 hour')) AS old
        FROM p LEFT JOIN funnel_events f ON f.sid = p.sid AND f.step = 'registered'),
    fresh AS (SELECT * FROM r WHERE NOT old)`;
// each visit's last page: where it ended
const LAST = `last AS (SELECT v.*, ROW_NUMBER() OVER (PARTITION BY v.visit ORDER BY v.at DESC, v.rowid DESC) AS k FROM visitor_pages v WHERE v.day BETWEEN ? AND ?)`;

export const FIELDS = ['First Name', 'M.I.', 'Last Name', 'Suffix', 'Email', 'Username', 'Password', 'Retype Password'];

export async function journeyReport(db, from, to) {
    await ensureJourneyTables(db); await ensureFunnelTables(db);
    const q = (sql, ...a) => db.prepare(sql).bind(from, to, ...a), one = (sql, ...a) => q(sql, ...a).first();
    const SUM = (s) => `COALESCE(SUM(${s}), 0)`;
    const [t, known, ends, fields, errors, pages, by, sections, regVisits] = await Promise.all([
        one(`${PEOPLE} SELECT COUNT(*) AS visitors, ${SUM('opened OR joined')} AS opened, ${SUM('began OR sent OR joined')} AS began, ${SUM('sent OR joined')} AS sent, ${SUM('joined')} AS joined, ${SUM('joined AND (hub OR lesson)')} AS hub, ${SUM('joined AND lesson')} AS lesson,
            ${SUM('login AND NOT opened AND NOT joined')} AS loginOnly, ${SUM('pages = 1 AND secs < 10 AND NOT joined')} AS bounced, ${SUM('NOT opened AND NOT joined')} AS never FROM fresh`),
        one(`${PEOPLE} SELECT COUNT(*) AS n FROM r WHERE old`),
        // where the visits that ended without an account ended (the last page of each visit)
        all(db.prepare(`${PEOPLE}, ${LAST} SELECT last.path, COUNT(*) AS n FROM last JOIN fresh ON fresh.sid = last.sid AND NOT fresh.joined WHERE last.k = 1 GROUP BY last.path ORDER BY n DESC, last.path LIMIT 8`).bind(from, to, from, to)),
        // the last box of the sign-up form somebody reached before giving up
        all(db.prepare(`${PEOPLE}, ${LAST} SELECT field AS what, COUNT(*) AS n FROM (SELECT l.field, ROW_NUMBER() OVER (PARTITION BY l.sid ORDER BY l.at DESC) AS j FROM last l JOIN fresh ON fresh.sid = l.sid AND NOT fresh.joined WHERE l.path = '/registration' AND l.field IS NOT NULL AND l.tried = 0)
            WHERE j = 1 GROUP BY field ORDER BY n DESC LIMIT 10`).bind(from, to, from, to)),
        // the messages the form answered with, and how many of those people still got in
        all(q(`${PEOPLE} SELECT a.what, COUNT(DISTINCT v.sid) AS n, COUNT(DISTINCT CASE WHEN fresh.joined THEN v.sid END) AS later FROM visitor_acts a JOIN visitor_pages v ON v.pv = a.pv JOIN fresh ON fresh.sid = v.sid
            WHERE a.kind = 'error' AND v.path = '/registration' AND v.day BETWEEN ? AND ? GROUP BY a.what ORDER BY n DESC LIMIT 10`, from, to)),
        all(db.prepare(`${PEOPLE}, ${LAST} SELECT last.path, COUNT(DISTINCT last.sid) AS visitors, COUNT(DISTINCT last.visit) AS visits, SUM(last.k = 1 AND NOT fresh.joined) AS ended, ROUND(AVG(last.secs)) AS secs, ROUND(AVG(last.depth)) AS depth
            FROM last JOIN fresh ON fresh.sid = last.sid WHERE last.member = 0 GROUP BY last.path ORDER BY visitors DESC, last.path LIMIT 30`).bind(from, to, from, to)),
        all(q(`${PEOPLE} SELECT 'device' AS kind, CASE WHEN phone THEN 'Phone' ELSE 'Computer' END AS what, COUNT(*) AS n, SUM(joined) AS joined FROM fresh GROUP BY phone
            UNION ALL SELECT * FROM (SELECT 'source', src, COUNT(*) AS n, SUM(joined) FROM fresh GROUP BY src ORDER BY n DESC LIMIT 8)`)),
        // the main page, part by part: how many visitors had each on screen
        all(q(`${PEOPLE} SELECT a.what, COUNT(DISTINCT v.sid) AS n, MIN(a.n) AS firstSeen, AVG(a.n) AS spot FROM visitor_acts a JOIN visitor_pages v ON v.pv = a.pv JOIN fresh ON fresh.sid = v.sid
            WHERE a.kind = 'section' AND v.path = '/' AND v.day BETWEEN ? AND ? GROUP BY a.what ORDER BY n DESC, spot LIMIT 16`, from, to)),
        one(`${PEOPLE} SELECT COUNT(*) AS n FROM fresh WHERE EXISTS (SELECT 1 FROM visitor_pages v WHERE v.sid = fresh.sid AND v.path = '/')`)]);
    const steps = [['visit', 'Visited the site', t.visitors], ['opened', 'Opened the sign-up page', t.opened], ['began', 'Started filling it in', t.began], ['sent', 'Pressed Create My Account', t.sent],
        ['joined', 'Got an account', t.joined], ['hub', 'Reached the Training Hub', t.hub], ['lesson', 'Opened a free lesson', t.lesson]]
        .map(([step, label, count], i, a) => ({ step, label, count, lost: i ? Math.max(0, a[i - 1][2] - count) : 0, pct: i ? pct(count, a[i - 1][2]) : null }));
    const r = { from, to, steps, members: known.n, loginOnly: t.loginOnly, bounced: t.bounced, ends: ends.map((x) => ({ ...x, name: pageName(x.path) })), fields, errors,
        pages: pages.map((x) => ({ ...x, name: pageName(x.path) })), devices: by.filter((x) => x.kind === 'device'), sources: by.filter((x) => x.kind === 'source'), sections, home: regVisits.n };
    r.findings = findings(r);
    return r;
}

// What the numbers say, in plain words, the biggest loss first. Each: { n: people, title, why, fix }. Only from ENOUGH people, so one
// visitor never reads as a pattern.
const ENOUGH = 5;
export function findings(r) {
    const s = Object.fromEntries(r.steps.map((x) => [x.step, x])), out = [], add = (n, title, why, fix) => { if (n > 0) out.push({ n, title, why, fix }); };
    if (s.visit.count < ENOUGH) return out;
    const never = s.visit.count - s.opened.count, top = r.ends[0], people = (n) => `${n} ${n === 1 ? 'person' : 'people'}`;
    if (pct(never, s.visit.count) >= 40) add(never - r.loginOnly, `${pct(never, s.visit.count)}% never open the sign-up page`, `${people(never)} looked around and left.${top ? ` Most visits end on ${top.name}.` : ''}`, 'Make the free sign-up button the first thing on the page most visits end on.');
    if (r.loginOnly) add(r.loginOnly, `${people(r.loginOnly)} landed on the sign-in page and had no account`, 'They opened the sign-in page but never the sign-up page. Buttons to the Suites send a signed-out visitor to sign in.', 'Send the free buttons straight to the sign-up page.');
    if (r.bounced >= 2 && pct(r.bounced, s.visit.count) >= 25) add(r.bounced, `${pct(r.bounced, s.visit.count)}% leave within 10 seconds`, 'They saw one page and closed it.', 'Check that the ad or post they came from promises what the page shows first, and that the page opens fast on a phone.');
    const look = s.opened.count - s.began.count; if (look && s.opened.count >= 3) add(look, `${people(look)} opened the sign-up form and did not start it`, `That is ${pct(look, s.opened.count)}% of everyone who opened it.`, 'Say "free, no card needed" right above the form, and ask for less.');
    const half = s.began.count - s.sent.count, f = r.fields[0]; if (half) add(half, `${people(half)} started the sign-up form and stopped`, f ? `The last box most of them reached is ${f.what} (${f.n}).` : 'They left before pressing the button.', f && /password|username/i.test(f.what) ? 'Fewer boxes help here: let the email be the username, and ask for the password once.' : 'Ask only for what you need to open the account.');
    const refused = s.sent.count - s.joined.count, e = r.errors[0]; if (refused) add(refused, `${people(refused)} pressed Create My Account and did not get in`, e ? `The message most of them saw: "${e.what}"` : 'No message was recorded: their connection may have dropped.', 'Fix what that message is about, or say on the form how to avoid it.');
    const lost = s.joined.count - s.lesson.count; if (lost) add(lost, `${people(lost)} got an account and never opened a free lesson`, `${s.hub.count} of ${s.joined.count} reached the Training Hub.`, 'Open lesson 1 by itself right after they sign up.');
    const ph = r.devices.find((x) => x.what === 'Phone'), pc = r.devices.find((x) => x.what === 'Computer');
    if (ph && pc && ph.n >= 10 && pc.n >= 10) { const a = pct(ph.joined, ph.n), b = pct(pc.joined, pc.n); if (b >= a * 2 && b - a >= 3) add(Math.round(ph.n * (b - a) / 100), `Phones sign up far less: ${a}% against ${b}% on a computer`, `${ph.n} visitors came on a phone.`, 'Go through the sign-up on your own phone and see where it is hard.'); }
    return out.sort((x, y) => y.n - x.n).slice(0, 6);
}

// The latest visits, newest first, each with where it stopped. filter: 'stopped' (no account), 'form' (stopped in the sign-up form), 'joined'
export async function recentVisits(db, from, to, filter = '', limit = 40) {
    await ensureJourneyTables(db); await ensureFunnelTables(db);
    const only = { stopped: 'AND NOT r.joined AND NOT r.old', form: 'AND NOT r.joined AND NOT r.old AND g.began', joined: 'AND r.joined AND NOT r.old' }[filter] || '';
    return (await all(db.prepare(`${PEOPLE}, ${LAST}, g AS (SELECT visit, MIN(at) AS at, MAX(seen) AS seen, COUNT(*) AS pages, SUM(secs) AS secs, MAX(path = '/registration') AS opened, MAX(path = '/registration' AND (field IS NOT NULL OR tried > 0)) AS began, MAX(path = '/registration' AND tried > 0) AS sent, MAX(lesson) AS lesson FROM last GROUP BY visit)
        SELECT g.*, l.sid, l.path, l.src, l.device, l.country, l.section, l.field, l.err, l.press, r.joined, r.old AS known, (SELECT COUNT(DISTINCT x.visit) FROM visitor_pages x WHERE x.sid = l.sid AND x.at < g.at) AS before
        FROM g JOIN last l ON l.visit = g.visit AND l.k = 1 JOIN r ON r.sid = l.sid WHERE 1 ${only} ORDER BY g.at DESC LIMIT ?`).bind(from, to, from, to, limit)))
        .map(({ sid, ...v }) => ({ ...v, name: pageName(v.path), here: Date.now() - Date.parse(v.seen.replace(' ', 'T') + 'Z') < 60000 }));   // (the browser's id stays on the server)
}
export async function oneVisit(db, visit) {
    await ensureJourneyTables(db);
    const pages = await all(db.prepare(`SELECT pv, at, path, secs, depth, section FROM visitor_pages WHERE visit = ? ORDER BY at, rowid LIMIT 60`).bind(visit));
    const acts = await all(db.prepare(`SELECT a.pv, a.t, a.kind, a.what FROM visitor_acts a JOIN visitor_pages v ON v.pv = a.pv WHERE v.visit = ? ORDER BY a.pv, a.n LIMIT 1500`).bind(visit));
    return pages.map(({ pv, ...p }) => ({ ...p, name: pageName(p.path), acts: acts.filter((a) => a.pv === pv).map(({ t, kind, what }) => ({ t, kind, what })) }));
}
export async function dropOldJourneys(db) {
    await ensureJourneyTables(db); const day = dayBefore(manilaDay(), KEEP_JOURNEYS);
    await db.prepare(`DELETE FROM visitor_acts WHERE pv IN (SELECT pv FROM visitor_pages WHERE day < ?)`).bind(day).run();
    await db.prepare(`DELETE FROM visitor_pages WHERE day < ?`).bind(day).run();
}
