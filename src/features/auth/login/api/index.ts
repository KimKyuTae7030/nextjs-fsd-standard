import type { ReqLogin } from "@/features/auth/login/model/schema";
import { api } from "@/shared/api";

/** 로그인 — BFF 가 토큰을 httpOnly 쿠키로 심는다. 응답 data 는 없다. */
export const login = (params: ReqLogin) => api.post<null>("/auth/login", params);
