# CLAUDE.md

This file provides guidance to AI agents (Claude Code, Codex, Copilot, etc.) **and human developers** when working with code in this repository.
These rules are shared across AI tools. (`AGENTS.md` points other tools here.)

Rules are written in **English** so AI tools can follow them accurately.
Additional explanations are written in **Korean (설명)** for developers.

## How to read this document / 이 문서 읽는 법

설명:
처음 합류했다면 아래 순서로 읽는 것을 권장합니다.

1. **1. Overview** — 필수 준수 규칙(언어 · 기존 패턴 우선)을 먼저 확인합니다.
2. **2. Getting Started** — 명령어 · 테스트 · 환경 설정으로 개발 서버를 띄웁니다.
3. **3. Architecture** — FSD 레이어와 BFF/인증 구조를 이해합니다. (가장 중요)
4. **4. Conventions ~ 7. Working Rules** — 실제 코드를 작성할 때 규칙으로 참고합니다.

각 규칙은 `Rule:`(영어, AI가 정확히 따르는 지시) + `설명:`(한국어, 개발자용 부연) 쌍으로 되어 있습니다.

## Table of Contents

1. [Overview](#1-overview) — Core Directives
2. [Getting Started](#2-getting-started) — Commands · Testing · Environments · Stack
3. [Architecture](#3-architecture) — FSD · BFF/Auth · State · Forms
4. [Conventions](#4-conventions) — Naming/Imports · TypeScript · React · Branch · Commit · Lint
5. [Implementation Patterns](#5-implementation-patterns) — API · React Query · Zustand
6. [UI & Styling](#6-ui--styling) — UI Development · Styling · Component Consistency · Browser Support
7. [Working Rules](#7-working-rules) — Code Change Rules · Pre-Completion Checklist
8. [Reference](#8-reference) — Project Icons

---

# 1. Overview

## Core Directives

Rule:
All responses, explanations, and code comments must be exclusively in Korean.

설명:
AI의 모든 대답 · 설명 · 코드 주석은 무조건 한국어로 작성합니다 (대답은 무조건 한국어로 할 것).

Rule:
Use the existing project architecture and coding patterns; prefer them over introducing new ones.

설명:
이 프로젝트는 Feature-Sliced Design 기반 Next.js 기본 프로젝트이며, 기존 코드 구조와 패턴을 유지하는 것이 가장 중요합니다. 새로운 패턴을 도입하기보다 기존 프로젝트 스타일을 따르는 것을 우선합니다. 새 슬라이스는 예시 슬라이스(`entities/user` · `features/auth/*` · `widgets/app-shell`)의 모양을 따릅니다.

Rule:
This is Next.js 16 — APIs, conventions, and file structure may differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing Next.js-specific code, and heed deprecation notices.

설명:
Next.js 16 은 학습 데이터와 다를 수 있습니다(예: `middleware.ts` 대신 `proxy.ts`, `LayoutProps` · `RouteContext` 전역 타입, `cacheComponents`). 확신이 없으면 설치된 Next 의 문서를 먼저 읽습니다. 이 안내는 `next dev` 가 `AGENTS.md` 에도 자동으로 넣습니다.

---

# 2. Getting Started

## Commands

Package manager is **pnpm** (`packageManager` in `package.json`). All app code lives under `src/`.

| Task                         | Command                                                |
| ---------------------------- | ------------------------------------------------------ |
| Install deps                 | `pnpm install`                                         |
| Dev server (`APP_ENV=local`) | `pnpm dev` (copies `.env.example` → `.env.local` once) |
| Typecheck only               | `pnpm type-check` (`next typegen && tsc --noEmit`)     |
| Lint                         | `pnpm lint` / `pnpm lint:fix`                          |
| Format                       | `pnpm format` / `pnpm format:check`                    |
| Unit test (Vitest)           | `pnpm test` / `pnpm test:watch`                        |
| E2E test (Playwright)        | `pnpm e2e` / `pnpm e2e:ui`                             |
| Build w/ lint + typecheck    | `pnpm build` / `build:stage` / `build:dev`             |
| Build only (skip lint)       | `pnpm build-only`                                      |
| Run build                    | `pnpm start` / `start:stage` / `start:dev`             |

Rule:
Use the predefined pnpm scripts. `pnpm build` runs `pnpm lint:build` (`eslint --max-warnings 0`) and then `next build`, which type-checks the project itself — so **any lint warning fails the build**, not just errors. Use `build-only` for fast local smoke builds. `pnpm type-check` runs `next typegen` first so route types (`LayoutProps`, `RouteContext`) exist even on a fresh clone.

설명:
패키지 관리는 pnpm을 사용합니다. 프로덕션 빌드(`pnpm build`)는 lint · typecheck를 모두 통과해야 하며, `--max-warnings 0`이 적용되어 **lint 경고(warning)가 하나라도 있으면 빌드가 실패**합니다. 빠른 로컬 확인은 `build-only`를 사용합니다. `type-check` 는 라우트 타입을 먼저 만들어서, 깨끗하게 clone 한 상태(CI)에서도 `RouteContext` 같은 타입 오류가 나지 않습니다.

## Testing

Rule:
Unit tests use **Vitest** (`vitest.config.mts`, node environment, `src/**/*.test.ts` colocated with the source). Do not add another test runner (no Jest). Coverage is intentionally partial — start with high-value logic that has branches (BFF auth, `proxy.ts`, `lib/`), not every file. Test-only env values live in `vitest.config.mts` `test.env`; `.env*` files are not loaded. Server code is tested by stubbing `fetch` (`vi.stubGlobal`). Tests are not part of `pnpm build`; run `pnpm test` separately (CI runs it).

설명:
단위 테스트는 **Vitest** 를 사용하며, 테스트 파일은 원본 옆에 `*.test.ts` 로 둡니다. Jest 등 다른 러너는 추가하지 않습니다. 전체 적용이 아니라 BFF 인증 · `proxy.ts` · `lib/` 처럼 갈래가 있는 로직부터 갈래마다 하나씩 둡니다. 테스트 전용 환경값은 `vitest.config.mts` 의 `test.env` 에 있고 `.env*` 파일은 읽지 않으므로, 개발자 PC 설정과 상관없이 같은 결과가 나옵니다. 테스트는 `pnpm build` 에 포함되지 않으므로 `pnpm test` 로 따로 실행합니다.

Rule:
E2E tests use **Playwright** (`playwright.config.ts`, `e2e/*.spec.ts`, Chromium only). Keep them to a few critical flows. They run against `e2e/mock-upstream.mjs`, a mock backend that follows the backend contract in `README.md` — when the contract changes, update the mock in the same change. Select elements by id, role, or URL — not by CSS structure.

설명:
E2E 는 **Playwright** 로 핵심 흐름만 적게 둡니다. 실제 백엔드 대신 README 의 '백엔드 계약'대로 응답하는 가짜 백엔드(`e2e/mock-upstream.mjs`)를 Playwright 가 개발 서버와 함께 띄우므로, 계정 없이 CI 에서도 끝까지 돕니다. 백엔드 계약을 바꾸면 가짜 백엔드도 같이 고칩니다. 요소는 id · role · URL 로 찾고, CSS 구조에 기대지 않습니다.

## Environments

Environment is selected at build/run time via `APP_ENV` (`local` | `development` | `staging` | `production`) — this drives runtime config (cookie names, etc.), not `NODE_ENV`. Server code reads it with `getAppEnv()` (`src/shared/config/env.ts`). `.env.example` is the only tracked env file and the single list of variables.

| Variable                 | Purpose                                       | Exposed to browser |
| ------------------------ | --------------------------------------------- | ------------------ |
| `NEXT_PUBLIC_APP_ORIGIN` | app origin — Secure cookie, CSRF origin check | yes                |
| `API_UPSTREAM`           | backend API origin (BFF only)                 | no                 |
| `COOKIE_PREFIX`          | auth cookie name prefix                       | no                 |
| `COOKIE_DOMAIN`          | auth cookie domain (empty = current host)     | no                 |

Rule:
Never commit `.env*` files except `.env.example`. When adding a variable, add it to `.env.example` with a comment. Never put secrets in `NEXT_PUBLIC_*` variables. Read `APP_ENV` only through `getAppEnv()`.

설명:
환경은 `APP_ENV`로 선택합니다. 개발 서버 · 스테이징 · 운영이 모두 `next build` 결과(`NODE_ENV=production`)로 돌기 때문에 `NODE_ENV` 로는 환경을 구분할 수 없습니다. `.env*` 파일은 Git 에 두지 않고 로컬은 `.env.local`, 서버는 컨테이너 환경 변수로 넣습니다. 새 변수는 `.env.example` 에 설명과 함께 추가합니다. `NEXT_PUBLIC_*` 값은 브라우저 번들에 들어가므로 절대 시크릿을 넣지 않습니다.

## Stack snapshot

Next.js 16 (App Router, React 19), TypeScript strict, Tailwind CSS v4, shadcn (Radix), TanStack Query v5, Zustand (vanilla store + Context provider), axios, react-hook-form + zod, lucide-react, Vitest, Playwright. Package manager: pnpm.

---

# 3. Architecture

## FSD layers

Strict Feature-Sliced Design. Layers, top to bottom (higher layers may import from lower layers, never the reverse). ESLint (`no-restricted-imports` in `eslint.config.mjs`) enforces the direction.

| Layer           | Purpose                                                                                                                                                                                                                                                                                      |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/app/`      | Next.js App Router entry, root layout, route groups `(auth)` · `(main)`, global providers, styles. Route-level composition happens directly in `page.tsx`. BFF route handlers live under `api/v1/`. `src/proxy.ts` (outside `app/`; Next 16 successor to `middleware.ts`) gates page access. |
| `src/widgets/`  | Large UI blocks composed from features/entities (`app-shell`, headers, sidebars, panels).                                                                                                                                                                                                    |
| `src/features/` | One user action each (`auth/login`, `auth/logout`) — forms, buttons, their mutations and schemas.                                                                                                                                                                                            |
| `src/entities/` | Domain entities with `api/`, `model/` (types · constants), `queries/` (React Query keys · options), `hooks/`, `ui/`. Public surface re-exported from `index.ts`.                                                                                                                             |
| `src/shared/`   | Domain-agnostic code: `api/` (HTTP client, BFF), `config/`, `lib/`, `hooks/`, `ui/` (shadcn components, styles).                                                                                                                                                                             |

Rule:
Place new code in the layer that matches its role. Higher layers may import lower layers only. Outside a slice, import only through the slice's `index.ts`; inside a slice, use the full `@/` path; within the same folder, `./` is allowed. Features and widgets must not import other slices of the same layer — compose them in a higher layer. Cross-entity imports are allowed when needed, but keep them flowing in one direction.

Rule:
There is no FSD `pages` layer. Do not create `src/pages/` — Next.js would treat it as the Pages Router.

설명:
새 코드는 역할에 맞는 레이어에 배치합니다. 상위 레이어는 하위 레이어만 import 할 수 있고(ESLint 가 막습니다), 슬라이스 밖에서는 그 슬라이스의 `index.ts`(공개 API)로만 가져옵니다. feature · widget 은 같은 레이어의 다른 슬라이스를 가져오지 않고, 둘을 함께 쓰는 곳은 위 레이어입니다. 엔티티 간(cross-entity) import 는 필요할 때 허용하되 한 방향으로 흐르게 유지합니다. FSD 의 `pages` 레이어는 두지 않고, 라우트 단위 조합은 `src/app/**/page.tsx` 에서 합니다. `src/pages/` 폴더를 만들면 Next.js 가 Pages Router 로 인식합니다.

## BFF proxy + auth

The Next app **is** the BFF. Browser code always hits `/api/v1/...`; never the upstream backend directly.

- `src/app/api/v1/[...path]/route.ts` — catch-all REST proxy. Delegates every method to `proxyWithAuth` (`src/shared/api/bff/proxy-with-auth.ts`). Dedicated routes (`auth/login`, `auth/logout`) take precedence over the catch-all.
- `proxyWithAuth` reads `accessToken` / `refreshToken` from **httpOnly** cookies, strips the browser `cookie` header and hop-by-hop headers, and injects `Authorization: Bearer …` to upstream (`API_UPSTREAM`).
- **Retries & buffering:** request bodies are pre-buffered to an `ArrayBuffer`, so the request can be replayed once after a refresh (streams are one-shot).
- On upstream `401` it calls `refreshAuthTokens` (`refresh.ts`) **once**. The outcome is one of three: `refreshed` → retry with the new token and set new cookies; `expired` (auth server rejected: 400/401/403) → `401` and clear cookies; `unavailable` (5xx, timeout, network) → `502` and **keep** cookies. If the retry is still `401`, clear cookies instead of setting new ones (prevents an infinite 401 loop).
- Guards: path segments escaping `/api/v1` (`..`) → `400`; cross-origin mutations (Origin check) → `403`; upstream `Set-Cookie` is never forwarded.
- `response.ts` normalizes every JSON response to `{ code, message, data }`; non-JSON bodies (files) are streamed through.
- `src/app/api/v1/auth/login` sets tokens as httpOnly cookies only — tokens never appear in a response body. `logout` clears cookies even if the upstream call fails.
- `src/proxy.ts` — page-level guard. No auth cookie → `/login?next=…`; authenticated user on `/login` → `/`. It checks cookie presence only; token validity is the BFF's job.
- `src/shared/api/client.ts` exports `api` — an axios wrapper over the BFF (`baseURL: /api/v1`) that returns the **response body** (`{ code, message, data }`), not the Axios response. Its `401` interceptor redirects the browser to `/login?next=…` (except on `/login`). `unwrap` extracts `data` or throws `HttpError`.
- Cookie names are `{COOKIE_PREFIX}_{APP_ENV}_access_token` / `_refresh_token`, so environments sharing a parent domain do not collide.

Rule:
Browser code uses only `api` from `@/shared/api`. Only server code (route handlers, `proxy.ts`) imports `@/shared/api/bff`. Never handle tokens in browser code. Clear auth cookies only when the session end is confirmed; an unknown refresh result must return `502`, not `401`.

설명:
이 Next 앱 자체가 BFF(Backend For Frontend)입니다. 브라우저 코드는 항상 `/api/v1/...`만 호출하고, 업스트림 백엔드를 직접 부르지 않습니다. 인증 토큰은 **httpOnly 쿠키**에 저장되며, BFF 가 서버에서 꺼내 업스트림 요청에 `Authorization` 헤더로 주입합니다. `401`이 오면 BFF 가 토큰을 한 번 갱신하고 같은 요청을 다시 보냅니다. 갱신 결과는 셋으로 나눕니다 — 서버가 잠깐 흔들린 것(502)을 세션 만료(401)로 다루면 멀쩡한 사용자가 로그아웃되기 때문입니다. 백엔드 응답 모양이 다르면 `src/shared/api/bff/` 만 고칩니다(README '백엔드 계약').

## State management & data

- **React Query** is the source of truth for async data. `createQueryClient` (`src/shared/lib/query-client.ts`) sets defaults: `staleTime: 5min`, `gcTime: 10min`, `refetchOnWindowFocus: false`, query `retry: 1`, mutation `retry: 0`. The client is instantiated once via `useState(createQueryClient)` (lazy init) in `src/app/providers/AppProvider.tsx`. Query keys and options are colocated per slice in `entities/*/queries/`.
- **Zustand** is the source of truth for client/UI state (store per slice with Context).
  1. Create the store with `createStore` from `zustand/vanilla` (not the React `create`).
  2. Wrap it with `createStoreContext(name, createStore)` (`src/shared/lib/create-store-context.tsx`), which returns `[Provider, useXStore]`. The hook **throws** if no provider is mounted — by design.
  3. Mount the provider from the route segment that needs it (e.g. `(main)/layout.tsx`) — providers are scoped, not global. `AppProvider` (root layout) only wires React Query.

_Implication:_ a hook that calls `useXStore(...)` only works on routes that mount its provider.

설명:
비동기(서버) 데이터의 단일 소스는 **React Query**, 클라이언트/UI 상태의 단일 소스는 **Zustand**입니다. 두 상태를 중복 저장하지 않습니다. 모듈 전역 스토어는 서버에서 요청끼리 상태가 섞이고 화면을 떠나도 값이 남으므로, 스토어는 Provider 가 마운트될 때 만들고 필요한 라우트 구간에만 감쌉니다. 구체적 코드는 [5. Implementation Patterns](#5-implementation-patterns)를 참고합니다.

## Forms, schemas, UI

- **Forms:** `react-hook-form` + `zod` (via `@hookform/resolvers`). Schemas live in the slice's `model/schema.ts`; the inferred type is the request type (`ReqLogin`).
- **UI:** shadcn components live in `src/shared/ui/shadcn/` (aliases in `components.json`). See [6. UI & Styling](#6-ui--styling).
- **Styling:** Tailwind v4 with `tw-animate-css`; class composition via `cn()` (`@/shared/lib/utils`).

설명:
폼은 `react-hook-form` + `zod` 로 구성해 스키마 기반으로 검증하며, 화면 검증과 요청 본문이 같은 스키마를 봅니다. UI 는 shadcn 컴포넌트(`src/shared/ui/shadcn/`)를 기본으로 씁니다.

---

# 4. Conventions

## Naming Conventions & Imports

Rule:
Follow the project naming conventions and use the `@/` path alias.

설명:
프로젝트 네이밍 규칙과 경로 alias 를 따릅니다.

- Files/folders: `kebab-case` (예: `app-shell`, `safe-next.ts`)
- React components: `PascalCase.tsx`
- Hooks: `useXxx`
- API types: `Req[Name]` for request params/body, `Res[Name]` for response `data` (see [API Function & Type Pattern](#api-function--type-pattern))
- React Query keys: collected per slice in `entities/*/queries/queryKeys.ts`
- Imports: use `@/` alias instead of parent relative paths (`../`). Same-folder `./` imports are allowed. ESLint (`no-restricted-imports`) blocks parent relative imports; `simple-import-sort` enforces order (react/next → node_modules → `@/` alias → `./` → css → side-effect).
  - `@/*` → `./src/*`

## TypeScript

Rule:
Always use TypeScript (`.ts` or `.tsx`) for new files. Avoid `any`; prefer narrower types. Define reusable models with `interface` or `type`. All new functions must include explicit return types and JSDoc comments. This is not lint-enforced (`explicit-module-boundary-types` is off) and some existing code omits return types where inference is obvious — do not add them retroactively to code you are not otherwise changing.

설명:
모든 신규 코드는 TypeScript 로 작성하고, `any` 사용을 피해 명확한 타입을 정의합니다. 데이터 모델은 interface/type 으로 재사용 가능하게 작성하며, 새 함수에는 명시적 반환 타입과 JSDoc 주석을 답니다. 반환 타입은 lint 로 강제되지 않으므로, 작업 대상이 아닌 기존 함수에 소급해 붙이지 않습니다.

## React / Next.js

Rule:
Use functional components. Prefer Server Components; use `"use client"` only when browser APIs or state management require it. A module that creates React Context (e.g. a Zustand store file) must start with `"use client"`. Reuse logic through custom React hooks.

설명:
React 컴포넌트는 함수형으로 작성하고, App Router 환경에서는 Server Component 를 우선합니다. 브라우저 API 나 상태 관리가 필요한 경우에만 client component 를 사용합니다. Context 를 만드는 모듈(스토어 파일 등)은 서버 레이아웃이 가져올 때 빌드가 깨지지 않도록 맨 위에 `"use client"` 를 둡니다. 중복 로직은 custom hook 으로 분리합니다.

## Branch Strategy

Rule:
Follow the repository branch strategy. Do not change it or propose a new branch policy.

설명:
브랜치 전략은 프로젝트 협업 규칙이므로 AI 가 변경하거나 다른 방식으로 사용 · 제안하면 안 됩니다. 아래는 이 기본 프로젝트로 만든 팀 프로젝트의 전략입니다. (이 템플릿 저장소 자체는 `main` 과 작업 브랜치 `<type>/<name>` → PR 로 운영합니다.)

| Branch         | Purpose                 |
| -------------- | ----------------------- |
| prod           | production environment  |
| stage          | staging environment     |
| dev            | development environment |
| alpha          | feature integration     |
| feature/<name> | feature development     |
| hotfix/<name>  | urgent bug fix          |

## Commit Message Convention

Rule:
Use the predefined commit prefixes. Format: lowercase, imperative, `type: subject`.

설명:
커밋 메시지는 정해진 prefix 를 사용하며, 소문자 · 명령형의 `type: subject` 형식을 따릅니다.

| Type     | Description                                               |
| -------- | --------------------------------------------------------- |
| feat     | new feature                                               |
| fix      | bug fix                                                   |
| hotfix   | urgent production bug                                     |
| refactor | refactoring (no behavior change)                          |
| perf     | performance improvement                                   |
| build    | build related change                                      |
| ci       | CI/CD configuration change                                |
| style    | formatting only — semicolons, whitespace, no logic change |
| design   | UI or CSS change                                          |
| remove   | file deletion                                             |
| rename   | file rename                                               |
| test     | test code                                                 |
| chore    | configuration / package manager / misc chores             |
| docs     | documentation                                             |

Examples:

```
feat: add login api
feat: add agent conversation panel
fix: resolve React Query cache issue
refactor: simplify sidebar rendering
```

## Linting

Rule:
Keep lint clean before committing. Strip stray `console.log`, and prefer narrower types over `any` / non-null assertions in new code. Do not silence rules with `eslint-disable` to pass the build — fix the code, or surface it first.

설명:
린트 규칙을 준수하고, 커밋 전에 경고를 정리합니다. 경고 하나도 빌드를 막으므로 규칙을 `eslint-disable` 로 끄지 말고 코드를 고치거나 먼저 알립니다.

- `no-console` is a warning (off for `scripts/` and `e2e/`) — strip stray `console.log` before committing.
- Layer direction and parent relative imports are errors (`no-restricted-imports`).
- `jsx-a11y` recommended rules are all on.

---

# 5. Implementation Patterns

## API Communication

Rule:
Use `api` from `@/shared/api` (axios over the BFF) for API requests and follow the existing API structure. Query strings are serialized by axios (`paramsSerializer: { indexes: null }` → arrays as `ids=1&ids=2`, `null`/`undefined` dropped) — do not add `qs`.

설명:
API 통신은 `@/shared/api` 의 `api` 만 사용하며, 이미 존재하는 API 패턴을 유지합니다. 쿼리 문자열은 axios 기본 기능으로 직렬화하므로 `qs` 를 추가하지 않습니다.

### API Function & Type Pattern

설명:
API 연동 함수와 타입은 아래 규칙을 엄격히 따릅니다. 타입은 슬라이스의 `model/types.ts`(폼 요청은 `model/schema.ts` 의 zod 추론 타입)에, 함수는 `api/index.ts`에 둡니다. 토큰은 httpOnly 쿠키에 있고 BFF 가 붙이므로, API 함수는 `accessToken` 을 받지 않고 항상 `api`(BFF 클라이언트)만 사용합니다.

**1. Types (`model/types.ts`)**

- Place API request and response types in `src/entities/[entity-name]/model/types.ts` (or the feature's `model/` for feature-only actions).
- **Naming Convention:** PascalCase starting with `Req` for request parameters/body and `Res` for response data.
- **Format:** `Req[Name]` and `Res[Name]`. The type argument of `api.get<T>()` is the `data` type, so `Res[Name]` describes `data`, not the whole `{ code, message, data }` body (`ApiResponse<T>` wraps it).

**2. API Functions (`api/index.ts`)**

- Place API functions in `src/entities/[entity-name]/api/index.ts`. Actions owned by a single feature (e.g. `login`) live in that feature's `api/index.ts`.
- **GET methods**: function names start with `request[Name]`.
- **Non-GET methods (POST, PUT, PATCH, DELETE)**: function names start with an action verb (`create`, `update`, `delete`, …).
- Always use the `api` client. Never call `fetch`/axios directly and never pass tokens.
- Resource paths are relative to `/api/v1` (e.g. `"/users/me"`); do not import `BFF_BASE_URL` in entity code.

**Examples:**

_Types (`model/types.ts`):_

```typescript
export interface ReqUpdateMe {
  name: string;
}

export interface ResMe {
  id: number;
  name: string;
  email: string;
}
```

_GET Method (`api/index.ts`):_

```typescript
/**
 * 내 정보 조회
 * @returns 응답 본문 — data 는 ResMe
 */
export const requestMe = (): Promise<ApiResponse<ResMe>> => api.get<ResMe>("/users/me");
```

_Non-GET Method (`api/index.ts`):_

```typescript
/**
 * 내 정보 수정
 * @param params 바꿀 값
 */
export const updateMe = (params: ReqUpdateMe): Promise<ApiResponse<ResMe>> =>
  api.patch<ResMe>("/users/me", params);
```

## React Query

Rule:
Use React Query for server state. Avoid manual data fetching inside components. Do not store server data in Zustand.

설명:
API 데이터 · 서버 상태는 React Query 로 관리하고, 컴포넌트 내부에서 직접 요청하지 않습니다. 서버 데이터를 Zustand 에 저장하지 않습니다.

### React Query Pattern

설명:
API 함수를 만든 뒤에는 해당 엔티티 슬라이스에 TanStack Query 키와 옵션을 설정합니다. GET 만 query key 가 필요하고, 엔티티의 GET · 비GET 모두 query options 파일에 등록합니다. GET 의 `queryFn` 은 `unwrap` 으로 응답을 검증합니다 — `code` 가 2xx 가 아니거나 `data` 가 없으면 `HttpError` 를 던져 React Query 의 `error` 로 보냅니다.

**1. Query Keys (`src/entities/[entity-name]/queries/queryKeys.ts`)**

- Only **GET methods** require a query key. Build keys hierarchically so a parent key invalidates its children.

**2. Query Options (`src/entities/[entity-name]/queries/queryOptions.ts`)**

- **All entity methods** (GET and non-GET) are registered in this file.
- **GET methods (Queries):** use TanStack `queryOptions()` with `queryKey` and `queryFn`; override defaults (`staleTime`, `gcTime`) only when needed. The `queryFn` must return `unwrap(await request…())`.
- **Non-GET methods (Mutations):** only define `mutationFn` mapped to the API function.
- Feature-only actions (e.g. `login`, `logout`) pass the feature's API function to `useMutation` directly.
- Components consume options as `useQuery(userQueries.me())` / `useMutation(userQueries.updateMe())`.

**Examples (`queryKeys.ts` · `queryOptions.ts`):**

```typescript
export const userKeys = {
  all: ["user"] as const,
  me: () => [...userKeys.all, "me"] as const,
};

export const userQueries = {
  /**
   * 내 정보 조회
   */
  me: () =>
    queryOptions({
      queryKey: userKeys.me(),
      queryFn: async () => unwrap(await requestMe()),
    }),

  /**
   * 내 정보 수정
   */
  updateMe: () => ({
    mutationFn: updateMe,
  }),
};
```

## Zustand

Rule:
Use Zustand for client/UI state only. Avoid duplicating server state already held by React Query.

설명:
Zustand 는 UI 상태 · 클라이언트 전용 상태에만 사용하고, React Query 데이터와 동일한 상태를 중복 저장하지 않습니다.

### Zustand Store Pattern

설명:
새 Zustand 스토어는 그 상태를 가진 슬라이스의 `model/[name].store.ts` **파일 하나**로 만듭니다. Next.js 에서 요청 · 화면끼리 상태가 섞이지 않도록 전역 `create` 훅을 쓰지 않고 vanilla `createStore` 를 `createStoreContext` 로 감쌉니다. Provider 는 필요한 라우트의 layout 에서만 감싸고, 컴포넌트에서는 selector 로 필요한 값만 골라 불필요한 리렌더를 막습니다.

**1. `[name].store.ts` (State, Actions, Provider, Hook)**

- Start the file with `"use client";`.
- Define the `[Name]Store` type (state + actions).
- Export `const [[Name]StoreProvider, use[Name]Store] = createStoreContext("[Name]", () => createStore<[Name]Store>()((set) => ({ … })))`.
- Re-export the provider (and the hook if other slices need it) from the slice's `index.ts`.

**2. Mount the Provider**

- Wrap only the route segment that needs it, in its `layout.tsx` (e.g. `src/app/(main)/layout.tsx`). Do not mount store providers in the root layout.

**3. Usage (Consuming the Store)**

- Always access the store through the generated hook, selecting specific values to prevent unnecessary re-renders.
- **Format:**
  ```typescript
  const variable = use[Name]Store((state) => state.variable);
  ```

**Example (`widgets/app-shell/model/shell.store.ts`):**

```typescript
"use client";

interface ShellStore {
  sidebarOpen: boolean;
  toggleSidebar: () => void;
}

export const [ShellStoreProvider, useShellStore] = createStoreContext("Shell", () =>
  createStore<ShellStore>()((set) => ({
    sidebarOpen: true,
    toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  }))
);
```

---

# 6. UI & Styling

## UI Development

Rule:
Use shadcn components first, reuse existing shared components, and create new components only when necessary. Try absorbing differences as a new variant before creating a new component.

설명:
새 UI 를 만들기 전에 shadcn 컴포넌트(`src/shared/ui/shadcn/`) 또는 공용 컴포넌트(`src/shared/ui/`)를 먼저 확인해 재사용합니다. 기존 UI 로 해결되지 않을 때만 새 컴포넌트를 만들며, 조금 다른 UI 는 바로 새로 만들지 말고 기존 컴포넌트의 variant 로 흡수할 수 있는지 먼저 검토합니다. (상세: 아래 Component Consistency)

Rule:
Add shadcn components with `pnpm dlx shadcn@latest add <name>` (they land in `src/shared/ui/shadcn/`), then run `pnpm lint:fix` to apply the project import order. Shared components that are not from shadcn go in `src/shared/ui/<name>/`, not in the `shadcn/` folder.

설명:
shadcn 컴포넌트는 CLI 로 받고, 받은 뒤 `pnpm lint:fix` 로 import 순서를 맞춥니다. shadcn 이 아닌 공용 컴포넌트는 `src/shared/ui/<이름>/` 에 두고 `shadcn/` 폴더에 섞지 않습니다.

## Styling Rules

Rule:
Use Tailwind CSS for styling. SCSS is not set up (no `sass` dependency) — a `.scss` file will fail the build; if Tailwind is insufficient, use plain CSS or surface it first. Avoid hardcoded style values — use the design tokens in `src/shared/ui/styles/theme.css` through Tailwind utilities (`bg-primary`, `text-muted-foreground`, `border-border`, `rounded-lg`); no raw hex (`#3550E6`, `bg-[#…]`) and no Tailwind palette colors (`bg-blue-500`). Dark mode switches token values via `<html class="dark">` — do not add `dark:` color overrides. Use the `cn()` helper for conditional or merged classNames.

설명:
스타일은 Tailwind CSS 를 사용합니다. SCSS 는 설정돼 있지 않아 `.scss` 파일을 만들면 빌드가 깨집니다. Tailwind 로 어려우면 일반 CSS 를 쓰거나 먼저 알립니다. 색 · 둥글기 · 그림자는 하드코딩하지 않고 `theme.css` 의 토큰을 Tailwind 유틸리티로 씁니다. 다크 모드는 `.dark` 가 토큰 값을 바꾸므로 `dark:` 로 색을 따로 주지 않습니다. 조건부/병합 className 은 문자열 직접 조합 대신 `@/shared/lib/utils` 의 `cn()` 을 사용합니다. 브랜드 색은 `theme.css` 의 `:root` · `.dark` 값만 바꿉니다.

## Component Consistency

Rule:
Keep all screens visually consistent by using shared components through variants and design tokens — never one-off overrides.

설명:
핵심은 **전 화면이 공통 컴포넌트를 동일하게 사용해 일관성을 유지**하는 것입니다. 공통 컴포넌트를 잘 만들어도 **쓰는 방식**에 따라 같은 버튼이 화면마다 달라질 수 있어 아래를 팀 규칙으로 합의합니다.

### 일관성이 깨지는 4가지 경우

| #   | 상황                       | 이유                                           | 분류        |
| --- | -------------------------- | ---------------------------------------------- | ----------- |
| ①   | 공통 컴포넌트 안 씀        | 생짜 `<button>`/`<div>`로 직접 제작            | 안 쓴 경우  |
| ②   | 컴포넌트는 쓰지만 override | `className`/`style`로 색·radius·padding 덮어씀 | 쓰는데 깨짐 |
| ③   | 하드코딩 색/값             | 토큰 대신 `#4f6ef7` 같은 값 직접 박음          | 쓰는데 깨짐 |
| ④   | 포크/복붙                  | 비슷한 컴포넌트를 따로 하나 더 만듦            | 안 쓴 경우  |

Rule:
When a UI looks different, first use an existing variant/size/component; if none fits, add a variant to the shared component (`cva` in `src/shared/ui/shadcn/*`); create a new component in `src/shared/ui/<name>/` only when it is truly a different component. Do not override a shared component's color, radius, or padding with `className` at the call site.

설명:
"다르다 → 바로 새로 만든다"가 아니라 **"다르다 → 기존 variant · size · 컴포넌트로 해결 → 안 되면 공용 컴포넌트에 variant 추가 → 정말 다른 컴포넌트면 `src/shared/ui/<이름>/` 에 새로 만든다"** 순서를 따릅니다. 반복되는 override 는 일회성으로 두지 말고 variant 로 올립니다. 레이아웃용 className(여백 · 배치 · 너비)은 괜찮고, 모양(색 · 둥글기 · 안쪽 여백)을 덮어쓰지 않습니다.

## Browser Support

Rule:
This project's Baseline target is Baseline Widely available. For features newer than that, add a fallback.

설명:
지원 브라우저 기준(Baseline)은 Widely available(주요 브라우저가 모두 지원한 지 30개월이 넘은 기능)입니다. 그보다 새 기능을 쓸 때는 대체 코드를 붙입니다.

---

# 7. Working Rules

## Code Change Rules

Rule:
Follow the existing folder structure (FSD layers), avoid modifying unrelated files, prefer small and focused changes, and avoid large refactors unless requested.

설명:

- 기존 폴더 구조(FSD 레이어)를 유지하고, 새 코드는 역할에 맞는 레이어에 배치합니다. (상세: [3. Architecture](#3-architecture))
- 요청과 관련 없는 파일은 수정하지 않습니다.
- 가능하면 작은 단위로 변경합니다.
- 요청이 없는 대규모 리팩토링은 수행하지 않습니다.

## Pre-Completion Checklist

Rule:
Before completing a task, verify there are no TypeScript errors, ESLint errors or warnings, and failing tests. Run the E2E tests when auth or screen flows change.

설명:
작업 완료 전에 TypeScript 오류, ESLint 오류 · 경고, 실패한 테스트가 없는지 확인합니다. 인증 · 화면 흐름을 바꿨다면 E2E 도 돌립니다.

Run:

```
pnpm type-check
pnpm lint
pnpm test
pnpm build
pnpm e2e   # 인증 · 화면 흐름을 바꿨을 때
```

---

# 8. Reference

## Project Icons

Rule:
Use the following icons in commits or documentation.

설명:
프로젝트에서는 아래 이모지를 사용합니다.

- ✅ success
- 🐞 bug
- 🎉 feature
- ⭐ improvement
- 📊 data
- 👍 approval
- 🛑 warning
- ☠️ critical issue
