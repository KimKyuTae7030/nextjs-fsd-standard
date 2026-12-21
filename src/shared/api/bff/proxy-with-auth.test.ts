import { NextRequest, type NextResponse } from "next/server";

import { beforeEach, describe, expect, it, vi } from "vitest";

import { proxyWithAuth } from "./proxy-with-auth";

// vitest.config.mts 의 테스트 env(COOKIE_PREFIX=test, APP_ENV=local)에서 만들어지는 쿠키 이름
const ACCESS = "test_local_access_token";
const REFRESH = "test_local_refresh_token";

const UPSTREAM_USERS = "http://upstream.test/api/v1/users?page=1";
const UPSTREAM_REFRESH = "http://upstream.test/api/v1/auth/refresh";

/** { code, message, data } 본문의 가짜 업스트림 응답 */
function jsonResponse(status: number, data: unknown = null, headers: HeadersInit = {}): Response {
  return new Response(JSON.stringify({ code: status, message: "upstream", data }), {
    status,
    headers: { "content-type": "application/json", ...headers },
  });
}

/** 갱신 성공 응답 */
function refreshOk(): Response {
  return jsonResponse(200, {
    accessToken: "new-access",
    refreshToken: "new-refresh",
    expiresIn: 3600,
    refreshExpiresIn: 7200,
  });
}

/** 브라우저 → BFF 요청 (토큰은 쿠키로) */
function createRequest(
  cookies: Record<string, string>,
  init: { method?: string; body?: BodyInit; headers?: Record<string, string> } = {}
): NextRequest {
  const cookie = Object.entries(cookies)
    .map(([name, value]) => `${name}=${value}`)
    .join("; ");

  return new NextRequest("http://localhost:3000/api/v1/users?page=1", {
    method: init.method ?? "GET",
    body: init.body,
    headers: { ...init.headers, ...(cookie ? { cookie } : {}) },
  });
}

/** 인증 쿠키 둘이 지워졌는지(maxAge 0) */
function expectAuthCookiesCleared(res: NextResponse): void {
  for (const name of [ACCESS, REFRESH]) {
    expect(res.cookies.get(name)).toMatchObject({ value: "", maxAge: 0 });
  }
}

