// 🧠 /llms.txt (llmstxt.org): a short, factual summary of the platform for AI assistants and AI search: what it is, its
// programs (the live Suites and prices), its pages, funnels and articles (functions/_growth-seo.js llmsTxt).
import { crawlData, textResponse } from './_growth-crawl.js';
import { llmsTxt } from './_growth-seo.js';

export async function onRequestGet({ request, env }) {
    try {
        const { ctx, funnels, articles } = await crawlData(env, request);
        return textResponse(llmsTxt(ctx, funnels, articles), 'text/plain');
    } catch (e) { return new Response('Not available just now.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=UTF-8', 'Retry-After': '600' } }); }
}
