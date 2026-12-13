// 🔑 /indexnow-key.txt: the IndexNow key file. The key is generated on first use and kept in COURSE_KV (growth:indexnow-key, else
// D1), never in the repository; pings name this file as their keyLocation (functions/_growth.js pingIndexNow), and a key file at
// the site root covers every URL on the site.
import { indexNowKey } from './_growth.js';

export async function onRequestGet({ env }) {
    try {
        return new Response(await indexNowKey(env), { headers: { 'Content-Type': 'text/plain; charset=UTF-8', 'Cache-Control': 'public, max-age=3600', 'X-Robots-Tag': 'noindex' } });
    } catch (e) { return new Response('Not available.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=UTF-8' } }); }
}
