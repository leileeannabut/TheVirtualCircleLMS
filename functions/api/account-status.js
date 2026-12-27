// POST /api/account-status { name, batch }   header X-Gateway-Key: AI_GATEWAY_SECRET   → { ok }
// RING CIRCLE and CASE CIRCLE keep a session of their own after the Portal lets a trainee in. They ask here every few minutes,
// server to server, whether that trainee may still come in: revoked or suspended on the Portal means signed out there too.
// ok is false only for a person the Portal knows and doesn't let in now; a name it has never seen is left to the app.
import { json, sameSecret } from '../_utils.js';
import { accountsNamed, plainName } from '../_people.js';

export async function onRequestPost({ request, env }) {
    const want = String(env.AI_GATEWAY_SECRET || '').trim();
    if (!want) return json({ success: false, error: 'The Portal has no AI_GATEWAY_SECRET yet.' }, 501);
    if (!sameSecret(String(request.headers.get('X-Gateway-Key') || '').trim(), want)) return json({ success: false, error: 'Not allowed.' }, 401);
    const b = await request.json().catch(() => null), name = plainName(b && b.name), batch = String((b && b.batch) || '').trim();
    if (!name) return json({ success: false, error: 'A name is required.' }, 400);
    const found = await accountsNamed(env.DB, name, batch);
    if (found.length) return json({ success: true, ok: found.some((u) => u.status === 'Approved') });
    const gone = (await env.DB.prepare(`SELECT full_name, batch_id FROM deleted_users WHERE user_type IS NULL OR user_type <> 'Admin'`).all().catch(() => ({ results: [] }))).results || [];
    return json({ success: true, ok: !gone.some((d) => plainName(d.full_name) === name && (!batch || String(d.batch_id || '').trim() === batch)) });
}
