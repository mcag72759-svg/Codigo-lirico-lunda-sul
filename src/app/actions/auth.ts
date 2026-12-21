"use server";

import { and, eq, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { getDb } from "@/db/client";
import { sessions, staff, users } from "@/db/schema";
import { requireUser } from "@/lib/auth/guards";
import { env } from "@/lib/env";
import { isLoginBlocked, isWriteRateLimited, recordLoginAttempt, recordWriteAttempt } from "@/lib/auth/rate-limit";
import { clearSessionCookie, clientIp, createSession, getCurrentUser, revokeOtherSessions } from "@/lib/auth/session";
import { type ActionState, isUniqueViolation } from "@/lib/action-state";
import { hashPassword, equalizeLoginTiming, hashIdentifier, hashIp, verifyPassword, needsPasswordRehash } from "@/lib/security/crypto";
import { parseContact } from "@/lib/normalize";
import { firstIssue, loginSchema, passwordChangeSchema, registerSchema } from "@/lib/validation";

type Contact = { kind: "email" | "phone"; value: string };

async function findUserByContact(contact: Contact) {
  const [row] = await getDb()
    .select({
      id: users.id,
      passwordHash: users.passwordHash,
      status: users.status,
      suspendedUntil: users.suspendedUntil,
    })
    .from(users)
    .where(contact.kind === "email" ? sql`lower(${users.email}) = ${contact.value}` : eq(users.phone, contact.value))
    .limit(1);
  return row ?? null;
}

export async function registerAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = registerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed) };
  if (parsed.data.password !== parsed.data.confirmPassword) {
    return { error: "As palavras-passe não coincidem." };
  }
  if (!parsed.data.termsAccepted) {
    return { error: "Tens de aceitar os Termos e a Política de Privacidade para criar conta." };
  }
  // Honeypot discreto: pedidos preenchidos por bots são recusados sem revelar a regra.
  if (parsed.data.website) return { error: "Não foi possível concluir o registo." };

  const contact = parseContact(parsed.data.contact);
  if (!contact) return { error: "Indique um telemóvel angolano de 9 dígitos ou um e-mail válido." };

  const identifierHash = hashIdentifier("registo:" + contact.value);
  const ipHash = hashIp(await clientIp());
  if (await isWriteRateLimited(identifierHash, ipHash, 10 * 60 * 1000, 3, 8)) {
    return { error: "Demasiadas tentativas de registo. Aguarda alguns minutos e tenta novamente." };
  }
  await recordWriteAttempt(identifierHash, ipHash);

  const db = getDb();
  const [taken] = await db
    .select({ id: users.id })
    .from(users)
    .where(
      contact.kind === "email"
        ? sql`lower(${users.email}) = ${contact.value}`
        : eq(users.phone, contact.value),
    )
    .limit(1);
  if (taken) return { error: "Este contacto já pertence a uma conta. Use Entrar para aceder a essa conta ou outro e-mail/telemóvel para criar uma conta separada." };

  const [takenUsername] = await db
    .select({ id: users.id })
    .from(users)
    .where(sql`lower(${users.username}) = ${parsed.data.username}`)
    .limit(1);
  if (takenUsername) return { error: "Este nome de utilizador já está ocupado. Escolhe outro." };

  try {
    const [created] = await db
      .insert(users)
      .values({
        username: parsed.data.username,
        displayName: parsed.data.displayName,
        email: contact.kind === "email" ? contact.value : null,
        phone: contact.kind === "phone" ? contact.value : null,
        passwordHash: await hashPassword(parsed.data.password),
        accountType: parsed.data.accountType,
        location: parsed.data.location ?? ([parsed.data.city, parsed.data.province].filter(Boolean).join(", ") || null),
        genres: parsed.data.genres,
      })
      .returning({ id: users.id });
    await createSession(created.id);
  } catch (error) {
    if (isUniqueViolation(error)) return { error: "Este contacto ou identificador já está em uso. Use Entrar para aceder à conta existente ou tente novamente com outro contacto." };
    throw error;
  }

  redirect("/");
}

export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed) };

  const contact = parseContact(parsed.data.contact);
  const identifierHash = hashIdentifier(contact?.value ?? parsed.data.contact.trim().toLowerCase());
  const ipHash = hashIp(await clientIp());

  if (await isLoginBlocked(identifierHash, ipHash)) {
    return { error: "Demasiadas tentativas. Aguarde 15 minutos e tente de novo." };
  }

  const user = contact ? await findUserByContact(contact) : null;
  const passwordOk = user
    ? await verifyPassword(parsed.data.password, user.passwordHash)
    : await equalizeLoginTiming(parsed.data.password);

  if (!user || !passwordOk || user.status === "removido") {
    await recordLoginAttempt(identifierHash, ipHash, false);
    return { error: "Contacto ou palavra-passe incorretos." };
  }

  const now = new Date();
  if (user.status === "suspenso") {
    if (user.suspendedUntil && user.suspendedUntil <= now) {
      await getDb().update(users).set({ status: "ativo", suspendedUntil: null }).where(eq(users.id, user.id));
    } else {
      return { error: "Esta conta está suspensa. Contacte a equipa para mais informação." };
    }
  }

  await recordLoginAttempt(identifierHash, ipHash, true);
if (needsPasswordRehash(user.passwordHash)) {
  await getDb().update(users)
    .set({ passwordHash: await hashPassword(parsed.data.password), updatedAt: now })
    .where(eq(users.id, user.id));
}
await getDb().update(users).set({ lastLoginAt: now }).where(eq(users.id, user.id));
  const [staffMember] = await getDb()
    .select({ role: staff.role })
    .from(staff)
    .where(eq(staff.userId, user.id))
    .limit(1);

  await createSession(user.id);
  // Only the proprietor is sent directly to the private administration entry.
  // Limited moderators sign in on the public app and open only the admin sections
  // permitted by their staff permissions.
  redirect(
    staffMember?.role === "proprietario"
      ? (env.adminPrivateUrl() ?? env.adminPrivatePath() ?? "/")
      : env.appUrl() + "/",
  );
}

export async function logoutAction(): Promise<void> {
  const user = await getCurrentUser();
  if (user) {
    await getDb().update(sessions).set({ revokedAt: new Date() }).where(eq(sessions.id, user.sessionId));
  }
  await clearSessionCookie();
  redirect("/entrar");
}

export async function changePasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const parsed = passwordChangeSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed) };

  const [row] = await getDb()
    .select({ passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.id, user.id))
    .limit(1);
  if (!row || !(await verifyPassword(parsed.data.current, row.passwordHash))) {
    return { error: "A palavra-passe atual não está correta." };
  }

  await getDb()
    .update(users)
    .set({ passwordHash: await hashPassword(parsed.data.next), updatedAt: new Date() })
    .where(eq(users.id, user.id));
  await revokeOtherSessions(user.id, user.sessionId);
  return { success: "Palavra-passe alterada. As outras sessões foram terminadas." };
}

// Termina outra sessão da própria conta. A sessão atual usa o botão "Terminar sessão".
export async function revokeSessionAction(sessionId: string): Promise<void> {
  const user = await requireUser();
  if (sessionId === user.sessionId) return;
  await getDb()
    .update(sessions)
    .set({ revokedAt: new Date() })
    .where(and(eq(sessions.id, sessionId), eq(sessions.userId, user.id)));
}
