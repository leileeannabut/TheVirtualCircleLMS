# Code map — The Virtual Circle VA Bootcamp

An inventory of every code file in this repository: what each one is for, at a glance.
Produced by the October 2026 full-repo audit (nine area reviews plus adversarial verification).
Line counts are refreshed by the weekly code inventory and are current as of 2026-10-16; the
descriptions are from the audit and are not re-verified by that refresh. The living feature docs are README.md and SIMULATORS.md —
this map answers "what is this file?", those answer "how does the feature work?".

## Public entry pages

The landing page, sign-in, registration, claim and referral pages, and their shared chrome.

| File | Lines | What it is |
|---|---|---|
| `_redirects` | 16 | Cloudflare Pages redirects: keeps repo files (wrangler.toml, *.md, topics_seed.sql, .github/, functions/) off the published site, forwards old KB URLs through /api/launch?tool=kb SSO (kb target exists in functions/api/launch.js), and bridges retired /bridge.html to /programs.html. |
| `auth.css` | 183 | Shared chrome of the two sign-in pages (split card, visual panel, form styles), extracted from the byte-identical blocks trainee-login.html and admin-login.html carried; registration.html keeps its own tuned variant. |
| `admin-login.html` | 97 | Admin sign-in page (linked from no public page, noindex; with `ADMIN_DOOR` set, served only through `/door/<word>`: `functions/_utils.js` *THE ADMINISTRATORS' PRIVATE DOOR*, check `.github/scripts/admin-door.mjs`); during a site-wide lock portal.js swaps the login form for the Master-Account unlock form (admin-unlock-content); loads show-password.js. |
| `index.html` | 1052 | Public landing page: hero, team org chart, about/mission/values, FAQ, footer, the nav's 🧭 Blueprint menu (the Platform Blueprint, plus every program's and tool's own deck for a signed-in admin), plus the 'Got a referral?' modal that posts multipart form data to /api/referrals. |
| `referrals.html` | 163 | Admin-only referrals manager over /api/referrals: list/filter/search, status + admin note (PATCH), CV download (?cv=id), CSV export with formula-injection quoting, delete. |
| `visitor-chat.js` | 135 | 💬 Live chat for visitors who are not signed in, on the public pages (added by pwa.js). Server: functions/api/visitor-chat.js; the team answers from chat-inbox.html. Check: .github/scripts/visitor-chat.mjs. |
| `community-chat.html` | 40 | The community chat: one room for all trainees and the team, opened from the Training Hub. Code: community-chat.js / .css; server: functions/api/room.js, rules in functions/_room.js. |
| `facilitated.html` | 95 | Admin-only: the weekend sessions trainees ask for (/api/facilitated): accept with a meeting link, decline, send the link. |
| `community.html` | 80 | 🌐 The Circle's public hub (free community for VAs worldwide): the four pillars, how joining works, the job rules, live numbers from /api/community?view=stats. Links to the VA community site. |
| `join-circle.html` | 59 | The Circle's join form (JOIN); after joining, the invite link (?ref=CODE), badges and the 3-invite progress meter. |
| `jobs.html` | 46 | The verified job board (published jobs only, $5 an hour floor), with a role filter. |
| `red-flags.html` | 69 | The Red-Flag Radar: published alerts (an admin's summary only) and the anonymous report form (REPORT). |
| `law-firms.html` | 95 | For law firms: train the VAs they hire, with a request form (FIRM). |
| `hire.html` | 76 | A founder's role brief, "Post a direct role" (BRIEF). |
| `community.css` | 99 | The look shared by The Circle's public pages (theme.css tokens). |
| `community.js` | 181 | The Circle's public pages in the browser: forms → /api/community, the invite panel, the board and the Radar; server values go through esc(). |
| `community-admin.html` | 399 | Admin-only desk for The Circle: Members, Role briefs, Jobs and Scam reports tabs (status, note, search, CSV), brief → draft job, the job form, the public alert text. Emails tab: test and send the Job Drop / Radar email. |
| `visitors.html` | 157 | Master Account: where visitors stop and why, each visit step by step, then visitors, views, leads and sign-ups for every page, by day, source and country, and the lead list. Client: `visitors-admin.js`; server: `functions/_journeys.js`, `functions/api/journey.js`, `functions/_visitors.js`, `functions/api/visits.js`, `functions/api/growth-leads.js` |
| `visit.js` | 133 | On every page but the admin ones, after `funnel.js` (or with `data-quiet` on signed-in pages): counts the visit; with `data-form` / `data-popup` also shows the lead form and the pop-up on leaving (sent to `functions/api/lead.js`) |
| `join.js` | 35 | 🚪 A new visitor's buttons open sign-up instead of the sign-in page, and what they pressed opens afterwards (`?next=`); "New here?" on the sign-in page. Check: `.github/scripts/join-ui.cjs` |
| `journey.js` | 74 | 🧭 Loaded by `visit.js`: what an anonymous visitor does on a page (parts seen, buttons pressed, form boxes reached, messages shown; never what is typed), sent to `functions/api/journey.js`. Checks: `visitors.mjs`, `visitors-ui.cjs` |
| `registration.html` | 211 | New-account request form (Trainee/Admin) handled by portal.js submitRegistration() → POST /api/register; lock-aware via AUTH_PAGE_TYPE='registration'. |
| `show-password.js` | 37 | Injects a Show/Hide toggle into every password input, including ones added later, via a MutationObserver; loaded only by admin-login.html (per its own 'admin pages' comment). |
| `styles.css` | 512 | Shared app-shell stylesheet for core.html (sidebar, classification bar, modals, Master Control, lock/pause/alert overlays, toasts, auth gate); also loaded by the auth pages, which deliberately override its body height:100vh/overflow:hidden. |
| `theme.css` | 599 | The design system, loaded last on every page: tokens (`--tvc-*` colours, Outfit + Plus Jakarta Sans type, radii, shadows), the page background (light yellow with lilac and gold glows; `.portal-bg-dark` for white-copy pages), top bars, nav pills, heroes, buttons, cards, tables, forms, chips, the footer and the phone safety net. See "The standard page style" in README.md. |
| `trainee-login.html` | 86 | Trainee sign-in page; wires portal.js attemptLogin() with currentPortalMode='Trainee' and is lock-aware via AUTH_PAGE_TYPE='trainee-login'. |

## Portal pages and shared scripts

The signed-in portal: Virtual Circle Training Hub, dashboard, progress, attendance (hidden), orientation, simulators hub, and the shared runtime scripts.

| File | Lines | What it is |
|---|---|---|
| `app.js` | 2919 | Core dashboard script: session/heartbeat, view switching, Master Control (users, registrations, logs, monitoring, program access), activities/lectures/submissions CRUD, grading, PDF reports, leaderboard/progress, toasts, celebration. |
| `attendance.html` | 365 | Admin attendance per program/batch/day (hidden: the bootcamp is self-paced, so no page links to it any more; kept reachable by URL): debounced autosave with retry, batch summaries, CSV export, Google Sheet sync setup helper. The courses' own Admin → 🕘 Attendance tabs were removed in favour of this page. |
| `core.html` | 1062 | Admin dashboard (CM Training workspace + Master Control): sidebars, views, modals, overlays (pause/alert/lock), deck/lecture viewer panes, hash deep links into Master Control tabs. |
| `blueprint.html` | 328 | Platform Blueprint: the two tracks, with the deck itself drawn by `tvc-blueprint.js` (the shared Blueprint engine) — the former Platform Orientation. |
| `orientation.html` | 15 | Stub pointing the old Orientation URL at /blueprint.html. |
| `system.html` | 17 | Sends old bookmarks to the Admin Dashboard (core.html). |
| `admin-session.js` | 15 | Head of every admin page: a new tab asks /api/me who is signed in before the page's own check. |
| `control-room.css` | 207 | The control-room design shared by the admin pages (core.html's Master Control, referrals.html, progress.html, /api/ai-usage, /api/admin-password-check): section pills, engineered cards, blue-gold framed panels, the admin bar wrapping on a phone. |
| `mc-directory.js` | 224 | Master Control 🧭 Dashboard & Directory (core.html): every admin feature in one grouped table with live status, Open and ⓘ How to use pop-outs; adds the same How to use bar to every panel. |
| `flashcards.html` | 150 | 🃏 Flash Cards Daily Digest (Beyond-Legal Skills card): one card a day from Rules, Trivia, Terminologies, Process and FAQs decks; signed-in only. |
| `portal-nav.js` | 166 | Shared nav: PortalNav.html/adminHtml top bars, trainee-view switch, logout, injected styles, floating Back-button safety net. |
| `portal.js` | 835 | Public-portal runtime: registration/login, password validation, input filters, sound engine, full-screen alert, site lock/pause UI, pings, the small note for registrations still waiting (PendingNote), and the consolidated /api/live poller. |
| `programs.html` | 682 | Virtual Circle Training Hub: grouped program cards with access request/approve flow, SSO launch wake-up, admin queue, client-side certificate PDF. |
| `progress.html` | 136 | Admin Trainee Progress & Feedback shell: admin gate, styles and hero; all rendering lives in progress-records.js. |
| `simulators.html` | 108 | REALeX hub: card grid from the SIMULATORS array plus recent results table (admin sees all trainees). |

## Data and deck scripts

Standalone data/deck modules and repo-level config.

| File | Lines | What it is |
|---|---|---|
| `README.md` | 306 | Full operator/developer documentation: SSO sign-in, email replies, simulators, referrals, orientation, admin bar, KB, RING CIRCLE, attendance (+Google Sheet), progress & feedback, Drive archiving, request budget, CI checks and uptime. |
| `SIMULATORS.md` | 102 | Sim ownership/status table for parallel Claude chats, plus shared conventions (sim.js session handling, AI gateway, styles, navigation rules, smoke-test registration). |
| `attendance-sync.gs` | 236 | Google Apps Script pasted into the attendance spreadsheet: two-way sync between the 'Platform Attendance' tab and /api/attendance-feed (15-minute pull, installable on-edit push of Training/Time In/Time Out/Status/Notes). |
| `tvc-blueprint.js` | 519 | Shared Virtual Circle Blueprint slide-deck engine (trainee/trainer/admin decks from window.TVC_BLUEPRINT), with keyboard nav, screenshot zoom, auto-fit scaling, and a jsPDF-based real-text PDF export. |
| `progress-records.js` | 404 | Browser script for /progress.html: admin Trainee Progress & Feedback — per-program tabs, one name-sorted trainee table with detail rows, archived groups (open/restore/Save to Drive; no new archiving), trainee feedback pane, CSV exports, all against /api/program-progress. |
| `topics_seed.sql` | 24 | Seed INSERT for the D1 `topics` table: 23 training/reference topic keys with display names and sort_order. |
| `wrangler.toml` | 22 | Cloudflare Pages config: output dir = repo root, two D1 bindings (DB, TRAINING_DB) and the read-only COURSE_KV namespace for course progress. |

## Google Calendar Sim

The Google Calendar look-alike, its data, the trainer review and the trainee evaluations.

| File | Lines | What it is |
|---|---|---|
| `simulators/eval-report.js` | 53 | Shared EvalReport module: renders a finalized calendar evaluation as HTML and as a jsPDF download, plus shared esc/when/css used by my-evaluations.html and the simulator's panel. |
| `simulators/gcal-data.js` | 445 | Per-track data: the attorney's/executive's weekly schedule rows, Google colors, calendars, holidays, caller requests, rules, request types and GCAL_CFG for standard/cm/ea tracks. |
| `simulators/gcal-review.html` | 450 | Trainee Evaluations (trainers): live list of submissions, the submitted calendar week view, automated check, AI review, trainer feedback with autosave, finalize/reopen, and per-track AI-review rules. |
| `simulators/gcal.html` | 362 | The simulator page shell: Google-Calendar-look CSS, hero/intro, script includes (jsPDF, sim.js, eval-report.js, gcal-data.js, gcal.js). |
| `simulators/gcal.js` | 1591 | The Google Calendar Sim: calendar views, event CRUD/drag, the attorney's rules engine (slotProblems/solve/checkPlan/checkOpen), cloud drafts, submit-for-evaluation, trainer review/live-view modes, and the window.GCAL test API. |
| `simulators/my-evaluations.html` | 131 | The trainee's My Evaluations page: drafts in progress per track, submitted calendars with status polling, and the final report view/PDF via EvalReport. |
| `simulators/trainees-calendars.js` | 65 | The 👥 Your trainees' calendars table on gcal-review.html: everyone with a saved draft per track, with View links and a name search; TraineesCalendars.load/repaint API plus the legacy window.csFind shim. |

## Calendaring Sims hub and scheduler

The hub page, the older drag-and-drop scheduler, the call entry page and the shared sim chrome.

| File | Lines | What it is |
|---|---|---|
| `simulators/calendar.html` | 299 | 'Conflicts week' Calendaring simulator: two self-contained scenarios (CM litigation week, EA/PA executive week) rendered as a read/edit week grid; rule-based checkPlan() scoring, Gemini coach feedback via Sim.ai, results via Sim.saveResult. |
| `simulators/call.html` | 19 | Thin redirect stub: forwards to /api/launch?tool=ringchannel&to=calls carrying the query string, so the Call Sim opens on RING CIRCLE through the Portal's sign-in. |
| `simulators/calsim-core.js` | 195 | Pure data + logic for the drag-and-drop scheduler: TRACKS (standard/litigation/executive), four SCENARIOS (fixed events, weighted tasks with rules), event sanitizer clean(), word-match task pairing, and the automated review() scored out of 100 (PASS 80). Node-loadable (module.exports) for tests. |
| `simulators/calsim.html` | 157 | Calendaring Sims hub page: cards for the three Google Calendar tracks (standard/cm/ea), mock-call links via call.html, trainee review summaries, and the admin ?view=scores view (gsList of gcal submissions + the legacy drag-and-drop scheduler scores via calsim.js). |
| `simulators/calsim.js` | 506 | The earlier drag-and-drop weekly scheduler (Google Calendar style): trainee grid editor with pointer/keyboard drag, autosave to /api/calsim, automated review via FTCalCore, submissions, and the trainer's per-submission feedback UI (FTCalAdmin). Only used from calsim.html?view=scores now (per the page's own comment). |
| `simulators/legal-sim.css` | 155 | Shared styles for the legal-work simulators: common form/tab primitives (lx-/dk-), Docket System, Medical Records Requests and Court E-Filing sections. Linked only by docket.html, records.html and efiling.html. |
| `simulators/sim.css` | 52 | Shared simulator look: tokens, top bar, hero, cards, buttons, chips, tables, score pills, the 'who's practicing' dialog, and phone-width rules. |
| `simulators/sim.js` | 186 | Shared simulator helpers (global Sim object): esc, session restore/heartbeat re-seed (restore, fetchRetry), 'who's practicing' identity (who/setWho/fromQuery/claim with TVC_SIM_USER browser hand-off), topbar, Gemini proxy Sim.ai, and result saving (saveResult/results). |

## Office simulators

Docket, e-filing, records, email simulators and their data.

| File | Lines | What it is |
|---|---|---|
| `simulators/cm-case.js` | 6 | Sets window.CM_CASE_SUMMARY, the John Doe v. Apex case snapshot shown as a collapsible case file in email-replies.html for caseFile scenarios. |
| `simulators/docket-data.js` | 149 | Docket data: DK_ATTORNEYS, DK_ENTRY_TYPES, 7 cases (harlow, doe + 5 prototype cases) and 2 docketing assignments (federal Harlow, CM John Doe). |
| `simulators/docket.html` | 35 | Shell page for the Docket System simulator; loads sim shell plus legal-rules.js, docket-data.js, docket.js. |
| `simulators/docket.js` | 293 | Docket System simulator: docketing inbox with graded assignments, federal-style court records, firm calendar with .ics export, CSV export, and a rules-based deadline calculator (locked until the assignment is checked); state in localStorage (TVC_DOCKET_V1). |
| `simulators/efiling-data.js` | 50 | E-Filing scenario data: EF_LIMIT_MB (35), attachment types, and 3 scenarios (federal opposition, state amended complaint, state new case) with document folders carrying the planted defects. |
| `simulators/efiling.html` | 35 | Shell page for the Court E-Filing simulator; loads sim shell + efiling-data.js + efiling.js. |
| `simulators/efiling.js` | 331 | Court E-Filing simulator: federal CM/ECF-style and state EFSP-style wizards, a filing folder with inspect/fix tools (OCR, /s/, COS, redaction, split, unlock), fee/payment steps, grading, NEF/envelope receipts and clerk review; state in localStorage (TVC_EFILING_V1). |
| `simulators/email-packs.js` | 309 | Built-in Email Workspace packs: EMAIL_PACKS.cm (Case Management, 10 emails) and EMAIL_PACKS.ea (EA/PA, 10 emails), each with labels, decisions, one+ phishing emails with redFlags. |
| `simulators/email-replies.html` | 244 | Self-contained Email Replies simulator (all JS inline): one scenario email at a time from reply-packs/emails.json, answered on the page or delivered to the trainee's real inbox via /api/email-practice (Postmark, polled by token), with an AI-scored debrief per reply. |
| `simulators/email.html` | 150 | Shell page for the Email Workspace simulator with a large inline Gmail-look stylesheet; loads sim shell + email-packs.js + email.js. |
| `simulators/email.js` | 418 | Email Workspace: Gmail-style inbox with folders, nested labels, keyboard shortcuts, one-decision-per-email triage, phishing traps (link click / sensitive reply = instant fail), AI-generated inboxes for any program, and 4-part grading (filing, security, triage, AI-graded replies); per-person localStorage key. |
| `simulators/legal-rules.js` | 86 | LR: court deadline math shared by the Docket and Medical Records simulators — UTC date helpers, 2026–early-2028 federal holiday table, FRCP-6 and training-state counting methods, RULES library and compute() with step-by-step explanations. |
| `simulators/records-data.js` | 234 | Records scenario data: MR_CLOCK (the collection opens on the current system date, rolled to an open day; the attorney's date 29 business days out; a whole-week shift that moves the case file with it, or 0 under ?anchor=authored), MR_CASE (every clinical date as authored) and MR_D (the shift and the ways the prose says a date) — the brief, intake list, chart and bill prose, bill line dates and planted findings are all built from them; plus the John Doe scenario, MR_TYPES, 14 providers (incl. hidden anes/river, prior whc/mig, decoy derm/pharm) and MR_FINDINGS (6 real problems + 3 decoys). Each bill a provider produces carries its itemized `lines` (date of service, CPT code, description, charge), totalling to the figure the delivery states. |
| `simulators/records-docs.js` | 286 | What a produced records request is, and where it goes: builds the provider's certified records production and its itemized billing statement from the delivery (identifiers, dates of service, chart entries, CPT-coded lines and total, custodian certification), renders it on paper, saves it as a real PDF (jsPDF) named in the CMS's convention `<Case ID>_<Last-First>_<Type>_<YYYY-MM-DD>.pdf`, reads the platform the trainee came from (`?from=`/`?program=`/`?case=`), and files the PDF into that case through the CMS's own `cms-doc-file` protocol. |
| `simulators/drafting-docs.js` | 286 | Filing a drafted letter into the case file, and the grade for it: the Doc Hub tab the firm keeps each drafted letter in (1P/3P LOR and Lien Balance Verification under Others, Medical LOR and HITECH request under Medical Records), the firm's file name `<Case ID>_<Last-First>_<Type>_<YYYY-MM-DD>.pdf` (the same name `records-docs.js` produces, guarded against drift by its test), the letter as paper and as a real PDF (jsPDF) for ⬇ Download PDF, the destination read from `?from=`/`?program=`/`?case=`, the upload itself through the CMS's own `cms-doc-file` protocol — the tab checked here before anything is sent, the name checked by the CMS — and the score for what the filing took to get right, saved through `Sim.saveResult`. The shared drafting tool that will use it is not built yet. |
| `simulators/drafting-docx.js` | 593 | The Drafting tool's .docx layer: `fill` (the sketch's blanks into the highlighted runs), and for the editor `editMap` / `markEditXml` (bookmark markers naming every editable paragraph, text run and check box) and `applyEditsXml` (the trainee's edits written into the same document.xml run by run: untouched runs byte-for-byte, changed ones keep their rPr plus only what changed, in Word's property order; new and deleted paragraphs; section breaks and table cells kept; check boxes; bullets, numbering (each list from 1), indents and spacing), `pack` adding the editor's list definitions to numbering.xml only when used, `auditXml`, `pack`. |
| `simulators/drafting-editor.js` | 1108 | Draws the Drafting tool's documents: the original read-only (`open({ readOnly: true })`) and, for **✎ Edit here**, the Word-style editor in the document pane (drafting.js `openEditor`): the firm's .docx drawn by docx-preview with the whole letter editable, Word's ribbon (File · Home · Insert · Review · View: Paste with Word's Paste Options (Keep Source / Merge / Text Only, lists come in as lists), bullets, numbering, indents, line and paragraph spacing (written to the paragraph's pPr and drawn again from it), font, size, B/I/U/S, font colour, highlighter with No Color, alignment, Clear Formatting, Find & Replace, Symbol, Date, ¶ Show/Hide, zoom), Word's keys, its own undo (node copies, across redraws), Word's pages (the sheet cut at the bottom margin with the letterhead and footer on every page, lines carried over with widow/orphan control, Word's line heights), legacy check boxes, and `xml()`: the screen read back (text, formatting as displayed, alignment, paragraphs added or deleted) into an edit for `applyEditsXml`. |
| `simulators/demand-packet.html` | 34 | Shell page for 📚 Demand Packets & Binders: sim shell, jszip + pdf-lib (cdnjs), drafting-docs.js (the firm's file name and the destination), demand-packet.css and demand-packet.js. |
| `simulators/drive.html` | 32 | 📂 Backup Drive page shell (hero, sim chrome, sim.js, drive.js). |
| `simulators/drive.js` | 348 | 📂 Backup Drive page (the CM course's js/cm-drive.js): Google popup sign-in, the folder tree the trainee types, the graded setup, check/rebuild/disconnect, PortalDrive.saveFiled; for admins, every trainee's drive and score with ↻ Check now. |
| `simulators/demand-packet.css` | 85 | Styles for the packet builder: section cards with their document rows and drop zones, the PIP log table, the side panel (layout, build, options, checks), phone-width rules. |
| `simulators/demand-packet.js` | 1069 | 📚 Demand Packets & Binders: a Demand Packet, Mediation Binder or Arbitration Binder in editable sections, each taking many PDFs (JPG/PNG as a page each); the cover letter and PIP log made here or uploaded, the index always made here; builds one PDF with pdf-lib (page and Bates numbers that follow a page's /Rotate, tab sheets, an outline of every section and document, the index's real page and Bates ranges), a per-section .zip and a .csv index; Check my packet and Sim.saveResult as `Drafting — Demand Packet`; 📤 files the packet into the case open in the CMS (the course's `cms-doc-file` relay; the tab checked here, the name by the CMS, scored as `Document Filing`), the file name and destination from drafting-docs.js; typed state in localStorage (TVC_PACKET_V1), the PDFs in IndexedDB (TVC_PACKET_FILES). |
| `simulators/records.html` | 37 | Shell page for the Medical Records Requests simulator; loads sim shell + jsPDF + legal-rules.js + records-data.js + records-docs.js + records.js. |
| `simulators/records.js` | 487 | Medical Records Requests simulator: a clock that tracks the system date (catching up when a collection is reopened later) and same-day receipt on by default (everything the provider's side and the client send arrives the same day, by the same rules; the firm's own deadlines stay real business days and scoring reads the order of the authorization rather than its date); HIPAA authorization review/e-signature, provider request engine with a business-day clock (LR.add/closed), acknowledgments/rejections/invoices vs the state fee cap, follow-ups, delivered records to review/flag/log, 100-point scoring; state in localStorage (TVC_RECORDS_V1). Each delivery is a real document (records-docs.js): open it on paper, download the PDF, or file it into the case file on the platform the trainee came from; the Case File tab names that destination, takes the Case ID and lists every document produced. |
| `simulators/reply-packs/emails.json` | 247 | Email Replies scenarios: 10 emails (8 CM on the John Doe file + 2 all-program, incl. a wire-instructions phish), each with role, facts, grading goals and optional caseFile flag. |

## Client management simulators

One system per niche on one engine; see SIMULATORS.md.

| File | Lines | What it is |
|---|---|---|
| `simulators/cms/cms-core.js` | 138 | The client management simulators' core: dates, a workspace (Store), merging, grading. Node-loadable. |
| `simulators/cms/cms-ui.js` | 270 | Their screens: start page, dashboard, lists, boards, calendar, records, forms, the task panel. |
| `simulators/cms/cms.css` | 78 | Their styles (cc-). |
| `simulators/cms/petition.js` | 247 | Petition Circle (immigration): objects, sample clients, 8 tasks. |
| `simulators/cms/lead.js` | 178 | Lead Circle (intake): the same, and the conflict check. |
| `simulators/cms/matter.js` | 204 | Matter Circle (practice management): the same, with bills and trust money. |
| `simulators/cms/lien.js` | 164 | Lien Circle (liens and records): the same, with the settlement breakdown. |
| `simulators/cms/client.js` | 152 | Client Circle (EA / PA): the same, with deals and tickets. |
| `simulators/cms/campaign.js` | 147 | Campaign Circle (Social Media Management): the same, with posts and an inbox. |
| `simulators/campaign-circle.html` | 31 | Shell page for that system. |
| `simulators/cms/ledger.js` | 141 | Ledger Circle (Bookkeeping): the same, with payments and a bank register. |
| `simulators/ledger-circle.html` | 31 | Shell page for that system. |
| `simulators/cms/realty.js` | 130 | Realty Circle (Real Estate): the same, with listings and deals. |
| `simulators/realty-circle.html` | 31 | Shell page for that system. |
| `simulators/cms/order.js` | 132 | Order Circle (E-commerce): the same, with fulfillment and refunds. |
| `simulators/order-circle.html` | 31 | Shell page for that system. |
| `simulators/cms/support.js` | 126 | Support Circle (Customer Support): the same, with a help center. |
| `simulators/support-circle.html` | 31 | Shell page for that system. |
| `simulators/cms/care.js` | 124 | Care Circle (Medical VA): the same, with paperwork, claims and invoices. |
| `simulators/care-circle.html` | 31 | Shell page for that system. |
| `simulators/cms/talent.js` | 182 | Talent Circle (Recruitment & HR): the same, with openings, references, offers, employees and their requests. |
| `simulators/talent-circle.html` | 31 | Shell page for that system. |
| `simulators/cms/claimant.js` | 125 | Claimant Circle (Mass Tort): the same, with campaigns and records. |
| `simulators/claimant-circle.html` | 31 | Shell page for that system. |
| `simulators/cms/estate.js` | 130 | Estate Circle (Estate Planning): the same, with roles and property. |
| `simulators/estate-circle.html` | 31 | Shell page for that system. |
| `simulators/cms/decree.js` | 126 | Decree Circle (Family Law): the same, with shared expenses. |
| `simulators/decree-circle.html` | 31 | Shell page for that system. |
| `simulators/cms/mark.js` | 119 | Mark Circle (Intellectual Property): the same, with a deadline docket. |
| `simulators/mark-circle.html` | 31 | Shell page for that system. |
| `simulators/cms/closing.js` | 122 | Closing Circle (Real Estate Law): the same, with title items and settlement lines. |
| `simulators/cms/lemon.js` | 168 | Lemon Circle (Lemon Law): the same, with repair orders (one line per problem), papers and buyback offers. |
| `simulators/closing-circle.html` | 31 | Shell page for that system. |
| `simulators/cms/site.js` | 119 | Site Circle (Website Management): the same, with plugins and a page check. |
| `simulators/site-circle.html` | 31 | Shell page for that system. |
| `simulators/petition-circle.html` | 31 | Shell page for that system. |
| `simulators/lead-circle.html` | 31 | Shell page for that system. |
| `simulators/matter-circle.html` | 31 | Shell page for that system. |
| `simulators/lien-circle.html` | 31 | Shell page for that system. |
| `simulators/client-circle.html` | 31 | Shell page for that system. |

## API: sessions, users and site state

Login/session plumbing, user management, site lock/pause/alert, logs and monitoring.

| File | Lines | What it is |
|---|---|---|
| `functions/_middleware.js` | 91 | Pages middleware: front-door redirect for signed-in people, server-side gating of admin pages and /simulators/*, call-sim redirect to CMS launch. |
| `functions/_sim-guard.js` | 56 | Guard for simulator endpoints: requires a Portal session, site-lock check, same-origin check, per-IP rate limit; plus publicIdentity() for self-reported names. |
| `functions/_utils.js` | 510 | Shared helpers: json(), HMAC session tokens/cookies, heartbeat liveness, requireSession, site state, Master Account credentials, password hashing/normalizing, login throttle, internal batch values, tombstones, activity log, Gemini AI review. |
| `functions/access-control.js` | 168 | Server-rendered admin-only Pause/Lock page (HTML inlined in the Function so non-admins never receive the markup). |
| `functions/api/admin-password-check.js` | 87 | Admin-only GET/POST page that tests the typed admin password against every platform's admin sign-in. |
| `functions/api/alert.js` | 73 | GET active alert (public); POST set / DELETE stop an alert (admin), logged to env.DB activity_log. |
| `functions/api/announcement.js` | 60 | GET public announcement ticker text; POST/DELETE set or clear it (admin), stored in TRAINING_DB site_settings. |
| `functions/api/create-user.js` | 112 | POST /api/create-user (admin): a trainer makes an account for someone, with the same checks as registration (no batch asked). The account is live at once, stored as an Approve would leave it (`newAccountState`). |
| `functions/api/heartbeat.js` | 62 | GET who's-online list (admin); POST session heartbeat upsert with lighter-than-requireSession checks. |
| `functions/api/launch.js` | 176 | GET /api/launch: opens a program or tool for the signed-in person with a short-lived signed SSO ticket (trainee/admin/system variants), plus landing/?to= routing, callsQuery and messagesQuery (the CMS's 💬 Client Messaging). |
| `functions/api/live.js` | 22 | GET /api/live: one-request aggregation of site-state, alert and pings for every open page's 20s poll. |
| `functions/api/login.js` | 133 | POST /api/login for Trainee and Admin portals: password verify, legacy-hash upgrade, throttle, master-account path, status checks, session cookie + heartbeat seed. |
| `functions/api/logout.js` | 25 | POST /api/logout: logs the logout, deletes the heartbeat row, clears the cookie; deliberately skips requireSession. |
| `functions/api/me.js` | 19 | GET /api/me: who is signed in on this browser, restarts the heartbeat; special-cases the Master Account. |
| `functions/api/pings.js` | 68 | GET new pings for the signed-in user (poll with ?since); POST send a ping to all or named users (admin). |
| `functions/api/register.js` | 203 | POST /api/register: public self-registration (no batch or start date asked; the sign-up date is stored as training_start_date). Trainee accounts only (any other type is refused). A trainee is let in straight away (status Approved + batch value, `newAccountState`); a held one waits as Pending. Origin, site-lock, trap-field, field-format, one-email, per-connection and per-day checks. |
| `functions/api/revoke-user.js` | 85 | POST /api/revoke-user (admin): permanent revocation — backup, tombstone, delete row, and wipe their records on the Portal and in all six training programs (`_purge.js` findCourseRecords), so they leave every program's records. |
| `functions/_programs.js` | 20 | The one list of training programs in the course KV (topic, id, label, prefix): Revoke and Program Access reach every program on it. A new program: see `COURSE-PROGRAMS.md`. |
| `functions/api/revoked-sweep.js` | 80 | POST /api/revoked-sweep (admin): Users → 🧹 Wipe revoked trainees from every program — the same wipe for accounts revoked before, backup first. |
| `functions/api/server-logs.js` | 45 | GET /api/server-logs (admin): the accounts DB's activity_log newest-first, with per-logout session duration computed from login pairs. |
| `functions/api/set-password.js` | 70 | POST /api/set-password: choosing a password with no admin step, the account staying Approved: `first` (an account made without one, password column holding SET_PASSWORD_MARK, after /api/login answers SET_PASSWORD) or `forgot` (username + registered email); throttled like sign-in, ends open sessions. UI: portal.js showPasswordPanel() on both login pages. |
| `functions/api/site-state.js` | 131 | GET public lock/pause state (+pause message); POST LOCK/UNLOCK/PAUSE/RESUME with master-credential re-verification. |
| `functions/api/sso-check.js` | 52 | Admin-only GET page that signs a test ticket and tries it on every program's /api/auth/portal. |
| `functions/api/ticket-login.js` | 45 | POST /api/ticket-login: signs a trainee in to the Portal from a course's signed ticket, so a simulator a course opens doesn't ask them to log in again — the same step _middleware.js does for a page's own ?ticket=. |
| `functions/api/update-access.js` | 42 | POST /api/update-access (admin): Suspend / Reactivate an approved account. |
| `functions/api/update-status.js` | 51 | POST /api/update-status (admin): Approve / Decline a registration still waiting, by any Admin or the Master Account; Approve stores `approvedAccountState` (the internal batch value for a trainee, none for an Admin). Written only if the account has not changed meanwhile. |
| `functions/api/update-user.js` | 80 | POST /api/update-user (admin): edit batch/name/email/username/password; moves username-keyed data across TRAINING_DB tables and kills open sessions. |
| `functions/api/users.js` | 32 | GET /api/users (admin): all accounts without passwords, with formatted names. |
| `functions/api/verify-ticket.js` | 42 | POST /api/verify-ticket: verifies a Portal SSO ticket for sites that don't hold the shared secret (CMS, RING CIRCLE fallback). |

## API: simulators, progress and AI

Sim results and reviews, program progress, attendance (hidden), the AI gateway and its budgets.

| File | Lines | What it is |
|---|---|---|
| `functions/_control-room.js` | 20 | The page shell (admin bar, hero band, control-room.css) of the admin pages the server draws: /api/ai-usage and /api/admin-password-check. |
| `functions/_ai-gateway.js` | 368 | Shared AI gateway core: Claude first (ANTHROPIC_API_KEY, callClaude), then the Gemini key pool with per-model resting, US relay (first, or the fallback with AI_PREFER=gemini), model fallback, Cloudflare Workers AI as the last free backup (callWorkersAi, the AI binding), live-token minting, and the D1 usage ledger/budget (admit/record/usageSummary/runAi/runLiveToken). |
| `functions/_attendance.js` | 151 | Attendance shared logic: PROGRAMS/lesson lists, batch-key slug rules matching the course Workers, budgeted KV reader (makeKv), check-in reads, field validation and saveRows merge-write. |
| `functions/_drive.js` | 89 | Google Drive service-account client for batch archives: JWT sign-in, folder/upload helpers, batchCsv and saveBatchToDrive. |
| `functions/_email.js` | 73 | Email Replies shared bits: deliveryConfigured(env) and the email_practice D1 table DDL. Also sendMarketingBatch (Postmark batch, up to 500). |
| `functions/api/activities-archive.js` | 15 | Admin-only list of archived activities. |
| `functions/api/activities.js` | 275 | Activities CRUD/lifecycle for admins (create/update/questions/publish/unpublish/close, lazy deadline close) and the trainee view with answer keys stripped; DELETE archives to activities_archive. |
| `functions/api/activity-logs.js` | 33 | Admin-only filtered view of activity_log (4 action kinds, optional LIKE search, latest 100). |
| `functions/api/ai-gateway.js` | 40 | Routed AI gateway for the CMS and course Workers: X-Gateway-Key (constant-time) → runAi/runLiveToken; GET is the admin usage summary. |
| `functions/api/ai-review.js` | 38 | Admin re-run of a submission's AI review via _utils.generateAiReview (same call submissions.js fires on submit). |
| `functions/api/ai-usage.js` | 29 | Admin-only server-rendered HTML page of today's shared AI budget per call flow, from usageSummary. |
| `functions/api/attendance-feed.js` | 86 | Google Sheet sync endpoint (Bearer ATTENDANCE_FEED_KEY, constant-time): GET rows for the last N days incl. untagged check-ins; POST a sheet edit back onto the platform record. |
| `functions/api/attendance.js` | 89 | Admin attendance page API: per-program day view (batches, check-ins, default training), batch history, and merge-writes via _attendance.saveRows; preview deployments can't write. |
| `functions/api/call-results.js` | 113 | Server-to-server intake of graded Call Sim calls from RING CIRCLE (via=ringchannel) and the CMS's older panel, and graded Client Messaging conversations from the CMS (kind=message; MD conversations only) (X-Gateway-Key): writes simulator_results and the course's KV callsim record (courseTraineeId/addCall/courseSlot); admin GET lists the calls. |
| `functions/api/calsim.js` | 128 | Calendaring Sims record store (D1 calsim_records): trainee saves, admin reviews, per-track exclusions (a scorecard POST answers 410: trainer scorecards were removed); trainer-owned fields, old scorecards included, survive trainee saves. |
| `functions/api/email-inbound.js` | 36 | Postmark inbound webhook (keyed URL, constant-time compare): stores the first reply onto the matching email_practice row. |
| `functions/api/email-practice.js` | 123 | Email Replies delivery: sends a fixed scenario via Postmark with a tokenized Reply-To, per-address daily cap; GET polls a token's reply status, ?status=1 reports configuration. |
| `functions/api/drive.js` | 460 | 📂 Backup Drive (the CM course's /api/drive): the firm's folder standard, gradeLayout, Google OAuth (drive.file) with tokens sealed under SESSION_SECRET in D1 `drive_backups`, build/verify/rebuild/put in the trainee's Drive, the automated score as a `Backup Drive Setup` simulator result, and the trainers' read-only reports. |
| `functions/api/drafting-drafts.js` | 140 | Drafting letters saved to the trainee's account (D1 `drafting_drafts`): GET mine / one letter (admins: a trainee's), POST a draft with `base` (409 DRAFT_NEWER: an older copy never replaces a newer one) or delete (Start over). |
| `functions/api/gcal-reviews.js` | 314 | Google Calendar Sim submissions and drafts: submit → background AI review (waitUntil, retries, stale-run detection), trainer feedback, finalize/reopen/retry, per-track AI rules, 409-guarded draft saves. |
| `functions/api/gcal-schedule.js` | 158 | The attorney's editable weekly schedule per track (gcal_schedule / gcal_schedule_tracks) plus the trainers' color coding (gcal_schedule_colors); GET signed-in, PUT/DELETE admin-only. |
| `functions/api/leaderboard.js` | 66 | Ranks approved trainees by average graded score, ties broken by completed count. Only trainees who have handed something in are listed. |
| `functions/api/lectures.js` | 60 | Lectures CRUD: GET for any session, POST/DELETE admin-only. |
| `functions/api/program-progress.js` | 401 | Admin cross-program progress: reads course KV trainee/feedback/tfeedback under a 950-op budget, merges D1 simulator/calsim/gcal-review/submission summaries; restore/Save-to-Drive of groups archived before, with D1 snapshots. |
| `functions/api/progress.js` | 112 | Portal activity progress: per-trainee completion %, pending checks and average score; admin gets everyone sorted by name, a trainee gets self + an average. |
| `functions/api/referrals.js` | 197 | Public referral intake (honeypot, origin check, hourly per-IP limit, magic-byte CV validation, 1 MB D1 parts) plus admin list/download/status/delete. |
| `functions/_outreach.js` | 235 | Law firm outreach: the list, the two emails, the rules and the run (Growth job `outreach`). |
| `functions/api/outreach.js` | 40 | Its settings, list, test email (Master Account). |
| `outreach-admin.js` | 55 | Growth > Law firms. |
| `google/outreach-mail.gs` | 125 | The outreach Gmail's script: sends, and says which firms replied or bounced. |
| `functions/_niche.js` | 65 | The work a trainee chose: which Suites can be chosen, the one free first lesson, the practice task that goes with it. |
| `functions/api/niche.js` | 25 | Saves that choice (trainees only). |
| `niche.js` | 100 | The choices, the path on the Training Hub, and the offer after a pass (lesson and simulator). |
| `front-desk.js` | 150 | The Front Desk: the welcome video (`videos/welcome.mp4`), then what work do you want, then lesson 1. |
| `functions/api/room.js` | 45 | The community chat: read, send, nickname, report, delete; admins allow, pin and mute. Rules in functions/_room.js. |
| `functions/api/facilitated.js` | 125 | Facilitated sessions: request, cancel, accept, decline, link. Rules in functions/_facilitated.js; the fee is paid through payments.js (item session:<id>). |
| `functions/_community.js` | 148 | The Circle's store: community_members / _briefs / _jobs / _reports (TRAINING_DB, made on first use), the $5 floor, Founding 50 and Circle Insider rules, input cleaning, what a public job / alert may show. Also community_sends, the emails_off / welcome_sent_at columns (added to an older table), COMMUNITY_URL. |
| `functions/_community-mail.js` | 305 | The Circle's emails: the confirmation (a signed link to the join page, where a button confirms; nothing else is sent to an address until then), the welcome (once per member), the Job Drop and Radar email (items since the last send, 500 a request, resumable, locked), signed member unsubscribe links, the desk's mail state. |
| `functions/api/community.js` | 356 | The Circle's API: public stats / jobs / radar / member lookup and JOIN / BRIEF / REPORT (origin, trap field, body cap, per-address and daily limits, no IP stored); admin list and MEMBER_ / BRIEF_ / JOB_ / REPORT_ actions. JOIN sends the welcome; admin MAIL_TEST / MAIL_SEND. |
| `functions/api/sim-ai.js` | 29 | AI endpoint for the Portal's own simulators: session (or guardPublicSim) then runAi with the shared budget. A trainee with no Suite yet has a daily allowance of their own (AI_FREE_ACCOUNT_DAILY). |
| `functions/api/sim-results.js` | 86 | Sim results store (D1 simulator_results): POST saves a run, GET returns admin's latest 200 or the user's own 50. |
| `functions/api/submissions.js` | 196 | Activity submissions: trainee SUBMIT with server-side objective grading (auto-finalize unless essay), waitUntil AI review, admin GRADE. |
| `functions/api/topics.js` | 134 | Topic/program access control: public topic list when signed out (unless locked), trainee REQUEST_ACCESS, admin GRANT/APPROVE/DENY/MARK_PASSED (shown as Mark completed; stored status 'Passed' = Completed) with upserts and logging. |

## CI tests and workflows

The Checks suite (node + Playwright) and the Uptime monitor.

| File | Lines | What it is |
|---|---|---|
| `.github/scripts/admin-approval.mjs` | 85 | functions/api/update-status.js + api/create-user.js: an account a trainer makes is live at once (Admin with no batch value, trainee with one); any trainer or the Master Account approves or declines a registration still waiting; Decline, Suspend and Revoke lock the person out; two decisions at once cannot both win. |
| `.github/scripts/ai-gateway.mjs` | 223 | functions/_ai-gateway.js + api/ai-gateway.js: one shared ledger across flows, minute/daily/per-user/module-share limits, key-pool failover and rest, relay fallback, AI_PREFER=gemini order, live-token cost, abort deadlines, review reserve, endpoint auth. |
| `.github/scripts/batch.mjs` | 42 | Internal batch values: nextBatchId (functions/_utils.js) mints B+MMDDYY; app.js batchLabel/batchCohort read older IDs (no page shows a batch any more). |
| `.github/scripts/blueprint.cjs` | 143 | Orientation decks and PDFs: trainee vs admin tracks, PDF page-per-slide with deploy stamp, consistent numbering across page counter, PDF footers/headers and the engine's own deck. |
| `.github/scripts/call-results.mjs` | 92 | functions/api/call-results.js: the gateway secret, RING CIRCLE's and the CMS's graded calls land in simulator_results and each course's KV store by lesson/line, EA/PA alias, admin listing; Client Messaging conversations on their own line, MD's under md:. |
| `.github/scripts/calls-route.mjs` | 66 | /simulators/call.html routes through /api/launch?tool=ringchannel&to=calls to RING CIRCLE's practice phone, with the link's line/program/graded call sanitized (callsQuery); signed-out and admin paths.; to=messages opens RING CIRCLE's Client Messaging with only its program, conversation and graded (messagesQuery). |
| `.github/scripts/calsim.mjs` | 51 | functions/api/calsim.js: trainee save/read, admin-only reviews/exclusions kept through trainee saves, a scorecard POST answers 410 and old scorecards are kept as stored. |
| `.github/scripts/calsim-activity.mjs` | 59 | functions/api/calsim-scorecard.js: the Foundational Training's ?activity=1 read (automated check, finalized trainer score) behind the gateway secret; scorecard reads/saves answer 410. |
| `.github/scripts/check-site.mjs` | 86 | Static checks: syntax of every JS file and inline <script>, local file references in HTML exist, JSON parses. |
| `.github/scripts/front-door.mjs` | 126 | functions/_middleware.js + /api/me on node:sqlite: signed-in users redirected to /programs.html, signed-out/revoked/tampered/locked cases, heartbeat restart. |
| `.github/scripts/gcal-review-page.cjs` | 381 | Trainer's Trainee Evaluations page resilience: new-tab restore via /api/me, failed/lagging/expired API never wipes open feedback, 401/403/423/offline messaging, rules per track, retry stuck AI, hostile calendar shapes, phone width. |
| `.github/scripts/gcal-review.cjs` | 184 | Submit-to-trainer flow in the calendar look + calsim.html lists; trainer View with the automated check, exclusions, trainee sees the released feedback (no scorecard). |
| `.github/scripts/drive-backup.mjs` | 125 | functions/api/drive.js on SQLite with Google stood in for: the CM structure and its grading, connect (tokens sealed), a wrong layout scored and not built, a right one built, the Backup Drive Setup result, check/rebuild, filed documents, trainers read-only, disconnect keeps the grade. |
| `.github/scripts/drafting-drafts.mjs` | 99 | functions/api/drafting-drafts.js on SQLite: signed out nothing; saved and back; the list; DRAFT_NEWER; only their own (admins can open a trainee's); bad ids and oversized letters refused; Start over. |
| `.github/scripts/gcal-reviews.mjs` | 280 | functions/api/gcal-reviews.js: submit/AI review lifecycle (hangs, retries, zombies, D1 faults, malformed AI JSON), trainer finalize/reopen, drafts with DRAFT_NEWER conflict, hostile-calendar sanitizing, program-progress reads latest evaluation at scale. |
| `.github/scripts/gcal-schedule.mjs` | 68 | functions/api/gcal-schedule.js: per-track weekly schedule (standard vs cm/ea tables), color coding, admin-only, unknown tracks refused before the DB, bound statements only. |
| `.github/scripts/gcal-trainee-side.cjs` | 122 | Trainee side odds and ends: DRAFT_NEWER 409 handling, today follows the clock, trimPayload size cap, track names on evaluations/PDF, PDF accents, calsim cards show evaluation state, trainer new-tab view, single Trainee Evaluations link. |
| `.github/scripts/gcal.cjs` | 483 | Google Calendar Sim end-to-end: the attorney's week, solvable requests, the grading rules (incl. the length-color rule), full page UI (create/edit/Meet/drag/undo/views/search), scores card placement, admin weekly-schedule and color edits, the cm/ea clones. |
| `.github/scripts/master-control.mjs` | 71 | One sign-in for admins: a trainer's own approved admin account opens Master Control's APIs and a trainee cannot; only the master account may LOCK, and UNLOCK takes the master password (and says so when the secret is missing). |
| `.github/scripts/my-evaluations.cjs` | 66 | Trainee's My Evaluations page: drafts with a way back in, submitted statuses, final report + PDF button, New flag clears, trainer and signed-out views, phone width. |
| `.github/scripts/requests.cjs` | 88 | Request budget from an open page: one /api/live per 20 s (none in a background tab), heartbeat per 30 s, lock/alert/ping from /api/live shown, since= cursor, signed-out asks no pings. |
| `.github/scripts/pending-note.cjs` | 129 | In a browser: an admin page with registrations still waiting shows no pop-up, only a small note with the count that can be put away; a trainee never sees it; the registration page says the account is ready (or that an administrator checks an Admin account first) and sends the trap field empty. |
| `.github/scripts/registration.mjs` | 77 | Registering on the Portal: any password of 8+ characters; a trainee is let in at once in the same state an Approve gives and signs in with no admin step; an Admin sign-up is refused; the anti-abuse checks; older Pending rows still cannot sign in; and the claim-account feature stays gone. |
| `.github/scripts/set-password.mjs` | 80 | A new trainer chooses a first password at sign-in; Forgot password resets with username + registered email; the account stays Approved; the no-password marker never signs in; the old unclaimed accounts aren't offered it. |
| `.github/scripts/trainer-names.mjs` | 50 | A trainee never sees a trainer's username: pings show the sender's name ("Trainer" if none), lectures/activities leave out created_by for trainees; admins still see usernames. |
| `.github/scripts/ringchannel.mjs` | 92 | /api/launch?tool=ringchannel: trainee and admin tickets verified by verify-ticket, admins get tickets nowhere else, ?to=aicall/calls/console, portal pages link to it. |
| `.github/scripts/records-chain.cjs` | 197 | Manual (needs the CMS and CM course checked out; CMS_REPO / COURSE_REPO): filing a produced record end to end through the real files of all three repos — simulator -> the course's relay -> the CMS's bridge and its own caseFileName — asserting on the CMS's upload call and its answer rather than the Doc Hub rows. |
| `.github/scripts/records-clock.cjs` | 329 | The collection's clock and same-day receipt: every date tracks the system date, a reopened collection catches up without punishing the days away, a full collection is worked through in one sitting for 100%, and the rejections, fee cap, partial ledger, hidden providers, chase and scoring are all unchanged; with it off the business-day clock is back. |
| `.github/scripts/drafting-docs.cjs` | 188 | Drafting Activities filing (`simulators/drafting-docs.js`, on a fixture page, since the drafting tool itself is not built yet): destination and Case ID from the link, each letter's Doc Hub tab, the firm's file name and that it matches `records-docs.js` for the same inputs, a missing or wrong tab refused with the tab the firm uses and nothing sent, a wrong name refused by the CMS, the right tab and name filing the drafted letter's own PDF through `cms-doc-file`, the score by attempts, and no platform listening left ungraded. |
| `.github/scripts/drafting-tool.cjs` | 287 | The Drafting tool as a trainee uses it: the letters, steps and case notes on the left and the document on the right, wider; the original read-only; no "Edit it on your computer" card, no Edit in Word / Edit in PDF, no Save as PDF; ⬆ Upload over the document taking the PDF (or the Word file); ⬇ Download as Word handing over the firm's file named the trainers' way; an uploaded Word file checked (a highlight found, Word's or saved as shading by LibreOffice/Google Docs; Converted to PDF failing), kept on the account and scored; an uploaded PDF read back (yellow found, a clean one passing, Converted to PDF passing), kept and scored; a wrong file refused unscored; uploads listed after a reload; the MedLOR's signed HIPAA drawn under it with its blanks, and no way to combine files into a PDF; all 66 letters open; phone width; the cases listed by the client's name and date of loss (an assigned case too); ✎ Edit here (the editor in the document's place, the trainee's own file name, ⬇ Download as Word with the edits, ✔ Check my letter scored, the draft kept and reopened, ↺ the trainers' name back, an uploaded Word file opening as the draft); no page errors. |
| `.github/scripts/demand-packet.cjs` | 287 | Demand Packets & Binders as a trainee: many PDFs into a section at once, a photo as a page, a Word file refused, a protected PDF flagged and blocking the build; the PIP log from the bills; the built PDF's page order, page count, Page i of N and Bates on every page (a turned page too), bookmarks, the index's real ranges and specials total; the .zip and .csv; Check my packet; files kept across a reload; filed from a course frame (a wrong tab refused with nothing sent, a wrong name refused by the CMS, the right one filing the whole packet, graded by attempts); the trainer's result; a binder's tab sheets; phone width. |
| `.github/scripts/records-docs.cjs` | 153 | Medical Records Requests: a produced request is a real records document and itemized bill (identifiers, CPT-coded lines, total), a real PDF named the firm's way, filed into the case on the platform the trainee came from through the CMS's cms-doc-file protocol; with no platform, the download and NO-CASE-ID naming still work. |
| `.github/scripts/sim-identity.cjs` | 172 | Whose score is it: every simulator page records the signed-in trainee's score under their own account, never a name from the link or the browser — including the course-opened tab that holds the signed cookie before /api/me answers. |
| `.github/scripts/sim-results.mjs` | 64 | A simulator's result counts in the trainee's own record and, when a course opened the simulator, in that course's store with the best per simulator; a name typed in the browser never replaces the account's. |
| `.github/scripts/sim-session.cjs` | 187 | simulators/sim.js session keeping: heartbeat cadence, Sim.restore single /api/me, Sim.fetchRetry on SESSION_EXPIRED, second trainee on the same browser starts clean, no cross-trainee draft upload. |
| `.github/scripts/smoke.cjs` | 52 | Opens 24 portal/simulator pages at desktop and phone width; fails on page errors, sideways scroll, missing Back button, portal links opening new tabs. |
| `.github/scripts/trainees-on-evaluations.cjs` | 64 | 'Your trainees' calendars' table on Trainee Evaluations: per-track View & score links, search survives refresh, submission state per row, button opens the review, phone width. |
| `.github/scripts/uptime.mjs` | 45 | Fetches 11 live sites (portal, 4 course Workers, CMS, VAult, RING CIRCLE, 2 JSON APIs, docket page), one 20 s retry each, prints a Markdown table, exit 1 on failure. |
| `.github/workflows/checks.yml` | 116 | CI on every PR/push to main: 10 node API tests + wrangler build in one job, 10 Playwright browser tests in a second job. |
| `.github/workflows/uptime.yml` | 48 | Every 30 min (:07/:37) runs uptime.mjs against the live sites and opens/comments/closes a 'site-down' issue. |

**141 files, ~27,688 lines** (excluding images, node_modules and this map).

## Duplications kept on purpose

- Tiny helpers (`esc`, `$`, `render`, …) are re-declared per page by convention: the pages are standalone scripts with no module system.
- `PROGRAM_ORDER` + the program-label fallback (attendance.html ↔ progress-records.js), `ARCHIVED_TOPICS` (app.js ↔ programs.html) and `SSO_PROGRAMS` (programs.html ↔ functions/api/launch.js) are deliberate browser/server copies, each marked with a `keep in step` comment.
- `nameKey` and `csvq` exist once in the browser and once in Functions — the two runtimes can't share a module.

## Flagged for a decision (not changed by the audit)

- **`functions/_sim-guard.js` is effectively unused**: `sim-results.js` and `sim-ai.js` call `guardPublicSim` only when `requireSession` already failed, and the guard re-runs the same check and rejects — so its origin check and per-IP rate limit never apply to anyone, and the guest-identity branches behind it are unreachable. Either wire the guard in for signed-in non-admin sessions (activating the rate limit) or remove it; both change behavior, so neither was done here.
- **`functions/api/leaderboard.js`** re-implements `progress.js`'s submission aggregation; consolidating risks changing scores, so it stays, noted.
- **`functions/_attendance.js makeKv`** and **`program-progress.js`'s KV reader** are drifted siblings (throw-on-budget vs skip-and-note); merging them changes failure behavior.
- **Program-id → KV-prefix maps** exist in `_attendance.js`, `program-progress.js` and `call-results.js` with different shapes.
- **`functions/_utils.js generateAiReview`** tries Claude first through `_ai-gateway.js callClaude` (loaded with a dynamic import), then keeps its own Gemini key/model fallback outside `_ai-gateway.js`'s budgeted pool.
- **`wrangler.toml name`** is the CM course's project name, not this Pages project's; renaming could detach the deployment, so it is only noted.
- **Test-harness duplication**: the D1-over-`node:sqlite` stub (6 node tests) and the static-server/Chromium boilerplate (10 browser tests) are copy-pasted with drift.
- **Coverage gaps**: no test signs in through `/trainee-login.html`/`/registration.html` end to end, and the Docket/Records/eFiling/Email simulators plus attendance are load-only tested.