describe("proxyWithAuth", () => {
  const fetchMock = vi.fn<typeof fetch>();

  /** n번째 fetch 호출의 URL · 헤더 · 본문 */
  function getCall(index: number): { url: string; headers: Headers; body: unknown } {
    const [url, init] = fetchMock.mock.calls[index];
    return { url: String(url), headers: new Headers(init?.headers), body: init?.body };
  }

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockReset();
  });

  it("토큰이 하나도 없으면 업스트림을 부르지 않고 401", async () => {
    const res = await proxyWithAuth(createRequest({}), ["users"]);

    expect(res.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("쿠키 대신 Bearer 헤더로 인증하고, 응답은 그대로 전달한다", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, { id: 1 }));

    const res = await proxyWithAuth(
      createRequest({ [ACCESS]: "access-1" }, { headers: { "x-custom": "keep" } }),
      ["users"]
    );

    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ code: 200, message: "upstream", data: { id: 1 } });

    const call = getCall(0);
    expect(call.url).toBe(UPSTREAM_USERS);
    expect(call.headers.get("authorization")).toBe("Bearer access-1");
    // 브라우저 쿠키(토큰 원문)는 업스트림에 넘기지 않는다.
    expect(call.headers.get("cookie")).toBeNull();
    expect(call.headers.get("x-custom")).toBe("keep");
  });

  it("401 → 갱신 성공 → 같은 본문으로 다시 보내고 새 토큰 쿠키를 심는다", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse(401))
      .mockResolvedValueOnce(refreshOk())
      .mockResolvedValueOnce(jsonResponse(200, { saved: true }));

    const res = await proxyWithAuth(
      createRequest(
        { [ACCESS]: "expired", [REFRESH]: "refresh-1" },
        {
          method: "POST",
          body: JSON.stringify({ name: "hi" }),
          headers: { "content-type": "application/json" },
        }
      ),
      ["users"]
    );

    expect(res.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(getCall(1).url).toBe(UPSTREAM_REFRESH);
    expect(JSON.parse(getCall(1).body as string)).toEqual({ refreshToken: "refresh-1" });

    // 요청 본문은 한 번만 읽히는 스트림 — 미리 버퍼에 담아 두었다가 같은 내용으로 다시 보낸다.
    const retry = getCall(2);
    expect(retry.headers.get("authorization")).toBe("Bearer new-access");
    expect(new TextDecoder().decode(retry.body as ArrayBuffer)).toBe(
      JSON.stringify({ name: "hi" })
    );

    expect(res.cookies.get(ACCESS)).toMatchObject({
      value: "new-access",
      httpOnly: true,
      maxAge: 3600,
    });
    expect(res.cookies.get(REFRESH)).toMatchObject({ value: "new-refresh", maxAge: 7200 });
  });

  it("갱신을 인증 서버가 거절하면 401 과 함께 쿠키를 지운다", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(401)).mockResolvedValueOnce(jsonResponse(401));

    const res = await proxyWithAuth(createRequest({ [ACCESS]: "a", [REFRESH]: "r" }), ["users"]);

    expect(res.status).toBe(401);
    expectAuthCookiesCleared(res);
  });

  it("갱신이 서버 오류면 502 — 세션이 살아 있는지 모르므로 쿠키를 그대로 둔다", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(401)).mockResolvedValueOnce(jsonResponse(500));

    const res = await proxyWithAuth(createRequest({ [ACCESS]: "a", [REFRESH]: "r" }), ["users"]);

    expect(res.status).toBe(502);
    expect(res.cookies.get(ACCESS)).toBeUndefined();
    expect(res.cookies.get(REFRESH)).toBeUndefined();
  });

  it("갱신 요청이 연결 실패여도 502, 쿠키는 그대로", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse(401))
      .mockRejectedValueOnce(new TypeError("fetch failed"));

    const res = await proxyWithAuth(createRequest({ [ACCESS]: "a", [REFRESH]: "r" }), ["users"]);

    expect(res.status).toBe(502);
    expect(res.cookies.get(ACCESS)).toBeUndefined();
  });

  it("갱신은 됐는데 다시 보낸 요청도 401 이면 새 쿠키를 심지 않고 지운다 (무한 루프 방지)", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse(401))
      .mockResolvedValueOnce(refreshOk())
      .mockResolvedValueOnce(jsonResponse(401));

    const res = await proxyWithAuth(createRequest({ [ACCESS]: "a", [REFRESH]: "r" }), ["users"]);

    expect(res.status).toBe(401);
    expectAuthCookiesCleared(res);
  });

  it("refresh token 없이 401 이면 갱신을 시도하지 않고 쿠키를 지운다", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(401));

    const res = await proxyWithAuth(createRequest({ [ACCESS]: "a" }), ["users"]);

    expect(res.status).toBe(401);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expectAuthCookiesCleared(res);
  });

  it("access token 이 없고 refresh token 만 있으면 401 을 받은 뒤 갱신한다", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse(401))
      .mockResolvedValueOnce(refreshOk())
      .mockResolvedValueOnce(jsonResponse(200));

    const res = await proxyWithAuth(createRequest({ [REFRESH]: "r" }), ["users"]);

    expect(res.status).toBe(200);
    expect(getCall(0).headers.get("authorization")).toBeNull();
    expect(getCall(2).headers.get("authorization")).toBe("Bearer new-access");
  });

  it("경로 조각의 .. 로 /api/v1 밖에 나가면 업스트림을 부르지 않고 400", async () => {
    const res = await proxyWithAuth(createRequest({ [ACCESS]: "a" }), ["..", "..", "metrics"]);

    expect(res.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("다른 출처에서 온 변경 요청은 403 (CSRF)", async () => {
    const res = await proxyWithAuth(
      createRequest(
        { [ACCESS]: "a" },
        { method: "POST", body: "{}", headers: { origin: "https://evil.example" } }
      ),
      ["users"]
    );

    expect(res.status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("같은 출처의 변경 요청은 통과한다", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200));

    const res = await proxyWithAuth(
      createRequest(
        { [ACCESS]: "a" },
        { method: "POST", body: "{}", headers: { origin: "http://localhost:3000" } }
      ),
      ["users"]
    );

    expect(res.status).toBe(200);
  });

  it("JSON 이 아닌 응답은 본문 · content-type 을 그대로 흘려보낸다", async () => {
    fetchMock.mockResolvedValueOnce(
      new Response("file-bytes", {
        status: 200,
        headers: { "content-type": "text/plain", "content-disposition": "attachment" },
      })
    );

    const res = await proxyWithAuth(createRequest({ [ACCESS]: "a" }), ["users"]);

    await expect(res.text()).resolves.toBe("file-bytes");
    expect(res.headers.get("content-type")).toBe("text/plain");
    expect(res.headers.get("content-disposition")).toBe("attachment");
  });

  it("{ code, message, data } 모양이 아닌 JSON 은 data 에 감싸고, 업스트림 Set-Cookie 는 넘기지 않는다", async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ detail: "not found" }), {
        status: 404,
        headers: { "content-type": "application/json", "set-cookie": "upstream=1" },
      })
    );

    const res = await proxyWithAuth(createRequest({ [ACCESS]: "a" }), ["users"]);

    expect(res.status).toBe(404);
    await expect(res.json()).resolves.toEqual({
      code: 404,
      message: "Not Found",
      data: { detail: "not found" },
    });
    expect(res.headers.get("set-cookie")).toBeNull();
  });

  it("업스트림 연결 실패는 502", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("fetch failed"));

    const res = await proxyWithAuth(createRequest({ [ACCESS]: "a" }), ["users"]);

    expect(res.status).toBe(502);
  });
});
