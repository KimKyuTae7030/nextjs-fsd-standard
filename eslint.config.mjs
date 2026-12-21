import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";
import jsxA11y from "eslint-plugin-jsx-a11y";
import simpleImportSort from "eslint-plugin-simple-import-sort";

// 상위 폴더 상대 경로(../) 대신 @/ 경로 — 파일을 옮겨도 import 가 깨지지 않고, 어느 레이어에서 오는지 보인다.
const PARENT_IMPORT = { group: ["../*"], message: "상위 폴더는 '@/...' 경로로 가져온다." };

// FSD 레이어 — 위에서 아래로. 위 레이어는 아래를 가져올 수 있고, 반대는 안 된다.
const LAYERS = ["app", "widgets", "features", "entities", "shared"];

// 레이어마다 자기보다 위 레이어 import 를 막는다. no-restricted-imports 는 파일마다 마지막 설정이 이기므로 PARENT_IMPORT 도 함께 넣는다.
const layerRules = LAYERS.slice(1).map((layer, i) => {
  const upper = LAYERS.slice(0, i + 1);
  return {
    files: [`src/${layer}/**`],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            PARENT_IMPORT,
            {
              group: upper.flatMap((u) => [`@/${u}`, `@/${u}/**`]),
              message: `${layer} 는 ${upper.join(" · ")} 를 가져오지 않는다 (FSD: 아래 레이어만 가져온다).`,
            },
          ],
        },
      ],
    },
  };
});

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
  {
    plugins: { "simple-import-sort": simpleImportSort },
    rules: {
      // 접근성 — eslint-config-next 는 jsx-a11y 를 일부만 켠다. 권장 세트 전체를 켠다.
      ...jsxA11y.flatConfigs.recommended.rules,

      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      "no-console": "warn",
      "no-debugger": "warn",
      "prefer-const": "error",
      "no-var": "error",

      "no-restricted-imports": ["error", { patterns: [PARENT_IMPORT] }],

      // import 순서: react · next → 패키지 → @/ 별칭 → 같은 폴더 → css → side-effect
      "simple-import-sort/imports": [
        "error",
        {
          groups: [
            ["^react", "^next"],
            ["^@?\\w"],
            ["^@/"],
            ["^\\./"],
            ["^.+\\.css$"],
            ["^\\u0000"],
          ],
        },
      ],
      "simple-import-sort/exports": "error",
    },
  },
  ...layerRules,
  // 터미널에서 돌리는 스크립트 · e2e 가짜 백엔드는 console 로 상태를 알린다.
  { files: ["scripts/**", "e2e/**"], rules: { "no-console": "off" } },
  // 포맷은 Prettier 가 맡는다 — 겹치는 ESLint 규칙을 끈다. 맨 뒤에 둔다.
  prettier,
]);
