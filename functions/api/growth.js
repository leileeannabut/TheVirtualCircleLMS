// 🚀 /api/growth: the Growth page's settings, the Auto Marketer's switches and log, and the promo windows. Master Account only.
//
// GET                                  → { settings, jobs: [{ job, enabled, lastRun, lastStatus, lastNote }], log: [last 60],
//                                          status: { email, ai, base, canonicalSet, indexNowKey (set or not), lastTick, counts },
//                                          windows: [promo windows], links: { robots, sitemap, llms, llmsFull, blog, about } }
//                                          (opening it also remembers this address as the scheduler's fallback site address)
// POST { action: 'SAVE_SETTINGS', settings: { … } }     the SEO and Auto Marketer settings (cleanSettings in _growth.js)
// POST { action: 'JOB', job, enabled }                  switch a job on / off (social | nurture | blog | promo)
// POST { action: 'RUN', job }                           Run now → { result: { status, note } }
// POST { action: 'WINDOW_ADD', kind, code, label, startsAt, endsAt, slots }   a promo window (kind launch | referral)
// POST { action: 'WINDOW_DELETE', id }                  remove a window (an active launch window switches the launch promo off)
// POST { action: 'INDEXNOW' }                           ping IndexNow with the home page, the blog, every published page
// POST { action: 'TICK_KEY' }                           make a new key for the outside cron (POST /api/growth/tick, X-Growth-Key):
//                                                       → { key } shown this once (only its hash is kept); the old key stops working
import { connected } from '../_growth-publish.js';
import { json, requireSession, isMaster, logActivity } from '../_utils.js';
import { ensureGrowthTables, getSettings, putSetting, cleanSettings, jobStates, baseUrl, JOBS, pingIndexNow, logRun, clip, indexNowKey, makeTickKey, tickKeySet, NETWORKS } from '../_growth.js';
import { tickMinutes } from '../_growth-tick.js';
import { runJob, aiAvailable } from '../_growth-jobs.js';
import { marketingConfigured } from '../_email.js';
import { cleanCode, isPaying, setLaunch, launchable } from '../_promo.js';

const noCache = { 'Cache-Control': 'no-store' };

async function master(request, env) {
    const auth = await requireSession(request, env);
    if (!auth.ok) return { res: auth.response };
    if (!isMaster(auth.session)) return { res: json({ success: false, error: 'For the Master Account only.' }, 403, noCache) };
    return { me: auth.session };
}

export async function onRequestGet({ request, env }) {
    const m = await master(request, env);
    if (m.res) return m.res;
    const db = env.TRAINING_DB;
    try {
        await ensureGrowthTables(db);
        const origin = new URL(request.url).origin;
        let settings = await getSettings(db);
        if (settings.seen_origin !== origin) { await putSetting(db, 'seen_origin', origin); settings = { ...settings, seen_origin: origin }; }
        const [jobs, log, windows, counts] = await Promise.all([
            jobStates(db),
            db.prepare(`SELECT id, job, at, status, note FROM growth_log ORDER BY id DESC LIMIT 60`).all(),
            db.prepare(`SELECT * FROM growth_windows ORDER BY state = 'done', starts_at DESC LIMIT 100`).all(),
            db.prepare(`SELECT (SELECT COUNT(*) FROM growth_funnels WHERE status = 'published') AS funnels, (SELECT COUNT(*) FROM growth_leads) AS leads,
                (SELECT COUNT(*) FROM growth_leads WHERE status = 'active') AS nurturing, (SELECT COUNT(*) FROM growth_blog WHERE status = 'published') AS articles,
                (SELECT COUNT(*) FROM growth_blog WHERE status = 'draft') AS drafts, (SELECT COUNT(*) FROM growth_posts WHERE status = 'draft') AS posts`).first()]);
        let keySet = false, tickKey = false;
        try { keySet = !!(await indexNowKey(env)); tickKey = await tickKeySet(env); } catch (e) { /* shown as not set */ }
        const base = baseUrl(settings, request);
        return json({ success: true, settings, jobs, log: log.results || [], windows: windows.results || [],
            status: { networks: connected(env, NETWORKS), email: marketingConfigured(env), ai: aiAvailable(env), base, canonicalSet: !!settings.canonical_url, indexNowKey: keySet, lastTick: settings.last_tick || null, counts: counts || {},
                tick: { minutes: tickMinutes(env), keySet: tickKey, url: base + '/api/growth/tick' } },
            links: { robots: base + '/robots.txt', sitemap: base + '/sitemap.xml', llms: base + '/llms.txt', llmsFull: base + '/llms-full.txt', blog: base + '/blog', suites: base + '/suites', feed: base + '/feed.xml', about: base + '/about' } }, 200, noCache);
    } catch (e) { return json({ success: false, error: e.message }, 500, noCache); }
}

