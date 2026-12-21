import { z } from "zod";

/** 로그인 폼 — 화면 검증과 요청 본문이 같은 스키마를 본다 */
export const loginSchema = z.object({
  email: z.email("이메일 형식이 아닙니다."),
  password: z.string().min(1, "비밀번호를 입력하세요."),
});

/** 로그인 요청 본문 (API 요청 타입은 Req*) */
export type ReqLogin = z.infer<typeof loginSchema>;
