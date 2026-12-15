import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";

const INTERNAL_ADMIN_HEADER = "x-clls-private-admin";

function normalizedPrivatePath(): string | null {
  const value = process.env.ADMIN_PRIVATE_PATH?.trim();
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("..") || value.includes("?") || value.includes("#")) return null;
  return value.replace(/\/+$/, "");
}

function internalGate(path: string): string | null {
  const secret = process.env.SETUP_TOKEN?.trim();
  if (!secret || secret.length < 32) return null;
  return createHmac("sha256", secret).update("codigo-lirico:private-admin:" + path).digest("hex");
}

function hasValidGate(request: NextRequest, expected: string | null): boolean {
  const received = request.headers.get(INTERNAL_ADMIN_HEADER);
  if (!expected || !received) return false;
  const a = Buffer.from(received);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const privatePath = normalizedPrivatePath();
  const isPrivateEntry = Boolean(privatePath && (path === privatePath || path === privatePath + "/setup"));
  const isInternalRoute =
    path === "/admin" || path.startsWith("/admin/") ||
    path === "/configurar" || path.startsWith("/configurar/");

  // Skip normal pages and static requests; only inspect the configured private URL and protected internals.
  if (!isPrivateEntry && !isInternalRoute) return NextResponse.next();

  const gate = privatePath ? internalGate(privatePath) : null;

  if (privatePath && gate && (path === privatePath || path === privatePath + "/setup")) {
    const headers = new Headers(request.headers);
    headers.set(INTERNAL_ADMIN_HEADER, gate);
    const destination = path === privatePath ? "/admin" : "/configurar";
    return NextResponse.rewrite(
      new URL(destination + request.nextUrl.search, request.url),
      { request: { headers } },
    );
  }

  if (path === "/admin" || path.startsWith("/admin/") || path === "/configurar" || path.startsWith("/configurar/")) {
    if (hasValidGate(request, gate)) {
      const headers = new Headers(request.headers);
      headers.delete(INTERNAL_ADMIN_HEADER);
      return NextResponse.next({ request: { headers } });
    }
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.next();
}

export const config = {
  // ADMIN_PRIVATE_PATH is an environment value and cannot be embedded in a static matcher.
  // Match application routes, while excluding Next.js assets and public static files.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|manifest.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff2?|css|js|map)$).*)"],
};
