import { type NextRequest, NextResponse } from "next/server";

import {
  AUTH_PATHS,
  clearAuthCookies,
  createUpstreamUrl,
  errorResponse,
  isCrossSiteMutation,
  readAuthTokens,
} from "@/shared/api/bff";
import type { ApiResponse } from "@/shared/api/types";

/** 로그아웃 — 업스트림 세션 종료는 시도만 하고, 실패해도 쿠키는 지운다(사용자가 로그아웃을 눌렀다). */
export async function POST(req: NextRequest) {
  if (isCrossSiteMutation(req)) return errorResponse(403);

  const { accessToken, refreshToken } = readAuthTokens(req);
  if (refreshToken) {
    try {
      await fetch(createUpstreamUrl(AUTH_PATHS.logout), {
        method: "POST",
        headers: {
          "content-type": "application/json",
          ...(accessToken && { authorization: `Bearer ${accessToken}` }),
        },
        body: JSON.stringify({ refreshToken }),
        cache: "no-store",
      });
    } catch {
      // 업스트림이 실패해도 아래에서 쿠키는 지운다.
    }
  }

  const res = NextResponse.json<ApiResponse>({ code: 200, message: "OK", data: null });
  clearAuthCookies(res);
  return res;
}
