// access token 갱신 — 결과를 셋으로 나눈다. "모른다"를 "만료"로 다루면 멀쩡한 세션이 로그아웃된다.
import type { ApiResponse } from "@/shared/api/types";

import { AUTH_PATHS, createUpstreamUrl } from "./config";
import type { AuthTokens } from "./cookies";

/**
 * - refreshed: 새 토큰을 받았다
 * - expired: 인증 서버가 refresh token 을 거절했다 → 세션이 실제로 끝났다. 쿠키를 지운다.
 * - unavailable: 업스트림 5xx · 타임아웃 · 연결 실패 → 세션이 살아 있는지 모른다. 쿠키를 그대로 둔다.
 */
export type RefreshOutcome =
  { status: "refreshed"; tokens: AuthTokens } | { status: "expired" } | { status: "unavailable" };

// 인증 서버가 refresh token 을 거절할 때의 상태
const REJECTED = new Set([400, 401, 403]);

/**
 * refresh token 으로 새 토큰을 받는다
 * @param refreshToken 쿠키의 refresh token
 */
export async function refreshAuthTokens(refreshToken: string): Promise<RefreshOutcome> {
  let res: Response;
  try {
    res = await fetch(createUpstreamUrl(AUTH_PATHS.refresh), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ refreshToken }),
      cache: "no-store",
    });
  } catch {
    return { status: "unavailable" };
  }

  if (REJECTED.has(res.status)) return { status: "expired" };
  if (!res.ok) return { status: "unavailable" };

  const body = (await res.json().catch(() => null)) as ApiResponse<AuthTokens> | null;
  const tokens = body?.data;
  // 200 인데 토큰이 없으면 백엔드 결함이지 세션 만료가 아니다.
  if (!tokens?.accessToken || !tokens.refreshToken) return { status: "unavailable" };

  return { status: "refreshed", tokens };
}
