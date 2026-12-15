"use server";

import { and, eq, isNull, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb } from "@/db/client";
import { comments, posts, reports, sessions, staff, users, warnings } from "@/db/schema";
import { isUniqueViolation, type ActionState } from "@/lib/action-state";
import { getStaffMember, requireStaff } from "@/lib/auth/guards";
import { clientIp } from "@/lib/auth/session";
import { writeAudit } from "@/lib/audit";
import { type StaffPermission } from "@/lib/constants";
import { notify } from "@/lib/notify";
import { setSiteMode, type SiteMode } from "@/lib/site-mode";
import { hashIp, hashPassword, verifyPassword } from "@/lib/security/crypto";
import { parseContact } from "@/lib/normalize";
import { generateUsername } from "@/lib/auth/username";
import { defaultPermissionsFor, firstIssue, miniAdminCreateSchema, staffGrantSchema, warningSchema } from "@/lib/validation";

async function actorIp(): Promise<string> {
  return hashIp(await clientIp());
}

// Atos críticos pedem a palavra-passe outra vez, para não ficarem à mercê de uma sessão deixada aberta.
async function confirmPassword(userId: string, password: string): Promise<boolean> {
  const [row] = await getDb()
    .select({ passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  if (!row || !password) return false;
  return verifyPassword(password, row.passwordHash);
}

export async function setUserStatusAction(userId: string, action: "suspender" | "reativar", days: number): Promise<void> {
  const { user } = await requireStaff("gerir_utilizadores");
  if (userId === user.id) return;
  if ((await getStaffMember(userId))?.role === "proprietario") return;

  const db = getDb();
  const [target] = await db.select({ status: users.status }).from(users).where(eq(users.id, userId)).limit(1);
  if (!target || target.status === "removido") return;
  if (action === "suspender") {
    const until = Number.isFinite(days) && days > 0 ? new Date(Date.now() + days * 24 * 60 * 60 * 1000) : null;
    await db.update(users).set({ status: "suspenso", suspendedUntil: until, updatedAt: new Date() }).where(eq(users.id, userId));
  } else {
    await db.update(users).set({ status: "ativo", suspendedUntil: null, updatedAt: new Date() }).where(eq(users.id, userId));
  }

  await writeAudit({
    actorId: user.id,
    action: action === "suspender" ? "utilizador.suspender" : "utilizador.reativar",
    targetType: "utilizador",
    targetId: userId,
    details: { dias: days > 0 ? days : null },
    ipHash: await actorIp(),
  });
  revalidatePath("/admin");
}

export async function verifyUserAction(userId: string, verified: boolean): Promise<void> {
  const { user } = await requireStaff("gerir_utilizadores");
  const [target] = await getDb().select({ status: users.status }).from(users).where(eq(users.id, userId)).limit(1);
  if (!target || target.status === "removido") return;
  await getDb().update(users).set({ verified, updatedAt: new Date() }).where(eq(users.id, userId));
  await writeAudit({
    actorId: user.id,
    action: verified ? "utilizador.verificar" : "utilizador.retirar_selo",
    targetType: "utilizador",
    targetId: userId,
    ipHash: await actorIp(),
  });
  revalidatePath("/admin");
}

export async function warnUserAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { user } = await requireStaff("gerir_utilizadores");
  const parsed = warningSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed) };
  if (parsed.data.userId === user.id) return { error: "Não pode avisar a própria conta." };
  const [target] = await getDb().select({ status: users.status }).from(users).where(eq(users.id, parsed.data.userId)).limit(1);
  if (!target || target.status === "removido") return { error: "A conta não existe ou já foi removida." };

  await getDb().insert(warnings).values({ userId: parsed.data.userId, issuedBy: user.id, reason: parsed.data.reason });
  await notify({
    recipientId: parsed.data.userId,
    actorId: user.id,
    kind: "aviso",
    body: "A equipa enviou-lhe um aviso sobre a sua conta. Consulte as regras da comunidade.",
    href: "/ajuda",
  });
  await writeAudit({
    actorId: user.id,
    action: "utilizador.avisar",
    targetType: "utilizador",
    targetId: parsed.data.userId,
    details: { motivo: parsed.data.reason },
    ipHash: await actorIp(),
  });
  revalidatePath("/admin");
  return { success: "Aviso registado e enviado à pessoa." };
}

