import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { and, count, eq, gt } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  platformAdmins,
  platformAdminLoginAttempts,
  platformAdminSessions,
  platformAuditLog,
  platformRuntimeSettings,
} from "@/lib/db/schema";
import { ADMIN_SESSION_COOKIE, requestOriginIsSame } from "@/lib/security/admin-session";

export const runtime = "nodejs";

const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 8;

function safeEqualText(left: string, right: string): boolean {
  const a = Buffer.from(left, "utf8");
  const b = Buffer.from(right, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

function getIpHash(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = request.headers.get("x-real-ip")?.trim() || forwarded || "unknown";
  return createHash("sha256").update(ip).digest("hex");
}

export async function POST(request: Request) {
  if (!requestOriginIsSame(request)) {
    return NextResponse.json({ error: "Pedido não autorizado." }, { status: 403 });
  }

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: "Pedido inválido." }, { status: 400 });
  }
  if (!input || typeof input !== "object") {
    return NextResponse.json({ error: "Não foi possível validar a recuperação." }, { status: 400 });
  }

  const body = input as Record<string, unknown>;
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const recoveryCode = typeof body.recoveryCode === "string" ? body.recoveryCode : "";
  const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";
  if (!email || email.length > 254 || recoveryCode.length < 32 || recoveryCode.length > 256 ||
      newPassword.length < 12 || newPassword.length > 128) {
    return NextResponse.json({ error: "Confirma o e-mail, o código de recuperação e uma nova palavra-passe com pelo menos 12 caracteres." }, { status: 400 });
  }

  const ipHash = getIpHash(request);
  const windowStart = new Date(Date.now() - WINDOW_MS);
  const [attempts] = await db.select({ total: count() })
    .from(platformAdminLoginAttempts)
    .where(and(eq(platformAdminLoginAttempts.ipHash, ipHash), gt(platformAdminLoginAttempts.attemptedAt, windowStart)));

  if (Number(attempts?.total ?? 0) >= MAX_ATTEMPTS) {
    return NextResponse.json({ error: "Demasiadas tentativas. Aguarda 15 minutos antes de tentar novamente." }, { status: 429 });
  }

  const configuredEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase() ?? "";
  const configuredRecoveryCode = process.env.ADMIN_RECOVERY_CODE ?? "";
  const [rootAdmin] = await db.select({
    id: platformAdmins.id,
    email: platformAdmins.email,
  }).from(platformAdmins).where(eq(platformAdmins.id, "root")).limit(1);

  const identityValid = !!rootAdmin &&
    email === rootAdmin.email.trim().toLowerCase() &&
    !!configuredEmail &&
    email === configuredEmail;
  const recoveryValid = !!configuredRecoveryCode &&
    recoveryCode.length <= 256 &&
    safeEqualText(recoveryCode, configuredRecoveryCode);

  if (!identityValid || !recoveryValid) {
    await db.insert(platformAdminLoginAttempts).values({ ipHash, attemptedAt: new Date() });
    return NextResponse.json({ error: "Não foi possível validar a recuperação. Confirma os dados e tenta novamente." }, { status: 401 });
  }

  const salt = randomBytes(16).toString("hex");
  const passwordHash = scryptSync(newPassword, salt, 64).toString("hex");
  const now = new Date();

  await db.update(platformAdmins)
    .set({ passwordSalt: salt, passwordHash, updatedAt: now })
    .where(eq(platformAdmins.id, "root"));

  await db.insert(platformRuntimeSettings).values({
    key: "root_admin_password_override",
    value: "enabled",
    updatedBy: "root",
    updatedAt: now,
  }).onConflictDoUpdate({
    target: platformRuntimeSettings.key,
    set: { value: "enabled", updatedBy: "root", updatedAt: now },
  });

  await db.delete(platformAdminSessions).where(eq(platformAdminSessions.adminId, "root"));
  await db.delete(platformAdminLoginAttempts).where(eq(platformAdminLoginAttempts.ipHash, ipHash));
  await db.insert(platformAuditLog).values({
    actorAdminId: "root",
    action: "admin.password.recovered",
    entityType: "administrator",
    entityId: "root",
    details: { method: "recovery_code" },
    createdAt: now,
  });

  const response = NextResponse.json({
    ok: true,
    message: "Palavra-passe recuperada. Usa agora a nova palavra-passe e o código privado de acesso.",
  });
  response.cookies.set({
    name: ADMIN_SESSION_COOKIE,
    value: "",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
