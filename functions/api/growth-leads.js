// 📇 /api/growth-leads: the leads the funnels' email forms captured (/growth.html → Leads). Master Account only.
//
// GET ?q=&status=&source=          → { leads: [{ id, email, first_name, source, src, ref, status, seq_step, next_send_at, last_sent_at,
//                                      consent_at, created_at }], counts: { status: n }, sources: [...] }   (statuses refreshed first:
//                                      a lead with an account is registered, one with a confirmed payment is paid)
//      &kind=va|client                 each lead also has kind, page (where they signed up), note (a client's), contacted_at
// GET ?format=csv (+ the same filters) → the same list as a CSV file
// POST { action: 'CONTACTED', id, on }             the owner got in touch with this lead (or not)
// POST { action: 'UNSUBSCRIBE' | 'DELETE', id }    stop a lead's emails / remove the lead entirely
// Leads hold only what the person typed (first name, email), the funnel, the traffic source tag and their consent: no IP address.
import { json, requireSession, isMaster, logActivity } from '../_utils.js';
import { ensureGrowthTables, syncLeadStatuses, clip } from '../_growth.js';

const noCache = { 'Cache-Control': 'no-store' };
const STATUSES = ['active', 'registered', 'paid', 'completed', 'unsubscribed'];

async function master(request, env) {
    const auth = await requireSession(request, env);
    if (!auth.ok) return { res: auth.response };
    if (!isMaster(auth.session)) return { res: json({ success: false, error: 'For the Master Account only.' }, 403, noCache) };
    return { me: auth.session };
}
// a CSV cell (a formula-looking value gets a leading ' so a spreadsheet doesn't run it)
const cell = (v) => { let s = String(v == null ? '' : v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };

export async function onRequestGet({ request, env }) {
    const m = await master(request, env);
    if (m.res) return m.res;
    const db = env.TRAINING_DB, q = new URL(request.url).searchParams;
    try {
        await ensureGrowthTables(db);
        const all = (await db.prepare(`SELECT * FROM growth_leads ORDER BY id DESC LIMIT 5000`).all()).results || [];
        await syncLeadStatuses(env, all);
        const term = clip(q.get('q'), 100).toLowerCase(), status = q.get('status') || '', kind = q.get('kind') || '', source = q.get('source') || '';
        const leads = all.filter((l) => (!term || String(l.email).includes(term) || String(l.first_name || '').toLowerCase().includes(term))
            && (!status || l.status === status) && (!kind || l.kind === kind) && (!source || l.source === source));
        if (q.get('format') === 'csv') {
            const cols = ['email', 'first_name', 'kind', 'status', 'page', 'note', 'contacted_at', 'source', 'src', 'ref', 'seq_step', 'last_sent_at', 'next_send_at', 'consent_at', 'created_at'];
            const csv = [cols.join(','), ...leads.map((l) => cols.map((c) => cell(l[c])).join(','))].join('\r\n') + '\r\n';
            await logActivity(db, m.me.username, m.me.batchId, 'GROWTH_LEADS_EXPORT', { rows: leads.length });
            return new Response(csv, { headers: { 'Content-Type': 'text/csv; charset=UTF-8', 'Content-Disposition': `attachment; filename="leads-${new Date().toISOString().slice(0, 10)}.csv"`, ...noCache } });
        }
        const counts = Object.fromEntries(STATUSES.map((s) => [s, all.filter((l) => l.status === s).length]));
        return json({ success: true, leads: leads.slice(0, 1000), total: leads.length, counts, sources: [...new Set(all.map((l) => l.source))].sort() }, 200, noCache);
    } catch (e) { return json({ success: false, error: e.message }, 500, noCache); }
}

export async function onRequestPost({ request, env }) {
    const m = await master(request, env);
    if (m.res) return m.res;
    const db = env.TRAINING_DB;
    let body; try { body = await request.json(); } catch (e) { return json({ success: false, error: 'Invalid request body.' }, 400, noCache); }
    const id = parseInt(body && body.id, 10) || 0;
    try {
        await ensureGrowthTables(db);
        if (body.action === 'UNSUBSCRIBE') {
            await db.prepare(`UPDATE growth_leads SET status = 'unsubscribed', next_send_at = NULL, updated_at = datetime('now') WHERE id = ?`).bind(id).run();
            return json({ success: true }, 200, noCache);
        }
        if (body.action === 'CONTACTED') {
            await db.prepare(`UPDATE growth_leads SET contacted_at = CASE WHEN ? THEN datetime('now') END WHERE id = ?`).bind(body.on === false ? 0 : 1, id).run();
            return json({ success: true }, 200, noCache);
        }
        if (body.action === 'DELETE') {
            await db.prepare(`DELETE FROM growth_leads WHERE id = ?`).bind(id).run();
            await logActivity(db, m.me.username, m.me.batchId, 'GROWTH_LEAD_DELETE', { id });
            return json({ success: true }, 200, noCache);
        }
        return json({ success: false, error: 'Unknown action.' }, 400, noCache);
    } catch (e) { return json({ success: false, error: e.message }, 500, noCache); }
}
