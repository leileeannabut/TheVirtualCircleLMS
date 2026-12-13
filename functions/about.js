// 📘 /about: the public About / Programs / FAQ knowledge page (GEO: clear, quotable facts for search engines and AI assistants),
// built from _growth-facts.js and the live Suites and prices. EducationalOrganization, WebSite, Course list and FAQPage JSON-LD.
import { pageContext, aboutPage } from './_growth-pages.js';

export async function onRequestGet({ request, env }) {
    try {
        const ctx = await pageContext(env, request);
        return new Response(aboutPage(ctx), { headers: { 'Content-Type': 'text/html; charset=UTF-8', 'Cache-Control': 'public, max-age=600' } });
    } catch (e) {
        return new Response('This page could not load. Please try again.', { status: 500, headers: { 'Content-Type': 'text/plain; charset=UTF-8', 'Cache-Control': 'no-store' } });
    }
}
