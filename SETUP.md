# The Virtual Circle VA Bootcamp (TVCLMS)

A standalone training platform: its own repository, Cloudflare Worker, databases and KV namespace. It shares nothing
with any other platform, and nothing else reads or writes its data.

- **Names.** The platform is **The Virtual Circle VA Bootcamp**; the company is **The Virtual Circle** (TVC). Internal
  code names (cookies, storage keys, CSS classes, file names) use `tvc`.
- **Theme.** Blue `#0b1f5e` / `#1e3a8a` / `#1e40af` / `#2563eb` (top bars, heroes, sidebars, headings), gold
  `#f5c451` / `#e0a43a` / `#fde7b0` (primary buttons, active nav pill), light purple `#7c3aed` / `#a78bfa` / `#c4b5fd` /
  `#ddd6fe` / `#f5f3ff` (accents, chips, highlights) and light yellow `#fffdf0` / `#fefce8` / `#fef9c3` (page
  backgrounds). The simulators' Google screens (Mail, Calendar, Drive) keep Google's colors on purpose.
- **Training decks.** `decks/` holds every training deck as data (`decks/data/*.json`), shown in the in-browser player
  (`decks/deck.html`; `node decks/build-pptx.js` makes PowerPoint copies when they are wanted, and they are not kept here), opened from each track card's slides button.

## Its own data

`wrangler.toml` points at its own Cloudflare resources, created for TVCLMS and used by nothing else:

| Binding | Resource | ID |
|---|---|---|
| `DB` | D1 `tvclms-logins` | `d28462cb-3d3b-4f98-998c-fa32dd4278d6` |
| `TRAINING_DB` | D1 `tvclms-activities` | `1f7ebde9-80e9-4795-8011-18dcccfc34f3` |
| `COURSE_KV` | KV `tvclms-course-kv` | `089de68560e34feb865c4467d2cb0ece` |

Both databases already have the core tables (`schema.sql`) and the training tracks (`topics_seed.sql`). Every other
table is created by the Pages Functions the first time it is needed. To set up a fresh database again:
`wrangler d1 execute <name> --file schema.sql --remote`, then the same with `topics_seed.sql`.

Deploying:

1. It deploys as a **Worker** (Workers & Pages → Create → Import a repository → `leileeannabut/TheVirtualCircleLMS`,
   branch `main`). Project name **`thevirtualcirclelms`** (it must match `name` in `wrangler.toml`).
   Build command: *(empty)*. Deploy command: `npx wrangler deploy`.
   `wrangler deploy` first runs the `[build]` step in `wrangler.toml`, which compiles `functions/` into
   `.wrangler/pages-functions/index.js` (the Worker, started through `scripts/worker-entry.js`, which adds its schedule); the site's files are served as static assets, and
   `.assetsignore` keeps `functions/`, `wrangler.toml`, the SQL files and similar out of them.
2. The bindings come from `wrangler.toml`, so nothing to add under Settings → Bindings.
3. Settings → Variables and Secrets: add the secrets (see `README.md`: `MASTER_ADMIN_PASSWORD`, `SESSION_SECRET`,
   `PORTAL_SSO_SECRET`, ...). Use **new** values.
4. **`COURSE_DOMAIN`** (a variable): where the training programs and shared tools live, e.g. `your-subdomain.workers.dev`.
   Each opens at `https://<name>.COURSE_DOMAIN/` (`foundational-training`, `ea-pa-training`, `case-management-training`,
   `ringchannel`, `knowledge-base`, `trainingcrm`, ... see `functions/api/launch.js`). Until it is set, the program
   buttons say "Not set up yet" instead of opening anything.
5. **Google sign-in** (optional): `GOOGLE_CLIENT_ID` turns it on, and `GOOGLE_ALLOWED_DOMAIN` is the company's Google
   Workspace domain (only its accounts may sign in). Set both, or neither.

## Pay on the website (PayMongo)

