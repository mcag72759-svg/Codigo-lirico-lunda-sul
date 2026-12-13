import "server-only";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getDb } from "@/db/client";
import { staff } from "@/db/schema";
import type { StaffPermission } from "@/lib/constants";
import { getCurrentUser, type CurrentUser } from "./session";

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/entrar");
  return user;
}

export type StaffMember = { userId: string; role: string; permissions: string[] };

export const getStaffMember = cache(async (userId: string): Promise<StaffMember | null> => {
  const [row] = await getDb()
    .select({ userId: staff.userId, role: staff.role, permissions: staff.permissions })
    .from(staff)
    .where(eq(staff.userId, userId))
    .limit(1);
  return row ?? null;
});

export function can(member: StaffMember | null, permission: StaffPermission): boolean {
  return Boolean(member?.permissions.includes(permission));
}

// Páginas e ações de administração: sem a permissão certa, volta ao início.
export async function requireStaff(permission: StaffPermission) {
  const user = await requireUser();
  const member = await getStaffMember(user.id);
  if (!can(member, permission) || !member) redirect("/");
  return { user, member };
}
