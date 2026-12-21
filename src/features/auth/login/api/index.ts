import type { ReqLogin } from "@/features/auth/login/model/schema";
import { api, type ApiResponse } from "@/shared/api";

/**
 * 로그인 — BFF 가 토큰을 httpOnly 쿠키로 심는다. 응답 data 는 없다.
 * @param params 이메일 · 비밀번호
 */
export const login = (params: ReqLogin): Promise<ApiResponse<null>> =>
  api.post<null>("/auth/login", params);
