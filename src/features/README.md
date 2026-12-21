# features

사용자 행동 하나 — 로그인, 로그아웃, 검색, 파일 올리기.

- 폼 · 버튼 · 그 행동의 mutation 과 검증 스키마를 둔다.
- import 가능: `entities` · `shared`
- 다른 feature 를 가져오지 않는다. 두 feature 를 함께 쓰는 곳은 widgets 나 app 이다.
- 구조: `features/<group>/<slice>/{ui,model,hooks,lib}/…` + `index.ts`(공개 API)
