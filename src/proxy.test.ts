import { NextRequest } from "next/server";

import { describe, expect, it } from "vitest";

import { proxy } from "@/proxy";

// vitest.config.mts 의 테스트 env(COOKIE_PREFIX=test, APP_ENV=local)에서 만들어지는 쿠키 이름
const ACCESS = "test_local_access_token";
const REFRESH = "test_local_refresh_token";

/** 브라우저의 페이지 요청 */
function createPageRequest(path: string, cookie?: string): NextRequest {
  return new NextRequest(`http://localhost:3000${path}`, {
    headers: cookie ? { cookie } : {},
  });
}

/** 리다이렉트 위치 */
function getRedirectUrl(res: Response): URL {
  const location = res.headers.get("location");
  expect(location).not.toBeNull();
  return new URL(location as string);
}

describe("proxy — 화면 접근 제어", () => {
  it("로그인 안 한 사용자는 가려던 경로를 next 에 담아 /login 으로", () => {
    const res = proxy(createPageRequest("/projects?tab=1"));
    const url = getRedirectUrl(res);

    expect(res.status).toBe(307);
    expect(url.pathname).toBe("/login");
    expect(url.searchParams.get("next")).toBe("/projects?tab=1");
  });

  it("로그인 안 한 사용자의 /login 은 통과", () => {
    const res = proxy(createPageRequest("/login"));

    expect(res.headers.get("location")).toBeNull();
  });

  it("로그인한 사용자가 /login 에 오면 홈으로", () => {
    const res = proxy(createPageRequest("/login", `${ACCESS}=token`));

    expect(getRedirectUrl(res).pathname).toBe("/");
  });

  it("refresh token 만 남아 있어도 로그인으로 본다 — access 만료는 BFF 가 갱신한다", () => {
    const res = proxy(createPageRequest("/projects", `${REFRESH}=token`));

    expect(res.headers.get("location")).toBeNull();
  });

  it("다른 환경의 쿠키는 로그인으로 보지 않는다", () => {
    const res = proxy(createPageRequest("/projects", "test_staging_access_token=token"));

    expect(getRedirectUrl(res).pathname).toBe("/login");
  });
});
