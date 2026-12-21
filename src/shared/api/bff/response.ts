// BFF 응답 만들기 — 브라우저가 받는 JSON 은 언제나 { code, message, data } 한 모양이다.
import { NextResponse } from "next/server";

import { STATUS_CODES } from "node:http";

import type { ApiResponse } from "@/shared/api/types";

// 업스트림 응답에서 브라우저까지 넘길 헤더 — 파일 내려받기 · 보안 헤더
const PASS_HEADERS = [
  "content-type",
  "content-disposition",
  "x-content-type-options",
  "content-security-policy",
];

/**
 * BFF 가 직접 만드는 에러 응답
 * @param status HTTP 상태
 * @param message 문구 — 없으면 상태 기본 문구
 */
export function errorResponse(status: number, message?: string) {
  return NextResponse.json<ApiResponse>(
    { code: status, message: message || STATUS_CODES[status] || "Error", data: null },
    { status }
  );
}

function isApiResponse(json: unknown): json is ApiResponse {
  return (
    typeof json === "object" &&
    json !== null &&
    typeof (json as ApiResponse).code === "number" &&
    typeof (json as ApiResponse).message === "string"
  );
}

/**
 * 업스트림 응답 → 브라우저 응답
 * - JSON: { code, message, data } 모양이 아니면 감싸서 맞춘다
 * - 그 밖(파일 등): 본문을 버퍼에 담지 않고 그대로 흘려보낸다
 * - Set-Cookie 는 넘기지 않는다 — 브라우저 쿠키는 BFF 만 쓴다
 * @param upstream 업스트림 응답
 */
export async function toNextResponse(upstream: Response): Promise<NextResponse> {
  const { status } = upstream;
  const headers = new Headers();
  for (const name of PASS_HEADERS) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }

  const isJson = headers.get("content-type")?.includes("application/json");
  if (status === 204 || !isJson) {
    return new NextResponse(status === 204 ? null : upstream.body, { status, headers });
  }

  const json: unknown = await upstream.json().catch(() => null);
  const body: ApiResponse = isApiResponse(json)
    ? { code: json.code, message: json.message, data: json.data ?? null }
    : { code: status, message: STATUS_CODES[status] ?? "", data: json };
  return NextResponse.json(body, { status, headers });
}
