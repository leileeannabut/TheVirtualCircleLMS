// 🧭 /start (the quiz landing page, start.html): served as it is, with the canonical link, Open Graph, Twitter, verification metas
// and the Suites' Course list JSON-LD added on the way out. Its own title and description stay. Any trouble: the file as it is.
import { headContext, rewriteHead, startLd } from './_growth-pages.js';

export async function onRequestGet({ request, env, next, waitUntil }) {
    const res = await next();
    if (res.status !== 200) return res;
    try {
        const ctx = await headContext({ request, env, waitUntil });
        return rewriteHead(ctx, res, { path: '/start', ld: startLd(ctx), title: 'Find your VA path: The Virtual Circle VA Bootcamp',
            description: 'Answer 3 quick questions and see which Suite of The Virtual Circle VA Bootcamp fits you: self-paced legal VA training with instant AI feedback and a certificate.' });
    } catch (e) { return res; }
}
