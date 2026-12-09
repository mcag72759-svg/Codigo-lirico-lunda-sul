import { createHash, randomBytes, randomUUID, scryptSync } from "node:crypto";
import { and, count, eq, gt, lt, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { isSiteMaintenanceEnabled } from "@/lib/site-state";
import { db } from "@/lib/db";
import { artistAccounts, artistApplications, artistAuthAttempts, artistSessions } from "@/lib/db/schema";
import { normalizePhone, phoneDigits } from "@/lib/phone";
import { requestOriginIsSame } from "@/lib/security/admin-session";
import { requestIpHash } from "@/lib/security/request-ip";
import { ARTIST_SESSION_COOKIE } from "@/lib/security/artist-session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const REGISTER_WINDOW_MS = 60 * 60 * 1000;
const MAX_REGISTRATIONS_PER_HOUR = 10;
const SESSION_SECONDS = 60 * 60 * 24 * 30;

function field(body: Record<string, unknown>, key: string, max: number): string {
  return typeof body[key] === "string" ? (body[key] as string).trim().slice(0, max) : "";
}

function safeHttpsUrl(value: string): string {
  if (!value) return "";
  try { const url = new URL(value); return url.protocol === "https:" ? url.toString() : ""; }
  catch { return ""; }
}

function isUniqueViolation(error: unknown): boolean {
  return Boolean(error && typeof error === "object" && "code" in error && error.code === "23505");
}

export async function POST(request: Request) {
  if (await isSiteMaintenanceEnabled()) return NextResponse.json({ error: "O Código Lírico está em manutenção. Registos e publicações estão temporariamente pausados." }, { status: 503 });
  if (!requestOriginIsSame(request)) {
    return NextResponse.json({ error: "Origem do pedido não permitida." }, { status: 403 });
  }

  let input: unknown;
  try { input = await request.json(); }
  catch { return NextResponse.json({ error: "Preenche o número de telefone e a palavra-passe." }, { status: 400 }); }

  const body = input && typeof input === "object" ? input as Record<string, unknown> : {};
  const phone = normalizePhone(field(body, "phone", 40));
  const digits = phoneDigits(phone);
  const password = typeof body.password === "string" ? body.password : "";

  const allowedAccountTypes = new Set([
    "membro", "musico", "cantor", "rapper", "beatmaker", "produtor-musical", "dj",
    "compositor", "banda", "poeta", "escritor", "dancarino", "ator", "fotografo",
    "videomaker", "designer", "ilustrador", "criador-digital", "jornalista",
    "produtor-cultural", "organizador-eventos", "estudio", "produtora",
    "organizacao", "selo-musical", "outro",
  ]);
  const rawAccountTypes = Array.isArray(body.accountTypes)
    ? body.accountTypes
    : typeof body.accountTypes === "string"
      ? body.accountTypes.split(",")
      : [field(body, "accountType", 240) || "membro"];
  const selectedAccountTypes = Array.from(new Set(
    rawAccountTypes
      .filter((value): value is string => typeof value === "string")
      .map((value) => value.trim().slice(0, 40))
      .filter(Boolean),
  ));
  if (
    selectedAccountTypes.length < 1 ||
    selectedAccountTypes.length > 8 ||
    selectedAccountTypes.some((value) => !allowedAccountTypes.has(value))
  ) {
    return NextResponse.json({ error: "Escolhe pelo menos um tipo de perfil válido." }, { status: 400 });
  }
  const organizationRoles = new Set(["estudio", "produtora", "organizacao", "selo-musical"]);
  const professionalRoles = new Set(["jornalista", "produtor-cultural", "organizador-eventos"]);
  const artistRoles = new Set(["musico", "cantor", "rapper", "beatmaker", "produtor-musical", "dj", "compositor", "banda", "poeta", "escritor", "dancarino", "ator", "fotografo", "videomaker", "designer", "ilustrador", "criador-digital", "outro"]);
  const roleTypes = selectedAccountTypes.filter((value) => value !== "membro");
  const requestedProfileType = field(body, "profileType", 24);
  const inferredProfileType = selectedAccountTypes.includes("membro")
    ? "member"
    : roleTypes.some((value) => organizationRoles.has(value))
      ? "organization"
      : roleTypes.some((value) => professionalRoles.has(value))
        ? "professional"
        : "artist";
  const profileType = ["member", "artist", "professional", "organization"].includes(requestedProfileType)
    ? requestedProfileType
    : inferredProfileType;
  const roleSet = profileType === "organization" ? organizationRoles
    : profileType === "professional" ? professionalRoles
      : artistRoles;
  if (profileType !== "member" && (roleTypes.length > 1 || roleTypes.some((value) => !roleSet.has(value)))) {
    return NextResponse.json({ error: "Escolhe uma área compatível com o tipo de perfil." }, { status: 400 });
  }
  const defaultRole = profileType === "organization" ? "organizacao"
    : profileType === "professional" ? "produtor-cultural"
      : "musico";
  const accountType = profileType === "member" ? "membro" : (roleTypes[0] || defaultRole);
  const hasCreativeProfile = profileType !== "member";
  const defaultName = profileType === "member" ? "Membro"
    : profileType === "organization" ? "Organização"
      : profileType === "professional" ? "Profissional"
        : "Criador";
  const stageName = field(body, "stageName", 100) || defaultName;
  const headline = field(body, "headline", 160);
  const fullName = field(body, "fullName", 140);
  const municipality = field(body, "municipality", 100);
  const genre = field(body, "genre", 80);
  const email = field(body, "email", 254).toLowerCase();
  const acceptedTerms = body.acceptedTerms === "on" || body.acceptedTerms === true;
  const bio = field(body, "bio", 1800);
  const rawLink = field(body, "link", 2048);
  const link = safeHttpsUrl(rawLink);

  if (!acceptedTerms) {
    return NextResponse.json({ error: "Tens de aceitar os Termos de utilização e a Política de privacidade para criar a conta." }, { status: 400 });
  }
  if (!phone) {
    return NextResponse.json({ error: "Indica um número de telefone válido, incluindo o indicativo do país quando necessário." }, { status: 400 });
  }
  if (password.length < 8 || password.length > 128) {
    return NextResponse.json({ error: "A palavra-passe deve ter entre 8 e 128 caracteres." }, { status: 400 });
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "O e-mail opcional não parece válido. Corrige-o ou deixa o campo vazio." }, { status: 400 });
  }
  if (rawLink && !link) {
    return NextResponse.json({ error: "O portefólio deve usar uma ligação HTTPS válida." }, { status: 400 });
  }

  const ipHash = requestIpHash(request);
  const windowStart = new Date(Date.now() - REGISTER_WINDOW_MS);
  const [recentAttempts] = await db.select({ total: count() })
    .from(artistAuthAttempts)
    .where(and(
      eq(artistAuthAttempts.ipHash, ipHash),
      eq(artistAuthAttempts.action, "register"),
      gt(artistAuthAttempts.attemptedAt, windowStart),
    ));
  if (Number(recentAttempts?.total ?? 0) >= MAX_REGISTRATIONS_PER_HOUR) {
    return NextResponse.json({ error: "Atingiste o limite temporário de cadastros neste acesso. Tenta novamente mais tarde." }, { status: 429 });
  }
  const attemptTime = new Date();
  await db.insert(artistAuthAttempts).values({ ipHash, action: "register", attemptedAt: attemptTime });
  await db.delete(artistAuthAttempts).where(lt(artistAuthAttempts.attemptedAt, new Date(attemptTime.getTime() - 24 * 60 * 60 * 1000)));

  const existing = await db.select({
    id: artistApplications.id,
    status: artistApplications.status,
  }).from(artistApplications)
    .where(sql`(CASE WHEN length(regexp_replace(${artistApplications.phone}, '[^0-9]', '', 'g')) = 9 AND regexp_replace(${artistApplications.phone}, '[^0-9]', '', 'g') LIKE '9%' THEN '244' || regexp_replace(${artistApplications.phone}, '[^0-9]', '', 'g') ELSE regexp_replace(${artistApplications.phone}, '[^0-9]', '', 'g') END) = ${digits}`)
    .limit(1);

  if (existing.length) {
    const status = existing[0].status;
    const message = status === "approved"
      ? "Já existe uma conta com este número. Entra com o teu telefone e a palavra-passe."
      : status === "suspended"
        ? "Esta conta está suspensa. Contacta a administração para recuperar o acesso."
        : status === "rejected"
          ? "Já existe uma candidatura associada a este número. Contacta a equipa para reabrir a candidatura."
          : "Já existe uma candidatura com este número e continua pendente. Aguarda a revisão da equipa.";
    return NextResponse.json({ error: message }, { status: 409 });
  }

  if (email) {
    const [emailOwner] = await db.select({ id: artistApplications.id })
      .from(artistApplications)
      .where(sql`lower(${artistApplications.email} ) = ${email}`)
      .limit(1);
    if (emailOwner) {
      return NextResponse.json({ error: "Este e-mail já está associado a outra conta. Usa outro e-mail ou entra com o telefone da conta existente." }, { status: 409 });
    }
  }

  const applicationId = randomUUID();
  const accountId = randomUUID();
  const now = new Date();
  const passwordSalt = randomBytes(16).toString("hex");
  const passwordHash = scryptSync(password, passwordSalt, 64).toString("hex");
  const unusedActivationCodeHash = createHash("sha256").update(randomBytes(24)).digest("hex");
  const sessionToken = randomBytes(32).toString("hex");
  const sessionTokenHash = createHash("sha256").update(sessionToken).digest("hex");

  try {
    await db.transaction(async (tx) => {
      await tx.insert(artistApplications).values({
        id: applicationId,
        code: unusedActivationCodeHash,
        stageName,
        headline,
        fullName,
        accountType,
        profileType,
        socialLinks: {},
        municipality,
        genre,
        email,
        phone,
        bio,
        link,
        photoUrl: "",
        coverPhotoUrl: "",
        status: "approved",
        createdAt: now,
        reviewedAt: now,
        requirements: "Conta criada por registo público. A publicação é livre e está sujeita à moderação posterior da comunidade.",
        deadline: null,
        decisionNote: "",
        reviewedBy: null,
        updatedAt: now,
      });

      await tx.insert(artistAccounts).values({
        id: accountId,
        applicationId,
        passwordSalt,
        passwordHash,
        createdAt: now,
        updatedAt: now,
      });

      await tx.insert(artistSessions).values({
        id: randomUUID(),
        accountId,
        tokenHash: sessionTokenHash,
        expiresAt: new Date(now.getTime() + SESSION_SECONDS * 1000),
        createdAt: now,
      });
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return NextResponse.json({ error: "Este telefone ou e-mail já está associado a uma conta ou candidatura." }, { status: 409 });
    }
    return NextResponse.json({
      error: "Não foi possível guardar o cadastro. Os dados não foram apagados; tenta novamente.",
    }, { status: 500 });
  }

  const response = NextResponse.json({
    ok: true,
    phone,
    profileId: applicationId,
    profileType,
    message: "Conta criada. A comunidade está pronta para receber a tua primeira publicação.",
  }, { status: 201 });
  response.cookies.set({
    name: ARTIST_SESSION_COOKIE,
    value: sessionToken,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_SECONDS,
  });
  return response;
}
