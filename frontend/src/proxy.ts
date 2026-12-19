import { NextRequest, NextResponse } from "next/server";

// Resolve the document language before rendering so crawlers and assistive
// technology receive the correct lang/dir attributes in the initial HTML.
export function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const locale = pathname === "/learn" || pathname.startsWith("/learn/") || pathname.startsWith("/en/")
    ? "en"
    : "fa";
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-bioaiflow-locale", locale);
  return NextResponse.next({ request: { headers: requestHeaders } });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml)$).*)"],
};
