// 📚 Growth: the platform's public facts, in one place (not a routed endpoint: the leading _ keeps Pages from mapping a URL to it).
//
// Everything the public pages say about The Virtual Circle VA Bootcamp comes from here or from the live database: the funnels'
// program showcase, /about (the knowledge page), /llms.txt and /llms-full.txt, the JSON-LD on the home page, and the Auto
// Marketer's posts, emails and blog articles when no AI key is set. Keep it true: these are quoted by search engines and AI
// assistants. The Suites' names and prices come from the topics / prices tables (functions/api/funnel.js offers()); the notes
// below only describe them.
export const SITE_NAME = 'The Virtual Circle VA Bootcamp';
export const TAGLINE = 'The first multi-niche Legal VA Full Suite Bootcamp: self-paced virtual assistant training with practice simulators, instant AI feedback and a certificate for every Suite.';
export const DEFAULT_DESCRIPTION = 'Self-paced virtual assistant (VA) training for law firms and executives: personal injury case management, medical records and demands, liens, immigration, EA / PA, calendaring and more. Practice simulators, instant AI feedback and a certificate for every Suite.';
export const DEFAULT_KEYWORDS = 'virtual assistant training, legal VA bootcamp, virtual assistant course online, legal virtual assistant course, case management VA, medical records VA, executive assistant training, online VA learning platform';

// Quotable, plain facts (the knowledge page and llms.txt list them as they are)
export const KEY_FACTS = [
    'The Virtual Circle VA Bootcamp is an online learning platform (LMS) that trains virtual assistants (VAs) for law firms and busy executives.',
    'It is self-paced: there are no batches or fixed schedules, so a trainee can start any day and learn from home.',
    'Training is organised into Suites, one per niche (for example Case Management, Medsum & Demand, Immigration Law, EA / PA and Bookkeeping). A trainee pays per Suite, or unlocks every Suite at once with the Full Suite.',
    'Every activity gets instant feedback: automated checks plus an AI review that shows what to fix and how.',
    'Trainees practise on realistic simulators: REALeX (email, calendaring, docketing, records requests, e-filing and more), RING CIRCLE (AI mock phone calls) and CASE CIRCLE (a practice case management system with mock case files).',
    'A certificate is issued for every completed Suite, with a public code anyone can check.',
    'Payment is per Suite in pesos by GCash, GoTyme or bank transfer, or by Wise or PayPal where a Suite shows a dollar price.',
    'Everything runs in a web browser and works on a phone; it can also be installed as an app.',
    'Two Suites are free for every registered trainee: the VA Foundational Suite, for beginners, and the Communication Mastery Suite.'
];

