# Next.js FSD Standard

Next.js App Router 프로젝트를 Feature-Sliced Design(FSD)으로 시작하기 위한 기본 프로젝트입니다.

실제 서비스 프론트엔드를 설계하며 정한 레이어 구조 · 규칙 · 공통 계층(API · BFF · 상태 관리)을 기능 코드 없이 옮겨 두었습니다. 새 프로젝트의 출발점으로 그대로 복제해 쓸 수 있습니다.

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

## 스타일 · UI

- Tailwind CSS v4 · shadcn(Radix) · `tw-animate-css`
- 토큰은 `src/shared/ui/styles/theme.css`, 기본 스타일은 `base.css` 에 두고 `src/app/styles/globals.css` 는 순서대로 모으기만 한다. 브랜드 색을 바꿀 때는 `theme.css` 의 `:root` · `.dark` 값만 고친다.
- shadcn 컴포넌트는 `src/shared/ui/shadcn/` 에 받는다 (`components.json` 의 별칭).

```sh
pnpm dlx shadcn@latest add <component>
pnpm lint:fix   # 받은 파일의 import 순서를 프로젝트 규칙에 맞춘다
```
