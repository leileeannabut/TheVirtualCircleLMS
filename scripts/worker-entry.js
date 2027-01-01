// The Worker's entry (wrangler.toml `main`). The site itself is functions/, compiled by the [build] step; this adds what
// Pages Functions can't have: how long the browser keeps each file (functions/_keep.js), and a schedule. Every 15 minutes (wrangler.toml [triggers]) it runs the Auto Marketer's tick
// (functions/_growth-tick.js), so the automatic emails go out even when nobody is visiting the site. A visit can still start
// one, and only one runs at a time.
import site from '../.wrangler/pages-functions/index.js';
import versions from '../.wrangler/asset-versions.js';
import { keepFiles, wholePage } from '../functions/_keep.js';
import { maybeTick } from '../functions/_growth-tick.js';
import { hardenSessionSecret } from '../functions/_utils.js';

export default {
    fetch: async (request, env, ctx) => keepFiles(request, await site.fetch(wholePage(request), env, ctx), versions),   // (⏱ what the browser may keep)
    async scheduled(event, env) {
        await hardenSessionSecret(env);   // (as _middleware.js does: the emails' unsubscribe links are signed with it)
        const out = await maybeTick(env, { by: 'cron', minMinutes: 5 });
        console.log('scheduled tick:', JSON.stringify(out));
    }
};