// What each Suite is about, by topic key (only the Suites the site actually lists are shown: the names come from the database)
export const SUITE_NOTES = {
    'VA FOUNDATIONS': { about: 'The habits, tools and client manners every VA is hired for: how a remote VA works with a firm, email, calls, tasks and deadlines.',
        learn: ['How a remote VA works with a law firm, day to day', 'Email, calls and the tools firms expect you to know', 'Managing tasks, files and deadlines without reminders'] },
    'AGENTIC AI': { about: 'AI agents for VAs: what they are, how to plan, build and test one for a client, and how to supervise it safely. No coding needed.',
        learn: ['What an AI agent is, and which jobs suit one', 'Writing the brief, setting limits and testing a workflow', 'Daily checks, privacy and offering it as a service'] },
    'STANDARD TRAINING': { about: 'The legal VA foundations: law-firm workflows, client communication, calendaring and documents.',
        learn: ['How a law firm runs its cases', 'Client calls and emails to firm standard', 'Calendaring and document basics'] },
    'CM TRAINING': { about: 'Personal injury case management from intake through treatment, demand and settlement.',
        learn: ['A personal injury case from intake to settlement', 'Client updates, treatment tracking and follow-ups', 'Requesting records and bills the right way'] },
    'MEDSUM AND DEMAND': { about: 'Reading medical records, writing medical summaries and building demand packets.',
        learn: ['Reading medical records like a pro', 'Writing a clean, accurate medical summary', 'Building the demand packet step by step'] },
    'EA  PA TRAINING-OUTSOURCED MANP': { about: 'Executive and personal assistant work for outsourced teams.',
        learn: ['Inbox and calendar management', 'Professional calls and messages', 'Routines that keep an executive moving'] },
    'IMMIGRATION LAW': { about: 'Immigration forms, deadlines and client files.',
        learn: ['The main immigration forms and what they need', 'Building and checking a client file', 'Deadlines, receipts and status follow-ups'] },
    'LITIGATION': { about: 'Litigation support: pleadings, discovery, exhibits and deadlines.',
        learn: ['How a lawsuit moves, from complaint to trial', 'Pleadings, discovery and deadlines', 'Organising exhibits and case files'] },
    'PROPERTY DAMAGE': { about: 'Documenting property damage claims and moving them to resolution with adjusters and repair shops.',
        learn: ['Documenting a property damage claim', 'Working with adjusters and repair shops', 'Follow-ups that get claims paid'] },
    'LIEN NEGOTIATION': { about: 'Negotiating medical liens down before a case closes.', learn: ['How liens work in a settlement', 'Negotiation calls and letters', 'Tracking reductions'] },
    'LIEN VERIFICATION': { about: 'Verifying the liens on a case with every provider and payer.', learn: ['Finding every lien holder', 'Verification requests and follow-ups', 'Keeping the lien log accurate'] },
    'SETTLEMENTS CLOSING': { about: 'Closing a settled case: the statement, disbursements and the final file.', learn: ['Settlement statements', 'Disbursement checklists', 'Closing the file cleanly'] },
    'BUSINESS LAW': { about: 'Supporting a business law practice: entity paperwork, contracts and compliance calendars.', learn: ['Entity and contract files', 'Compliance deadlines', 'Client correspondence'] },
    'ESTATE PLANNING': { about: 'Supporting an estate planning practice: client intake, document preparation and signing logistics.', learn: ['Estate planning intake', 'Document checklists', 'Signing and follow-up logistics'] },
    'FAMILY LAW': { about: 'Supporting a family law practice: sensitive client communication, filings and deadlines.', learn: ['Family law client intake', 'Filings and deadlines', 'Careful, discreet communication'] },
    'INTELLECTUAL PROPERTY LAW': { about: 'Supporting an intellectual property practice: trademark and other IP filings, docketing and renewals.', learn: ['IP filing basics', 'Docketing and renewal deadlines', 'Organising IP files'] },
    'MASS TORT': { about: 'Supporting mass tort cases: large client lists, intake questionnaires, records and status updates.', learn: ['High-volume client intake', 'Records and questionnaires', 'Keeping many clients updated'] },
    'REAL ESTATE LAW': { about: 'Supporting a real estate law practice: transaction files, deadlines and closing documents.', learn: ['Transaction files', 'Contract and closing deadlines', 'Coordinating with the parties'] },
    'CLIENT INTERVIEW PREP': { about: 'Preparing for client interviews and matching: presenting your skills and making a strong first impression.', learn: ['Presenting your VA skills', 'Interview practice', 'A strong first impression'] },
    'SOCIAL MEDIA MANAGEMENT': { about: 'Managing social media for a business: content calendars, posting and community replies.', learn: ['Content calendars', 'Posting and scheduling', 'Community replies'] },
    'BOOKKEEPING': { about: 'Bookkeeping support: recording transactions, reconciling accounts and keeping clean books.', learn: ['Recording transactions', 'Reconciliations', 'Clean, up-to-date books'] },
    'LEAD GENERATION OUTREACH': { about: 'Lead generation and outreach: finding prospects, building lists and writing outreach that gets replies.', learn: ['Prospect research', 'Building clean lead lists', 'Outreach messages and follow-ups'] },
    'AUTOMATION UPSKILL': { about: 'Automation for VAs: spotting repeat work, then building, testing and looking after no-code workflows, with hands-on lessons on Zapier. Independent training, not connected with or endorsed by Zapier.', learn: ['Spotting repeat work and mapping it', 'Building and testing a no-code workflow', 'Zapier: triggers, actions, filters, paths and fixing a Zap that failed'] },
    'WEB TECH TOOLS': { about: 'The technical side of a client\'s online business, in plain words: domains, HTML, WordPress, Cloudflare, GitHub, Java and JavaScript, Python, keys and tokens, servers, APIs, databases, testing, analytics and building small tools with AI.', learn: ['Domains, DNS, WordPress and Cloudflare', 'Reading and safely changing HTML, JavaScript, Python and SQL', 'GitHub, APIs, servers and keeping keys safe', 'Testing, analytics and small tools built with AI'] },
    'REAL ESTATE VA': { about: 'Supporting a real estate agent: listings and leads, showings and offers, then every date and paper from contract to close.', learn: ['Listing sheets, fair wording and quick replies to leads', 'Showings, feedback and a clear offer table', 'Closing trackers, deadlines and file checks', 'What an assistant may and may not say'] },
    'GRAPHIC DESIGN': { about: 'Making designs a client can really use: a brief, a brand kit, layout and color, social posts, flyers and slides, then feedback, print files and a clean handover.', learn: ['Briefs, brand kits, layout and readable colors', 'Social posts, carousels, flyers and slides', 'Feedback rounds, print-ready files and picture rights', 'A handover the client can use without you'] },
    'WORKERS COMPENSATION': { about: 'Work injury cases from the first call: the claim form and its deadlines, checks and treatment, then the rating, the hearing and settlement papers.', learn: ['Intake, claim forms and counting deadlines', 'Benefit checks, medical logs and treatment requests', 'Medical reports, ratings and hearing folders', 'Settlement papers and closing a file'] },
    'INSURANCE VA': { about: 'The everyday desk of an insurance agency: quote requests and policy words, changes, certificates and renewals, then claims and cancellations.', learn: ['Policy words, dec pages and quote requests', 'Changes, certificates, bills and renewals', 'First notices of loss and claim logs', 'What only a licensed person may say'] },
    'CRIMINAL DEFENSE': { about: 'Supporting a defense lawyer: the first call and bail, discovery, motions and the calendar, then pleas, trial preparation and clearing a record.', learn: ['First calls, private talks and bail folders', 'Discovery logs, timelines and motion packets', 'Court dates that never get missed', 'Trial notebooks, sentencing folders and expungement'] },
    'PROPERTY MANAGEMENT': { about: 'Looking after rentals and short stays: tenants and guests, repairs, rent, calendars, cleaners and reviews.', learn: ['Tenant questions, applications and rent records', 'Repairs, from the first call to the last photo', 'Guest messages, calendars, cleaners and reviews', 'Monthly reports for the owner'] },
    'PROJECT MANAGEMENT': { about: 'Keeping a client’s projects moving: a clear plan, a board people really use, meetings that end in actions, and honest reports about time, money and risk.', learn: ['Turning a goal into tasks, owners and dates', 'Boards, meetings and follow-up that work', 'Risks, changes and late work', 'Status reports and a tidy finish'] },
    'VIDEO EDITING': { about: 'Editing short and long videos for a client: planning the cut, clean sound, captions, color and graphics, then the right export, feedback and delivery.', learn: ['Planning a cut and choosing the best parts', 'Clean sound, captions and simple graphics', 'Short clips made from long videos', 'Exports, feedback rounds and delivery'] },
    'PODCAST MANAGEMENT': { about: 'Running a podcast for a busy host: guests, recording days, editing and show notes, publishing, and helping the show grow.', learn: ['Finding, booking and preparing guests', 'Recording days, editing and show notes', 'Publishing on time, every time', 'Clips, numbers and growing the show'] },
    'EMPLOYMENT LAW': { about: 'Helping an employment law firm: intake with care, deadlines, timelines and evidence, wages and hours, then agency charges and settlement.', learn: ['Careful intake and early deadlines', 'Timelines, messages and witness lists', 'Wage and hour sums that hold up', 'Agency charges, position statements and settlement'] },
    'SOCIAL SECURITY DISABILITY': { about: 'Disability claims step by step: intake and applications, medical evidence and appeals, then hearings, decisions and back pay.', learn: ['Intake, work history and applications', 'Medical evidence and appeal deadlines', 'Hearing preparation and case files', 'Decisions, back pay and what comes next'] },
    'BANKRUPTCY': { about: 'Bankruptcy cases from the first worried call: intake and papers, the petition and its schedules, then the meeting of creditors, plan payments and discharge.', learn: ['Kind, careful intake and document lists', 'Income, debts, property and the petition', 'Deadlines, notices and the creditors’ meeting', 'Plan payments, problems and discharge'] },
    'LEAN SIX SIGMA': { about: 'Lean Six Sigma for VAs: finding wasted time, measuring a process, getting to the real cause, testing a fix and keeping it fixed. Practical training at about Yellow Belt level; it is not an accredited belt.', learn: ['Waste, process maps and the DMAIC steps', 'Defects, yield and root causes', 'Small tests, standard work and control charts'] },
    'SYSTEMS INTEGRATION': { about: 'Becoming the person who makes a company\'s tools work together: mapping its systems, choosing where each fact lives, connecting them, moving data safely and handing it over.', learn: ['Mapping systems and the source of truth', 'Connecting tools: fields, IDs, sync and APIs in plain words', 'Moving data, testing, going live and handing over'] },
    'FUNNELS SEO GEO': { about: 'Bringing the right people in and helping them say yes: sales funnels, being found on Google (SEO), and being quoted in AI answers (GEO, generative engine optimization).', learn: ['Funnels: pages, offers, follow-up and where people leave', 'SEO: keywords, pages, and reading Search Console', 'GEO: clear facts that AI answers can find and quote'] },
    'WEBSITE MANAGEMENT': { about: 'Website management: updating pages, keeping content fresh and handling basic site maintenance.', learn: ['Updating site content', 'Basic maintenance', 'Keeping a site tidy'] },
    'LEMON LAW': { about: 'Supporting a lemon law practice: intake calls, reading repair orders, repair timelines and buyback offers. US basics, with California in detail. Not legal advice.', learn: ['Intake and case screening', 'Reading repair orders', 'Repair timelines and days in the shop'] },
    'CUSTOMER SUPPORT': { about: 'Customer support by email and chat: answering tickets, calming upset customers and following refund rules.', learn: ['Sorting and answering tickets', 'Upset customers and refund limits', 'Help articles and weekly numbers'] },
    'ECOMMERCE': { about: 'Running an online store behind the scenes: products, orders, shipping, returns and stock.', learn: ['Listings, orders and shipping', 'Returns, discounts and stock', 'Risky orders and sales reports'] },
    'MEDICAL VA': { about: 'Front-office support for a health practice: intake, medical scheduling, insurance checks, referrals, claims and billing. Not medical advice or clinical training.', learn: ['Intake, scheduling and insurance checks', 'Privacy and urgent messages', 'Claims, billing and the daily huddle', 'Medical scheduling: visit types, templates, referrals, prior authorizations, waitlists and recalls'] },
    'RECRUITMENT AND HR': { about: 'Hiring and HR support for a small company: job ads, fair screening, interviews, references, offers, onboarding, staff records and time off. US basics, with notes on the Philippines. Not legal advice.', learn: ['Job ads and fair screening', 'Interviews, references and offers', 'First days, staff records and time off'] },
    'HEALTH SUBRO': { about: 'Health insurance subrogation claims and recoveries.', learn: ['How subrogation works', 'Claim files and correspondence', 'Following a recovery through'] }
};
export const noteFor = (key, name) => SUITE_NOTES[key] || { about: `${name}: lessons, story videos and practice activities for this niche, with feedback as you go.`, learn: [] };

