// .env.local 이 없으면 .env.example 을 복사해 만든다 — 처음 받은 사람도 `pnpm dev` 한 번으로 시작한다.
import { copyFileSync, existsSync } from "node:fs";

if (!existsSync(".env.local")) {
  copyFileSync(".env.example", ".env.local");
  console.log(".env.local 을 .env.example 에서 만들었다. 값을 확인한다.");
}