Subscribers can pay for a Suite on the website with GCash, Maya, a card or GrabPay. The Suite unlocks by itself, and the
payment shows in Financials → Ledger as Verified. PayMongo's page shows only the business name on your PayMongo
account, so use your business name there (e.g. TVC Learning Suite). **PayMongo is off until you switch it on:** it needs
the key below **and** the plain variable `PAYMONGO_ENABLED` = `1` (left off while there is no business permit). A key on its
own opens no payment pages; checkout uses GCash, GoTyme, Wise, PayPal and bank transfer as below. Online payment is in pesos; dollar payments stay on Wise and PayPal.

1. Sign up at paymongo.com and finish the business verification. Test keys work right away; live keys come after approval.
2. PayMongo dashboard → **Developers → API keys**: copy the **secret key** (`sk_test_…` to test, `sk_live_…` when live).
   Cloudflare → Workers & Pages → `tvclms` → Settings → Variables and Secrets → add the **secret** `PAYMONGO_SECRET_KEY`.
3. PayMongo dashboard → **Developers → Webhooks → Create**: URL `https://<your portal>/api/paymongo-webhook`, events
   `checkout_session.payment.paid`, `payment.refunded` and `payment.refund.updated`. Copy its **secret key** (`whsk_…`)
   into the Cloudflare secret `PAYMONGO_WEBHOOK_SECRET`. (Without the webhook, a payment is still recorded when the
   subscriber comes back to the site after paying; the webhook also covers someone who closes the tab. The two refund
   events lock a Suite again when you refund its payment in PayMongo. Part refunds are added up: the Suite locks once
   the whole amount has gone back, and stays open when another confirmed payment still pays for it.)
   When you change a peso price in Financials, the online payment pages opened at the old price are closed by
   themselves. A payment that still arrives on a closed page, or at a price that is no longer the price, unlocks
   nothing: it waits in Financials → "Waiting to verify" with the reason.
4. Optional variable `PAYMONGO_METHODS`: the ways to pay, default `gcash,paymaya,card,grab_pay`. Add `qrph` or `dob`
   (online banking) only once PayMongo has turned them on for your account.
5. Test with the `sk_test_` key and PayMongo's test GCash / card, then swap in the `sk_live_` key and a live webhook.
   Before going live, also make one full refund and one part refund in test mode and look at Activity: a full refund
   should log `PAYMENT_REFUNDED_ONLINE` and lock the Suite, a part refund should log `PAYMENT_PART_REFUNDED_ONLINE`
   and leave it open.
   With a live key, test payments are ignored.

How it unlocks: nothing is approved by hand. When PayMongo confirms a payment (through the webhook, or when the
subscriber comes back to the site), the portal checks it is paid, in pesos, for exactly the price it quoted, for a
checkout it started itself, and then opens that one Suite for that one account. The subscriber sees it on the page, and
gets a short email once email is set up (see **Email through the LMS Gmail** below; or Postmark, with optional
`POSTMARK_TRANSACTIONAL_STREAM`, default `outbound`). A payment that does not add up (wrong amount, a discount already used, a Suite already open or
suspended) unlocks nothing and shows in Financials under **Waiting to verify** with the reason, for you to Verify or
Reject. Payments by typed reference (GCash QR, GoTyme, bank transfer, Wise, PayPal) cannot be confirmed by a machine, so those
still wait for your Verify. Grant, Revoke, Suspend, Restore and Refund keep working as before.

🛡 **Against fake payments** (GCash, GoTyme, Wise, PayPal, bank). Nothing a trainee sends can unlock a Suite; only your Verify does.
- Opening checkout on a way to pay gives that attempt its own **payment code** (e.g. `TVC-7K3Q`) and its own **exact amount**:
  the price plus a few centavos / cents (₱299 → ₱299.37) that no other open attempt has. The trainee sends that exact amount
  with the code in the payment's message. Codes last 24 hours.