// Public FAQs (the funnels' FAQ block default, /about and llms.txt). Plain text answers.
export const FAQS = [
    { q: 'What is The Virtual Circle VA Bootcamp?', a: 'An online, self-paced bootcamp that trains virtual assistants for law firms and executives, across many niches: personal injury case management, medical records and demands, liens, immigration, executive / personal assistant work, calendaring and more.' },
    { q: 'Who is it for?', a: 'Anyone who wants to work as a virtual assistant, especially a legal VA: beginners, people from admin, customer service or BPO work, healthcare workers moving into medical records, and law students or legal staff.' },
    { q: 'What is a Suite, and what is the Full Suite?', a: 'Each niche is a Suite: its lessons, story videos and practice activities. You pay per Suite and one payment opens every lesson in it. The Full Suite unlocks every Suite with one payment.' },
    { q: 'How long does training take?', a: 'It is self-paced, so it takes as long as you need. There are no batches or fixed schedules: start any time.' },
    { q: 'How do I pay?', a: 'In pesos by GCash, GoTyme or bank transfer, or by Wise or PayPal where a Suite shows a dollar price. Once the payment is verified, the Suite unlocks.' },
    { q: 'Do I get feedback and a certificate?', a: 'Yes. Every activity gets instant feedback (automated checks plus an AI review), and every completed Suite earns a certificate with a public code anyone can check.' },
    { q: 'Do I need special software?', a: 'No. Everything runs in a web browser, including on a phone. You only need a stable internet connection.' },
    { q: 'Where do I practise?', a: 'On the platform\'s simulators: REALeX for job tools like email, calendaring and e-filing, RING CIRCLE for AI mock calls, and CASE CIRCLE for mock case files.' }
];

