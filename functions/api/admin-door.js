import { json, requireSession, doorState, DOOR_MIN_LENGTH, DOOR_MIN_DIFFERENT } from '../_utils.js';

// GET /api/admin-door (administrators only): is the administrators' private door set? Never the word itself.
//   { success, state: 'unset' | 'invalid' | 'set', minLength, minDifferent }
// System Management reads it to remind the owner while the admin sign-in is hidden but not yet locked.
export async function onRequestGet({ request, env }) {
    const auth = await requireSession(request, env, { adminOnly: true });
    if (!auth.ok) return auth.response;
    return json({ success: true, state: doorState(env), minLength: DOOR_MIN_LENGTH, minDifferent: DOOR_MIN_DIFFERENT }, 200, { 'Cache-Control': 'no-store' });
}
