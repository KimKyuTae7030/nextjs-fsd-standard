// 쿠키 → Bearer 토큰 인증 프록시. 브라우저의 /api/v1/* 요청을 업스트림으로 넘긴다.
import type { NextRequest } from "next/server";

import { createUpstreamUrl } from "./config";
import { clearAuthCookies, readAuthTokens, setAuthCookies } from "./cookies";
import { refreshAuthTokens } from "./refresh";
import { errorResponse, toNextResponse } from "./response";

// 프록시 구간에서만 의미 있는 헤더 — 업스트림으로 넘기지 않는다
const HOP_BY_HOP = [
  "host",
  "connection",
  "keep-alive",
  "transfer-encoding",
  "upgrade",
  "te",
  "trailer",
  "proxy-authorization",
  "proxy-authenticate",
  "content-length",
];

function upstreamHeaders(req: NextRequest, accessToken: string | null) {
  const headers = new Headers(req.headers);
  HOP_BY_HOP.forEach((name) => headers.delete(name));
  // 브라우저 쿠키는 넘기지 않는다 — 토큰만 꺼내 Authorization 헤더로 바꾼다.
  headers.delete("cookie");
  if (accessToken) headers.set("authorization", `Bearer ${accessToken}`);
  return headers;
}

/**
 * 다른 사이트에서 온 변경 요청인지 (CSRF)
 * Origin 이 없으면 브라우저의 교차 출처 요청이 아니다(서버 · 스크립트 호출).
 * @param req 요청
 * @returns 막아야 하면 true
 */
export function isCrossSiteMutation(req: NextRequest): boolean {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return false;
  const origin = req.headers.get("origin");
  if (!origin) return false;
  const allowed = [req.nextUrl.origin];
  if (process.env.NEXT_PUBLIC_APP_ORIGIN) {
    allowed.push(new URL(process.env.NEXT_PUBLIC_APP_ORIGIN).origin);
  }
  return !allowed.includes(origin);
}

/**
 * 인증 프록시
 * 1. 쿠키의 access token 을 Authorization 헤더로 바꿔 업스트림에 보낸다.
 * 2. 401 이면 refresh token 으로 한 번만 갱신하고, 같은 요청을 다시 보낸다.
 * 3. 갱신에 성공하면 응답에 새 토큰 쿠키를 심는다.
 *
 * 쿠키는 세션이 끝난 것이 확인됐을 때만 지운다. 갱신이 서버 오류로 실패하면 502 — 화면은 오류만 보여 주고 세션은 남는다.
 * (401 을 내리면 브라우저가 곧장 로그인 화면으로 보낸다.)
 * @param req 브라우저 요청
 * @param path /api/v1 뒤 경로 조각
 */
export async function proxyWithAuth(req: NextRequest, path: string[]) {
  if (isCrossSiteMutation(req)) return errorResponse(403);

  let url: string;
  try {
    url = createUpstreamUrl(path, req.nextUrl.search);
  } catch {
    return errorResponse(400);
  }

  const { accessToken, refreshToken } = readAuthTokens(req);
  if (!accessToken && !refreshToken) return errorResponse(401);

  // 요청 본문은 한 번만 읽을 수 있는 스트림 — 401 뒤 다시 보내려고 미리 버퍼에 담는다.
  const body = ["GET", "HEAD"].includes(req.method) ? undefined : await req.arrayBuffer();
  const send = (token: string | null) =>
    fetch(url, {
      method: req.method,
      headers: upstreamHeaders(req, token),
      body,
      cache: "no-store",
      redirect: "manual",
      // 브라우저가 요청을 끊으면 업스트림 요청도 끊는다.
      signal: req.signal,
    });

  try {
    const first = await send(accessToken);
    if (first.status !== 401 || !refreshToken) {
      const res = await toNextResponse(first);
      // 갱신할 수 없는 401 — 남은 쿠키를 지워야 proxy.ts 가 로그인 상태로 오인하지 않는다.
      if (first.status === 401) clearAuthCookies(res);
      return res;
    }

    const outcome = await refreshAuthTokens(refreshToken);
    if (outcome.status === "unavailable") return errorResponse(502);
    if (outcome.status === "expired") {
      const res = errorResponse(401);
      clearAuthCookies(res);
      return res;
    }

    const retry = await send(outcome.tokens.accessToken);
    const res = await toNextResponse(retry);
    // 새 토큰으로도 401 이면 이 계정이 권한이 없는 것 — 쿠키를 다시 심으면 401 이 끝없이 반복된다.
    if (retry.status === 401) clearAuthCookies(res);
    else setAuthCookies(res, outcome.tokens);
    return res;
  } catch {
    return errorResponse(502);
  }
}
