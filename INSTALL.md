# Install

1. Copy `bootcamp.html` and `handover.html` to the repo root.
2. Apply the guard so handover.html is admin-only (it lists settings and the Master Account name):
   `git apply middleware-admin-guard.patch`
   (or add `|handover` to the ADMIN_PAGES regex on line 9 of functions/_middleware.js)
3. Commit, push, let Cloudflare redeploy.
4. Check: logged out, /handover.html must redirect (302) to the administrator sign-in (or, once ADMIN_DOOR is set, show the home page like any missing address). /bootcamp.html must load (200).
5. Optional: add both pages to PAGES in .github/scripts/smoke.cjs.
6. Fix "Not set up yet": follow the first section of handover.html (set COURSE_DOMAIN, deploy apps/vault, apps/ringcircle, apps/casevine, same PORTAL_SSO_SECRET everywhere).
