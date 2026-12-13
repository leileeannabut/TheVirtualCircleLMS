// 🧠 /llms-full.txt: /llms.txt plus every program's detail, every FAQ answer and every published article's text
// (functions/_growth-seo.js llmsFullTxt).
import { crawlData, textResponse } from './_growth-crawl.js';
import { llmsFullTxt } from './_growth-seo.js';

export async function onRequestGet({ request, env }) {
    try {
        const { ctx, funnels, articles } = await crawlData(env, request, { bodies: true });
        return textResponse(llmsFullTxt(ctx, funnels, articles), 'text/plain');
    } catch (e) { return new Response('Not available just now.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=UTF-8', 'Retry-After': '600' } }); }
}
