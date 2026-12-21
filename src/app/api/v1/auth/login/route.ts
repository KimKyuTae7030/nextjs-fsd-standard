import { type NextRequest, NextResponse } from "next/server";

import {
  AUTH_PATHS,
  type AuthTokens,
  createUpstreamUrl,
  errorResponse,
  isCrossSiteMutation,
  setAuthCookies,
} from "@/shared/api/bff";
import type { ApiResponse } from "@/shared/api/types";

/** 로그인 — 업스트림이 준 토큰을 httpOnly 쿠키로만 심는다. 응답 본문에는 토큰을 싣지 않는다. */
export async function POST(req: NextRequest) {
  if (isCrossSiteMutation(req)) return errorResponse(403);

  try {
    const upstream = await fetch(createUpstreamUrl(AUTH_PATHS.login), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: await req.text(),
      cache: "no-store",
    });
    const body = (await upstream.json().catch(() => null)) as ApiResponse<AuthTokens> | null;
    const tokens = body?.data;

    if (!upstream.ok || !tokens?.accessToken || !tokens.refreshToken) {
      return errorResponse(upstream.ok ? 502 : upstream.status, body?.message);
    }

    const res = NextResponse.json<ApiResponse>({ code: 200, message: "OK", data: null });
    setAuthCookies(res, tokens);
    return res;
  } catch {
    return errorResponse(502);
  }
}
