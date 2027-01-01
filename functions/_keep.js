// ⏱ Files the browser keeps. Each page's own .js and .css links get the file's fingerprint (?v=…, scripts/asset-versions.mjs works them out
// at every deploy), and a file asked for by its right fingerprint may be kept for good: the next page opens without asking for it again, and
// a changed file has a new fingerprint, so nobody is ever left with an old one. Without this every page asked again for its twenty or so
// files, and every simulator downloaded all of its own each time. Pictures and the blank letters are kept for a day.
// Who may have a file is decided before this (functions/_middleware.js); this only says how long their own browser keeps it. The
// trainers' material and every page, lesson and API answer stay as they were: never kept.
const TRAINERS = /^\/simulators\/drafting\/trainers\//i, MEMBERS = /^\/(simulators|decks|videos|flashcards)(\/|$)/i;
const LETTERS = /^\/simulators\/drafting\/templates\/[^/]+\.docx$/i;   // (the blank letters: 400 KB each)
const FONTS = /^\/fonts\/[\w-]+\.woff2$/;   // (the letters, /fonts.css: a changed one gets a new name)
const plain = (p) => { try { return decodeURIComponent(p); } catch (e) { return p; } };

// The request as the site should see it: a page is always sent whole (its links change when a file does, so "not changed" would be wrong).
export function wholePage(request) {
    if (request.method !== 'GET' || !(request.headers.has('if-none-match') || request.headers.has('if-modified-since'))) return request;
    const last = new URL(request.url).pathname.split('/').pop();
    if (/\.[a-z0-9]+$/i.test(last) && !/\.html$/i.test(last)) return request;
    const h = new Headers(request.headers); h.delete('if-none-match'); h.delete('if-modified-since');
    return new Request(request, { headers: h });
}

// /programs.html is kept at /programs: the host sends the browser on to it, but only after the sign-in was checked, and the check was then made
// again for the short address. Someone signed in is sent on first, and their browser remembers it for a day. null: nothing to send on.
export function shortAddress(request) {
    if (request.method !== 'GET' || !/(?:^|;\s*)tvc_session=/.test(request.headers.get('cookie') || '')) return null;
    const u = new URL(request.url);
    if (!/^\/[\w\-]+(\/[\w\-]+)*\.html$/.test(u.pathname) || u.searchParams.has('ticket')) return null;
    return new Response(null, { status: 307, headers: { Location: u.pathname.replace(/\/index\.html$/, '/').replace(/\.html$/, '') + u.search, 'Cache-Control': 'private, max-age=86400' } });
}

// A page's link to one of this site's files, with its fingerprint; null: leave it as it is.
export function withVersion(link, page, versions) {
    let u; try { u = new URL(link, page); } catch (e) { return null; }
    if (u.origin !== new URL(page).origin) return null;
    const v = versions[plain(u.pathname)]; if (!v) return null;
    u.searchParams.set('v', v);
    return u.pathname + u.search + u.hash;
}

export function keepFiles(request, res, versions) {
    if (request.method !== 'GET' || res.status !== 200) return res;
    const url = new URL(request.url), path = plain(url.pathname), type = res.headers.get('content-type') || '';
    if (/^text\/html/i.test(type)) {
        if (typeof HTMLRewriter !== 'function' || path.startsWith('/api/')) return res;
        const fix = (attr) => ({ element(el) { const to = withVersion(el.getAttribute(attr), request.url, versions); if (to) el.setAttribute(attr, to); } });
        const out = new Response(res.body, res);
        out.headers.delete('etag'); out.headers.delete('last-modified');
        return new HTMLRewriter().on('script[src]', fix('src')).on('link[rel="stylesheet"][href]', fix('href')).transform(out);
    }
    if (TRAINERS.test(path) || path.startsWith('/api/') || res.headers.has('set-cookie')) return res;
    const mine = MEMBERS.test(path) ? 'private' : 'public';
    const keep = FONTS.test(path) || (versions[path] && url.searchParams.get('v') === versions[path]) ? `${mine}, max-age=31536000, immutable` : /^image\//i.test(type) || LETTERS.test(path) ? `${mine}, max-age=86400` : '';
    if (!keep) return res;
    const out = new Response(res.body, res);
    out.headers.set('Cache-Control', keep);
    return out;
}
