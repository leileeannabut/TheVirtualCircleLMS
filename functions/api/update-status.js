import { json, approvedAccountState, logActivity, requireSession } from '../_utils.js';
// Approve or Decline, by hand, for a registration that is waiting ('Pending').
//
// A trainee who signs up is now let in straight away (register.js), so nothing normally waits here. What still
// does: registrations made before that change, an older Admin / Trainer sign-up (the public form no longer takes those), and a sign-up
// that register.js held back (a flood of sign-ups, or an email an administrator already turned away).
// Approve stores exactly what a sign-up that is let in at once gets: approvedAccountState (_utils.js) is the one
// piece of code both use, so the two can never differ.
//
// Declining ('Rejected') also works on an account that is already in: it locks the person out (requireSession
// and login.js want 'Approved') and keeps the username taken. Suspend / Restore (update-access.js) and Revoke
// (revoke-user.js, permanent, with its own rules on who may revoke whom) are the usual tools for that.
export async function onRequestPost({ request, env }) {
    const auth = await requireSession(request, env, { adminOnly: true });
    if (!auth.ok) return auth.response;
    const { session } = auth;
    const db = env.DB;
    let body;
    try { body = await request.json(); } catch (e) { return json({ success: false, error: 'Invalid request body.' }, 400); }
    const { userId, newStatus } = body;
    if (!userId || !['Approved', 'Rejected'].includes(newStatus)) {
        return json({ success: false, error: 'Invalid status update request.' }, 400);
    }
    const user = await db.prepare(`SELECT * FROM users WHERE id = ?`).bind(userId).first();
    if (!user) return json({ success: false, error: 'User not found.' }, 404);
    // Any trainer (adminOnly above) or the Master Account may approve or decline any waiting registration,
    // a trainee's or another Admin / Trainer's.
    // Approve is for a registration that is waiting, or one that was declined by mistake. A suspended account is
    // brought back with Restore (update-access.js), which has its own rules: it is not approved back in from here.
    if (newStatus === 'Approved' && !['Pending', 'Rejected', 'Approved'].includes(user.status)) {
        return json({ success: false, error: 'This account is not waiting for approval. Use Restore in Users to bring a suspended account back.' }, 409);
    }
    // The course is self-paced and no page shows a batch any more, but the batch_id value stays: the sibling
    // programs' SSO ticket (b) and older records still key on it. approvedAccountState fills it, never typed:
    // B + MMDDYY of the trainee's start of training (their sign-up date), or today when none is stored. A trainer
    // gets none: approving an Admin / Trainer leaves it empty. Declining leaves the batch value as it was.
    let batchId = user.batch_id;
    if (newStatus === 'Approved') {
        batchId = (await approvedAccountState(db, { userType: user.user_type, trainingStartDate: user.training_start_date, batchId: user.batch_id })).batchId;
    }
    // Written only if the account is still in the state just read, so two administrators deciding the same
    // registration at the same moment (one Approve, one Decline) cannot both win: the second is told to look again.
    const done = await db.prepare(
        `UPDATE users SET status = ?, batch_id = ? WHERE id = ? AND status IS ?`
    ).bind(newStatus, batchId, userId, user.status).run();
    if (done && done.meta && done.meta.changes === 0) {
        return json({ success: false, error: 'Someone else just changed this account. Refresh the list and check it again.', code: 'CHANGED_MEANWHILE' }, 409);
    }
    await logActivity(db, session.username, session.batchId, 'update-status', { userId, newStatus, batchId });
    return json({ success: true, batchId: newStatus === 'Approved' ? batchId : undefined });
}
