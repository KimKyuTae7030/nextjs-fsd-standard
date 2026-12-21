import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";
import jsxA11y from "eslint-plugin-jsx-a11y";
import simpleImportSort from "eslint-plugin-simple-import-sort";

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

      // 상위 폴더 상대 경로(../) 대신 @/ 경로 — 파일을 옮겨도 import 가 깨지지 않고, 어느 레이어에서 오는지 보인다.
      "no-restricted-imports": [
        "error",
        { patterns: [{ group: ["../*"], message: "상위 폴더는 '@/...' 경로로 가져온다." }] },
      ],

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
  // 포맷은 Prettier 가 맡는다 — 겹치는 ESLint 규칙을 끈다. 맨 뒤에 둔다.
  prettier,
]);
