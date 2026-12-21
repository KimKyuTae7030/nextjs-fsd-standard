import { isAxiosError } from "axios";

import type { ApiResponse } from "./types";

/** HTTP 는 성공했지만 본문이 실패를 말할 때(code 가 2xx 가 아님 · data 없음) 던지는 에러 */
export class HttpError extends Error {
  readonly code: number;

  constructor(code: number, message: string) {
    super(message);
    this.name = "HttpError";
    this.code = code;
  }
}

/**
 * 에러의 HTTP 상태 — React Query 의 `error` 처럼 타입을 모를 때 쓴다
 * @param error 잡은 에러
 * @returns 상태 코드, 알 수 없으면 undefined
 */
export function getErrorStatus(error: unknown): number | undefined {
  if (error instanceof HttpError) return error.code;
  if (isAxiosError(error)) return error.response?.status;
  return undefined;
}

/**
 * 화면에 보여 줄 에러 문구 — 백엔드가 준 message 를 먼저 쓴다
 * @param error 잡은 에러
 * @returns 에러 문구
 */
export function getErrorMessage(error: unknown): string {
  if (isAxiosError<ApiResponse>(error)) return error.response?.data?.message || error.message;
  if (error instanceof Error) return error.message;
  return "알 수 없는 오류가 발생했습니다.";
}