// Remoção lógica de uma conta: corta o acesso, revoga sessões e retira o conteúdo do espaço público.
export async function removeUserAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { user } = await requireStaff("gerir_utilizadores");
  const userId = String(formData.get("userId") ?? "").trim();
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(userId)) {
    return { error: "Conta inválida." };
  }
  if (userId === user.id) return { error: "Não pode remover a própria conta." };
  if (!(await confirmPassword(user.id, String(formData.get("confirmacao") ?? "")))) {
    return { error: "Confirme a sua palavra-passe para remover a conta." };
  }

  const targetStaff = await getStaffMember(userId);
  if (targetStaff?.role === "proprietario") {
    return { error: "A conta do proprietário não pode ser removida por esta acção." };
  }

  const [target] = await getDb()
    .select({ id: users.id, status: users.status })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  if (!target) return { error: "Utilizador não encontrado." };
  if (target.status === "removido") return { success: "Esta conta já estava removida." };

  const now = new Date();
  await getDb().transaction(async (tx) => {
    await tx.update(users)
      .set({ status: "removido", suspendedUntil: null, updatedAt: now })
      .where(eq(users.id, userId));
    await tx.update(sessions)
      .set({ revokedAt: now })
      .where(and(eq(sessions.userId, userId), isNull(sessions.revokedAt)));
    await tx.update(posts)
      .set({ status: "removido", updatedAt: now })
      .where(eq(posts.authorId, userId));
    await tx.update(comments)
      .set({ status: "removido", updatedAt: now })
      .where(eq(comments.authorId, userId));
    await tx.delete(staff).where(eq(staff.userId, userId));
  });

  await writeAudit({
    actorId: user.id,
    action: "utilizador.remover",
    targetType: "utilizador",
    targetId: userId,
    details: { conteudo_ocultado: true, sessoes_revogadas: true },
    ipHash: await actorIp(),
  });
  revalidatePath("/", "layout");
  revalidatePath("/admin");
  return { success: "Conta removida do serviço; sessões terminadas e publicações/comentários retirados do espaço público." };
}

// Vigilância: a equipa pode ocultar, repor ou remover qualquer publicação.
export async function setPostStatusAction(postId: string, status: "publicado" | "oculto" | "removido"): Promise<void> {
  const { user } = await requireStaff("moderar_conteudo");
  await getDb().update(posts).set({ status, updatedAt: new Date() }).where(eq(posts.id, postId));
  await writeAudit({
    actorId: user.id,
    action: `publicacao.${status}`,
    targetType: "publicacao",
    targetId: postId,
    ipHash: await actorIp(),
  });
  revalidatePath("/", "layout");
  revalidatePath("/admin");
}

export async function resolveReportAction(reportId: string, status: "em_analise" | "resolvida" | "rejeitada"): Promise<void> {
  const { user } = await requireStaff("moderar_conteudo");
  const final = status !== "em_analise";
  await getDb()
    .update(reports)
    .set({
      status,
      resolvedBy: final ? user.id : null,
      resolvedAt: final ? new Date() : null,
    })
    .where(eq(reports.id, reportId));
  await writeAudit({
    actorId: user.id,
    action: "denuncia.estado",
    targetType: "denuncia",
    targetId: reportId,
    details: { estado: status },
    ipHash: await actorIp(),
  });
  revalidatePath("/admin");
}

// Criação de mini-administradores: conta real + credenciais próprias, sempre com permissões limitadas.
export async function createMiniAdminAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { user, member } = await requireStaff("gerir_equipa");
  const parsed = miniAdminCreateSchema.safeParse({
    displayName: formData.get("displayName"),
    contact: formData.get("contact"),
    password: formData.get("password"),
    permissions: formData.getAll("permissions").map(String),
  });
  if (!parsed.success) return { error: firstIssue(parsed) };

  const contact = parseContact(parsed.data.contact);
  if (!contact) return { error: "Indique um e-mail válido ou um telemóvel angolano válido." };

  const granted: StaffPermission[] = parsed.data.permissions.length > 0
    ? parsed.data.permissions
    : member.permissions.includes("moderar_conteudo") ? ["moderar_conteudo"] : [];
  if (granted.length === 0) return { error: "Seleccione pelo menos uma permissão para o mini-administrador." };
  if (granted.some((permission) => !member.permissions.includes(permission))) {
    return { error: "Não pode atribuir permissões que não tem." };
  }
  if (!(await confirmPassword(user.id, String(formData.get("confirmacao") ?? "")))) {
    return { error: "Confirme a sua palavra-passe para criar a conta." };
  }

  const passwordHash = await hashPassword(parsed.data.password);
  let createdUserId: string;
  try {
    createdUserId = await getDb().transaction(async (tx) => {
      const [created] = await tx.insert(users).values({
        username: generateUsername(parsed.data.displayName),
        displayName: parsed.data.displayName,
        email: contact.kind === "email" ? contact.value : null,
        phone: contact.kind === "phone" ? contact.value : null,
        passwordHash,
        accountType: "visitante",
      }).returning({ id: users.id });

      await tx.insert(staff).values({
        userId: created.id,
        role: "moderador",
        permissions: granted,
        grantedBy: user.id,
      });
      return created.id;
    });
  } catch (error) {
    if (isUniqueViolation(error)) return { error: "Já existe uma conta com esse telemóvel ou e-mail." };
    throw error;
  }

  await writeAudit({
    actorId: user.id,
    action: "equipa.criar_mini_administrador",
    targetType: "utilizador",
    targetId: createdUserId,
    details: { funcao: "moderador", permissoes: granted, tipo_contacto: contact.kind },
    ipHash: await actorIp(),
  });
  await notify({
    recipientId: createdUserId,
    actorId: null,
    kind: "sistema",
    body: "A sua conta de mini-administrador do Código Lírico foi criada. Entre com o contacto e a palavra-passe definidos pela equipa.",
  });
  revalidatePath("/admin");
  revalidatePath("/", "layout");
  return { success: "Mini-administrador criado. O acesso usa o telemóvel/e-mail e a palavra-passe definidos." };
}

