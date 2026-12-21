import { type NextRequest, NextResponse } from "next/server";

import { getCookieNames } from "@/shared/api/bff";
import { ROUTES } from "@/shared/config/routes";

/**
 * 페이지 접근 제어 (Next 16 에서 middleware.ts 를 대신한다)
 * - 로그인 안 함 → /login?next=<가려던 주소>
 * - 로그인 함 + /login → 홈
 * 토큰이 유효한지는 여기서 보지 않는다 — 쿠키가 있는지만 본다. 만료는 BFF 가 갱신하거나 쿠키를 지워 처리한다.
 */
export function proxy(req: NextRequest) {
  const { access, refresh } = getCookieNames();
  const loggedIn = req.cookies.has(access) || req.cookies.has(refresh);
  const isLoginPage = req.nextUrl.pathname === ROUTES.login;

  if (loggedIn && isLoginPage) {
    return NextResponse.redirect(new URL(ROUTES.home, req.url));
  }
  if (!loggedIn && !isLoginPage) {
    const loginUrl = new URL(ROUTES.login, req.url);
    loginUrl.searchParams.set("next", req.nextUrl.pathname + req.nextUrl.search);
    return NextResponse.redirect(loginUrl);
  }
  return NextResponse.next();
}

export const config = {
  // API(BFF 가 직접 401 을 낸다) · Next 정적 파일 · 확장자가 있는 정적 파일은 건너뛴다.
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpe?g|gif|webp|avif|ico|txt|xml|woff2?)$).*)",
  ],
};
