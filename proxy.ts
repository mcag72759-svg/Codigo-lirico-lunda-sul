import { NextResponse, type NextRequest } from "next/server";

function normalizedPrivatePath(): string | null {
  const value = process.env.ADMIN_PRIVATE_PATH?.trim();
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("..") || value.includes("?") || value.includes("#")) return null;
  return value.replace(/\/+$/, "");
}

export function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const privatePath = normalizedPrivatePath();

  if (privatePath) {
    if (path === privatePath) {
      return NextResponse.rewrite(new URL("/admin" + request.nextUrl.search, request.url));
    }
    if (path === privatePath + "/setup") {
      return NextResponse.rewrite(new URL("/configurar" + request.nextUrl.search, request.url));
    }
  }

  if (path === "/admin" || path.startsWith("/admin/") || path === "/configurar" || path.startsWith("/configurar/")) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/configurar/:path*", "/owner-console/:path*", "/admin", "/configurar", "/owner-console"],
};
