# widgets

페이지를 이루는 큰 UI 블록 — 앱 틀(app-shell), 헤더, 사이드바, 목록 패널.

- features · entities · shared 를 조합한다. 기능 로직은 features 에 두고 여기서는 배치만 한다.
- import 가능: `features` · `entities` · `shared`
- 구조: `widgets/<slice>/{ui,model}/…` + `index.ts`(공개 API)
