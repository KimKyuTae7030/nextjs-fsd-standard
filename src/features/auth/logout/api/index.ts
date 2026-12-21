import { api } from "@/shared/api";

/** 로그아웃 — BFF 가 인증 쿠키를 지운다 */
export const logout = () => api.post<null>("/auth/logout");
