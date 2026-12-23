// 🚫 /api/unsubscribe: the one-click unsubscribe link in every nurture email (no sign-in). The link is signed
// (?l=<lead id>&t=<HMAC of the id and the email>, _growth.js unsubToken), so nobody can unsubscribe someone else by guessing.
// The Circle's emails use the same endpoint with ?m=<member id>&t=<token> (their own signing: _community-mail.js).
// The learner emails use ?u=<username>&k=<kind | all>&t=<token> (_learner-mail.js): one kind off, or all of them.
// GET  → unsubscribes and shows a short confirmation page
// POST → the same, for mail apps' one-click button (List-Unsubscribe-Post: List-Unsubscribe=One-Click, RFC 8058)
import { ensureGrowthTables, unsubOk, esc } from '../_growth.js';
import { ensureCommunityTables } from '../_community.js';
import { memberUnsubOk } from '../_community-mail.js';
import { unsubscribeFollowUp } from '../_follow-through.js';
import { unsubscribeOutreach } from '../_outreach.js';
import { unsubscribeLearner, KIND_LABEL } from '../_learner-mail.js';

const page = (title, text, status = 200, more = '') => new Response(`<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><meta name="robots" content="noindex"><title>${esc(title)}</title>
<style>body{margin:0;font-family:system-ui,-apple-system,Segoe UI,sans-serif;background:#f6f3ff;color:#0f1b4d;display:grid;place-items:center;min-height:100vh;padding:16px;box-sizing:border-box}div{background:#fff;border:1px solid #e4e2f0;border-radius:18px;padding:28px;max-width:460px}h1{font-size:24px;margin:0 0 10px}a{color:#2545d3;font-weight:700}</style></head>
<body><div><h1>${esc(title)}</h1><p>${esc(text)}</p>${more}<p><a href="/">The Virtual Circle VA Bootcamp</a></p></div></body></html>`, { status, headers: { 'Content-Type': 'text/html; charset=UTF-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });

async function unsubscribe(env, url) {
    // ?u=<username>: a learner (the automatic learner emails: functions/_learner-mail.js)
    if (url.searchParams.get('u')) return (await unsubscribeLearner(env, url.searchParams.get('u'), url.searchParams.get('k'), url.searchParams.get('t') || '')).ok;
    const id = parseInt(url.searchParams.get('l'), 10) || 0, token = url.searchParams.get('t') || '';
    const db = env.TRAINING_DB;
    // ?f=<follow-through id>: a sign-up who has not started yet (the reminder emails: functions/_follow-through.js)
    const fid = parseInt(url.searchParams.get('f'), 10) || 0;
    if (fid) return unsubscribeFollowUp(env, fid, token);
    // ?o=<firm id>: a law firm we wrote to (functions/_outreach.js)
    const oid = parseInt(url.searchParams.get('o'), 10) || 0;
    if (oid) return unsubscribeOutreach(env, oid, token);
    // ?m=<member id>: a member of The Circle (the welcome, the Job Drop, the Radar: functions/_community-mail.js)
    const mid = parseInt(url.searchParams.get('m'), 10) || 0;
    if (mid) {
        await ensureCommunityTables(db);
        const m = await db.prepare(`SELECT id, email FROM community_members WHERE id = ?`).bind(mid).first();
        if (!m || !(await memberUnsubOk(env, m, token))) return false;
        await db.prepare(`UPDATE community_members SET emails_off = 1, updated_at = datetime('now') WHERE id = ?`).bind(m.id).run();
        return true;
    }
    await ensureGrowthTables(db);
    const lead = id && await db.prepare(`SELECT id, email, status FROM growth_leads WHERE id = ?`).bind(id).first();
    if (!lead || !(await unsubOk(env, lead, token))) return false;
    await db.prepare(`UPDATE growth_leads SET status = 'unsubscribed', next_send_at = NULL, updated_at = datetime('now') WHERE id = ?`).bind(lead.id).run();
    return true;
}

export async function onRequestGet({ request, env }) {
    try {
        const url = new URL(request.url);
        if (url.searchParams.get('u')) {
            const r = await unsubscribeLearner(env, url.searchParams.get('u'), url.searchParams.get('k'), url.searchParams.get('t') || '');
            if (!r.ok) return page('This link is not valid', 'The unsubscribe link is incomplete or was changed. Use the link in the email exactly as it came, or reply to the email and we will take you off the list.', 400);
            if (r.kind === 'all') return page('You are unsubscribed', 'You will not get any more automatic emails from us. Your account and your training are not changed. Good luck on your VA journey.');
            url.searchParams.set('k', 'all');
            return page('You are unsubscribed', `You will not get any more of these emails (${KIND_LABEL[r.kind].toLowerCase()}). Your other emails from us, and your training, are not changed.`, 200,
                `<p><a href="${esc(url.pathname + url.search)}">Stop all emails from us instead</a></p>`);
        }
        if (url.searchParams.get('o') && await unsubscribe(env, url)) return page('You are off our list', 'We will not write to this address again.');
        return await unsubscribe(env, new URL(request.url)) ? page('You are unsubscribed', 'You will not get any more of these emails. Sorry to see you go, and good luck on your VA journey.')
            : page('This link is not valid', 'The unsubscribe link is incomplete or was changed. Use the link in the email exactly as it came, or reply to the email and we will take you off the list.', 400);
    } catch (e) { return page('Please try again', 'Something went wrong on our side. Please open the link again in a minute.', 500); }
}
export async function onRequestPost({ request, env }) {
    try { return await unsubscribe(env, new URL(request.url)) ? new Response('Unsubscribed', { status: 200 }) : new Response('Invalid link', { status: 400 }); }
    catch (e) { return new Response('Try again', { status: 500 }); }
}
