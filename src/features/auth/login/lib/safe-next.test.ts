import { describe, expect, it } from "vitest";

import { safeNext } from "./safe-next";

describe("safeNext — 로그인 뒤 돌아갈 주소", () => {
  it.each([
    ["/projects?tab=1", "/projects?tab=1"],
    ["/", "/"],
  ])("앱 안의 경로는 그대로: %s", (input, expected) => {
    expect(safeNext(input)).toBe(expected);
  });

  it.each([null, "", "//evil.example", "/\\evil.example", "https://evil.example", "projects"])(
    "앱 밖으로 나갈 수 있는 값은 홈으로: %s",
    (input) => {
      expect(safeNext(input)).toBe("/");
    }
  );
});
