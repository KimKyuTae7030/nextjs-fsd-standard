import { describe, expect, it, vi } from "vitest";

import { createUpstreamUrl, getCookieNames, getCookieOptions } from "./config";

describe("createUpstreamUrl", () => {
  it("경로 조각 · 쿼리를 업스트림 /api/v1 아래로 옮긴다", () => {
    expect(createUpstreamUrl(["users", "me"], "?page=1")).toBe(
      "http://upstream.test/api/v1/users/me?page=1"
    );
  });

  it("API_UPSTREAM 끝의 / 는 무시한다", () => {
    vi.stubEnv("API_UPSTREAM", "http://upstream.test/");
    expect(createUpstreamUrl(["users"])).toBe("http://upstream.test/api/v1/users");
  });

  it(".. 로 /api/v1 밖에 나가면 에러", () => {
    expect(() => createUpstreamUrl(["..", "metrics"])).toThrow();
    expect(() => createUpstreamUrl(["a", "..", "..", "openapi.json"])).toThrow();
  });

  it("//다른호스트 조각이 와도 호스트가 바뀌지 않는다", () => {
    const url = new URL(createUpstreamUrl(["", "evil.example", "api", "v1", "x"]));
    expect(url.host).toBe("upstream.test");
  });

  it("API_UPSTREAM 이 없으면 에러", () => {
    vi.stubEnv("API_UPSTREAM", "");
    expect(() => createUpstreamUrl(["users"])).toThrow(/API_UPSTREAM/);
  });
});

describe("인증 쿠키", () => {
  it("이름은 {COOKIE_PREFIX}_{APP_ENV}_… — 환경마다 다르다", () => {
    expect(getCookieNames()).toEqual({
      access: "test_local_access_token",
      refresh: "test_local_refresh_token",
    });
    vi.stubEnv("APP_ENV", "staging");
    expect(getCookieNames().access).toBe("test_staging_access_token");
  });

  it("httpOnly, https 로 서비스할 때만 Secure", () => {
    expect(getCookieOptions("access")).toMatchObject({ httpOnly: true, secure: false });
    vi.stubEnv("NEXT_PUBLIC_APP_ORIGIN", "https://app.example.com");
    expect(getCookieOptions("access").secure).toBe(true);
  });

  it("수명이 없으면 기본값(access 30분 · refresh 2시간)", () => {
    expect(getCookieOptions("access").maxAge).toBe(1800);
    expect(getCookieOptions("refresh").maxAge).toBe(7200);
    expect(getCookieOptions("access", 60).maxAge).toBe(60);
  });
});
