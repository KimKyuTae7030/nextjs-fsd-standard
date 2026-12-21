import type { ResMe } from "@/entities/user/model/types";
import { api, type ApiResponse } from "@/shared/api";

// 이름 규칙: GET 은 request*, 그 밖(POST · PUT · DELETE)은 동사로 시작 (create* · update* · delete*)

/**
 * 내 정보 조회
 * @returns 응답 본문 — data 는 ResMe
 */
export const requestMe = (): Promise<ApiResponse<ResMe>> => api.get<ResMe>("/users/me");
