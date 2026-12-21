/**
 * 실행 환경. NODE_ENV(development · production)와 따로 둔다 —
 * 개발 서버 · 스테이징 · 운영이 모두 `next build` 결과(NODE_ENV=production)로 돌기 때문이다.
 */
export const APP_ENVS = ["local", "development", "staging", "production"] as const;

export type AppEnv = (typeof APP_ENVS)[number];

/**
 * 현재 실행 환경 (서버 전용 — APP_ENV 는 브라우저에 나가지 않는다)
 * @returns APP_ENV 값, 없거나 모르는 값이면 "local"
 */
export function getAppEnv(): AppEnv {
  const appEnv = process.env.APP_ENV as AppEnv | undefined;
  return appEnv && APP_ENVS.includes(appEnv) ? appEnv : "local";
}
