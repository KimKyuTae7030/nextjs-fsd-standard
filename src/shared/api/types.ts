/** 공통 응답 본문 — BFF 가 업스트림 응답을 모두 이 모양으로 맞춰 내려 준다 */
export interface ApiResponse<T = unknown> {
  code: number;
  message: string;
  data: T | null;
}
