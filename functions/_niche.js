// 🎯 The work a trainee wants to do (not a routed endpoint; api/niche.js saves it, api/my-path.js builds their path from it).
// Choosing a Suite opens its first lesson free: a real taste before paying. One Suite a person: the choice can be changed until
// that lesson, its practice pack or its Knowledge Check is opened. The free lesson is an ordinary single-lesson grant (trainee_lesson_access, decided_by SAMPLE_BY), so the
// paywall, the Hub and the admin's Program Access page treat it like any preview an admin gives.
// Table (TRAINING_DB): trainee_niche (username PK, track ('' = not sure yet), slug, chosen_at)
import { DECK_TRACKS, DECK_ORDER } from './_deck-tracks.js';
import { FREE_TRACKS, ensurePaywallTables } from './_paywall.js';
import { ensureLessonOpens } from './_lesson-opens.js';

export const SAMPLE_BY = 'free-sample';
export const NICHE_SQL = `CREATE TABLE IF NOT EXISTS trainee_niche (username TEXT PRIMARY KEY, track TEXT NOT NULL DEFAULT '', slug TEXT NOT NULL DEFAULT '', chosen_at TEXT NOT NULL)`;
let made = false;
export async function ensureNiche(db) { if (!made) { await db.prepare(NICHE_SQL).run(); made = true; } }

// The practice system of a Suite and the task to try first (the one its first lesson points to, where it names one): page, the
// simulator's name as its scores are saved, the task's number and title. Some Suites have no matching system.
const T = (page, sim, id, title) => ({ page, sim, id, title });
export const TASKS = {
    'STANDARD TRAINING': T('lead-circle', 'Lead Circle', 1, 'Log a new phone lead'), 'CM TRAINING': T('lien-circle', 'Lien Circle', 1, 'Request records and bills'),
    'MEDSUM AND DEMAND': T('lien-circle', 'Lien Circle', 1, 'Request records and bills'), 'LIEN VERIFICATION': T('lien-circle', 'Lien Circle', 3, 'Log liens from the mail'),
    'LIEN NEGOTIATION': T('lien-circle', 'Lien Circle', 5, 'Record a negotiation'), 'HEALTH SUBRO': T('lien-circle', 'Lien Circle', 3, 'Log liens from the mail'),
    'IMMIGRATION LAW': T('petition-circle', 'Petition Circle', 1, 'Open a new naturalization file'), 'LITIGATION': T('matter-circle', 'Matter Circle', 1, 'Open a matter for a company'),
    'FAMILY LAW': T('decree-circle', 'Decree Circle', 1, 'Open a new case'), 'ESTATE PLANNING': T('estate-circle', 'Estate Circle', 1, 'Open a client file'),
    'LEMON LAW': T('lemon-circle', 'Lemon Circle', 1, 'Take in a new client'), 'REAL ESTATE LAW': T('closing-circle', 'Closing Circle', 1, 'Open a closing file'), 'MASS TORT': T('claimant-circle', 'Claimant Circle', 1, 'Take in a new claimant'),
    'INTELLECTUAL PROPERTY LAW': T('mark-circle', 'Mark Circle', 1, 'Docket a new filing'), 'EA  PA TRAINING-OUTSOURCED MANP': T('client-circle', 'Client Circle', 1, 'Add someone from a business card'),
    'BOOKKEEPING': T('ledger-circle', 'Ledger Circle', 2, 'Categorize the bank feed'), 'SOCIAL MEDIA MANAGEMENT': T('campaign-circle', 'Campaign Circle', 2, 'Schedule the approved posts'),
    'LEAD GENERATION OUTREACH': T('campaign-circle', 'Campaign Circle', 1, 'Add a lead from a Facebook ad'), 'WEBSITE MANAGEMENT': T('site-circle', 'Site Circle', 2, 'Proofread and send for approval'),
    'CUSTOMER SUPPORT': T('support-circle', 'Support Circle', 1, 'Turn a voicemail into a ticket'), 'ECOMMERCE': T('order-circle', 'Order Circle', 1, 'Add a new product'),
    'MEDICAL VA': T('care-circle', 'Care Circle', 1, 'Add a new client'), 'RECRUITMENT AND HR': T('talent-circle', 'Talent Circle', 1, 'Turn rough notes into a job ad')
};
export const lessonsOf = (track) => DECK_ORDER.filter((s) => DECK_TRACKS[s] === track);
// the Suites that can be chosen: paid, and with more than one lesson (a one-lesson Suite's sample would be the whole Suite)
export const CHOICES = [...new Set(DECK_ORDER.map((s) => DECK_TRACKS[s]))].filter((t) => t && !FREE_TRACKS.includes(t) && lessonsOf(t).length > 1);
export const sampleOf = (track) => (CHOICES.includes(track) ? lessonsOf(track)[0] : '');

export async function nicheOf(db, username) {
    await ensureNiche(db);
    const r = await db.prepare(`SELECT track, slug FROM trainee_niche WHERE username = ?`).bind(username).first();
    return r ? { track: r.track, slug: r.slug } : null;
}
// → { ok, track, slug } | { ok: false, status, error }
export async function chooseNiche(db, username, track) {
    if (track && !CHOICES.includes(track)) return { ok: false, status: 400, error: 'Choose one of the listed Suites.' };
    await ensurePaywallTables(db); await ensureLessonOpens(db);
    const was = await nicheOf(db, username), slug = sampleOf(track);
    if (was && was.track === track) return { ok: true, track, slug };
    if (was && was.slug && await db.prepare(`SELECT 1 AS x FROM lesson_opens WHERE username = ? AND slug = ?`).bind(username, was.slug).first())
        return { ok: false, status: 409, error: 'You have already started your free lesson, so it stays in that Suite.' };
    const now = new Date().toISOString();
    await db.prepare(`INSERT INTO trainee_niche (username, track, slug, chosen_at) VALUES (?, ?, ?, ?) ON CONFLICT(username) DO UPDATE SET track = excluded.track, slug = excluded.slug, chosen_at = excluded.chosen_at`)
        .bind(username, track, slug, now).run();
    if (slug) await db.prepare(`INSERT OR IGNORE INTO trainee_lesson_access (trainee_username, lesson_slug, status, requested_at, decided_at, decided_by) VALUES (?, ?, 'Approved', datetime('now'), datetime('now'), ?)`)
        .bind(username, slug, SAMPLE_BY).run();
    // one free lesson a person, whatever was chosen before
    await db.prepare(`DELETE FROM trainee_lesson_access WHERE trainee_username = ? AND decided_by = ? AND lesson_slug <> ?`).bind(username, SAMPLE_BY, slug).run();
    return { ok: true, track, slug };
}
