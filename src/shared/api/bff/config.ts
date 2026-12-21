// BFF 설정 — 서버 전용. 업스트림 주소 · 쿠키 이름 · 쿠키 옵션은 모두 환경 변수에서 온다.
import { getAppEnv } from "@/shared/config/env";

/** 업스트림 인증 API 경로 (/api/v1 아래) */
export const AUTH_PATHS = {
  login: ["auth", "login"],
  refresh: ["auth", "refresh"],
  logout: ["auth", "logout"],
} as const;

// 로그인 · 갱신 응답에 만료 시간이 없을 때만 쓰는 쿠키 수명(초)
const FALLBACK_ACCESS_MAX_AGE = 60 * 30;
const FALLBACK_REFRESH_MAX_AGE = 60 * 60 * 2;

/**
 * 업스트림 URL — BFF 경로 조각을 업스트림의 /api/v1 아래로 옮긴다
 * @param path 경로 조각 (예: ["users", "me"])
 * @param search 쿼리 문자열 (예: "?page=1")
 * @returns 업스트림 URL
 * @throws 조각에 `..` 가 섞여 /api/v1 밖으로 나갈 때
 */
export function createUpstreamUrl(path: readonly string[], search = ""): string {
  const upstream = process.env.API_UPSTREAM?.replace(/\/$/, "");
  if (!upstream) throw new Error("API_UPSTREAM 이 없습니다 (.env.example 참고).");

  // new URL(상대경로, base) 로 합치지 않는다 — `//다른호스트/…` 조각이 호스트를 바꾼다. 문자열로 이어 붙이고 경로만 검사한다.
  const base = `${upstream}/api/v1/`;
  const url = new URL(`${base}${path.join("/")}${search}`);
  if (!url.pathname.startsWith(new URL(base).pathname)) {
    throw new Error(`허용하지 않는 업스트림 경로: ${path.join("/")}`);
  }
  return url.href;
}

/** 인증 쿠키 이름 — 환경마다 다르게 해, 상위 도메인을 같이 쓰는 개발 · 스테이징 쿠키가 섞이지 않게 한다 */
export function getCookieNames() {
  const prefix = `${process.env.COOKIE_PREFIX || "app"}_${getAppEnv()}`;
  return { access: `${prefix}_access_token`, refresh: `${prefix}_refresh_token` };
}

/**
 * 인증 쿠키 옵션
 * @param kind 어느 토큰인지
 * @param maxAge 수명(초) — 없으면 기본값
 */
export function getCookieOptions(kind: "access" | "refresh", maxAge?: number) {
  return {
    // 브라우저 스크립트가 토큰을 읽지 못한다 — XSS 가 나도 토큰은 새지 않는다.
    httpOnly: true,
    // https 로 서비스할 때만 Secure. http(로컬 · IP 접속)에서 Secure 쿠키는 저장되지 않아 로그인이 깨진다.
    secure: (process.env.NEXT_PUBLIC_APP_ORIGIN ?? "").startsWith("https://"),
    sameSite: "lax",
    path: "/",
    domain: process.env.COOKIE_DOMAIN || undefined,
    maxAge: maxAge ?? (kind === "access" ? FALLBACK_ACCESS_MAX_AGE : FALLBACK_REFRESH_MAX_AGE),
  } as const;
}
