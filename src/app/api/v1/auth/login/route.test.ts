import { NextRequest } from "next/server";

import { beforeEach, describe, expect, it, vi } from "vitest";

import { POST } from "./route";

const ACCESS = "test_local_access_token";
const REFRESH = "test_local_refresh_token";

/** 로그인 폼 제출 */
function createLoginRequest(headers: Record<string, string> = {}): NextRequest {
  return new NextRequest("http://localhost:3000/api/v1/auth/login", {
    method: "POST",
    body: JSON.stringify({ email: "user@example.com", password: "pw" }),
    headers: { "content-type": "application/json", ...headers },
  });
}

describe("POST /api/v1/auth/login", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockReset();
  });

  it("토큰을 httpOnly 쿠키로만 심고, 응답 본문에는 싣지 않는다", async () => {
    fetchMock.mockResolvedValueOnce(
      Response.json({
        code: 200,
        message: "OK",
        data: { accessToken: "a", refreshToken: "r", expiresIn: 60, refreshExpiresIn: 120 },
      })
    );

    const res = await POST(createLoginRequest());
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body).toEqual({ code: 200, message: "OK", data: null });
    expect(JSON.stringify(body)).not.toContain('"a"');
    expect(res.cookies.get(ACCESS)).toMatchObject({ value: "a", httpOnly: true, maxAge: 60 });
    expect(res.cookies.get(REFRESH)).toMatchObject({ value: "r", httpOnly: true, maxAge: 120 });

    // 폼 값은 그대로 업스트림 로그인 API 로
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe("http://upstream.test/api/v1/auth/login");
    expect(JSON.parse(init?.body as string)).toEqual({ email: "user@example.com", password: "pw" });
  });

  it("업스트림이 거절하면 그 상태 · 문구를 그대로, 쿠키는 심지 않는다", async () => {
    fetchMock.mockResolvedValueOnce(
      Response.json({ code: 401, message: "비밀번호가 다릅니다.", data: null }, { status: 401 })
    );

    const res = await POST(createLoginRequest());

    expect(res.status).toBe(401);
    await expect(res.json()).resolves.toMatchObject({ message: "비밀번호가 다릅니다." });
    expect(res.cookies.get(ACCESS)).toBeUndefined();
  });

  it("200 인데 토큰이 없으면 502", async () => {
    fetchMock.mockResolvedValueOnce(Response.json({ code: 200, message: "OK", data: null }));

    const res = await POST(createLoginRequest());

    expect(res.status).toBe(502);
  });

  it("다른 출처에서 온 로그인 요청은 403", async () => {
    const res = await POST(createLoginRequest({ origin: "https://evil.example" }));

    expect(res.status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
