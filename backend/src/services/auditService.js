import * as auditLogRepo from "../repositories/auditLogRepo.js";
import { sanitizeValue } from "../utils/logger.js";
import { newId } from "../utils/uuid.js";

export async function logEvent({
  actorId,
  actorRole,
  action,
  targetType,
  targetId,
  metadata = {},
  ip = null,
}) {
  const entry = {
    id: newId(),
    actorId: actorId || "system",
    actorRole: actorRole || "system",
    action,
    targetType,
    targetId: targetId || null,
    metadata: sanitizeValue(metadata),
    ip: ip || null,
    createdAt: new Date().toISOString(),
  };

  return auditLogRepo.create(entry);
}

export default { logEvent };
