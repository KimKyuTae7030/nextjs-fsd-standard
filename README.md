# Next.js FSD Standard

[![ci](https://github.com/KimKyuTae7030/nextjs-fsd-standard/actions/workflows/ci.yml/badge.svg)](https://github.com/KimKyuTae7030/nextjs-fsd-standard/actions/workflows/ci.yml)

Next.js App Router 프로젝트를 Feature-Sliced Design(FSD)으로 시작하기 위한 기본 프로젝트입니다.

실제 서비스 프론트엔드를 설계하며 정한 레이어 구조 · 규칙 · 공통 계층(API · BFF · 상태 관리)을 기능 코드 없이 옮겨 두었습니다. 새 프로젝트의 출발점으로 그대로 복제해 쓸 수 있습니다.

### 설계 요점

- **FSD 레이어와 import 방향을 lint 로 강제** — 아래 레이어가 위를 가져오거나 `../` 로 올라가면 빌드가 실패한다.
- **Next 앱이 BFF** — 브라우저는 백엔드 주소와 토큰을 모른다. 토큰은 httpOnly 쿠키, 401 이면 BFF 가 한 번 갱신하고 다시 보낸다.
- **"모른다"와 "끝났다"를 나눈 토큰 갱신** — 갱신 서버 오류는 502(세션 유지), 거절만 401(로그아웃).
- **서버 데이터는 React Query, 화면 상태는 Zustand** — 스토어는 라우트 단위 Provider 로, 요청 · 화면끼리 섞이지 않는다.
- **사람과 AI 가 같은 규칙으로** — 규칙은 `CLAUDE.md` 하나(AI 가 따르는 `Rule:` 영어 + 개발자용 `설명:` 한국어), 지킬 수 있는 것은 ESLint 가 막는다.

Next.js 16 (App Router · React 19) · TypeScript strict · Tailwind CSS v4 · shadcn(Radix) · TanStack Query v5 · Zustand · axios · react-hook-form + zod · pnpm

## 시작하기

Node.js 22 · pnpm 10

```sh
pnpm install
pnpm dev          # 처음 한 번 .env.example → .env.local 복사 후 개발 서버
```

| 명령                                       | 하는 일                                  |
| ------------------------------------------ | ---------------------------------------- |
| `pnpm dev`                                 | 개발 서버 (`APP_ENV=local`)              |
| `pnpm build` · `build:stage` · `build:dev` | lint(경고 0개) → 빌드 (환경별 `APP_ENV`) |
| `pnpm build-only`                          | lint 없이 빌드 — 빠른 로컬 확인용        |
| `pnpm start` · `start:stage` · `start:dev` | 빌드 결과 실행                           |
| `pnpm lint` · `lint:fix`                   | ESLint                                   |
| `pnpm type-check`                          | `tsc --noEmit`                           |
| `pnpm format` · `format:check`             | Prettier                                 |

## 환경

실행 환경은 `APP_ENV`(`local` · `development` · `staging` · `production`)로 고른다. `NODE_ENV` 는 쓰지 않는다 — 개발 서버 · 스테이징 · 운영이 모두 `next build` 결과(`NODE_ENV=production`)로 돌기 때문이다. 서버 코드는 `getAppEnv()`(`src/shared/config/env.ts`)로 읽는다.

- 변수 목록은 `.env.example` 하나. 값은 저장소에 두지 않는다(`.gitignore`).
- 로컬은 `.env.local`, 서버는 컨테이너 환경 변수로 넣는다.
- `NEXT_PUBLIC_*` 는 브라우저 번들에 들어간다 — 비밀 값을 넣지 않는다.

## 아키텍처 (FSD)

```
src/
├── app/        라우트 · 레이아웃 · 전역 Provider · 스타일 · BFF 라우트(api/)
├── widgets/    페이지를 이루는 큰 UI 블록 (app-shell, 헤더, 사이드바)
├── features/   사용자 행동 하나 (로그인, 로그아웃, 검색)
├── entities/   도메인 대상 (user) — api · model · queries
├── shared/     도메인을 모르는 공용 코드 — HTTP 클라이언트, BFF, 유틸, UI
└── proxy.ts    페이지 접근 제어 (Next 16 의 middleware)
```

### import 방향

위 레이어는 아래 레이어만 가져온다. `app → widgets → features → entities → shared`

| 레이어   | 가져올 수 있는 레이어                  |
| -------- | -------------------------------------- |
| app      | widgets · features · entities · shared |
| widgets  | features · entities · shared           |
| features | entities · shared                      |
| entities | shared                                 |
| shared   | —                                      |

ESLint(`no-restricted-imports`)가 거꾸로 가는 import 와 상위 폴더 상대 경로(`../`)를 막는다. 경로는 `@/` 별칭만 쓴다.

### 슬라이스와 공개 API

레이어 안은 슬라이스(`entities/user`, `features/auth/login`)로 나누고, 슬라이스 안은 세그먼트로 나눈다.

| 세그먼트   | 넣는 것                       |
| ---------- | ----------------------------- |
| `api/`     | 요청 함수                     |
| `model/`   | 타입 · 상수 · 스키마 · 스토어 |
| `queries/` | React Query 키 · 옵션         |
| `hooks/`   | 슬라이스 전용 훅              |
| `ui/`      | 컴포넌트                      |
| `lib/`     | 슬라이스 전용 유틸            |

슬라이스 밖에서는 `index.ts`(공개 API)로만 가져온다 — `@/entities/user` (O), `@/entities/user/model/types` (X).

### `pages` 레이어를 두지 않는 이유

FSD 의 `pages` 레이어를 `src/pages/` 로 만들면 Next.js 가 Pages Router 로 인식한다. 라우트 단위 조합은 `src/app/**/page.tsx` 에서 widgets 를 배치하는 것으로 대신한다.

## API · BFF · 인증

이 Next 앱이 BFF(Backend For Frontend)다. 브라우저는 백엔드 주소와 토큰을 모른다.

```
브라우저 ── /api/v1/* (httpOnly 쿠키) ──▶ Next BFF ── Authorization: Bearer ──▶ 백엔드 /api/v1/*
```

- 브라우저 코드는 `@/shared/api` 의 `api` 만 쓴다. base URL 이 `/api/v1` 로 고정돼 있다.
- `src/app/api/v1/[...path]/route.ts` 가 모든 요청을 `proxyWithAuth` 로 넘긴다. 로그인 · 로그아웃만 따로 만든 라우트다.
- 서버 코드(라우트 핸들러 · `proxy.ts`)만 `@/shared/api/bff` 를 가져온다.

### 토큰 갱신

업스트림이 401 을 주면 BFF 가 refresh token 으로 **한 번만** 갱신하고 같은 요청을 다시 보낸다. 요청 본문은 다시 보낼 수 있게 미리 버퍼에 담는다.

| 갱신 결과                          | BFF 응답                         | 쿠키             |
| ---------------------------------- | -------------------------------- | ---------------- |
| 새 토큰 받음                       | 다시 보낸 요청의 응답            | 새 토큰으로 바꿈 |
| 인증 서버가 거절 (400 · 401 · 403) | 401 → 브라우저가 로그인 화면으로 | 지움             |
| 서버 오류 · 타임아웃               | 502 → 화면은 오류만 표시         | **그대로 둠**    |

서버가 잠깐 흔들린 것을 세션 만료로 다루면 멀쩡한 사용자가 로그아웃된다. 그래서 "모른다"(502)와 "끝났다"(401)를 나눈다.

### 보안

- 토큰은 httpOnly 쿠키에만 둔다 — 브라우저 스크립트가 읽지 못한다. 로그인 응답 본문에도 싣지 않는다.
- 브라우저 쿠키는 업스트림에 넘기지 않는다. 토큰만 꺼내 `Authorization` 헤더로 바꾼다. 업스트림의 `Set-Cookie` 도 브라우저에 넘기지 않는다.
- 경로 조각의 `..` 로 업스트림 `/api/v1` 밖(`/metrics` 등)에 나가는 요청은 400.
- 다른 출처(Origin)에서 온 변경 요청(POST · PUT · PATCH · DELETE)은 403 (CSRF).
- 쿠키 이름은 `{COOKIE_PREFIX}_{APP_ENV}_access_token` — 상위 도메인을 같이 쓰는 환경끼리 섞이지 않는다.

### 화면 접근 (`src/proxy.ts`)

인증 쿠키가 없으면 `/login?next=<가려던 주소>` 로, 로그인한 채 `/login` 에 오면 홈으로 보낸다. 토큰이 유효한지는 보지 않는다 — 만료는 BFF 가 갱신하거나 쿠키를 지워 처리한다.

### 백엔드 계약

BFF 가 기대하는 백엔드 API. 다르면 `src/shared/api/bff/` 만 고친다.

| 요청                        | 본문                | 응답 `data`                                                    |
| --------------------------- | ------------------- | -------------------------------------------------------------- |
| `POST /api/v1/auth/login`   | 로그인 폼 값 그대로 | `{ accessToken, refreshToken, expiresIn?, refreshExpiresIn? }` |
| `POST /api/v1/auth/refresh` | `{ refreshToken }`  | 위와 같음                                                      |
| `POST /api/v1/auth/logout`  | `{ refreshToken }`  | —                                                              |

모든 JSON 응답은 `{ code, message, data }`. 이 모양이 아니면 BFF 가 `data` 에 감싸서 내려 준다.

## 상태 관리

| 상태                              | 도구        | 둘 곳                              |
| --------------------------------- | ----------- | ---------------------------------- |
| 서버 데이터                       | React Query | `entities/*/queries/` — 키 · 옵션  |
| 화면 상태 (열림 · 선택 · 입력 중) | Zustand     | 그 상태를 가진 슬라이스의 `model/` |

- 서버 데이터를 Zustand 에 복사하지 않는다. 같은 값이 두 곳에 있으면 언젠가 어긋난다.
- 컴포넌트 안에서 직접 요청하지 않는다 — React Query 훅을 쓴다.
- QueryClient 기본값은 `src/shared/lib/query-client.ts` (fresh 5분 · 창 포커스 때 다시 받지 않음 · 쿼리 1회 재시도 · 변경 요청은 재시도 없음).

### Zustand 스토어

전역 `create` 훅을 쓰지 않는다. 모듈 전역 스토어는 서버에서 요청끼리 상태가 섞이고, 화면을 떠나도 값이 남는다. `createStoreContext` 로 Provider 와 선택 훅을 만들고, Provider 는 그 상태가 필요한 라우트의 `layout.tsx` 에서만 감싼다.

```tsx
// widgets/app-shell/model/shell.store.ts
"use client"; // Context 는 클라이언트에서만 만들 수 있다

export const [ShellStoreProvider, useShellStore] = createStoreContext("Shell", () =>
  createStore<ShellStore>()((set) => ({
    sidebarOpen: true,
    toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  }))
);

// app/(main)/layout.tsx — 이 라우트 아래에서만 쓴다
<ShellStoreProvider>{children}</ShellStoreProvider>;

// 컴포넌트 — 필요한 값만 골라 리렌더를 줄인다
const sidebarOpen = useShellStore((s) => s.sidebarOpen);
```

Provider 밖에서 훅을 부르면 에러를 던진다 — 조용히 빈 값을 주면 원인을 찾기 어렵다.

## 예시 슬라이스

기능 코드는 없지만, 레이어마다 하나씩 실제로 동작하는 예시를 두었다. 새 슬라이스는 이 모양을 따라 만든다.

| 레이어   | 슬라이스                     | 하는 일                                                      |
| -------- | ---------------------------- | ------------------------------------------------------------ |
| app      | `(auth)/login` · `(main)`    | 로그인 화면 · 로그인한 화면 묶음(앱 틀 스토어를 여기서 감쌈) |
| widgets  | `app-shell`                  | 헤더 · 사이드바 · 본문 — 아래 슬라이스를 배치만              |
| features | `auth/login` · `auth/logout` | 폼 + zod 검증 + mutation · 로그아웃 버튼                     |
| entities | `user`                       | 내 정보 API · 타입 · 쿼리 키 · 쿼리 옵션                     |

### API 함수 · 쿼리 패턴

```ts
// entities/user/model/types.ts — 타입. 요청은 Req*, 응답 data 는 Res*
export interface ResMe {
  id: number;
  name: string;
  email: string;
}

// entities/user/api/index.ts — 요청 함수. GET 은 request*, 그 밖은 동사(create* · update* · delete*)
export const requestMe = () => api.get<ResMe>("/users/me");

// entities/user/queries/queryKeys.ts — 키는 GET 만
export const userKeys = {
  all: ["user"] as const,
  me: () => [...userKeys.all, "me"] as const,
};

// entities/user/queries/queryOptions.ts — unwrap 이 data 를 꺼내고, 실패 본문이면 HttpError
export const userQueries = {
  me: () =>
    queryOptions({ queryKey: userKeys.me(), queryFn: async () => unwrap(await requestMe()) }),
};

// 컴포넌트
const { data: me } = useQuery(userQueries.me());
```

### 로그인 뒤 돌아가기

`proxy.ts` 와 401 처리가 `/login?next=<가려던 주소>` 를 붙인다. 로그인 폼은 `next` 가 이 앱 안의 경로일 때만 따른다 — `//evil.com` · `/\evil.com` · `https://…` 는 홈으로 보낸다(오픈 리다이렉트 방지, `features/auth/login/lib/safe-next.ts`).

### 새 화면 추가 순서

1. `entities/<대상>` — 타입 · 요청 함수 · 쿼리 키 · 쿼리 옵션
2. `features/<행동>` — 폼 · 버튼 · mutation (필요할 때)
3. `widgets/<블록>` — 위를 배치
4. `app/(main)/<경로>/page.tsx` — widget 을 놓는다. 사이드바 메뉴는 `widgets/app-shell` 의 `NAV_ITEMS`

## 테스트

### 단위 테스트 (Vitest)

`src/**/*.test.ts` — 테스트할 파일 옆에 둔다. 서버 코드(BFF · `proxy.ts` · 라우트 핸들러)는 `fetch` 를 가짜로 바꿔 업스트림 없이 돌린다.

| 대상                              | 보는 것                                                                                                                                                          |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `shared/api/bff/proxy-with-auth`  | Bearer 주입 · 쿠키를 업스트림에 넘기지 않음 · 401 → 갱신 → 같은 본문 재전송 · 갱신 결과별 응답과 쿠키 · `..` 400 · 다른 출처 403 · JSON 감싸기 · 파일 흘려보내기 |
| `shared/api/bff/config`           | 업스트림 URL(경로 이탈 · 호스트 바뀜 막기) · 환경별 쿠키 이름 · Secure                                                                                           |
| `proxy.ts`                        | 로그인 리다이렉트 · `next` · 다른 환경 쿠키                                                                                                                      |
| `api/v1/auth/login` · `logout`    | 토큰은 쿠키로만 · 거절 문구 전달 · 업스트림 실패에도 로그아웃                                                                                                    |
| `safeNext` · `unwrap` · 에러 문구 | 오픈 리다이렉트 · 실패 본문 처리                                                                                                                                 |

테스트 환경 값은 `vitest.config.mts` 에 고정한다 — `.env*` 를 읽지 않아 PC 설정과 상관없이 같은 결과가 나온다.

### e2e 테스트 (Playwright)

`e2e/auth.spec.ts` — 브라우저 → `proxy.ts` → BFF → 백엔드까지 인증 흐름 전체를 돈다. 실제 백엔드 대신 [백엔드 계약](#백엔드-계약)대로 응답하는 가짜 백엔드(`e2e/mock-upstream.mjs`)를 Playwright 가 개발 서버와 함께 띄운다. 그래서 CI 에서도 계정 없이 끝까지 돈다.

| 묶음      | 시나리오                                                                                                                                 |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| 로그인 전 | 보호된 화면 → `/login?next=…` · 빈 칸 필드 오류 · 틀린 비밀번호 문구와 쿠키 없음                                                         |
| 로그인    | 홈 이동 · httpOnly 쿠키(스크립트가 못 읽음) · 새로고침 유지 · 로그인한 채 `/login` → 홈 · `next` 따라가기 · 앱 밖 `next` 무시 · 로그아웃 |
| 세션      | access 만료 → 자동 갱신(화면 그대로, 쿠키만 바뀜) · 갱신 거절 → 로그인 → 있던 곳으로 · 갱신 서버 오류 → 502, 로그아웃 안 함              |

가짜 백엔드는 `/__test/*` 로 상태(토큰 만료 · 갱신 거절 · 갱신 서버 오류)를 바꾼다. 테스트끼리 이 상태를 같이 쓰므로 순서대로 돈다. 실패하면 단계별 기록(trace) · 스크린샷이 `playwright-report/` 에 남고, CI 는 이것을 아티팩트로 올린다.

## 스타일 · UI

- Tailwind CSS v4 · shadcn(Radix) · `tw-animate-css`
- 토큰은 `src/shared/ui/styles/theme.css`, 기본 스타일은 `base.css` 에 두고 `src/app/styles/globals.css` 는 순서대로 모으기만 한다. 브랜드 색을 바꿀 때는 `theme.css` 의 `:root` · `.dark` 값만 고친다.
- shadcn 컴포넌트는 `src/shared/ui/shadcn/` 에 받는다 (`components.json` 의 별칭).

```sh
pnpm dlx shadcn@latest add <component>
pnpm lint:fix   # 받은 파일의 import 순서를 프로젝트 규칙에 맞춘다
```

## 규칙

사람과 AI 가 같이 지키는 규칙은 [`CLAUDE.md`](./CLAUDE.md) 에 있다. 규칙마다 AI 가 정확히 따르는 `Rule:`(영어)과 개발자용 `설명:`(한국어)을 짝으로 적었다. 다른 AI 도구가 읽는 `AGENTS.md` 는 `CLAUDE.md` 를 가리킨다(`next dev` 가 Next.js 안내 블록을 넣는 파일이기도 하다).

### 이름

| 대상              | 규칙               | 예                          |
| ----------------- | ------------------ | --------------------------- |
| 폴더 · 파일       | kebab-case         | `app-shell`, `safe-next.ts` |
| 컴포넌트 파일     | PascalCase         | `LoginForm.tsx`             |
| 훅                | `use` + PascalCase | `useShellStore`             |
| GET 요청 함수     | `request*`         | `requestMe`                 |
| 그 밖의 요청 함수 | 동사로 시작        | `createUser`, `login`       |
| API 요청 타입     | `Req` + 이름       | `ReqLogin`                  |
| API 응답 타입     | `Res` + 이름       | `ResMe`                     |

### 커밋

`type: subject` — 소문자 · 명령형 영어 (예: `feat: add login api`)

| type            | 쓰는 때                   |
| --------------- | ------------------------- |
| feat            | 기능 추가                 |
| fix             | 버그 수정                 |
| hotfix          | 운영 긴급 수정            |
| refactor        | 동작 변화 없는 구조 변경  |
| perf            | 성능 개선                 |
| style           | 포맷만 (로직 변화 없음)   |
| design          | UI · CSS 변경             |
| build · ci      | 빌드 · CI 설정            |
| chore           | 설정 · 패키지 · 기타      |
| docs            | 문서                      |
| test            | 테스트                    |
| remove · rename | 파일 삭제만 · 이름 변경만 |

### 브랜치 (팀 프로젝트 권장)

| 브랜치           | 용도                                                       |
| ---------------- | ---------------------------------------------------------- |
| `prod`           | 운영                                                       |
| `stage`          | 스테이징                                                   |
| `dev`            | 개발 서버                                                  |
| `alpha`          | 기능 통합                                                  |
| `feature/<name>` | 기능 개발 → `alpha` 로 병합                                |
| `hotfix/<name>`  | 긴급 수정 → `prod` 에서 갈라져 `prod` · 아래 브랜치에 병합 |

## 기본 프로젝트로 쓰기

1. 이 저장소를 복제한다.
2. `package.json` 의 `name`, `src/app/layout.tsx` 의 `metadata`, `.env.example` 의 `COOKIE_PREFIX` 를 바꾼다.
3. 브랜드 색은 `src/shared/ui/styles/theme.css` 의 `:root` · `.dark` 값을 바꾼다.
4. 백엔드가 [백엔드 계약](#백엔드-계약)과 다르면 `src/shared/api/bff/` 를 맞춘다.
5. 예시 슬라이스(`entities/user` · `features/auth` · `widgets/app-shell`)는 고쳐 쓰거나 지운다.

## 라이선스

[MIT](./LICENSE)
