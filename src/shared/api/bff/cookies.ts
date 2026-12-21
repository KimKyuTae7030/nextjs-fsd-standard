// 인증 토큰 쿠키 읽기 · 쓰기 · 지우기 — 토큰은 httpOnly 쿠키에만 있고 브라우저 코드는 만지지 않는다.
import type { NextRequest, NextResponse } from "next/server";

import { getCookieNames, getCookieOptions } from "./config";

/** 업스트림 로그인 · 갱신 응답의 data */
export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  /** access token 수명(초) */
  expiresIn?: number;
  /** refresh token 수명(초) */
  refreshExpiresIn?: number;
}

/**
 * 요청 쿠키에서 토큰을 읽는다
 * @param req BFF 로 들어온 요청
 */
export function readAuthTokens(req: NextRequest) {
  const names = getCookieNames();
  return {
    accessToken: req.cookies.get(names.access)?.value ?? null,
    refreshToken: req.cookies.get(names.refresh)?.value ?? null,
  };
}

/**
 * 응답에 토큰 쿠키를 심는다 (로그인 · 갱신 성공)
 * @param res 브라우저로 나갈 응답
 * @param tokens 새 토큰
 */
export function setAuthCookies(res: NextResponse, tokens: AuthTokens) {
  const names = getCookieNames();
  res.cookies.set(names.access, tokens.accessToken, getCookieOptions("access", tokens.expiresIn));
  res.cookies.set(
    names.refresh,
    tokens.refreshToken,
    getCookieOptions("refresh", tokens.refreshExpiresIn)
  );
}

/**
 * 토큰 쿠키를 지운다 (로그아웃 · 세션 만료 확인)
 * @param res 브라우저로 나갈 응답
 */
export function clearAuthCookies(res: NextResponse) {
  const names = getCookieNames();
  res.cookies.set(names.access, "", getCookieOptions("access", 0));
  res.cookies.set(names.refresh, "", getCookieOptions("refresh", 0));
}
