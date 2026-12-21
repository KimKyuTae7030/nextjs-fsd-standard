import { describe, expect, it } from "vitest";

import { unwrap } from "./client";
import { HttpError } from "./error";

describe("unwrap", () => {
  it("2xx 면 data 를 꺼낸다", () => {
    expect(unwrap({ code: 200, message: "OK", data: { id: 1 } })).toEqual({ id: 1 });
    expect(unwrap({ code: 201, message: "Created", data: [] })).toEqual([]);
  });

  it("실패 본문이거나 data 가 없으면 HttpError — React Query 의 error 로 간다", () => {
    expect(() => unwrap({ code: 404, message: "없음", data: null })).toThrow(HttpError);
    expect(() => unwrap({ code: 200, message: "OK", data: null })).toThrow(HttpError);

    let caught: unknown;
    try {
      unwrap({ code: 409, message: "이미 있음", data: { id: 1 } });
    } catch (error) {
      caught = error;
    }
    expect(caught).toMatchObject({ code: 409, message: "이미 있음" });
  });
});
