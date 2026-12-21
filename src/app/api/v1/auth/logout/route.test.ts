import { NextRequest } from "next/server";

import { beforeEach, describe, expect, it, vi } from "vitest";

import { POST } from "./route";

const ACCESS = "test_local_access_token";
const REFRESH = "test_local_refresh_token";

/** 로그인한 브라우저의 로그아웃 요청 */
function createLogoutRequest(): NextRequest {
  return new NextRequest("http://localhost:3000/api/v1/auth/logout", {
    method: "POST",
    headers: { cookie: `${ACCESS}=a; ${REFRESH}=r` },
  });
}

describe("POST /api/v1/auth/logout", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockReset();
  });

  it("업스트림 세션을 끝내고 쿠키를 지운다", async () => {
    fetchMock.mockResolvedValueOnce(Response.json({ code: 200, message: "OK", data: null }));

    const res = await POST(createLogoutRequest());

    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe("http://upstream.test/api/v1/auth/logout");
    expect(new Headers(init?.headers).get("authorization")).toBe("Bearer a");
    expect(JSON.parse(init?.body as string)).toEqual({ refreshToken: "r" });
    expect(res.status).toBe(200);
    expect(res.cookies.get(ACCESS)).toMatchObject({ value: "", maxAge: 0 });
    expect(res.cookies.get(REFRESH)).toMatchObject({ value: "", maxAge: 0 });
  });

  it("업스트림이 실패해도 쿠키는 지운다 — 사용자는 로그아웃을 눌렀다", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("fetch failed"));

    const res = await POST(createLogoutRequest());

    expect(res.status).toBe(200);
    expect(res.cookies.get(ACCESS)).toMatchObject({ value: "", maxAge: 0 });
  });
});
