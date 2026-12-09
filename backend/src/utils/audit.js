import { AuditLog } from '../models/AuditLog.js';

export async function recordAudit({ req, user, action, targetType = '', targetId = '', summary = '' }) {
  try {
    const actor = user || req?.user;
    if (!actor?._id) return;
    await AuditLog.create({
      actorId: actor._id,
      actorRole: actor.role || 'USER',
      isGuest: Boolean(actor.isGuest),
      action,
      targetType,
      targetId: targetId ? String(targetId) : '',
      summary,
      ipAddress: req?.ip || '',
    });
  } catch (err) {
    // Never break primary workflow if audit write fails
    console.error('Audit log error:', err.message);
  }
}
