// 🎬 The library's own training videos: public/videos/<name>.mp4, its captions (.vtt) and its first picture (.jpg). A page shows one
// with ![title](/videos/<name>.mp4) (public/js/md.js). Only a signed-in reader gets them (index.js asks first).
const KINDS = { mp4: 'video/mp4', vtt: 'text/vtt; charset=utf-8', jpg: 'image/jpeg' };
export const VIDEO_LINK = /\]\(\/videos\/[a-z0-9-]+\.mp4\)/;
export async function serveVideo(request, env, path) {
    const m = /^\/videos\/([a-z0-9-]+)\.(mp4|vtt|jpg)$/.exec(path);
    if (!m) return new Response('Not found', { status: 404 });
    return withRange(await env.ASSETS.fetch(new Request('https://bundle.invalid' + path)), request, { 'Content-Type': KINDS[m[2]], 'Cache-Control': 'private, max-age=3600' });
}
// Part of a file, when the browser asks for one (Range): iPhones only play a video that is sent this way, and it lets anyone skip ahead.
async function withRange(res, request, headers) {
    const h = new Headers({ ...headers, 'Accept-Ranges': 'bytes', 'X-Content-Type-Options': 'nosniff' });
    if (!res.ok) return new Response('Not found', { status: 404 });
    const m = /^bytes=(\d*)-(\d*)$/.exec(String(request.headers.get('range') || '').trim());
    if (!m || (!m[1] && !m[2])) return new Response(res.body, { headers: h });
    const all = await res.arrayBuffer(), size = all.byteLength;
    const from = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2])), to = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
    if (from >= size || from > to) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
    h.set('Content-Range', `bytes ${from}-${to}/${size}`); h.set('Content-Length', String(to - from + 1));
    return new Response(all.slice(from, to + 1), { status: 206, headers: h });
}
