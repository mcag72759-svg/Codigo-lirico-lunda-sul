"use server";

import { and, count, desc, eq, gt, isNull, lt, sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import { accountRecoveryChallenges, communicationAttempts, notifications, sessions, users } from "@/db/schema";
import { requireUser } from "@/lib/auth/guards";
import { clientIp } from "@/lib/auth/session";
import { type ActionState } from "@/lib/action-state";
import { hashIdentifier, hashIp, hashPassword } from "@/lib/security/crypto";
import { normalizePhone } from "@/lib/normalize";
import { sendInterwebOtp, verifyInterwebOtp } from "@/lib/communications/interweb-sms";
import { firstIssue, passwordRecoverySchema } from "@/lib/validation";

async function recordCommunicationAttempt(identifierHash: string, ipHash: string, action: "phone_verification" | "password_reset"): Promise<void> {
  await getDb().insert(communicationAttempts).values({ identifierHash, ipHash, action });
}

const GENERIC_RECOVERY_MESSAGE = "Se existir uma conta ativa com este telemóvel verificado, enviaremos um código. Verifique as mensagens do telemóvel.";

async function recentCount(identifierHash: string, ipHash: string, action: "phone_verification" | "password_reset", since: Date): Promise<{ byIdentifier: number; byIp: number }> {
  const db = getDb();
  const [identifier, ip] = await Promise.all([
    db.select({ total: count() }).from(communicationAttempts)
      .where(and(eq(communicationAttempts.identifierHash, identifierHash), eq(communicationAttempts.action, action), gt(communicationAttempts.createdAt, since))),
    db.select({ total: count() }).from(communicationAttempts)
      .where(and(eq(communicationAttempts.ipHash, ipHash), eq(communicationAttempts.action, action), gt(communicationAttempts.createdAt, since))),
  ]);
  return { byIdentifier: Number(identifier[0]?.total ?? 0), byIp: Number(ip[0]?.total ?? 0) };
}

async function issueSmsChallenge(userId: string, phone: string, purpose: "verify_contact" | "password_reset"): Promise<void> {
  const db = getDb();
  // Só invalida o código anterior depois de o fornecedor confirmar que emitiu o novo.
  const challenge = await sendInterwebOtp(phone, purpose);
  await db.transaction(async (tx) => {
    const [created] = await tx.insert(accountRecoveryChallenges).values({
      userId,
      purpose,
      channel: "sms",
      provider: "interweb",
      providerChallengeId: challenge.id,
      tokenHash: null,
      expiresAt: challenge.expiresAt,
    }).returning({ id: accountRecoveryChallenges.id });

    await tx.update(accountRecoveryChallenges)
      .set({ consumedAt: new Date() })
      .where(and(
        eq(accountRecoveryChallenges.userId, userId),
        eq(accountRecoveryChallenges.purpose, purpose),
        eq(accountRecoveryChallenges.channel, "sms"),
        isNull(accountRecoveryChallenges.consumedAt),
        sql`${accountRecoveryChallenges.id} <> ${created.id}`,
      ));
  });
}

export async function sendPhoneVerificationAction(_prev: ActionState, _formData: FormData): Promise<ActionState> {
  void _prev;
  void _formData;
  const user = await requireUser();
  const [account] = await getDb()
    .select({ phone: users.phone, phoneVerifiedAt: users.phoneVerifiedAt })
    .from(users)
    .where(eq(users.id, user.id))
    .limit(1);

  if (!account?.phone) return { error: "Esta conta não tem um telemóvel registado." };
  if (account.phoneVerifiedAt) return { success: "O telemóvel já está verificado." };

  const identifierHash = hashIdentifier(account.phone);
  const ipHash = hashIp(await clientIp());
  const limits = await recentCount(identifierHash, ipHash, "phone_verification", new Date(Date.now() - 60 * 60_000));
  if (limits.byIdentifier >= 3 || limits.byIp >= 12) {
    return { error: "Atingiu o limite de envios de código. Tente novamente mais tarde." };
  }
  await recordCommunicationAttempt(identifierHash, ipHash, "phone_verification");

  try {
    await issueSmsChallenge(user.id, account.phone, "verify_contact");
    return { success: "Código enviado. Introduza-o abaixo antes de expirar." };
  } catch {
    return { error: "O envio de SMS ainda não está configurado ou está temporariamente indisponível." };
  }
}

export async function verifyPhoneContactAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const code = String(formData.get("code") ?? "").trim();
  if (!/^\d{4,8}$/.test(code)) return { error: "Introduza o código recebido por SMS." };

  const now = new Date();
  const [challenge] = await getDb()
    .select({
      id: accountRecoveryChallenges.id,
      providerChallengeId: accountRecoveryChallenges.providerChallengeId,
    })
    .from(accountRecoveryChallenges)
    .where(and(
      eq(accountRecoveryChallenges.userId, user.id),
      eq(accountRecoveryChallenges.purpose, "verify_contact"),
      eq(accountRecoveryChallenges.channel, "sms"),
      isNull(accountRecoveryChallenges.consumedAt),
      gt(accountRecoveryChallenges.expiresAt, now),
      lt(accountRecoveryChallenges.attempts, 5),
    ))
    .orderBy(desc(accountRecoveryChallenges.createdAt))
    .limit(1);

  if (!challenge?.providerChallengeId) return { error: "O código não existe ou expirou. Peça outro." };

  const [attempt] = await getDb().update(accountRecoveryChallenges)
    .set({ attempts: sql`${accountRecoveryChallenges.attempts} + 1` })
    .where(and(
      eq(accountRecoveryChallenges.id, challenge.id),
      isNull(accountRecoveryChallenges.consumedAt),
      lt(accountRecoveryChallenges.attempts, 5),
    ))
    .returning({ id: accountRecoveryChallenges.id });
  if (!attempt) return { error: "Atingiu o limite de tentativas. Peça um código novo." };

  let valid = false;
  try { valid = await verifyInterwebOtp(challenge.providerChallengeId, code); } catch { valid = false; }
  if (!valid) return { error: "Código incorreto ou expirado." };

  await getDb().transaction(async (tx) => {
    await tx.update(users).set({ phoneVerifiedAt: new Date(), updatedAt: new Date() }).where(eq(users.id, user.id));
    await tx.update(accountRecoveryChallenges).set({ consumedAt: new Date() })
      .where(eq(accountRecoveryChallenges.id, challenge.id));
  });
  return { success: "Telemóvel verificado. Já pode recuperar a conta por SMS." };
}

