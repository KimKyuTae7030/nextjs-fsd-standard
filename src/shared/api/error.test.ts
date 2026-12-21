import { AxiosError, AxiosHeaders } from "axios";
import { describe, expect, it } from "vitest";

import { getErrorMessage, getErrorStatus, HttpError } from "./error";

/** 응답이 있는 axios 에러 */
function axiosError(status: number, data: unknown): AxiosError {
  const config = { headers: new AxiosHeaders() };
  return new AxiosError("Request failed", "ERR_BAD_RESPONSE", config, null, {
    status,
    statusText: "",
    headers: {},
    config,
    data,
  });
}

describe("getErrorStatus · getErrorMessage", () => {
  it("axios 에러는 응답 상태와 백엔드 message 를 쓴다", () => {
    const error = axiosError(403, { code: 403, message: "권한이 없습니다.", data: null });

    expect(getErrorStatus(error)).toBe(403);
    expect(getErrorMessage(error)).toBe("권한이 없습니다.");
  });

  it("백엔드 message 가 없으면 axios 문구", () => {
    expect(getErrorMessage(axiosError(500, null))).toBe("Request failed");
  });

  it("HttpError 는 본문의 code · message", () => {
    const error = new HttpError(409, "이미 있음");

    expect(getErrorStatus(error)).toBe(409);
    expect(getErrorMessage(error)).toBe("이미 있음");
  });

  it("알 수 없는 값", () => {
    expect(getErrorStatus("x")).toBeUndefined();
    expect(getErrorMessage("x")).toBe("알 수 없는 오류가 발생했습니다.");
  });
});
