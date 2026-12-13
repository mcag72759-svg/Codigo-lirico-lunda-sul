import "server-only";
import { getDb } from "@/db/client";
import { auditLog } from "@/db/schema";

// Toda a ação sensível da equipa passa por aqui: quem fez, o quê, sobre quê e quando.
export async function writeAudit(input: {
  actorId: string | null;
  action: string;
  targetType?: string;
  targetId?: string;
  details?: Record<string, unknown>;
  ipHash?: string | null;
}): Promise<void> {
  await getDb().insert(auditLog).values({
    actorId: input.actorId,
    action: input.action,
    targetType: input.targetType ?? null,
    targetId: input.targetId ?? null,
    details: input.details ?? {},
    ipHash: input.ipHash ?? null,
  });
}