export async function requestPasswordRecoveryAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const raw = String(formData.get("contact") ?? "").trim();
  const phone = normalizePhone(raw);
  const identifierHash = hashIdentifier(phone ?? raw.toLowerCase());
  const ipHash = hashIp(await clientIp());
  const now = new Date();
  const limits = await recentCount(identifierHash, ipHash, "password_reset", new Date(now.getTime() - 60 * 60_000));

  if (limits.byIdentifier < 3 && limits.byIp < 12 && phone) {
    await recordCommunicationAttempt(identifierHash, ipHash, "password_reset");

    const [account] = await getDb()
      .select({ id: users.id, phone: users.phone, phoneVerifiedAt: users.phoneVerifiedAt })
      .from(users)
      .where(and(eq(users.phone, phone), eq(users.status, "ativo")))
      .limit(1);

    if (account?.phone && account.phoneVerifiedAt) {
      try { await issueSmsChallenge(account.id, account.phone, "password_reset"); }
      catch { /* Keep the same public response to avoid account enumeration. */ }
    }
  }

  return { success: GENERIC_RECOVERY_MESSAGE };
}

export async function completePasswordRecoveryAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = passwordRecoverySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed) };

  const phone = normalizePhone(parsed.data.contact);
  if (!phone) return { error: "Código inválido ou expirado." };

  const [account] = await getDb()
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.phone, phone), eq(users.status, "ativo"), sql`${users.phoneVerifiedAt} is not null`))
    .limit(1);
  if (!account) return { error: "Código inválido ou expirado." };

  const now = new Date();
  const [challenge] = await getDb()
    .select({
      id: accountRecoveryChallenges.id,
      providerChallengeId: accountRecoveryChallenges.providerChallengeId,
    })
    .from(accountRecoveryChallenges)
    .where(and(
      eq(accountRecoveryChallenges.userId, account.id),
      eq(accountRecoveryChallenges.purpose, "password_reset"),
      eq(accountRecoveryChallenges.channel, "sms"),
      isNull(accountRecoveryChallenges.consumedAt),
      gt(accountRecoveryChallenges.expiresAt, now),
      lt(accountRecoveryChallenges.attempts, 5),
    ))
    .orderBy(desc(accountRecoveryChallenges.createdAt))
    .limit(1);

  if (!challenge?.providerChallengeId) return { error: "Código inválido ou expirado." };

  const [attempt] = await getDb().update(accountRecoveryChallenges)
    .set({ attempts: sql`${accountRecoveryChallenges.attempts} + 1` })
    .where(and(
      eq(accountRecoveryChallenges.id, challenge.id),
      isNull(accountRecoveryChallenges.consumedAt),
      lt(accountRecoveryChallenges.attempts, 5),
    ))
    .returning({ id: accountRecoveryChallenges.id });
  if (!attempt) return { error: "Atingiu o limite de tentativas. Peça um código novo." };

  let valid = false;
  try { valid = await verifyInterwebOtp(challenge.providerChallengeId, parsed.data.code); } catch { valid = false; }
  if (!valid) return { error: "Código inválido ou expirado." };

  await getDb().transaction(async (tx) => {
    await tx.update(users)
      .set({ passwordHash: await hashPassword(parsed.data.password), updatedAt: new Date() })
      .where(eq(users.id, account.id));
    await tx.update(sessions)
      .set({ revokedAt: new Date() })
      .where(and(eq(sessions.userId, account.id), isNull(sessions.revokedAt)));
    await tx.update(accountRecoveryChallenges)
      .set({ consumedAt: new Date() })
      .where(and(
        eq(accountRecoveryChallenges.userId, account.id),
        eq(accountRecoveryChallenges.purpose, "password_reset"),
        isNull(accountRecoveryChallenges.consumedAt),
      ));
    await tx.insert(notifications).values({
      recipientId: account.id,
      actorId: null,
      kind: "sistema",
      body: "A palavra-passe da tua conta foi alterada através da recuperação por SMS. Inicia sessão novamente.",
      href: "/entrar",
    });
  });

  return { success: "Palavra-passe alterada. As sessões antigas foram terminadas. Já pode entrar com a nova palavra-passe." };
}
