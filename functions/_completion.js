// 🎓 When a Suite is completed (not a routed endpoint): the trainee has PASSED the Knowledge Check of every lesson in it (kc_attempts,
// graded on the server by api/kc.js, pass mark 80%). Opening the lessons is not enough. Used by api/certificates.js.
import { DECK_TRACKS } from './_deck-tracks.js';
import { KC_BANK } from './_kc-bank.js';

// The Suites' names as the Training Hub shows them (PROGRAM_NAMES in programs.html): the live topics table still has older ones.
export const SUITE_NAMES = {
    'VA FOUNDATIONS': 'VA Foundational Suite', 'FREE UPSKILL PROGRAMS': 'Communication Mastery Suite', 'STANDARD TRAINING': 'Legal VA Foundational Suite',
    'CM TRAINING': 'Case Management Suite', 'EA  PA TRAINING-OUTSOURCED MANP': 'Executive/Personal Assistant Suite', 'PROPERTY DAMAGE': 'Property Damage Claims Suite',
    'MEDSUM AND DEMAND': 'Medsum & Demand Suite', 'LIEN NEGOTIATION': 'Lien Negotiator Suite', 'LIEN VERIFICATION': 'Lien Verification Suite', 'HEALTH SUBRO': 'Health Subro Suite',
    'LITIGATION': 'Litigation Suite', 'MASS TORT': 'Mass Tort Suite', 'BUSINESS LAW': 'Business Law Suite', 'ESTATE PLANNING': 'Estate Planning Suite', 'FAMILY LAW': 'Family Law Suite',
    'IMMIGRATION LAW': 'Immigration Law Suite', 'INTELLECTUAL PROPERTY LAW': 'Intellectual Property Law Suite', 'SETTLEMENTS CLOSING': 'Closing Specialist Suite',
    'AGENTIC AI': 'Agentic AI Suite', 'AUTOMATION UPSKILL': 'Zapier & Automation Suite', 'BOOKKEEPING': 'Bookkeeping Suite', 'CLIENT INTERVIEW PREP': 'Client Matching Essentials Suite', 'LEAD GENERATION OUTREACH': 'Lead Generation & Outreach Suite', 'REAL ESTATE LAW': 'Real Estate Law Suite', 'SOCIAL MEDIA MANAGEMENT': 'Social Media Management Suite', 'WEBSITE MANAGEMENT': 'Website Management Suite',
    'LEMON LAW': 'Lemon Law Suite', 'CUSTOMER SUPPORT': 'Customer Support Suite', 'ECOMMERCE': 'E-commerce Suite', 'MEDICAL VA': 'Medical VA Suite', 'RECRUITMENT AND HR': 'Recruitment & HR Suite', 'WEB TECH TOOLS': 'Web & Tech Tools Suite', 'REAL ESTATE VA': 'Real Estate VA Suite', 'GRAPHIC DESIGN': 'Graphic Design with Canva Suite', 'WORKERS COMPENSATION': 'Workers’ Compensation Suite', 'INSURANCE VA': 'Insurance VA Suite', 'CRIMINAL DEFENSE': 'Criminal Defense Suite', 'PROPERTY MANAGEMENT': 'Property & Airbnb Management Suite', 'PROJECT MANAGEMENT': 'Project Management Suite', 'VIDEO EDITING': 'Video Editing Suite', 'PODCAST MANAGEMENT': 'Podcast Management Suite', 'EMPLOYMENT LAW': 'Employment Law Suite', 'SOCIAL SECURITY DISABILITY': 'Social Security Disability Suite', 'BANKRUPTCY': 'Bankruptcy Law Suite', 'LEAN SIX SIGMA': 'Lean Six Sigma Suite', 'SYSTEMS INTEGRATION': 'Business Systems Integrator Suite', 'FUNNELS SEO GEO': 'Funnels, SEO & GEO Suite'
};

// Suite key → the lessons whose Knowledge Check must be passed
export const SUITE_CHECKS = {};
for (const [slug, track] of Object.entries(DECK_TRACKS)) if (track && KC_BANK[slug]) (SUITE_CHECKS[track] = SUITE_CHECKS[track] || []).push(slug);

// → Map of Suite key → when its last check was first passed
export async function completedSuites(db, username) {
    let rows = [];
    try { rows = ((await db.prepare(`SELECT slug, MIN(created_at) AS at FROM kc_attempts WHERE username = ? AND passed = 1 GROUP BY slug`).bind(username).all()).results) || []; }
    catch (e) { if (!/no such table/i.test(String((e && e.message) || e))) throw e; }
    const at = new Map(rows.map((r) => [r.slug, String(r.at || '')])), done = new Map();
    for (const [track, slugs] of Object.entries(SUITE_CHECKS)) if (slugs.every((s) => at.has(s))) done.set(track, slugs.map((s) => at.get(s)).sort().pop());
    return done;
}
