// 🧲 /api/growth-funnels: the Funnel Designer (/growth.html → Funnels). Master Account only.
//
// GET  ?days=30           → { funnels: [{ id, slug, title, status, updated_at, published_at, stats: { views, leads, registered, paid } }],
//                             blockTypes, days }
//                            stats over the days: views = VCFunnel funnel_view with src funnel-<slug> (funnel_events: one per browser),
//                            leads = the funnel's email sign-ups (growth_leads), registered = browsers first seen on the funnel that
//                            registered, or its leads who have an account, whichever is more; paid = its leads with a confirmed payment
//                            in the ledger (never a browser's word)
// GET  ?id=<id>           → { funnel: { …, blocks } }
// GET  ?starter=1         → { blocks } a new funnel's starting blocks
// POST { action: 'SAVE', id?, title, slug, seo_title, seo_desc, blocks }   create (no id) or update; → { funnel }
// POST { action: 'PUBLISH' | 'UNPUBLISH' | 'DELETE' | 'DUPLICATE', id }     PUBLISH pings IndexNow (/go/<slug>, the sitemap pages)
// POST { action: 'PREVIEW', funnel: { title, slug, blocks, … } }           → the page's HTML (the editor's live preview; not stored)
import { json, requireSession, isMaster, logActivity } from '../_utils.js';
import { ensureGrowthTables, getSettings, baseUrl, cleanSlug, slugify, clip, pingIndexNow, syncLeadStatuses } from '../_growth.js';
import { cleanBlocks, starterBlocks, BLOCK_TYPES } from '../_growth-render.js';
import { pageContext, loadCodes, funnelPage } from '../_growth-pages.js';
import { ensureFunnelTables } from './funnel.js';

const noCache = { 'Cache-Control': 'no-store' };
const RESERVED = new Set(['admin', 'api', 'growth', 'blog', 'about', 'start', 'login', 'register']);
const MAX_BODY = 64 * 1024;

async function master(request, env) {
    const auth = await requireSession(request, env);
    if (!auth.ok) return { res: auth.response };
    if (!isMaster(auth.session)) return { res: json({ success: false, error: 'For the Master Account only.' }, 403, noCache) };
    return { me: auth.session };
}
const parse = (f) => { if (!f) return f; try { f.blocks = JSON.parse(f.blocks || '[]'); } catch (e) { f.blocks = []; } return f; };
const blockTypes = () => Object.fromEntries(Object.entries(BLOCK_TYPES).map(([k, v]) => [k, v.label]));

export async function stats(env, slugs, days) {
    const db = env.TRAINING_DB, from = new Date(Date.now() - (days - 1) * 86400000).toISOString().slice(0, 10), out = {};
    for (const s of slugs) out[s] = { views: 0, leads: 0, registered: 0, paid: 0 };
    if (!slugs.length) return out;
    await ensureFunnelTables(db);
    const ev = (await db.prepare(`SELECT src, step, COUNT(*) AS n FROM funnel_events WHERE day >= ? AND src LIKE 'funnel-%' AND step IN ('funnel_view', 'registered') GROUP BY src, step`).bind(from).all()).results || [];
    const firstTouch = {};
    for (const r of ev) {
        const slug = r.src.slice(7);
        if (!out[slug]) continue;
        if (r.step === 'funnel_view') out[slug].views = r.n; else firstTouch[slug] = r.n;
    }
    const leads = (await db.prepare(`SELECT * FROM growth_leads WHERE substr(created_at, 1, 10) >= ?`).bind(from).all()).results || [];
    await syncLeadStatuses(env, leads);
    const regd = {};
    for (const l of leads) {
        if (!out[l.source]) continue;
        out[l.source].leads++;
        if (l.status === 'registered' || l.status === 'paid') regd[l.source] = (regd[l.source] || 0) + 1;
        if (l.status === 'paid') out[l.source].paid++;
    }
    for (const s of slugs) out[s].registered = Math.max(firstTouch[s] || 0, regd[s] || 0);
    return out;
}

export async function onRequestGet({ request, env }) {
    const m = await master(request, env);
    if (m.res) return m.res;
    const db = env.TRAINING_DB, q = new URL(request.url).searchParams;
    try {
        await ensureGrowthTables(db);
        if (q.get('starter')) return json({ success: true, blocks: starterBlocks(), blockTypes: blockTypes() }, 200, noCache);
        if (q.get('id')) {
            const f = parse(await db.prepare(`SELECT * FROM growth_funnels WHERE id = ?`).bind(parseInt(q.get('id'), 10) || 0).first());
            return f ? json({ success: true, funnel: f }, 200, noCache) : json({ success: false, error: 'No such funnel.' }, 404, noCache);
        }
        const days = Math.min(366, Math.max(1, parseInt(q.get('days'), 10) || 30));
        const rows = (await db.prepare(`SELECT id, slug, title, status, seo_title, seo_desc, created_at, updated_at, published_at FROM growth_funnels ORDER BY id DESC`).all()).results || [];
        const st = await stats(env, rows.map((r) => r.slug), days);
        return json({ success: true, days, funnels: rows.map((r) => ({ ...r, stats: st[r.slug] })), blockTypes: blockTypes() }, 200, noCache);
    } catch (e) { return json({ success: false, error: e.message }, 500, noCache); }
}

