<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# 작업 규칙

이 저장소에서 코드를 쓰는 사람과 AI 가 함께 지키는 규칙. 왜 그런지는 README 에 있다.

## 명령

- 패키지 매니저는 pnpm.
- 끝내기 전에 `pnpm lint` · `pnpm type-check` · `pnpm test` · `pnpm build` 를 통과시킨다. 빌드는 lint 경고가 하나라도 있으면 실패한다.
- 단위 테스트는 Vitest, 고친 파일 옆에 `*.test.ts` 로 둔다. BFF · proxy · 인증처럼 갈래가 있는 로직은 갈래마다 하나씩.
- 인증 · 화면 흐름을 바꾸면 `pnpm e2e` 도 돌린다. 백엔드 계약을 바꾸면 `e2e/mock-upstream.mjs` 도 맞춘다.

## 구조 (FSD)

- 레이어는 `app → widgets → features → entities → shared`. 아래 레이어만 가져온다 (ESLint 가 막는다).
- `src/pages/` 를 만들지 않는다 — Next.js 가 Pages Router 로 읽는다. 라우트 조합은 `src/app/**/page.tsx`.
- 슬라이스 밖에서는 슬라이스의 `index.ts` 로만 가져온다. 같은 슬라이스 안은 `@/` 전체 경로, 같은 폴더는 `./`.
- `../` 를 쓰지 않는다. `@/` 별칭만.
- 같은 레이어의 다른 슬라이스를 가져오지 않는다 (feature → feature). 둘을 함께 쓰는 곳은 위 레이어다.

## API

- 브라우저 코드는 `@/shared/api` 의 `api` 만 쓴다. 컴포넌트에서 fetch · axios 를 직접 부르지 않는다.
- `@/shared/api/bff` 는 서버 코드(라우트 핸들러 · `proxy.ts`)만 가져온다.
- 토큰을 브라우저 코드에서 다루지 않는다. 인증 쿠키는 BFF 만 읽고 쓴다.
- 타입은 `entities/<대상>/model/types.ts`, 요청 함수는 `entities/<대상>/api/index.ts`. GET 은 `request*`, 그 밖은 동사(`create*` · `update*` · `delete*`).
- 쿼리 키는 `queries/queryKeys.ts`(GET 만), 옵션은 `queries/queryOptions.ts`. queryFn 은 `unwrap` 으로 data 를 꺼낸다.

## 상태

- 서버 데이터는 React Query, 화면 상태는 Zustand. 서버 데이터를 Zustand 에 복사하지 않는다.
- Zustand 는 `createStoreContext` 로 만든다. 전역 `create` 를 쓰지 않는다. 스토어 파일 맨 위에 `"use client"`.
- 스토어 Provider 는 그 상태가 필요한 라우트의 `layout.tsx` 에서만 감싼다.
- 값은 셀렉터로 필요한 것만 고른다: `useShellStore((s) => s.sidebarOpen)`.

## 컴포넌트 · 스타일

- 서버 컴포넌트가 기본. 브라우저 API · 상태가 필요할 때만 `"use client"`.
- shadcn 컴포넌트는 `pnpm dlx shadcn@latest add <name>` 으로 `src/shared/ui/shadcn/` 에 받고, 받은 뒤 `pnpm lint:fix`.
- 색 · 둥글기는 `theme.css` 토큰 유틸리티(`bg-primary` · `text-muted-foreground` · `rounded-lg`)로. 임의 색 값(`bg-[#3550E6]`)을 쓰지 않는다.
- 폼은 react-hook-form + zod. 스키마는 슬라이스의 `model/schema.ts`.

## 이름

- 폴더 · 파일 `kebab-case`, 컴포넌트 파일 `PascalCase.tsx`, 훅 `useXxx.ts`.
- 내보내는 함수에는 JSDoc 을 단다.

## 커밋

- `type: subject` — 소문자 · 명령형 영어. type 은 README 의 표.
