import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  platformAdmins,
  platformAdminSessions,
  platformAuditLog,
  platformRuntimeSettings,
} from "@/lib/db/schema";
import {
  ADMIN_SESSION_COOKIE,
  getAdminSession,
  requestOriginIsSame,
} from "@/lib/security/admin-session";

export const runtime = "nodejs";

function safeEqualText(left: string, right: string): boolean {
  const a = Buffer.from(left, "utf8");
  const b = Buffer.from(right, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

function verifyStoredPassword(password: string, salt: string, expectedHex: string): boolean {
  if (!/^[a-f0-9]{32}$/i.test(salt) || !/^[a-f0-9]{128}$/i.test(expectedHex)) return false;
  const actual = scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, "hex");
  return expected.length === actual.length && timingSafeEqual(actual, expected);
}

async function verifyCurrentPassword(
  admin: { id: string; email: string; passwordSalt: string; passwordHash: string },
  password: string,
): Promise<boolean> {
  if (admin.id !== "root") {
    return verifyStoredPassword(password, admin.passwordSalt, admin.passwordHash);
  }
  const [override] = await db
    .select({ value: platformRuntimeSettings.value })
    .from(platformRuntimeSettings)
    .where(eq(platformRuntimeSettings.key, "root_admin_password_override"))
    .limit(1);
  if (override?.value === "enabled") {
    return verifyStoredPassword(password, admin.passwordSalt, admin.passwordHash);
  }
  const configuredEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const configuredPassword = process.env.ADMIN_PASSWORD ?? "";
  return !!configuredEmail &&
    admin.email.trim().toLowerCase() === configuredEmail &&
    !!configuredPassword &&
    safeEqualText(password, configuredPassword);
}

export async function PUT(request: Request) {
  if (!requestOriginIsSame(request)) {
    return NextResponse.json({ error: "Pedido não autorizado." }, { status: 403 });
  }

  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "A sessão expirou. Entra novamente." }, { status: 401 });

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: "Pedido inválido." }, { status: 400 });
  }
  if (!input || typeof input !== "object") {
    return NextResponse.json({ error: "Dados inválidos." }, { status: 400 });
  }

  const body = input as Record<string, unknown>;
  const currentPassword = typeof body.currentPassword === "string" ? body.currentPassword : "";
  const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";
  const accessCode = typeof body.accessCode === "string" ? body.accessCode : "";

  if (newPassword.length < 12 || newPassword.length > 128 || newPassword === currentPassword) {
    return NextResponse.json({ error: "A nova palavra-passe deve ter pelo menos 12 caracteres e ser diferente da actual." }, { status: 400 });
  }
  if (currentPassword.length < 8 || currentPassword.length > 128) {
    return NextResponse.json({ error: "A palavra-passe actual não é válida." }, { status: 400 });
  }

  if (session.id === "root") {
    const configuredCode = process.env.ADMIN_ACCESS_CODE ?? "";
    if (!configuredCode || accessCode.length > 256 || !safeEqualText(accessCode, configuredCode)) {
      return NextResponse.json({ error: "O código privado de acesso está incorrecto." }, { status: 401 });
    }
  }

  const [admin] = await db
    .select({
      id: platformAdmins.id,
      email: platformAdmins.email,
      passwordSalt: platformAdmins.passwordSalt,
      passwordHash: platformAdmins.passwordHash,
      active: platformAdmins.active,
    })
    .from(platformAdmins)
    .where(eq(platformAdmins.id, session.id))
    .limit(1);

  if (!admin?.active || !(await verifyCurrentPassword(admin, currentPassword))) {
    return NextResponse.json({ error: "A palavra-passe actual está incorrecta." }, { status: 401 });
  }

  const salt = randomBytes(16).toString("hex");
  const passwordHash = scryptSync(newPassword, salt, 64).toString("hex");
  const now = new Date();

  await db.update(platformAdmins)
    .set({ passwordSalt: salt, passwordHash, updatedAt: now })
    .where(eq(platformAdmins.id, admin.id));

  if (admin.id === "root") {
    await db.insert(platformRuntimeSettings).values({
      key: "root_admin_password_override",
      value: "enabled",
      updatedBy: admin.id,
      updatedAt: now,
    }).onConflictDoUpdate({
      target: platformRuntimeSettings.key,
      set: { value: "enabled", updatedBy: admin.id, updatedAt: now },
    });
  }

  await db.delete(platformAdminSessions).where(eq(platformAdminSessions.adminId, admin.id));
  await db.insert(platformAuditLog).values({
    actorAdminId: admin.id,
    action: "admin.password.changed",
    entityType: "administrator",
    entityId: admin.id,
    details: { method: "authenticated_change" },
    createdAt: now,
  });

  const response = NextResponse.json({ ok: true, message: "Palavra-passe alterada. Inicia sessão novamente." });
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
