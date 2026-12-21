// API 타입 이름: 요청 파라미터 · 본문은 Req*, 응답 data 는 Res*

/** 내 정보 응답 data (GET /users/me) */
export interface ResMe {
  id: number;
  name: string;
  email: string;
}
