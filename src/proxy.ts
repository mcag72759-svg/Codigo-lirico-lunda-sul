import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";

const INTERNAL_ADMIN_HEADER = "x-clls-private-admin";

function normalizedPrivatePath(): string | null {
  const value = process.env.ADMIN_PRIVATE_PATH?.trim();
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("..") || value.includes("?") || value.includes("#")) return null;
  return value.replace(/\/+$/, "");
}

function normalizedPrivateHost(): string | null {
  const value = process.env.ADMIN_PRIVATE_HOST?.trim().toLowerCase();
  return value && /^[a-z0-9.-]+$/.test(value) ? value : null;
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

function withInternalGate(request: NextRequest, gate: string): Headers {
  const headers = new Headers(request.headers);
  headers.set(INTERNAL_ADMIN_HEADER, gate);
  return headers;
}

export function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const privatePath = normalizedPrivatePath();
  const privateHost = normalizedPrivateHost();
  const isAdminHost = Boolean(privateHost && request.nextUrl.hostname.toLowerCase() === privateHost);
  const isPrivateEntry = Boolean(privatePath && (path === privatePath || path === privatePath + "/setup"));
  const isInternalRoute =
    path === "/admin" || path.startsWith("/admin/") ||
    path === "/configurar" || path.startsWith("/configurar/");
  const gate = privatePath ? internalGate(privatePath) : null;

  // On the dedicated administration hostname, the clean root URL opens the
  // protected admin route. The page still requires a valid user and staff role.
  if (isAdminHost && gate && (path === "/" || path === "/admin" || path.startsWith("/admin/"))) {
    const headers = withInternalGate(request, gate);
    if (path === "/") {
      return NextResponse.rewrite(
        new URL("/admin" + request.nextUrl.search, request.url),
        { request: { headers } },
      );
    }
    return NextResponse.next({ request: { headers } });
  }

  // The private setup entry is only accepted on the dedicated host in production.
  // Preview deployments without ADMIN_PRIVATE_HOST retain their private-path flow.
  if (privatePath && gate && isPrivateEntry && (!privateHost || isAdminHost)) {
    const headers = withInternalGate(request, gate);
    const destination = path === privatePath ? "/admin" : "/configurar";
    return NextResponse.rewrite(
      new URL(destination + request.nextUrl.search, request.url),
      { request: { headers } },
    );
  }

  // Only the login and account-recovery screens are exposed on the admin host.
  if (isAdminHost && (path === "/entrar" || path === "/recuperar-conta")) {
    return NextResponse.next();
  }

  // Never serve the public social site or un-gated admin internals on the admin hostname.
  if (isAdminHost) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // On production, the old secret path must not expose administration on the public hostname.
  if (privateHost && isPrivateEntry) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Preview environments keep the legacy gated route; production blocks direct internal paths.
  if (isInternalRoute) {
    if (!privateHost && hasValidGate(request, gate)) {
      const headers = new Headers(request.headers);
      headers.delete(INTERNAL_ADMIN_HEADER);
      return NextResponse.next({ request: { headers } });
    }
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|manifest.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff2?|css|js|map)$).*)"],
};
