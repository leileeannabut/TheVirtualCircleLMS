// Part of a file, when the browser asks for one (Range): iPhones only play a video that is sent this way, and it lets anyone skip ahead.
export async function withRange(res, request, headers) {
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
