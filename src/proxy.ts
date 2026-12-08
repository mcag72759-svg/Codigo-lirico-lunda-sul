"import { NextRequest, NextResponse } from "next/server";

const OPEN_PREFIXES = [
  "/api",
  "/admin",
  "/artista",
  "/privacidade",
  "/termos",
];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (OPEN_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(prefix + "/"))) {
    return NextResponse.next();
  }

  // The cookie is an entry gate only; protected actions still validate the
  // hashed session against Neon in their server-side handlers.
  if (request.cookies.has("cl_artist_session")) return NextResponse.next();

  const destination = request.nextUrl.clone();
  destination.pathname = "/artista/cadastro";
  destination.search = "";
  return NextResponse.redirect(destination);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|sw.js|robots.txt|sitemap.xml|icons/).*)"],
};
