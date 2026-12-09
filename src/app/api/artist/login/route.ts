import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import { and, count, eq, gt, lte, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { artistAccounts, artistApplications, artistAuthAttempts, artistSessions } from "@/lib/db/schema";
import { normalizePhone, phoneDigits } from "@/lib/phone";
import { ARTIST_SESSION_COOKIE } from "@/lib/security/artist-session";
import { requestOriginIsSame } from "@/lib/security/admin-session";
import { requestIpHash } from "@/lib/security/request-ip";

export const runtime = "nodejs";
const SESSION_SECONDS = 60 * 60 * 24 * 30;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILED_LOGINS = 10;

function verifyPassword(password: string, salt: string, expectedHex: string): boolean {
  if (!/^[a-f0-9]{32}$/i.test(salt) || !/^[a-f0-9]{128}$/i.test(expectedHex)) return false;
  const actual = scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, "hex");
  return expected.length === actual.length && timingSafeEqual(actual, expected);
}

export async function POST(request: Request) {
  if (!requestOriginIsSame(request)) {
    return NextResponse.json({ error: "Origem do pedido não permitida." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Pedido inválido." }, { status: 400 });
  }

  const input = body && typeof body === "object" ? body as Record<string, unknown> : {};
  const ipHash = requestIpHash(request);
  const windowStart = new Date(Date.now() - LOGIN_WINDOW_MS);
  const [recentAttempts] = await db.select({ total: count() })
    .from(artistAuthAttempts)
    .where(and(
      eq(artistAuthAttempts.ipHash, ipHash),
      eq(artistAuthAttempts.action, "login"),
      gt(artistAuthAttempts.attemptedAt, windowStart),
    ));
  if (Number(recentAttempts?.total ?? 0) >= MAX_FAILED_LOGINS) {
    return NextResponse.json({ error: "Demasiadas tentativas de acesso. Aguarda 15 minutos antes de tentar novamente." }, { status: 429 });
  }
  const identifier = typeof input.phone === "string" ? input.phone.trim() : "";
  const isEmail = identifier.includes("@");
  const phone = isEmail ? "" : normalizePhone(identifier);
  const digits = phoneDigits(phone);
  const password = typeof input.password === "string" ? input.password : "";
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier);
  if ((!phone && !(isEmail && validEmail)) || password.length < 8 || password.length > 128) {
    return NextResponse.json({ error: "Telefone, e-mail ou palavra-passe incorrectos." }, { status: 401 });
  }

  const [record] = await db
    .select({
      accountId: artistAccounts.id,
      applicationId: artistApplications.id,
      stageName: artistApplications.stageName,
      headline: artistApplications.headline,
      accountType: artistApplications.accountType,
      profileType: artistApplications.profileType,
      socialLinks: artistApplications.socialLinks,
      phone: artistApplications.phone,
      email: artistApplications.email,
      municipality: artistApplications.municipality,
      genre: artistApplications.genre,
      bio: artistApplications.bio,
      photoUrl: artistApplications.photoUrl,
      coverPhotoUrl: artistApplications.coverPhotoUrl,
      link: artistApplications.link,
      passwordSalt: artistAccounts.passwordSalt,
      passwordHash: artistAccounts.passwordHash,
    })
    .from(artistAccounts)
    .innerJoin(artistApplications, eq(artistAccounts.applicationId, artistApplications.id))
    .where(and(
      isEmail ? sql`lower(${artistApplications.email}) = ${identifier.toLowerCase()}` : sql`(CASE WHEN length(regexp_replace(${artistApplications.phone}, '[^0-9]', '', 'g')) = 9 AND regexp_replace(${artistApplications.phone}, '[^0-9]', '', 'g') LIKE '9%' THEN '244' || regexp_replace(${artistApplications.phone}, '[^0-9]', '', 'g') ELSE regexp_replace(${artistApplications.phone}, '[^0-9]', '', 'g') END) = ${digits}`,
      eq(artistApplications.status, "approved"),
    ))
    .limit(1);

  if (!record || !verifyPassword(password, record.passwordSalt, record.passwordHash)) {
    await db.insert(artistAuthAttempts).values({ ipHash, action: "login", attemptedAt: new Date() });
    return NextResponse.json({ error: "Telefone, e-mail ou palavra-passe incorrectos. Confirma os dados e tenta novamente." }, { status: 401 });
  }

  const now = new Date();
  await db.delete(artistAuthAttempts).where(and(
    eq(artistAuthAttempts.ipHash, ipHash),
    eq(artistAuthAttempts.action, "login"),
  ));
  await db.delete(artistAuthAttempts).where(lte(artistAuthAttempts.attemptedAt, new Date(now.getTime() - 24 * 60 * 60 * 1000)));
  await db.delete(artistSessions).where(lte(artistSessions.expiresAt, now));
  const token = randomBytes(32).toString("hex");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  await db.insert(artistSessions).values({
    id: randomUUID(),
    accountId: record.accountId,
    tokenHash,
    expiresAt: new Date(now.getTime() + SESSION_SECONDS * 1000),
    createdAt: now,
  });

  const response = NextResponse.json({
    ok: true,
    artist: {
      applicationId: record.applicationId,
      stageName: record.stageName,
      headline: record.headline,
      accountType: record.accountType,
      profileType: record.profileType,
      socialLinks: record.socialLinks,
      phone: record.phone,
      email: record.email,
      municipality: record.municipality,
      genre: record.genre,
      bio: record.bio,
      link: record.link,
      photoUrl: record.photoUrl,
      coverPhotoUrl: record.coverPhotoUrl,
    },
  });
  response.cookies.set({
    name: ARTIST_SESSION_COOKIE,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_SECONDS,
  });
  return response;
}
