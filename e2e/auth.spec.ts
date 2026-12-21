import { type BrowserContext, expect, type Page, test } from "@playwright/test";

// e2e/mock-upstream.mjs — 계정과 테스트용 상태 변경 주소
const MOCK = "http://127.0.0.1:8787";
const EMAIL = "user@example.com";
const PASSWORD = "password";
const USER_NAME = "홍길동";

/** 가짜 백엔드 상태 바꾸기 */
async function mock(path: string, body?: unknown): Promise<void> {
  await fetch(`${MOCK}/__test/${path}`, { method: "POST", body: JSON.stringify(body ?? {}) });
}

/** 로그인 폼 입력 후 제출 */
async function submitLogin(page: Page, password = PASSWORD, path = "/login"): Promise<void> {
  await page.goto(path);
  await page.locator("#email").fill(EMAIL);
  await page.locator("#password").fill(password);
  await page.getByRole("button", { name: "로그인" }).click();
}

/** 브라우저에 저장된 인증 토큰 쿠키 (이름은 환경마다 달라 끝부분으로 찾는다) */
async function getTokenCookies(context: BrowserContext) {
  const cookies = await context.cookies();
  return cookies.filter((c) => /_(access|refresh)_token$/.test(c.name));
}

test.beforeEach(async () => {
  await mock("reset");
});

test.describe("로그인 전", () => {
  test("보호된 화면은 가려던 주소를 next 에 담아 /login 으로 보낸다", async ({ page }) => {
    await page.goto("/settings?tab=1");

    await expect(page).toHaveURL("/login?next=%2Fsettings%3Ftab%3D1");
  });

  test("빈 칸으로 제출하면 필드 오류를 보여 준다", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: "로그인" }).click();

    await expect(page.getByText("이메일 형식이 아닙니다.")).toBeVisible();
    await expect(page.getByText("비밀번호를 입력하세요.")).toBeVisible();
    await expect(page.locator("#email")).toHaveAttribute("aria-invalid", "true");
  });

  test("틀린 비밀번호는 서버 문구를 보여 주고 쿠키를 남기지 않는다", async ({ page, context }) => {
    await submitLogin(page, "wrong-password");

    await expect(page.getByRole("alert").filter({ hasText: "비밀번호가 다릅니다" })).toBeVisible();
    await expect(page).toHaveURL("/login");
    expect(await getTokenCookies(context)).toHaveLength(0);
  });
});

test.describe("로그인", () => {
  test("로그인하면 홈으로 가고, 토큰은 httpOnly 쿠키라 스크립트가 읽지 못한다", async ({
    page,
    context,
  }) => {
    await submitLogin(page);

    await expect(page).toHaveURL("/");
    await expect(page.getByText(USER_NAME)).toBeVisible();

    const tokenCookies = await getTokenCookies(context);
    expect(tokenCookies).toHaveLength(2);
    for (const cookie of tokenCookies) expect(cookie.httpOnly).toBe(true);
    expect(await page.evaluate(() => document.cookie)).not.toMatch(/_token=/);

    // 새로고침해도 세션이 남는다
    await page.reload();
    await expect(page.getByText(USER_NAME)).toBeVisible();
  });

  test("로그인한 채 /login 에 오면 홈으로 보낸다", async ({ page }) => {
    await submitLogin(page);
    await expect(page).toHaveURL("/");

    await page.goto("/login");
    await expect(page).toHaveURL("/");
  });

  test("로그인 뒤 next 의 주소로 돌아간다", async ({ page }) => {
    await submitLogin(page, PASSWORD, "/login?next=%2F%3Ftab%3D2");

    await expect(page).toHaveURL("/?tab=2");
  });

  test("next 가 앱 밖 주소면 따르지 않고 홈으로 간다 (오픈 리다이렉트 방지)", async ({ page }) => {
    await submitLogin(page, PASSWORD, "/login?next=%2F%2Fevil.example");

    await expect(page).toHaveURL("/");
  });

  test("로그아웃하면 쿠키가 지워지고 보호된 화면에 다시 들어갈 수 없다", async ({
    page,
    context,
  }) => {
    await submitLogin(page);
    await expect(page.getByText(USER_NAME)).toBeVisible();

    await page.getByRole("button", { name: "로그아웃" }).click();

    await expect(page).toHaveURL("/login");
    expect(await getTokenCookies(context)).toHaveLength(0);
    await page.goto("/");
    await expect(page).toHaveURL("/login?next=%2F");
  });
});

test.describe("세션", () => {
  test("access token 이 만료되면 BFF 가 갱신한다 — 화면은 그대로, 쿠키만 바뀐다", async ({
    page,
    context,
  }) => {
    await submitLogin(page);
    await expect(page.getByText(USER_NAME)).toBeVisible();
    const before = (await getTokenCookies(context)).find((c) => c.name.endsWith("_access_token"));

    await mock("expire-access");
    await page.reload();

    await expect(page.getByText(USER_NAME)).toBeVisible();
    await expect(page).toHaveURL("/");
    const after = (await getTokenCookies(context)).find((c) => c.name.endsWith("_access_token"));
    expect(after?.value).not.toBe(before?.value);
  });

  test("갱신까지 거절되면 로그인 화면으로 — 다시 로그인하면 있던 곳으로 돌아간다", async ({
    page,
  }) => {
    await submitLogin(page, PASSWORD, "/login?next=%2F%3Ftab%3D3");
    await expect(page).toHaveURL("/?tab=3");

    await mock("expire-access");
    await mock("refresh-mode", { mode: "reject" });
    await page.reload();

    await expect(page).toHaveURL("/login?next=%2F%3Ftab%3D3");

    await page.locator("#email").fill(EMAIL);
    await page.locator("#password").fill(PASSWORD);
    await page.getByRole("button", { name: "로그인" }).click();
    await expect(page).toHaveURL("/?tab=3");
    await expect(page.getByText(USER_NAME)).toBeVisible();
  });

  test("갱신 서버가 오류면 로그아웃시키지 않는다 — 502, 쿠키 유지", async ({ page, context }) => {
    await submitLogin(page);
    await expect(page.getByText(USER_NAME)).toBeVisible();

    await mock("expire-access");
    await mock("refresh-mode", { mode: "error" });
    const meResponse = page.waitForResponse((res) => res.url().endsWith("/api/v1/users/me"));
    await page.reload();

    expect((await meResponse).status()).toBe(502);
    await expect(page).toHaveURL("/");
    expect(await getTokenCookies(context)).toHaveLength(2);
  });
});
