# The Virtual Circle VA Bootcamp: setting it up in a new repository

A step-by-step guide to move this project into a new GitHub repository and a new Cloudflare account, and get it live.
Follow the steps in order. Steps marked *(optional)* can wait until after launch.

> **What you need:** a GitHub account, a Cloudflare account (free plan is enough to start), a computer with
> [Node.js 22](https://nodejs.org) and [Git](https://git-scm.com). About 1–2 hours for the core site.

---

## 0. What is in this repository

| Folder | What it is | Needed to launch? |
|---|---|---|
| `/` (root) | **The Training Hub**: landing page, sign-up, Suites, checkout, simulators, decks, admin, Financials, promo, funnel, app | **Yes** |
| `apps/casevine` | 🗂️ **CASE CIRCLE**, the training case-management system (CMS) trainees practise in | Recommended |
| `apps/ringcircle` | ☎️ **RING CIRCLE**, the AI training phone (practice calls) | Optional |
| `apps/vault` | 📚 **VAult**, the knowledge base | Optional |
| `apps/android` | The Android app (a wrapper that opens the Training Hub full screen) | Optional |

Each part is its own Cloudflare project. They share one sign-in: the Training Hub hands out sign-in tickets that the
other apps trust (the shared secret `PORTAL_SSO_SECRET`).

---

## 1. Create the new GitHub repository (fresh, without old history)

Starting from the zip gives you a clean repository with **no old commit history**.

1. On GitHub: **+ → New repository**. Give it a name (e.g. `va-bootcamp`), choose **Private**, and **don't** add a
   README, .gitignore or license (the zip has them). Click **Create repository**.
2. On your computer, unzip the project and open a terminal in the unzipped folder (the one with `index.html` in it):

   ```bash
   git init -b main
   git add -A
   git commit -m "The Virtual Circle VA Bootcamp"
   git remote add origin https://github.com/<your-account>/<your-repo>.git
   git push -u origin main
   ```

   (Prefer clicking? GitHub Desktop → **File → Add local repository** → choose the folder → **Publish repository**.
   The browser upload on github.com can't take this many files.)
3. Check on GitHub that you see `index.html`, `functions/`, `apps/` and `.github/` at the top level.

---

## 2. Install the Cloudflare tool and sign in

In the same terminal:

```bash
npx wrangler login
```

A browser window opens: sign in to your **new** Cloudflare account and click **Allow**.

Find your account's free web address: Cloudflare dashboard → **Workers & Pages** → the right-hand side shows
**Subdomain: `<something>.workers.dev`**. Write it down; this guide calls it `YOUR-SUBDOMAIN`.
The Training Hub will live at `https://thevirtualcirclelms.YOUR-SUBDOMAIN.workers.dev` (or your own domain later, step 10).

---

## 3. The Training Hub's databases and storage (automatic)

Nothing to create by hand. `wrangler.toml` lists the two D1 databases (`thevirtualcirclelms-logins`,
`thevirtualcirclelms-activities`) and the KV namespace without IDs, so the **first deploy creates them** in the
Cloudflare account that runs the build. Every build after that also loads the starting tables and training tracks
(`schema.sql`, `topics_seed.sql`) into both databases through `scripts/ci-schema.mjs`. This is safe to repeat.

After the very first deploy, click **Retry build** once (or push any change) so the tables are loaded. Until then
the API answers with error 1101. Keep the binding names (`DB`, `TRAINING_DB`, `COURSE_KV`) exactly as they are.

Every other table (payments, promo, referrals, funnel, simulators…) is created automatically the first time it's used.

Save and push the change:

```bash
git add wrangler.toml && git commit -m "Point to the new Cloudflare account" && git push
```

---

## 4. Create the Training Hub Worker from the repository

1. Cloudflare dashboard → **Workers & Pages → Create → Import a repository** (Workers tab).
2. Connect GitHub if asked, and pick your new repository, branch `main`.
3. **Project name: `thevirtualcirclelms`** (it must match `name = "thevirtualcirclelms"` in `wrangler.toml`).
4. **Build command:** leave empty. **Deploy command:** `npx wrangler deploy`.
5. **Advanced → Build watch paths:** *Exclude* `apps/*` (so app changes don't rebuild the Hub).
6. Click **Create and deploy**. The first deploy takes a few minutes. When it's done, open
   `https://thevirtualcirclelms.YOUR-SUBDOMAIN.workers.dev`; you should see the landing page.

The databases connect by themselves (they come from `wrangler.toml`); nothing to add under *Bindings*.

---

## 5. Add the secrets and settings

Cloudflare → **Workers & Pages → thevirtualcirclelms → Settings → Variables and Secrets → Add**. Choose **Secret** for the 🔒 ones.
Make every secret a **new long random value** (for example from `openssl rand -base64 48`, or a password manager).
Keep a copy of them somewhere safe (a password manager).

**Required**

| Name | Type | Value |
|---|---|---|
| `SESSION_SECRET` | 🔒 Secret | A long random string. Signs everyone's sign-in. |
| `MASTER_ADMIN_PASSWORD` | 🔒 Secret | The password for the **Master Account** (username `MASTERLEI`, set in `functions/_utils.js` → `MASTER_USERNAME`). |
| `PORTAL_SSO_SECRET` | 🔒 Secret | A long random string. **The same value** goes on CASE CIRCLE, RING CIRCLE and VAult. |
| `AI_GATEWAY_SECRET` | 🔒 Secret | A long random string. **The same value** goes on CASE CIRCLE and RING CIRCLE. |
| `ANTHROPIC_API_KEY` | 🔒 Secret | Your Claude API key (console.anthropic.com). Powers the automatic AI feedback. |
| `COURSE_DOMAIN` | Text | `YOUR-SUBDOMAIN.workers.dev` (or your domain): where the apps live (`tvc-casevine.COURSE_DOMAIN`, …). |

**Payments (to take money)**: see *"Pay on the website (PayMongo)"* in `SETUP.md` for the full walk-through.

| Name | Type | Value |
|---|---|---|
| `PAYMONGO_SECRET_KEY` | 🔒 Secret | From PayMongo → Developers → API keys (`sk_test_…` first, `sk_live_…` when approved). |
| `PAYMONGO_ENABLED` | Variable | `1` offers Pay online. Leave it unset until the business permit and PayMongo live approval: the key alone does not turn it on. |
| `PAYMONGO_WEBHOOK_SECRET` | 🔒 Secret | PayMongo → Developers → Webhooks → create one for `https://<your hub>/api/paymongo-webhook`, events `checkout_session.payment.paid`, `payment.refunded` and `payment.refund.updated`; copy its `whsk_…`. |

**Optional** (add when you need them; full list with defaults in `README.md` → *⚙ Settings*):
`GEMINI_API_KEY`, `GEMINI_API_KEY1`… (backup AI), `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` / `GOOGLE_ALLOWED_DOMAIN`
(Google sign-in), `POSTMARK_SERVER_TOKEN` / `EMAIL_FROM` / `EMAIL_INBOUND_*` (practice email), `GDRIVE_*` (Drive
archives), `APP_SHA256` (Android app on Google Play, step 11).

**Recommended: the private door for administrators (`ADMIN_DOOR`)**

| Name | Type | Value |
|---|---|---|
| `ADMIN_DOOR` | 🔒 Secret | A long private word that only you and your trainers know, for example `<your-private-word>`. At least 20 characters with at least 8 different ones; letters, numbers and `- _ . ~` only (no spaces). Locks the administrator sign-in: see *The private door* below. |

After adding secrets, click **Deploy** (or push any commit) so they take effect.

### The private door for administrators (`ADMIN_DOOR`)

No public page links to the administrator sign-in, and the public sign-up form can only make trainee accounts.
Administrator accounts are made by an administrator who is already signed in (Master Control → Users → **+ Create account**).

Without `ADMIN_DOOR` the administrator sign-in is **hidden but not locked**: it still opens at
`https://<your hub>/admin-login.html` for anyone who knows or guesses that address. This is the state right after
a deploy, so you can never be locked out by deploying. The Admin Dashboard shows a reminder until you set the door.

**To lock it**

1. Choose a long private word. Treat it like a password: at least 20 characters with at least 8 different ones,
   only letters, numbers and `- _ . ~`, no spaces, and not a word you use anywhere else. Several unrelated words
   joined with dashes work well. Write it as `<your-private-word>` below.
2. Cloudflare → **Workers & Pages → thevirtualcirclelms → Settings → Variables and Secrets → Add**. Type **Secret**,
   name `ADMIN_DOOR`, value: your word. Save.
3. **Redeploy** (Deployments → the latest one → **Retry deployment**, or push any commit). Nothing changes until then.
4. Open `https://<your hub>/door/<your-private-word>` and **bookmark that address**. It shows the administrator sign-in.
   From now on always start from this bookmark, not from `/admin-login.html`.
5. Give the same door address to each trainer who has an administrator account.

**What changes once it is set**

- For a browser that has not come through the door address, the administrator sign-in page, the admin pages
  (`/core.html`, `/system.html` and the rest) and the door address with a wrong word all show the same thing as any
  address that does not exist (the home page). The sign-in, first password, forgot password, a trainer's ticket and
  Unlock all answer "wrong password" for administrator accounts, even when the password is right. The trainee
  sign-in no longer says whether an administrator's password was right.
- Opening the door address lets that browser sign in for **one hour**. After that, open the bookmark again. You stay
  signed in as usual once you are in; the hour is only for starting a sign-in. Signing out needs no door.
- If you are signed out (8 hours without activity) and an admin page shows the home page, that is the door working:
  open your bookmark.
- If the site is **locked** (Master Control → Lock), open your door bookmark: the page it shows has the unlock form.
  The unlock box on other pages only works in a browser that came through the door in the last hour.
- Wrong door words are limited to 10 per connection in about 10 minutes, and tries at administrator passwords to 20
  per connection (on top of 10 per username and connection). Every try is counted before it is checked, so tries sent
  all at once cannot slip past the limit. There is deliberately no limit per account: it would let a stranger on other
  connections keep you out of your own account. Instead, 30 wrong passwords for one administrator account, or 200
  wrong door words across the whole site, in about 20 minutes write an alert to the activity log. With the door set,
  tries from outside the door are counted apart, so a stranger can never use up your tries.
- **Forgot password on an administrator account** works only through the door. While `ADMIN_DOOR` is not set it
  is turned off for administrator accounts (a username and an email are easy to find out): the Master Account
  resets a trainer's password in Master Control. Trainees can always use Forgot password.
- **Trainers opening a simulator from inside a program:** the program's sign-in ticket signs a trainer in to the Hub
  only in a browser that came through the door in the last hour, and never inside a side-by-side frame. If a
  simulator shows the trainee sign-in, open the door address first, sign in, then open the simulator from the
  Training Hub. Trainees are not affected.
- **VAult:** signing in to VAult by typing the Master password there stops working (VAult asks the Hub to check that
  password, and the Hub now refuses a check that did not come through the door). Open VAult from the Training Hub
  instead (you are signed in by the Hub), or sign in to VAult with your own administrator username and password.
  Master Control → *Admin password check* will show VAult as INCORRECT for the same reason; that is expected.
- The door protects the Training Hub's own sign-in. CASE CIRCLE, RING CIRCLE, VAult and each program have their own
  administrator sign-in on their own addresses, which accept the same `MASTER_ADMIN_PASSWORD`. Keep that password long
  and private as well.

**Old versions of the site:** Cloudflare can keep a separate address for each uploaded version of a Worker
(*Preview URLs*, `<version>-thevirtualcirclelms.<your-subdomain>.workers.dev`). Versions uploaded before the door
existed have no door but use the live data. After setting `ADMIN_DOOR`, open Cloudflare → **Workers & Pages →
thevirtualcirclelms → Settings → Domains & Routes** and make sure **Preview URLs** is **Disabled**. If pull
request Previews stop opening after that, you may turn it back on: then keep those version addresses private, since
anyone who has one can reach an old version without the door.

**To change the word:** edit `ADMIN_DOOR` in Cloudflare, redeploy, bookmark the new address and tell your trainers.
The old address and every old door cookie stop working at once. Anyone already signed in stays signed in.

**If you forget the word:** you cannot read a Secret back in Cloudflare, but you can replace it. Edit `ADMIN_DOOR`
to a new word (or delete it) and redeploy. With it deleted, the sign-in opens at `/admin-login.html` again, hidden
but not locked. Access to your Cloudflare account is the master key, so protect it with two-step sign-in.

**If the word cannot be used** (under 20 characters, fewer than 8 different characters, or it has a space or a
symbol such as `/ ? # %`), the door stays open
rather than locking you out, and the Admin Dashboard says so. Fix the value and redeploy.

---

## 6. First sign-in and the money settings

1. Open `https://<your hub>/admin-login.html` (or, once `ADMIN_DOOR` is set, your door address `https://<your hub>/door/<your-private-word>`), sign in with username **`MASTERLEI`** and your `MASTER_ADMIN_PASSWORD`.
   This address is not linked from any public page: keep it bookmarked.
2. **Financials → Suite prices:** set each Suite's price and its "was" price (the first deploy sets ₱299 or ₱399 a Suite, ₱499 for Lean Six Sigma, Business Systems Integrator, Zapier & Automation and Funnels, SEO & GEO, ₱199 for Agentic AI and ₱5,999 for the Full Suite; Suites with no lessons yet have no price).
3. **Financials → Payment methods:** fill in GCash / bank / Wise / PayPal details shown at checkout.
4. **Financials → 🎁 Promo:** when you're ready to launch, set the free slots (default **50**) and days (default 5) and
   press **Start**. The banner appears on the landing page.
5. Register a test trainee in a private window (`/registration.html`), sign in straight away (there is no approval step), and walk through a Suite and checkout.

---

## 7. The sales funnel

- **Ad / social link:** `https://<your hub>/start.html?utm_source=facebook` (change `facebook` to `tiktok`, `instagram`,
  … per channel). It opens a 3-question quiz that recommends a Suite and sends people to sign up.
- A member's referral link (`/?ref=CODE`) keeps working through the funnel.
- **Results:** Financials → **📈 Funnel**: visitors → quiz → registered → checkout → paid, by day and by source.
  No names or emails are stored for this; each browser is an anonymous id.

### 7a. Growth (funnels, SEO, AI search, Auto Marketer, leads)

Master Account → **More → Growth** (`/growth.html`). It works with no keys at all; everything AI has a plain template
fallback.

**What is automatic (nothing to set up):**
- `robots.txt`, `sitemap.xml`, `llms.txt` / `llms-full.txt`, the public `/about` page and `/blog` are built from the live
  Suites, prices, published funnels and articles. Search and AI crawlers are allowed (switch off under **SEO & AI search**).
- Every public page gets its title, description, canonical link, Open Graph / Twitter tags and JSON-LD.
- **IndexNow** (Bing, Yandex, …): the key is generated and stored on first use (KV/D1, never in the repo); publishing a
  funnel or an article pings it. Only works on an `https://` address.
- Funnel pages live at `/go/<name>`; their views, sign-ups, registrations and payments show on the Funnels tab and in
  Financials → 📈 Funnel (source `funnel-<name>`).
- **Auto Marketer jobs** (each can be switched off, and has **Run now**): social post drafts once a day, a blog article
  every few days (published by itself unless you choose "Queue for my approval"), the nurture emails (checked on every run,
  with a daily cap), and promo windows that switch the launch promo on and off on schedule.

- **Sign-up follow-through** (one more Auto Marketer job, on by default): people who signed up, are allowed in and have
  not started yet (no lesson or practice tool opened, no activity, no simulator result, not a subscriber) get up to 4 reminder emails by themselves, about
  2, 5, 10 and 21 days after signing up, and a small "start here" strip on the course menu. It stops when they start,
  subscribe, unsubscribe, or the account is no longer active. One email address is in it once, however many accounts
  use it. At most 10 emails a run and 100 a day, so a backlog goes out over a few days. Growth → Auto Marketer shows the numbers and has **Send me a test**; the job's switch turns the emails off.
  It needs the same email settings as the nurture emails (`POSTMARK_SERVER_TOKEN`, `EMAIL_FROM`) and a site address
  (the Canonical URL, or the Growth page opened once). Without them it sends nothing and says so.

**How the jobs run (nothing to set up):** the Worker's own schedule runs a "tick" every 15 minutes (`[triggers]` in
`wrangler.toml`, `scripts/worker-entry.js`), and a visit to the site can start one too, at most once every 15 minutes (the
plain variable `GROWTH_TICK_MINUTES`). Only one tick runs at a time (a lock in the database). An outside cron is no longer
needed; if you want one as well:
1. Growth → Auto Marketer → **Outside cron → Make a new key**. Copy the key: it is shown **once** (only its hash is kept;
   making a new key stops the old one).
2. At a free scheduler such as cron-job.org, add a job every 15 minutes: **POST** `https://<your site>/api/growth/tick`
   with the header `X-Growth-Key: <the key>`. The answer is `{"success":true,"ran":…}`.

**Optional secrets (Cloudflare → the project → Settings → Variables and Secrets):**

| Name | What it does |
|---|---|
| `POSTMARK_SERVER_TOKEN` + `EMAIL_FROM` | Sends the nurture emails to leads who ticked the consent box. Without them nothing is sent and the leads wait. Every email has a one-click unsubscribe. |
| `POSTMARK_MARKETING_STREAM` | The Postmark message stream for these emails (default `broadcast`: create a **Broadcasts** stream in Postmark). |
| `GEMINI_API_KEY` or `ANTHROPIC_API_KEY` | Lets the Auto Marketer write the posts and articles with AI. Without them it uses the built-in templates. |
| `GROWTH_TICK_MINUTES` | (plain variable) Minutes between background ticks, default 15. |

**Once the site is live:**
- When your custom domain works (section 10), set **SEO & AI search → Canonical URL** to it (e.g.
  `https://www.yourdomain.com`). Until then the site's own address is used.
- **Google Search Console** (search.google.com/search-console): add the site as a *URL prefix* property, choose the
  **HTML tag** method, paste the code into **Google verification**, save, then press Verify. Submit `sitemap.xml`.
- **Bing Webmaster Tools** (bing.com/webmasters): the same with **Bing verification** (or import from Google). Submit
  `sitemap.xml`.
- Every Suite has its own public page (`/suites/<name>`), made from the live Suites, prices and lessons, and listed in the sitemap.
- **Posting to social networks by itself:** add one of these secrets in Cloudflare and the daily posts go out on their own; a network
  that is not connected keeps its posts as drafts to copy.
  - `FACEBOOK_PAGE_ID` + `FACEBOOK_PAGE_TOKEN`: your Facebook Page (a long-lived Page token with `pages_manage_posts`). Add
    `INSTAGRAM_USER_ID` for the Instagram business account linked to it (`instagram_content_publish`).
  - `SOCIAL_WEBHOOK_URL`: the address of a Make, Zapier or n8n webhook, for every other network. It gets `{ network, text, link, image, day }`.
  - With no key at all: give Buffer, IFTTT or a similar tool the blog's feed, `/feed.xml`, and it posts each new article.

---

## 8. CASE CIRCLE (the training CMS)

Full details: `apps/casevine/SETUP.md`. In short:

```bash
cd apps/casevine
npx wrangler d1 create tvc-casevine-db                 # copy the id into apps/casevine/wrangler.toml → database_id
npx wrangler r2 bucket create tvc-casevine-documents
npx wrangler d1 execute tvc-casevine-db --remote --file=schema.sql
```

1. Cloudflare → **Workers & Pages → Create → Pages → Connect to Git** → your repository.
   Project name **`tvc-casevine`**, **Root directory:** `apps/casevine`, build command empty, output directory `./`,
   watch paths *Include* `apps/casevine/*`.
2. Its **Settings → Variables and Secrets**: `PORTAL_URL` = `https://<your hub>` (no trailing slash), `COURSE_DOMAIN`
   (same as the Hub's), 🔒 `SESSION_SECRET` (its own random value), 🔒 `MASTER_ADMIN_PASSWORD`, 🔒 `PORTAL_SSO_SECRET`
   (same as the Hub's), 🔒 `AI_GATEWAY_SECRET` (same as the Hub's).
3. Redeploy, then open CASE CIRCLE from the Hub as an admin to check you arrive signed in.

## 9. RING CIRCLE and VAult *(optional)*

- **RING CIRCLE** (`apps/ringcircle/SETUP.md`): create the KV namespace `tvc-ringcircle-kv`, put its id in
  `apps/ringcircle/wrangler.json`, set `PORTAL_URL` and `COURSE_DOMAIN` in that file's `vars`, add secrets
  `ADMIN_PASSPHRASE`, `PORTAL_SSO_SECRET`, `AI_GATEWAY_SECRET` and at least one `GEMINI_API_KEY…`. Create the Worker
  from the repo with **Root directory** `apps/ringcircle`.
- **VAult** (`apps/vault/SETUP.md`): create `tvc-vault-db` (D1) and `tvc-vault-files` (R2), fill the `SET-ME` ids in
  `apps/vault/wrangler.jsonc` (its `DB` entry is the Hub's `thevirtualcirclelms-logins`), add `SESSION_SECRET` and `PORTAL_URL`.
  Root directory `apps/vault`.

For each app, set **Build watch paths → Include** to its own folder (e.g. `apps/ringcircle/*`).

---

## 10. Your own domain *(optional)*

Cloudflare → your domain must be on Cloudflare (Websites → Add a site). Then **Workers & Pages → thevirtualcirclelms → Settings →
Domains & Routes → Add → Custom domain** (e.g. `bootcamp.yourdomain.com`). Do the same for each app if you like, then update
`PORTAL_URL` on the apps and `COURSE_DOMAIN` everywhere, and the PayMongo webhook address.

---

## 11. The phone app

- **Installable website (works now, iPhone + Android):** visitors see an **Install / Add to Home Screen** prompt. Nothing to set up.
- **Android APK / Google Play *(optional)*:** needs Android Studio or the Android command-line tools on a computer.
  1. Make a signing key once (keep the file and passwords safe forever; you need them for every update):
     `keytool -genkeypair -v -keystore tvc-upload.jks -alias tvc -keyalg RSA -keysize 2048 -validity 10000`
  2. Put its SHA-256 (`keytool -list -v -keystore tvc-upload.jks`) into `functions/.well-known/assetlinks.json.js`
     → `UPLOAD_KEY`, commit and push.
  3. Build (from `apps/android`, with your hub's host name, no `https://`):
     ```bash
     TVC_APP_HOST=thevirtualcirclelms.YOUR-SUBDOMAIN.workers.dev \
     TVC_KEYSTORE=/path/tvc-upload.jks TVC_KEYSTORE_PASSWORD=… TVC_KEY_ALIAS=tvc TVC_KEY_PASSWORD=… \
     gradle assembleTraineeRelease bundleTraineeRelease
     ```
     The APK is in `app/build/outputs/apk/trainee/release/`, the Play bundle (`.aab`) in `app/build/outputs/bundle/traineeRelease/`.
  4. Direct download: copy the APK to `downloads/VA-Bootcamp.apk`, commit, push. The site then offers it to Android visitors.
  5. Google Play: US$25 one-time developer account; upload the `.aab`; new personal accounts must run a closed test
     (12 testers, 14 days) first. After Play signs the app, copy Play Console → **App signing → SHA-256** into the Hub's
     variable `APP_SHA256` (otherwise the Play version shows a browser bar).
- **The owner's app, VC Monitor (administrators only):** the same project builds a second app that opens `/monitor.html`.
  It has its own signing key: put that key's SHA-256 in `assetlinks.json.js` → `MONITOR_KEY`, then build with
  `gradle assembleOwnerRelease` and the same variables, pointing at that key. Send the APK to administrators yourself;
  don't put it in `downloads/`. With `ADMIN_DOOR` set, open your door address in Chrome on the phone and sign in there
  first: the app uses Chrome's sign-in.

---

## 12. Automatic checks and the crawler

- **Checks** (`.github/workflows/checks.yml`) run on every push and pull request: syntax, every local file, the build,
  and ~60 behaviour tests. A red ✗ on a commit means something broke; open it to see what.
- **Crawler** (`.github/workflows/crawl.yml`): opens every page at desktop and phone size, follows every link and
  (on the live site) calls every API signed out, and reports anything broken.
  - Run it now: GitHub → **Actions → Crawl → Run workflow**, paste your hub's address (or leave blank to check the files).
  - Weekly: GitHub → **Settings → Secrets and variables → Actions → Variables → New variable** `SITE_URL` = your hub's
    address. It then runs every Monday; the report is on each run's page.
  - On your computer: `npm i playwright && npx playwright install chromium`, then
    `node .github/scripts/crawl.mjs https://<your hub>` → `crawl-report/crawl-report.md`.

---

## 13. Launch checklist

- [ ] Landing page opens; **Log In**, **Enrol now**, **Get the app** work on a phone.
- [ ] Master Account signs in at `/admin-login.html`.
- [ ] `ADMIN_DOOR` is set and redeployed; `/door/<your-private-word>` is bookmarked and opens the sign-in; in a private window `/admin-login.html` shows the home page, not a sign-in box (step 5, *The private door*).
- [ ] A test trainee can register, sign in straight away, open a Suite and its lessons.
- [ ] Prices and payment methods show at checkout; a PayMongo **test** payment unlocks the Suite by itself.
- [ ] A simulator activity gives automatic AI feedback (needs `ANTHROPIC_API_KEY`).
- [ ] `/start.html` quiz works; Financials → 📈 Funnel shows the visit.
- [ ] Growth: a funnel published at `/go/<name>`; canonical URL set; Search Console and Bing verified, sitemap submitted;
  outside cron calling `/api/growth/tick` (optional; the site has its own schedule).
- [ ] CASE CIRCLE opens signed in from the Hub (if set up).
- [ ] The crawler reports **0 errors** against the live address.
- [ ] Swap PayMongo to `sk_live_…` + a live webhook, then press **Start** on the promo.

## Troubleshooting

| You see | Do this |
|---|---|
| Deploy fails: "name doesn't match" | The Cloudflare project must be named `thevirtualcirclelms` (Hub), `tvc-casevine`, `tvc-ringcircle`, `tvc-vault`. |
| Deploy fails: database not found | An id in `wrangler.toml` is still the old one or `SET-ME` (step 3), or the `[[previews…]]` blocks are still there. |
| Nobody can sign in | `SESSION_SECRET` missing; add it and redeploy. |
| Master can't sign in | `MASTER_ADMIN_PASSWORD` missing, or you typed the password in the username box (username is `MASTERLEI`). If `ADMIN_DOOR` is set, start from your door address, not `/admin-login.html`. |
| The admin sign-in or an admin page shows the home page | `ADMIN_DOOR` is set and this browser has not come through the door in the last hour. Open `https://<your hub>/door/<your-private-word>`. |
| The door address shows the home page | The word is wrong (capitals matter), `ADMIN_DOOR` was not redeployed, or there were 10 wrong tries from your connection: wait 10 minutes. Forgotten word: set a new `ADMIN_DOOR` in Cloudflare (or delete it) and redeploy. |
| "Too many wrong passwords" on the admin sign-in and it was not you | Someone on your own connection (the same home, office or phone network) is guessing: the limit is per connection, so a stranger elsewhere cannot cause it. Sign in from another connection (for example your phone's data) or wait 10 minutes, then set `ADMIN_DOOR`: tries from outside the door can then never block you. |
| Apps say "Not available yet" / not signed in | `PORTAL_SSO_SECRET` differs between the Hub and the app, or `COURSE_DOMAIN` / `PORTAL_URL` isn't set. |
| AI feedback says it's unavailable | `ANTHROPIC_API_KEY` (or a `GEMINI_API_KEY`) missing on the Hub. |
| Online payment button missing | `PAYMONGO_SECRET_KEY` or `PAYMONGO_ENABLED=1` not set (off on purpose until the business permit); checkout uses exact amount + payment code + reference + receipt. |
| Paid but Suite didn't unlock | The PayMongo webhook isn't set or its secret differs; the payment still records when the buyer returns to the site. |
