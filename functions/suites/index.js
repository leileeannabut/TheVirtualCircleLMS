// 🎓 /suites: every training Suite, each linking to its own public page (functions/_growth-suites.js).
import { pageContext } from '../_growth-pages.js';
import { suitesPage } from '../_growth-suites.js';

export async function onRequestGet({ request, env }) {
    try { return new Response(suitesPage(await pageContext(env, request)), { headers: { 'Content-Type': 'text/html; charset=UTF-8', 'Cache-Control': 'public, max-age=600' } }); }
    catch (e) { return new Response('This page could not load. Please try again.', { status: 500, headers: { 'Content-Type': 'text/plain; charset=UTF-8', 'Cache-Control': 'no-store' } }); }
}