- To submit, they give the code, the reference (GCash: 13 digits; Wise: the transfer number, e.g. #123456789), the number or
  account they paid from, and a **receipt screenshot** (evidence only). The same receipt image twice is refused; a reference
  works once; 3 submissions and 10 attempts per account a day.
- **Verify only when you find that exact amount (and code) in your own app's transaction history.** An edited screenshot
  cannot put money there.
- A rejected payment **flags** the account (every later email about it is marked ⚠); a second rejection **blocks** it from
  paying until you press **Clear flag** in Financials → 🛡 Monitor. Verifying a rejected payment after all takes one back.
- Financials → **🛡 Monitor** is the snapshot: payments waiting (riskiest first, with the reasons: flagged account, a receipt
  or sender number another account used, submitted seconds after opening checkout, a payer name that isn't theirs, a long
  wait), every checkout attempt (paid, open or abandoned), flagged accounts, **every automated email and whether it was
  sent** (and why not), and **who holds access** with what is behind it (a payment, a free promo, or nothing), when they were
  last seen and whether their unlock email went out, with **Remove** (the same as Program Access → Revoke).

Payment emails to you: each time a trainee **opens checkout** on a way to pay you get a "Payment attempt" email (at most one
per trainee and Suite every 30 minutes; always for a flagged account), and each time a trainee submits a payment by typed reference, an email goes at once to
`PAYMENTS_NOTIFY_EMAIL` (optional variable; default thevirtualcirclevabootcamp@gmail.com) with the trainee, Suite, exact amount,
method, payment code, reference, the number it was sent from and time, and two buttons: **Payment received: unlock** and **Not received: reject**. Check the payment in
your GCash or GoTyme app first. A button opens a page that shows the payment; nothing changes until you press the button on
that page. Each link works once, only while the payment is still waiting, and expires after 7 days. It needs
email set up (below; the links are signed with `SESSION_SECRET`, already set). Without it no email
goes out, and the payment simply waits in Financials as before.

### Email through the LMS Gmail (free, no domain)

Every email the site sends (learner emails, the sign-up follow-through, The Circle, the Growth emails, payment emails)
can go out from the LMS Gmail through a small Google Apps Script, `google/send-mail.gs` (not served on the site).

1. Signed in to the LMS Gmail, open script.google.com and make a **New project**. Paste the whole of
   `google/send-mail.gs` in place of what is there, and save.
2. **Project Settings** (gear) > **Script properties** > **Add script property**: `SECRET`, with a long random password
   (at least 16 letters and numbers).
3. Back in the editor, choose `checkSetUp` and press **Run**. Allow it to send email as you. A test email arrives.
4. **Deploy** > **New deployment** > type **Web app**. Execute as **Me**, who has access **Anyone**. Deploy and copy the
   Web app URL (it ends in `/exec`). Opening it in a browser says **Ready**, or shows an
   **Allow** button: press it signed in to the LMS Gmail and tick every box.
5. In Cloudflare (the `thevirtualcirclelms` Worker > Settings > Variables and Secrets) add two **Secrets**:
   `GMAIL_SCRIPT_URL` (the `/exec` URL) and `GMAIL_SCRIPT_SECRET` (the same password as `SECRET`).
   Optional: `EMAIL_FROM_NAME` (the name people see; default "The Virtual Circle") and `EMAIL_REPLY_TO`.

If an email shows **not sent** in Financials > Monitor, its status says which step to fix. To check the address yourself, open
`GMAIL_SCRIPT_URL` in a browser: it must say **Ready** without a sign-in (an **Allow** button means Google still needs your permission).

A free Gmail account sends to about 100 people a day. The site keeps 15 of them for payment emails; when the day is
used up the rest simply wait and go out the next day (the Growth page says so; it is not an error). If Postmark
(`POSTMARK_SERVER_TOKEN` and `EMAIL_FROM`) is ever set, it is used instead. After editing the script, publish it again
with **Deploy** > **Manage deployments** > edit > **New version** (the URL stays the same).

### Law firm emails (a separate Gmail)

Growth > **Law firms** writes to the law firms you add, from its own Gmail, so trainee emails keep their good name. Make a new Gmail,
then follow the steps at the top of `google/outreach-mail.gs`: `OUTREACH_SCRIPT_URL` and `OUTREACH_SCRIPT_SECRET` in Cloudflare. In the LMS,
save your name and postal address in the Law firms tab and press **Send me a test**. Nothing goes out before all of that is done.