// Dar permissões: nunca mais do que as que quem atribui tem; só o proprietário cria proprietários.
export async function grantStaffAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { user, member } = await requireStaff("gerir_equipa");
  const parsed = staffGrantSchema.safeParse({
    username: formData.get("username"),
    role: formData.get("role"),
    permissions: formData.getAll("permissions").map(String),
  });
  if (!parsed.success) return { error: firstIssue(parsed) };
  const { username, role } = parsed.data;

  if (role === "proprietario" && member.role !== "proprietario") {
    return { error: "Só o proprietário pode criar outro proprietário." };
  }
  const granted: StaffPermission[] = parsed.data.permissions.length > 0 ? parsed.data.permissions : defaultPermissionsFor(role);
  if (granted.some((permission) => !member.permissions.includes(permission))) {
    return { error: "Não pode atribuir permissões que não tem." };
  }
  if (!(await confirmPassword(user.id, String(formData.get("confirmacao") ?? "")))) {
    return { error: "Confirme a sua palavra-passe para continuar." };
  }

  const [target] = await getDb()
    .select({ id: users.id })
    .from(users)
    .where(and(sql`lower(${users.username}) = ${username}`, eq(users.status, "ativo")))
    .limit(1);
  if (!target) return { error: "Utilizador não encontrado ou inativo." };
  if (target.id === user.id) return { error: "Não pode alterar as suas próprias permissões." };

  const current = await getStaffMember(target.id);
  if (current?.role === "proprietario" && member.role !== "proprietario") {
    return { error: "Só o proprietário pode alterar outro proprietário." };
  }

  await getDb()
    .insert(staff)
    .values({ userId: target.id, role, permissions: granted, grantedBy: user.id })
    .onConflictDoUpdate({ target: staff.userId, set: { role, permissions: granted, grantedBy: user.id } });

  await writeAudit({
    actorId: user.id,
    action: "equipa.conceder",
    targetType: "utilizador",
    targetId: target.id,
    details: { funcao: role, permissoes: granted },
    ipHash: await actorIp(),
  });
  revalidatePath("/admin");
  return { success: "Permissões atualizadas." };
}

export async function revokeStaffAction(userId: string): Promise<void> {
  const { user, member } = await requireStaff("gerir_equipa");
  if (userId === user.id) return;
  const current = await getStaffMember(userId);
  if (!current) return;
  if (current.role === "proprietario" && member.role !== "proprietario") return;

  await getDb().delete(staff).where(eq(staff.userId, userId));
  await writeAudit({
    actorId: user.id,
    action: "equipa.remover",
    targetType: "utilizador",
    targetId: userId,
    details: { funcao_anterior: current.role },
    ipHash: await actorIp(),
  });
  revalidatePath("/admin");
}

// Suspender o site para reconstrução: exige a permissão "gerir_site" e a palavra-passe.
export async function setSiteModeAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { user } = await requireStaff("gerir_site");
  const mode: SiteMode = formData.get("modo") === "manutencao" ? "manutencao" : "ativo";

  if (!(await confirmPassword(user.id, String(formData.get("confirmacao") ?? "")))) {
    return { error: "Palavra-passe incorreta. Nada foi alterado." };
  }

  await setSiteMode(mode, user.id);
  await writeAudit({
    actorId: user.id,
    action: "site.modo",
    targetType: "site",
    targetId: "site",
    details: { modo: mode },
    ipHash: await actorIp(),
  });
  revalidatePath("/", "layout");
  return { success: mode === "manutencao" ? "Site suspenso para manutenção." : "Site reativado." };
}
