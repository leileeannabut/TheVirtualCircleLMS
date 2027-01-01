// 📡 /feed.xml: the published articles as RSS. Feed readers and news search pick it up, and a tool such as Buffer, IFTTT, Zapier or
// Make can post each new article to a social network from this address, with no key.
import { crawlData } from './_growth-crawl.js';
import { rssXml } from './_growth-seo.js';

export async function onRequestGet({ request, env }) {
    try { const { ctx, articles } = await crawlData(env, request); return new Response(rssXml(ctx, articles), { headers: { 'Content-Type': 'application/rss+xml; charset=UTF-8', 'Cache-Control': 'public, max-age=900' } }); }
    catch (e) { return new Response('The feed could not be made just now.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=UTF-8', 'Retry-After': '600' } }); }
}
