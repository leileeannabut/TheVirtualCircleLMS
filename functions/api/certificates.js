// 🎓 Certificates: one for every Suite (course) a trainee completes.
//
// It is automatic: a Suite is completed when the trainee has passed the Knowledge Check of every lesson in it
// (functions/_completion.js), and api/kc.js issues the certificate on the last pass. An admin's Mark completed (access 'Passed')
// counts too. Anything missing is issued the next time anyone asks, so Suites finished earlier get theirs. A Suite that is
// revoked or suspended gets no new certificate. The page is signed by Coach Lei A. (img/coach-lei-signature.svg). Each one has a short code (TVC-XXXX-XXXX) that anyone can check at /certificate.html?code=…
//
//   GET  /api/certificates?code=TVC-…        public: { success, certificate: { code, name, suite, issuedAt } } or 404
//   GET  /api/certificates                   signed in: { success, certificates: [...] } (the caller's own; issues missing ones)
//   GET  /api/certificates?username=ann      admin: that trainee's certificates (issues missing ones)
//   POST /api/certificates { action: 'REISSUE', code, name }   Master only: correct the printed name on a certificate
//
// A certificate stays valid if the Suite is later suspended. It is removed with the account (functions/_purge.js).
import { json, requireSession, logActivity, isMaster, buildFullName, MASTER_USERNAME } from '../_utils.js';
import { completedSuites, SUITE_NAMES } from '../_completion.js';

const CODE_RE = /^TVC-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/;
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // no 0/O, 1/I: easy to read off paper

export async function ensureCertificatesTable(db) {
    await db.prepare(`CREATE TABLE IF NOT EXISTS certificates (code TEXT PRIMARY KEY, username TEXT, full_name TEXT,
        topic_key TEXT, suite_name TEXT, issued_at TEXT, UNIQUE (username, topic_key))`).run();
}

export function newCode() {
    const b = crypto.getRandomValues(new Uint8Array(8));
    const s = Array.from(b, x => ALPHABET[x % ALPHABET.length]).join('');
    return `TVC-${s.slice(0, 4)}-${s.slice(4)}`;
}

const pub = (r) => ({ code: r.code, name: r.full_name, suite: SUITE_NAMES[r.topic_key] || r.suite_name, suiteKey: r.topic_key, issuedAt: r.issued_at });

// Issue a certificate for every completed Suite of this trainee that has none yet; return all of theirs.
export async function issueFor(env, username) {
    const db = env.TRAINING_DB;
    await ensureCertificatesTable(db);
    const all = async () => (await db.prepare(`SELECT * FROM certificates WHERE username = ? ORDER BY issued_at, suite_name`).bind(username).all()).results || [];
    // (asked together: one trip's wait, not three)
    const [done, byChecks, kept] = await Promise.all([db.prepare(`SELECT a.topic_key, a.decided_at, t.name FROM trainee_topic_access a
        LEFT JOIN topics t ON t.key = a.topic_key WHERE a.trainee_username = ? AND a.status = 'Passed'`).bind(username).all(), completedSuites(db, username), all()]);
    const passed = done.results || []; let rows = kept;
    for (const p of passed) byChecks.delete(p.topic_key);
    if (byChecks.size) {
        const access = new Map(((await db.prepare(`SELECT topic_key, status FROM trainee_topic_access WHERE trainee_username = ?`).bind(username).all()).results || []).map(r => [r.topic_key, String(r.status)]));
        for (const [key, at] of byChecks) if (!/^(Denied|Suspended)/.test(access.get(key) || '')) passed.push({ topic_key: key, decided_at: at, name: SUITE_NAMES[key] });
    }
    if (passed.length) {
        const have = new Set(kept.map(r => r.topic_key));
        const todo = passed.filter(p => !have.has(p.topic_key));
        if (todo.length) {
            const user = await env.DB.prepare(`SELECT first_name, mi, last_name, suffix FROM users WHERE username = ?`).bind(username).first();
            const name = buildFullName(user) || username;
            for (const p of todo) {
                const issued = p.decided_at || new Date().toISOString().slice(0, 19).replace('T', ' ');
                for (let i = 0; i < 5; i++) {   // a code collision is astronomically rare; try again if it happens
                    try {
                        await db.prepare(`INSERT INTO certificates (code, username, full_name, topic_key, suite_name, issued_at) VALUES (?, ?, ?, ?, ?, ?)`)
                            .bind(newCode(), username, name, p.topic_key, SUITE_NAMES[p.topic_key] || p.name || p.topic_key, issued).run();
                        break;
                    } catch (e) { if (!/UNIQUE|constraint/i.test(String(e && e.message))) throw e; if (/username/i.test(String(e.message))) break; }
                }
            }
            rows = await all();
        }
    }
    return rows.map(pub);
}

export async function onRequestGet({ request, env }) {
    const url = new URL(request.url);
    const code = String(url.searchParams.get('code') || '').trim().toUpperCase();
    if (code) {
        // Public check: no sign-in needed, so an employer can verify a certificate.
        if (!CODE_RE.test(code)) return json({ success: false, error: 'That is not a certificate code.' }, 400);
        await ensureCertificatesTable(env.TRAINING_DB);
        const row = await env.TRAINING_DB.prepare(`SELECT * FROM certificates WHERE code = ?`).bind(code).first();
        if (!row) return json({ success: false, error: 'No certificate has that code.' }, 404);
        return json({ success: true, certificate: pub(row) });
    }
    const auth = await requireSession(request, env);
    if (!auth.ok) return auth.response;
    const me = auth.session;
    const who = String(url.searchParams.get('username') || '').trim();
    if (who && who !== me.username) {
        if (me.userType !== 'Admin') return json({ success: false, error: 'Only admins can see another trainee\'s certificates.' }, 403);
        return json({ success: true, certificates: await issueFor(env, who) });
    }
    if (me.username === MASTER_USERNAME) return json({ success: true, certificates: [] });
    return json({ success: true, certificates: await issueFor(env, me.username) });
}

export async function onRequestPost({ request, env }) {
    const auth = await requireSession(request, env);
    if (!auth.ok) return auth.response;
    if (!isMaster(auth.session)) return json({ success: false, error: 'Only the Master Account can change a certificate.' }, 403);
    let body; try { body = await request.json(); } catch (e) { return json({ success: false, error: 'Bad request.' }, 400); }
    if (body.action !== 'REISSUE') return json({ success: false, error: 'Unknown action.' }, 400);
    const code = String(body.code || '').trim().toUpperCase(), name = String(body.name || '').trim().replace(/\s+/g, ' ').slice(0, 120);
    if (!CODE_RE.test(code) || !name) return json({ success: false, error: 'A certificate code and a name are required.' }, 400);
    await ensureCertificatesTable(env.TRAINING_DB);
    const r = await env.TRAINING_DB.prepare(`UPDATE certificates SET full_name = ? WHERE code = ?`).bind(name, code).run();
    if (!r.meta || !r.meta.changes) return json({ success: false, error: 'No certificate has that code.' }, 404);
    await logActivity(env.TRAINING_DB, auth.session.username, auth.session.batchId, 'CERTIFICATE_NAME_CHANGED', { code, name });
    return json({ success: true });
}
