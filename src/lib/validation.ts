import { z } from "zod";
import {
  ACCOUNT_TYPES,
  LIMITS,
  MEDIA_KINDS,
  POST_KINDS,
  REPORT_REASONS,
  ROLE_DEFAULT_PERMISSIONS,
  STAFF_PERMISSIONS,
  STAFF_ROLES,
} from "@/lib/constants";

// Campos de formulário vazios chegam como "" — tratamos como ausentes.
const blankToUndefined = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

const optionalText = (max: number) =>
  z.preprocess(blankToUndefined, z.string().trim().max(max, `Máximo de ${max} caracteres.`).optional());

const optionalUrl = z.preprocess(blankToUndefined, z.url("Indique um endereço válido.").max(500).optional());

const usernameField = z.preprocess(
  (value) => typeof value === "string"
    ? value.trim().toLowerCase().replace(/^@/, "")
    : value,
  z.string()
    .min(LIMITS.usernameMin, "O nome de utilizador tem pelo menos 3 caracteres.")
    .max(LIMITS.usernameMax, "O nome de utilizador tem no máximo 30 caracteres.")
    .regex(/^[a-z0-9_]+$/, "Use letras, números ou _, sem espaços nem acentos."),
);

const passwordField = z
  .string()
  .min(LIMITS.passwordMin, "A palavra-passe tem pelo menos 8 caracteres.")
  .max(LIMITS.passwordMax);

export const registerSchema = z.object({
  username: usernameField,
  displayName: z
    .string()
    .trim()
    .min(LIMITS.displayNameMin, "Indique o nome (mínimo 2 caracteres).")
    .max(LIMITS.displayNameMax),
  contact: z.string().trim().min(5, "Indique um telemóvel ou e-mail.").max(120),
  password: passwordField,
  confirmPassword: z.string().min(1, "Confirme a palavra-passe.").max(LIMITS.passwordMax),
  accountType: z.enum(ACCOUNT_TYPES, { message: "Escolha um tipo de conta." }),
  city: optionalText(80),
  province: optionalText(80),
  location: optionalText(120),
  genres: z.preprocess(blankToUndefined, z.string().max(300).default(""))
    .transform((value) => value.split(",").map((genre) => genre.trim()).filter(Boolean).slice(0, LIMITS.genresMax)),
  termsAccepted: z.preprocess((value) => value === "on" || value === "true" || value === true, z.boolean()),
  website: optionalText(200),
});

export const loginSchema = z.object({
  contact: z.string().trim().min(3, "Indique o telemóvel ou e-mail.").max(120),
  password: z.string().min(1, "Indique a palavra-passe.").max(LIMITS.passwordMax),
});

export const passwordChangeSchema = z
  .object({
    current: z.string().min(1).max(LIMITS.passwordMax),
    next: passwordField,
  })
  .refine((value) => value.current !== value.next, {
    message: "A nova palavra-passe tem de ser diferente da atual.",
    path: ["next"],
  });


export const passwordRecoverySchema = z
  .object({
    contact: z.string().trim().min(9, "Indique o telemóvel registado.").max(30),
    code: z.string().trim().regex(/^\\d{4,8}$/, "Introduza o código recebido por SMS."),
    password: passwordField,
    confirmPassword: z.string().min(1, "Confirme a nova palavra-passe.").max(LIMITS.passwordMax),
  })
  .refine((value) => value.password === value.confirmPassword, {
    message: "As palavras-passe não coincidem.",
    path: ["confirmPassword"],
  });

export const postSchema = z.object({
  kind: z.enum(POST_KINDS, { message: "Tipo de publicação inválido." }),
  title: optionalText(LIMITS.titleMax),
  body: z.string().trim().max(LIMITS.bodyMax, "Máximo de 5000 caracteres."),
  mediaUrl: optionalUrl,
  mediaKind: z.preprocess(blankToUndefined, z.enum(MEDIA_KINDS).optional()),
  coverUrl: optionalUrl,
  linkUrl: optionalUrl,
  eventAt: z.preprocess(blankToUndefined, z.string().optional()),
  location: optionalText(120),
}).refine((value) => !value.coverUrl || value.mediaKind === "audio", {
  message: "A capa só pode ser associada a uma publicação de áudio.",
  path: ["coverUrl"],
}).refine((value) => value.kind !== "musica" || Boolean(value.coverUrl), {
  message: "Anexa uma capa à música para permitir a descarga com imagem no leitor.",
  path: ["coverUrl"],
});

export const postEditSchema = z.object({
  title: optionalText(LIMITS.titleMax),
  body: z.string().max(LIMITS.bodyMax, "Máximo de 5000 caracteres."),
  linkUrl: optionalUrl,
});

export const commentSchema = z.object({
  postId: z.uuid(),
  parentId: z.preprocess(blankToUndefined, z.uuid().optional()),
  body: z.string().trim().min(1, "Escreva um comentário.").max(LIMITS.commentMax, "Máximo de 1000 caracteres."),
});

export const profileSchema = z.object({
  username: usernameField,
  displayName: z.string().trim().min(LIMITS.displayNameMin).max(LIMITS.displayNameMax),
  artisticName: optionalText(80),
  bio: optionalText(LIMITS.bioMax),
  location: optionalText(120),
  accountType: z.enum(ACCOUNT_TYPES),
  genres: z.string().max(300).transform((value) =>
    value
      .split(",")
      .map((genre) => genre.trim())
      .filter(Boolean)
      .slice(0, LIMITS.genresMax),
  ),
  websiteUrl: optionalUrl,
  openToWork: z.preprocess((value) => value === "on" || value === "true", z.boolean()),
});

export const messageSchema = z.object({
  body: z.string().trim().min(1, "Escreva uma mensagem.").max(LIMITS.messageMax),
});

export const reportSchema = z.object({
  targetType: z.enum(["publicacao", "comentario", "utilizador"]),
  targetId: z.uuid(),
  reason: z.enum(REPORT_REASONS, { message: "Escolha um motivo." }),
  details: optionalText(1000),
});

export const staffGrantSchema = z.object({
  username: usernameField,
  role: z.enum(STAFF_ROLES),
  permissions: z.array(z.enum(STAFF_PERMISSIONS)).default([]),
});

export const miniAdminCreateSchema = z.object({
  displayName: z.string().trim().min(LIMITS.displayNameMin, "Indique o nome (mínimo 2 caracteres).").max(LIMITS.displayNameMax),
  contact: z.string().trim().min(5, "Indique um telemóvel ou e-mail.").max(120),
  password: passwordField,
  permissions: z.array(z.enum(STAFF_PERMISSIONS)).default([]),
});

export const warningSchema = z.object({
  userId: z.uuid(),
  reason: z.string().trim().min(1, "Indique o motivo do aviso.").max(LIMITS.warningMax),
});

export function defaultPermissionsFor(role: (typeof STAFF_ROLES)[number]) {
  return [...ROLE_DEFAULT_PERMISSIONS[role]];
}

// Devolve a primeira mensagem legível ou null, para mostrar no formulário.
export function firstIssue(result: { success: false; error: z.ZodError }): string {
  return result.error.issues[0]?.message ?? "Dados inválidos.";
}
