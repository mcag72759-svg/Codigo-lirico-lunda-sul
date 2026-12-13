// Protege os endpoints de rotas (uploads) contra pedidos vindos de outros sites.
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  return origin === new URL(request.url).origin;
}