export async function onRequestPost({ request, env }) {
    const m = await master(request, env);
    if (m.res) return m.res;
    const db = env.TRAINING_DB, me = m.me;
    const len = parseInt(request.headers.get('Content-Length') || '0', 10);
    if (len > MAX_BODY) return json({ success: false, error: 'Too large.' }, 413, noCache);
    let body; try { const t = await request.text(); if (t.length > MAX_BODY) return json({ success: false, error: 'Too large.' }, 413, noCache); body = JSON.parse(t); }
    catch (e) { return json({ success: false, error: 'Invalid request body.' }, 400, noCache); }
    if (!body || typeof body !== 'object') return json({ success: false, error: 'Invalid request body.' }, 400, noCache);
    const log = (what, details) => logActivity(db, me.username, me.batchId, what, details);
    try {
        await ensureGrowthTables(db);
        if (body.action === 'PREVIEW') {
            const f = body.funnel || {}, cb = cleanBlocks(f.blocks || []);
            if (cb.error) return json({ success: false, error: cb.error }, 400, noCache);
            const ctx = await pageContext(env, request);
            ctx.preview = true;
            await loadCodes(env, ctx, cb.blocks);
            const html = funnelPage(ctx, { title: clip(f.title, 120) || 'Untitled funnel', slug: cleanSlug(f.slug) || 'preview', status: 'draft', seo_title: clip(f.seo_title, 160), seo_desc: clip(f.seo_desc, 300), blocks: cb.blocks });
            return json({ success: true, html }, 200, noCache);
        }
        if (body.action === 'SAVE') {
            const title = clip(body.title, 120), slug = cleanSlug(body.slug || slugify(title));
            if (!title) return json({ success: false, error: 'Give the funnel a name.' }, 400, noCache);
            if (!slug || RESERVED.has(slug)) return json({ success: false, error: 'The address is 2 to 60 letters, numbers and dashes (a-z, 0-9, -), and not a reserved word.' }, 400, noCache);
            const cb = cleanBlocks(body.blocks || []);
            if (cb.error) return json({ success: false, error: cb.error }, 400, noCache);
            const clash = await db.prepare(`SELECT id FROM growth_funnels WHERE slug = ?`).bind(slug).first();
            const id = parseInt(body.id, 10) || 0;
            if (clash && clash.id !== id) return json({ success: false, error: `Another funnel already uses /go/${slug}.` }, 409, noCache);
            const vals = [title, slug, clip(body.seo_title, 160) || null, clip(body.seo_desc, 300) || null, JSON.stringify(cb.blocks)];
            let fid = id;
            if (id) {
                const r = await db.prepare(`UPDATE growth_funnels SET title = ?, slug = ?, seo_title = ?, seo_desc = ?, blocks = ?, updated_at = datetime('now') WHERE id = ?`).bind(...vals, id).run();
                if (!(r.meta && r.meta.changes)) return json({ success: false, error: 'No such funnel.' }, 404, noCache);
            } else {
                const r = await db.prepare(`INSERT INTO growth_funnels (title, slug, seo_title, seo_desc, blocks, updated_at) VALUES (?, ?, ?, ?, ?, datetime('now'))`).bind(...vals).run();
                fid = r.meta.last_row_id;
            }
            await log('GROWTH_FUNNEL_SAVE', { id: fid, slug });
            return json({ success: true, funnel: parse(await db.prepare(`SELECT * FROM growth_funnels WHERE id = ?`).bind(fid).first()) }, 200, noCache);
        }
        const f = await db.prepare(`SELECT * FROM growth_funnels WHERE id = ?`).bind(parseInt(body.id, 10) || 0).first();
        if (!f) return json({ success: false, error: 'No such funnel.' }, 404, noCache);
        if (body.action === 'PUBLISH' || body.action === 'UNPUBLISH') {
            const pub = body.action === 'PUBLISH';
            await db.prepare(`UPDATE growth_funnels SET status = ?, published_at = CASE WHEN ? THEN COALESCE(published_at, datetime('now')) ELSE published_at END, updated_at = datetime('now') WHERE id = ?`)
                .bind(pub ? 'published' : 'draft', pub ? 1 : 0, f.id).run();
            await log('GROWTH_FUNNEL_' + body.action, { slug: f.slug });
            let indexnow = null;
            if (pub) { const settings = await getSettings(db); indexnow = await pingIndexNow(env, settings, baseUrl(settings, request), ['/go/' + f.slug, '/llms.txt']); }
            return json({ success: true, indexnow }, 200, noCache);
        }
        if (body.action === 'DUPLICATE') {
            let slug = (f.slug + '-copy').slice(0, 55), i = 2;
            while (await db.prepare(`SELECT 1 FROM growth_funnels WHERE slug = ?`).bind(slug).first()) slug = (f.slug + '-copy-' + i++).slice(0, 60);
            const r = await db.prepare(`INSERT INTO growth_funnels (title, slug, seo_title, seo_desc, blocks, updated_at) VALUES (?, ?, ?, ?, ?, datetime('now'))`)
                .bind(f.title + ' (copy)', slug, f.seo_title, f.seo_desc, f.blocks).run();
            return json({ success: true, id: r.meta.last_row_id }, 200, noCache);
        }
        if (body.action === 'DELETE') {
            await db.prepare(`DELETE FROM growth_funnels WHERE id = ?`).bind(f.id).run();
            await log('GROWTH_FUNNEL_DELETE', { slug: f.slug });
            return json({ success: true }, 200, noCache);
        }
        return json({ success: false, error: 'Unknown action.' }, 400, noCache);
    } catch (e) { return json({ success: false, error: e.message }, 500, noCache); }
}
