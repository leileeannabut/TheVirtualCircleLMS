// 🌐 PayMongo's webhook: PayMongo calls this when a checkout is paid, so the Suite unlocks even if the subscriber closed
// the tab before coming back, and when a payment is refunded, so the Suite locks again (functions/api/paymongo.js). No
// sign-in: the call is trusted only when its Paymongo-Signature matches PAYMONGO_WEBHOOK_SECRET, and only for a checkout
// this portal started. The unlock itself is settleCheckout, the same function the return page uses. Set it up in SETUP.md
// (events: checkout_session.payment.paid, payment.refunded and payment.refund.updated, URL: https://<portal>/api/paymongo-webhook).
import { json } from '../_utils.js';
import { ensureCheckoutTable, settleCheckout, recordRefund, refundSigns, paymongo, liveOnly } from './paymongo.js';

async function hmacHex(secret, text) {
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(text));
    return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, '0')).join('');
}
function same(a, b) {
    if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
    let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return d === 0;
}

export async function onRequestPost({ request, env }) {
    if (!env.PAYMONGO_WEBHOOK_SECRET) return json({ success: false, error: 'Webhook not set up.' }, 503);
    const raw = await request.text();
    // Paymongo-Signature: t=<timestamp>,te=<test-mode signature>,li=<live-mode signature>
    const parts = Object.fromEntries(String(request.headers.get('Paymongo-Signature') || '').split(',').map((kv) => { const i = kv.indexOf('='); return [kv.slice(0, i).trim(), kv.slice(i + 1).trim()]; }));
    let event; try { event = JSON.parse(raw); } catch (e) { return json({ success: false, error: 'Bad request.' }, 400); }
    const ev = (event && event.data && event.data.attributes) || {};
    const want = ev.livemode ? parts.li : parts.te;
    if (!parts.t || !want || !same(await hmacHex(env.PAYMONGO_WEBHOOK_SECRET, parts.t + '.' + raw), want)) return json({ success: false, error: 'Bad signature.' }, 401);

    // anything that breaks below answers 500, so PayMongo calls again and the retry finishes the job
    try {
        // a live key takes live events only: a test payment never unlocks anything on the live site
        if (liveOnly(env) && !ev.livemode) return json({ success: true, ignored: 'a test event on a live site' });
        const thing = ev.data || {};

        // ↩ a refund made in PayMongo locks the Suite again, once the whole amount has gone back
        if (ev.type === 'payment.refunded') {
            if (!thing.id) return json({ success: true, ignored: 'no payment' });
            // how much has gone back: read from the payment in the event, else asked of PayMongo; unknown = the whole payment
            let signs = refundSigns(thing);
            if (!signs.total && env.PAYMONGO_SECRET_KEY) {
                try { signs = refundSigns((await paymongo(env, 'GET', '/payments/' + encodeURIComponent(thing.id))).data); } catch (e) { /* go by the event */ }
            }
            return json({ success: true, refunded: await recordRefund(env, thing.id, signs.total > 0 ? { total: signs.total } : {}) });
        }
        if (ev.type === 'payment.refund.updated') {
            const ta = thing.attributes || {};
            if (ta.status !== 'succeeded' || !ta.payment_id) return json({ success: true, ignored: 'refund not finished' });
            // one finished refund: part refunds are added up per payment, and lock the Suite when they reach what was paid
            return json({ success: true, refunded: await recordRefund(env, ta.payment_id, { refundId: thing.id, part: ta.amount }) });
        }

        if (ev.type !== 'checkout_session.payment.paid') return json({ success: true, ignored: ev.type || '' });
        await ensureCheckoutTable(env.TRAINING_DB);
        const checkout = await env.TRAINING_DB.prepare(`SELECT * FROM paymongo_checkouts WHERE id = ?`).bind(String(thing.id || '')).first();
        if (!checkout) return json({ success: true, ignored: 'not a checkout from this portal' });
        const out = await settleCheckout(env, checkout, thing, { origin: new URL(request.url).origin });
        if (out.state === 'unpaid') return json({ success: true, ignored: 'not paid' });
        return json({ success: true, recorded: out.recorded, state: out.state });
    } catch (e) { return json({ success: false, error: 'Could not record this yet. Please send it again.' }, 500); }
}
