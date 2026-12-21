import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    // tsconfig.json 의 paths(@/*)를 그대로 쓴다.
    tsconfigPaths: true,
  },
  test: {
    // BFF · proxy · 유틸은 서버 코드라 브라우저(jsdom) 환경이 필요 없다.
    // 컴포넌트 테스트를 넣을 때 그 파일만 jsdom 으로 지정한다.
    environment: "node",
    include: ["src/**/*.test.ts"],
    // 테스트 전용 고정 환경 값 — .env* 를 읽지 않으므로 개발자 PC 설정과 상관없이 같은 결과가 나온다.
    env: {
      APP_ENV: "local",
      API_UPSTREAM: "http://upstream.test",
      COOKIE_PREFIX: "test",
    },
    // 테스트마다 vi.stubEnv · vi.stubGlobal · spy 로 바꾼 것을 되돌린다.
    unstubEnvs: true,
    unstubGlobals: true,
    restoreMocks: true,
  },
});
