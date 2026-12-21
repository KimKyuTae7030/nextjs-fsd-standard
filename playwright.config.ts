import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
const MOCK_UPSTREAM = "http://127.0.0.1:8787";

export default defineConfig({
  testDir: "./e2e",
  // 가짜 백엔드 상태(토큰 · 갱신 방식)를 테스트끼리 같이 쓰므로 순서대로 돌린다.
  fullyParallel: false,
  workers: 1,
  // dev 서버는 첫 요청 때 페이지를 컴파일한다 — 기본 30초보다 여유를 둔다.
  timeout: 60_000,
  forbidOnly: !!process.env.CI,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: "ko-KR",
    // 실패한 테스트만 단계별 기록(trace) · 스크린샷을 남긴다.
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "node e2e/mock-upstream.mjs",
      url: `${MOCK_UPSTREAM}/__test/health`,
      reuseExistingServer: !process.env.CI,
    },
    {
      // 개발용 3000 과 겹치지 않게 따로 띄운다. API_UPSTREAM 은 .env.local 보다 앞선다.
      command: `pnpm dev --port ${PORT}`,
      url: `http://localhost:${PORT}/login`,
      env: { API_UPSTREAM: MOCK_UPSTREAM },
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
});
