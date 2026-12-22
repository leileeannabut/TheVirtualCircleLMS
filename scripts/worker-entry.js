// The Worker's entry (wrangler.toml `main`). The site itself is functions/, compiled by the [build] step; this adds the one thing
// Pages Functions can't have: a schedule. Every 15 minutes (wrangler.toml [triggers]) it runs the Auto Marketer's tick
// (functions/_growth-tick.js), so the automatic emails go out even when nobody is visiting the site. A visit can still start
// one, and only one runs at a time.
import site from '../.wrangler/pages-functions/index.js';
import { maybeTick } from '../functions/_growth-tick.js';
import { hardenSessionSecret } from '../functions/_utils.js';

export default {
    fetch: (request, env, ctx) => site.fetch(request, env, ctx),
    async scheduled(event, env) {
        await hardenSessionSecret(env);   // (as _middleware.js does: the emails' unsubscribe links are signed with it)
        const out = await maybeTick(env, { by: 'cron', minMinutes: 5 });
        console.log('scheduled tick:', JSON.stringify(out));
    }
};
