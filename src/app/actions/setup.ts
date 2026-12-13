"use server";

import { timingSafeEqual } from "node:crypto";
import { redirect } from "next/navigation";
import { getDb } from "@/db/client";
import { staff, users } from "@/db/schema";
import { writeAudit } from "@/lib/audit";
import { type ActionState, isUniqueViolation } from "@/lib/action-state";
import { createSession, clientIp } from "@/lib/auth/session";
import { env } from "@/lib/env";
import { hashIp, hashPassword } from "@/lib/security/crypto";
import { parseContact } from "@/lib/normalize";
import { ROLE_DEFAULT_PERMISSIONS } from "@/lib/constants";
import { firstIssue, registerSchema } from "@/lib/validation";
import { z } from "zod";
import { eq } from "drizzle-orm";

const setupSchema = registerSchema.omit({ accountType: true }).extend({
  token: z.string().min(1, "Indique o token de configuração."),
});

function tokenMatches(given: string): boolean {
  const expected = env.setupToken();
  if (!expected) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

// Cria o primeiro proprietário. Só funciona com o SETUP_TOKEN e enquanto não existir nenhum proprietário.
export async function createOwnerAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = setupSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed) };

  if (!tokenMatches(parsed.data.token)) return { error: "Token de configuração inválido." };

  const contact = parseContact(parsed.data.contact);
  if (!contact) return { error: "Indique um telemóvel angolano de 9 dígitos ou um e-mail válido." };

  const db = getDb();
  const [existing] = await db.select({ userId: staff.userId }).from(staff).where(eq(staff.role, "proprietario")).limit(1);
  if (existing) return { error: "Já existe um proprietário. Esta configuração só pode ser feita uma vez." };

  try {
    const [owner] = await db
      .insert(users)
      .values({
        username: parsed.data.username,
        displayName: parsed.data.displayName,
        email: contact.kind === "email" ? contact.value : null,
        phone: contact.kind === "phone" ? contact.value : null,
        passwordHash: await hashPassword(parsed.data.password),
        accountType: "visitante",
        verified: true,
      })
      .returning({ id: users.id });

    await db.insert(staff).values({
      userId: owner.id,
      role: "proprietario",
      permissions: [...ROLE_DEFAULT_PERMISSIONS.proprietario],
    });

    await writeAudit({
      actorId: owner.id,
      action: "configuracao.proprietario",
      targetType: "utilizador",
      targetId: owner.id,
      ipHash: hashIp(await clientIp()),
    });

    await createSession(owner.id);
  } catch (error) {
    if (isUniqueViolation(error)) {
const constraint = typeof error === "object" && error !== null
  ? (error as { constraint?: string }).constraint
  : undefined;
if (constraint === "staff_um_proprietario") {
  return { error: "Já existe um proprietário. Esta configuração só pode ser feita uma vez." };
}
return { error: "Este nome de utilizador ou contacto já está em uso." };
}
    throw error;
  }

  redirect("/admin");
}
