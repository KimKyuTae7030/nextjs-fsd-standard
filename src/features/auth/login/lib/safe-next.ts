import { ROUTES } from "@/shared/config/routes";

/**
 * 로그인 뒤 돌아갈 주소 — 이 앱 안의 경로만 허용한다 (오픈 리다이렉트 방지)
 * `//evil.com` · `/\evil.com` 은 브라우저가 다른 호스트로 읽는다.
 * @param next ?next= 값
 * @returns 안전한 경로, 아니면 홈
 */
export function safeNext(next: string | null): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) {
    return ROUTES.home;
  }
  return next;
}
