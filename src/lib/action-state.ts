// Estado devolvido pelas Server Actions usadas em formulários (useActionState).
export type ActionState = { error?: string; success?: string } | undefined;

export function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { code?: string }).code === "23505";
}
