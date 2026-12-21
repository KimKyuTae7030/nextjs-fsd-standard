# entities

도메인 대상 — User, Project, Order. 서버 데이터의 모양과 가져오는 방법.

- `api/` 요청 함수 · `model/` 타입 · 상수 · `queries/` React Query 키와 옵션 · `hooks/` · `ui/` 대상을 보여 주는 작은 UI
- import 가능: `shared`
- 구조: `entities/<slice>/{api,model,queries,hooks,ui}/…` + `index.ts`(공개 API)
