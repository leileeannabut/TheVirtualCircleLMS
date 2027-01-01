// 📣 Growth: posting the daily social posts by themselves (not a routed endpoint). A network posts only once its owner has connected
// it with a secret in Cloudflare; until then its posts wait as drafts to copy. Nothing here ever logs or returns a secret.
//
//   FACEBOOK_PAGE_ID + FACEBOOK_PAGE_TOKEN        the Facebook Page (Graph API, pages_manage_posts)
//   INSTAGRAM_USER_ID (+ the same token)          the Instagram business account linked to that Page, with the site's share picture
//   SOCIAL_WEBHOOK_URL                            any other network through Make / Zapier / n8n: each post is sent there as JSON
//                                                 { network, text, link, image, day }, and the scenario posts it
const GRAPH = 'https://graph.facebook.com/v23.0/';
const fb = (env) => !!(env.FACEBOOK_PAGE_ID && env.FACEBOOK_PAGE_TOKEN), ig = (env) => !!(env.INSTAGRAM_USER_ID && env.FACEBOOK_PAGE_TOKEN);
const hook = (env) => /^https:\/\//.test(env.SOCIAL_WEBHOOK_URL || '');

// { facebook: 'direct' | 'webhook' | '' , … }
export const connected = (env, networks) => Object.fromEntries(networks.map((n) => [n, (n === 'facebook' && fb(env)) || (n === 'instagram' && ig(env)) ? 'direct' : hook(env) ? 'webhook' : '']));

async function graph(env, path, body) {
    const r = await fetch(GRAPH + path, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + env.FACEBOOK_PAGE_TOKEN }, body: JSON.stringify(body), signal: AbortSignal.timeout(20000) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || !d.id) throw new Error((d.error && d.error.message) || 'answer ' + r.status);
    return d.id;
}
// → { ok } | { ok: false, error } | null (not connected)
export async function publish(env, post) {
    const how = connected(env, [post.network])[post.network];
    if (!how) return null;
    try {
        if (how === 'webhook') {
            const r = await fetch(env.SOCIAL_WEBHOOK_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ network: post.network, text: post.text, link: post.link, image: post.image, day: post.day }), signal: AbortSignal.timeout(20000) });
            if (!r.ok) throw new Error('answer ' + r.status);
        } else if (post.network === 'facebook') await graph(env, env.FACEBOOK_PAGE_ID + '/feed', { message: post.text, link: post.link });
        else { const id = await graph(env, env.INSTAGRAM_USER_ID + '/media', { image_url: post.image, caption: post.text }); await graph(env, env.INSTAGRAM_USER_ID + '/media_publish', { creation_id: id }); }
        return { ok: true };
    } catch (e) { return { ok: false, error: String(e.message).slice(0, 160) }; }
}
