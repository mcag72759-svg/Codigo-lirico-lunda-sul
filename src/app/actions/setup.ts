"use server";

import { createHmac, timingSafeEqual } from "node:crypto";
import { redirect } from "next/navigation";
import { getDb } from "@/db/client";
import { staff, users } from "@/db/schema";
import { writeAudit } from "@/lib/audit";
import { type ActionState, isUniqueViolation } from "@/lib/action-state";
import { createSession, clientIp } from "@/lib/auth/session";
import { env } from "@/lib/env";
import { hashIp, hashPassword } from "@/lib/security/crypto";
import { parseContact } from "@/lib/normalize";
import { generateUsername } from "@/lib/auth/username";
import { ROLE_DEFAULT_PERMISSIONS } from "@/lib/constants";
import { firstIssue, registerSchema } from "@/lib/validation";
import { z } from "zod";
import { eq } from "drizzle-orm";

// A conta do proprietário é interna e não escolhe um @ público no formulário privado.
const setupSchema = registerSchema.omit({ username: true, accountType: true }).extend({
  privateGate: z.string().length(64, "A sessão privada de configuração é inválida."),
});

function privateGateMatches(given: string): boolean {
  const privatePath = env.adminPrivatePath();
  const secret = env.setupToken();
  if (!privatePath || !secret || secret.length < 32) return false;

  const expected = createHmac("sha256", secret)
    .update("codigo-lirico:private-admin:" + privatePath)
    .digest("hex");
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function createOwnerAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = setupSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed) };

  // This HMAC is emitted only by the private owner setup page and checked again server-side.
  if (!privateGateMatches(parsed.data.privateGate)) {
    return { error: "Abre a configuração pela ligação privada do proprietário." };
  }

  const contact = parseContact(parsed.data.contact);
  if (!contact) return { error: "Indique um telemóvel angolano de 9 dígitos ou um e-mail válido." };

  const db = getDb();
  const [existing] = await db
    .select({ userId: staff.userId })
    .from(staff)
    .where(eq(staff.role, "proprietario"))
    .limit(1);
  if (existing) return { error: "Já existe um proprietário. Esta configuração só pode ser feita uma vez." };

  let ownerId: string;
  try {
    const passwordHash = await hashPassword(parsed.data.password);

    // Criar o utilizador e atribuir-lhe a função de proprietário numa só transacção.
    // Se a atribuição falhar (por exemplo, por concorrência), o utilizador também é revertido.
    ownerId = await db.transaction(async (tx) => {
      const [owner] = await tx
        .insert(users)
        .values({
          username: generateUsername(parsed.data.displayName),
          displayName: parsed.data.displayName,
          email: contact.kind === "email" ? contact.value : null,
          phone: contact.kind === "phone" ? contact.value : null,
          passwordHash,
          accountType: "visitante",
          verified: true,
        })
        .returning({ id: users.id });

      await tx.insert(staff).values({
        userId: owner.id,
        role: "proprietario",
        permissions: [...ROLE_DEFAULT_PERMISSIONS.proprietario],
      });

      return owner.id;
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      const constraint = typeof error === "object" && error !== null
        ? (error as { constraint?: string }).constraint
        : undefined;
      if (constraint === "staff_um_proprietario") {
        return { error: "Já existe um proprietário. Esta configuração só pode ser feita uma vez." };
      }
      return { error: "Este contacto já está em uso." };
    }
    throw error;
  }

  await writeAudit({
    actorId: ownerId,
    action: "configuracao.proprietario",
    targetType: "utilizador",
    targetId: ownerId,
    ipHash: hashIp(await clientIp()),
  });

  await createSession(ownerId);
  redirect(env.adminPrivatePath() ?? "/entrar");
}
