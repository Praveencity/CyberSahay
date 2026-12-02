import { NextResponse } from "next/server";
import { verifySession } from "./lib/auth";

// Redirect unsigned visitors before rendering protected pages. APIs verify access separately.
export function proxy(request) {
  const cookie = request.cookies.get("portal_session")?.value;
  const session = verifySession(cookie);
  if (session?.uid) {
    return NextResponse.next();
  }

  // Carry the requested page through login so the visitor can return to the same draft.
  const login = new URL("/login", request.url);
  login.searchParams.set(
    "next",
    request.nextUrl.pathname + request.nextUrl.search,
  );
  return NextResponse.redirect(login);
}

export const config = {
  matcher: ["/assistant", "/dashboard", "/profile", "/complaints/:path*"],
};
