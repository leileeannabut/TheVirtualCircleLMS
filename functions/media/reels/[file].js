// 🎬 /media/reels/<file>: the landing page's reels (landing-reels.js). The static assets answer a Range request with the whole
// file, and Safari (every iPhone) won't play a video from a server that does that. This sends the part it asked for (206).
// Anything unusual (several ranges, a missing file, an answer that is already partial) goes out as it came.
export async function onRequestGet({ request, next }) {
    const res = await next();
    if (res.status !== 200 || !/^video\//i.test(res.headers.get('Content-Type') || '')) return res;
    const headers = new Headers(res.headers);
    headers.set('Accept-Ranges', 'bytes');
    const m = /^bytes=(\d*)-(\d*)$/.exec((request.headers.get('Range') || '').trim());
    const ifRange = request.headers.get('If-Range');
    if (!m || (!m[1] && !m[2]) || (ifRange && ifRange !== res.headers.get('ETag'))) return new Response(res.body, { status: 200, headers });

    const body = await res.arrayBuffer(), size = body.byteLength;
    const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]));
    const end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
    headers.delete('Content-Length');
    if (start >= size || start > end) {
        headers.set('Content-Range', `bytes */${size}`);
        return new Response(null, { status: 416, headers });
    }
    headers.set('Content-Range', `bytes ${start}-${end}/${size}`);
    headers.set('Content-Length', String(end - start + 1));
    return new Response(body.slice(start, end + 1), { status: 206, headers });
}