export async function onRequestPost({ request, env }) {
    const m = await master(request, env);
    if (m.res) return m.res;
    const db = env.TRAINING_DB, me = m.me;
    let body; try { body = await request.json(); } catch (e) { return json({ success: false, error: 'Invalid request body.' }, 400, noCache); }
    if (!body || typeof body !== 'object') return json({ success: false, error: 'Invalid request body.' }, 400, noCache);
    const log = (what, details) => logActivity(db, me.username, me.batchId, what, details);
    try {
        await ensureGrowthTables(db);
        if (body.action === 'SAVE_SETTINGS') {
            const { clean, error } = cleanSettings(body.settings);
            if (error) return json({ success: false, error }, 400, noCache);
            for (const [k, v] of Object.entries(clean)) await putSetting(db, k, v);
            await log('GROWTH_SETTINGS', { keys: Object.keys(clean) });
            return json({ success: true, settings: await getSettings(db) }, 200, noCache);
        }
        if (body.action === 'JOB') {
            if (!JOBS.includes(body.job)) return json({ success: false, error: 'Unknown job.' }, 400, noCache);
            await db.prepare(`INSERT INTO growth_jobs (job, enabled) VALUES (?, ?) ON CONFLICT(job) DO UPDATE SET enabled = excluded.enabled`).bind(body.job, body.enabled ? 1 : 0).run();
            await logRun(db, body.job, 'info', `Switched ${body.enabled ? 'on' : 'off'} by the Master Account.`);
            return json({ success: true, jobs: await jobStates(db) }, 200, noCache);
        }
        if (body.action === 'RUN') {
            if (!JOBS.includes(body.job)) return json({ success: false, error: 'Unknown job.' }, 400, noCache);
            const result = await runJob(env, body.job, { manual: true, request });
            return json({ success: true, result, jobs: await jobStates(db) }, 200, noCache);
        }
        if (body.action === 'WINDOW_ADD') {
            const kind = body.kind === 'referral' ? 'referral' : 'launch';
            const s = Date.parse(body.startsAt), e = Date.parse(body.endsAt);
            if (!Number.isFinite(s) || !Number.isFinite(e) || e <= s) return json({ success: false, error: 'Give a start and an end, the end after the start.' }, 400, noCache);
            if (e < Date.now()) return json({ success: false, error: 'That window has already ended.' }, 400, noCache);
            if (e - s > 366 * 86400000) return json({ success: false, error: 'A window is at most a year long.' }, 400, noCache);
            let code = null, slots = null;
            if (kind === 'referral') {
                code = cleanCode(body.code);
                const owner = code && await db.prepare(`SELECT username FROM referral_codes WHERE code = ?`).bind(code).first().catch(() => null);
                if (!owner || !(await isPaying(db, owner.username).catch(() => false))) return json({ success: false, error: 'That is not a working referral code (it must belong to a paying member).' }, 400, noCache);
            } else {
                code = String(body.item || '');   // (for a launch window: the Suite it gives away)
                if (!launchable(code) || !(await db.prepare(`SELECT 1 FROM topics WHERE key = ?`).bind(code.slice(6)).first().catch(() => null)))
                    return json({ success: false, error: 'Choose the paid Suite to give away in this window.' }, 400, noCache);
                slots = body.slots == null || body.slots === '' ? null : parseInt(body.slots, 10);
                if (slots != null && !(slots >= 1 && slots <= 10000)) return json({ success: false, error: 'Slots is a number from 1 to 10000.' }, 400, noCache);
                const clash = await db.prepare(`SELECT 1 FROM growth_windows WHERE kind = 'launch' AND state <> 'done' AND starts_at < ? AND ends_at > ?`).bind(new Date(e).toISOString(), new Date(s).toISOString()).first();
                if (clash) return json({ success: false, error: 'Another launch window overlaps this one.' }, 409, noCache);
            }
            await db.prepare(`INSERT INTO growth_windows (kind, code, label, starts_at, ends_at, slots) VALUES (?, ?, ?, ?, ?, ?)`)
                .bind(kind, code, clip(body.label, 200) || null, new Date(s).toISOString(), new Date(e).toISOString(), slots).run();
            await log('GROWTH_WINDOW_ADD', { kind, code, startsAt: body.startsAt, endsAt: body.endsAt });
            const result = await runJob(env, 'promo', { manual: true, request });   // (a window starting now starts now)
            return json({ success: true, result }, 200, noCache);
        }
        if (body.action === 'WINDOW_DELETE') {
            const w = await db.prepare(`SELECT * FROM growth_windows WHERE id = ?`).bind(parseInt(body.id, 10) || 0).first();
            if (!w) return json({ success: false, error: 'No such window.' }, 404, noCache);
            if (w.state === 'active' && w.kind === 'launch') await setLaunch(db, false, {}, me.username);
            await db.prepare(`DELETE FROM growth_windows WHERE id = ?`).bind(w.id).run();
            await logRun(db, 'promo', 'info', `Window removed: ${w.label || w.kind}${w.state === 'active' && w.kind === 'launch' ? ' (the launch promo is off now)' : ''}`);
            return json({ success: true }, 200, noCache);
        }
        if (body.action === 'INDEXNOW') {
            const settings = await getSettings(db), base = baseUrl(settings, request);
            const f = (await db.prepare(`SELECT slug FROM growth_funnels WHERE status = 'published'`).all()).results || [];
            const a = (await db.prepare(`SELECT slug FROM growth_blog WHERE status = 'published' ORDER BY published_at DESC LIMIT 80`).all()).results || [];
            const r = await pingIndexNow(env, { ...settings, indexnow: true }, base, ['/', '/start', '/about', '/blog', ...f.map((x) => '/go/' + x.slug), ...a.map((x) => '/blog/' + x.slug)]);
            return json({ success: r.ok, result: r, error: r.ok ? undefined : r.note }, r.ok ? 200 : 502, noCache);
        }
        if (body.action === 'TICK_KEY') {
            const key = await makeTickKey(env);
            await log('GROWTH_TICK_KEY', {});
            await logRun(db, 'tick', 'info', 'A new outside-cron key was made (the old one no longer works).');
            return json({ success: true, key }, 200, noCache);
        }
        return json({ success: false, error: 'Unknown action.' }, 400, noCache);
    } catch (e) { return json({ success: false, error: e.message }, 500, noCache); }
}

