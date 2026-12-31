// 📨 /api/outreach: law firm outreach (functions/_outreach.js). Master Account only.
// GET → { settings, missing, firms, counts, labels, sentToday, preview }
// POST { action: 'SAVE', sender, address, perDay } | { action: 'ADD', text } | { action: 'STOP', id } | { action: 'TEST', to, step }
// The on / off switch is the job "outreach" on the Growth page. A firm is stopped, never deleted: its address must stay on record as "do not write".
import { json, requireSession, isMaster, logActivity } from '../_utils.js';
import { getSettings, baseUrl } from '../_growth.js';
import { summary, saveSettings, addFirms, stopFirm, sendTest, ensureOutreach } from '../_outreach.js';

const noCache = { 'Cache-Control': 'no-store' };
async function master(request, env) {
    const auth = await requireSession(request, env);
    if (!auth.ok) return { res: auth.response };
    if (!isMaster(auth.session)) return { res: json({ success: false, error: 'For the Master Account only.' }, 403, noCache) };
    return { me: auth.session };
}
export async function onRequestGet({ request, env }) {
    const m = await master(request, env); if (m.res) return m.res;
    try { return json({ success: true, ...(await summary(env, baseUrl(await getSettings(env.TRAINING_DB), request))) }, 200, noCache); }
    catch (e) { return json({ success: false, error: e.message }, 500, noCache); }
}
export async function onRequestPost({ request, env }) {
    const m = await master(request, env); if (m.res) return m.res;
    let b; try { b = await request.json(); } catch (e) { b = null; }
    if (!b || typeof b !== 'object') return json({ success: false, error: 'Invalid request body.' }, 400, noCache);
    const db = env.TRAINING_DB;
    try {
        await ensureOutreach(db);
        const r = b.action === 'SAVE' ? await saveSettings(db, b) : b.action === 'ADD' ? await addFirms(db, b.text) : b.action === 'STOP' ? await stopFirm(db, parseInt(b.id, 10) || 0)
            : b.action === 'TEST' ? await sendTest(env, baseUrl(await getSettings(db), request), b.to, b.step) : { ok: false, error: 'Unknown action.' };
        if (!r.ok) return json({ success: false, error: r.error }, 400, noCache);
        await logActivity(db, m.me.username, m.me.batchId, 'OUTREACH_' + b.action, b.action === 'ADD' ? { added: r.added } : b.action === 'STOP' ? { id: b.id } : {});
        return json({ success: true, ...r }, 200, noCache);
    } catch (e) { return json({ success: false, error: e.message }, 500, noCache); }
}