// "a" or "an" before a word
export const an = (w) => (/^[aeiou]/i.test(String(w || '').trim()) ? 'an ' : 'a ') + w;
// The Suites the posts and articles feature first (the core legal VA niches), then every other Suite in the site's order
export const FEATURED = ['AGENTIC AI', 'CM TRAINING', 'MEDSUM AND DEMAND', 'VA FOUNDATIONS', 'EA  PA TRAINING-OUTSOURCED MANP', 'IMMIGRATION LAW', 'LITIGATION',
    'PROPERTY DAMAGE', 'STANDARD TRAINING', 'LIEN NEGOTIATION', 'LIEN VERIFICATION', 'SETTLEMENTS CLOSING', 'HEALTH SUBRO', 'MASS TORT', 'FAMILY LAW', 'ESTATE PLANNING'];
export const featuredFirst = (suites) => [...(suites || [])].sort((a, b) => {
    const i = FEATURED.indexOf(a.key), j = FEATURED.indexOf(b.key);
    return (i < 0 ? 99 : i) - (j < 0 ? 99 : j);
});

// Article ideas for the Auto SEO blog's template mode (rotated with the Suites)
export const BLOG_ANGLES = [
    { id: 'role', title: (s) => `What does ${an(s)} virtual assistant do?`, kw: (s) => `${s.toLowerCase()} virtual assistant` },
    { id: 'skills', title: (s) => `Skills you need for ${s} VA work (and how to learn them)`, kw: (s) => `${s.toLowerCase()} VA skills` },
    { id: 'start', title: (s) => `How to start ${an(s)} VA career from home`, kw: (s) => `${s.toLowerCase()} VA career` },
    { id: 'checklist', title: (s) => `A beginner's checklist for ${s} virtual assistants`, kw: (s) => `${s.toLowerCase()} checklist` }
];

// The niche a Suite name speaks to ("Case Management Suite" → "Case Management")
export const nicheOf = (name) => String(name || '').replace(/\s*Suite\b.*$/i, '').replace(/\s*-\s*Outsourced Manpower$/i, '').trim() || String(name || '');
