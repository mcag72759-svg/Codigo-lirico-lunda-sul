import { NextRequest, NextResponse } from "next/server";

// The platform is publicly readable, like a social network.
// All private actions are authorised independently in their server-side API routes.
export function proxy(_request: NextRequest) {
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|sw.js|robots.txt|sitemap.xml|icons/).*)"],
};
