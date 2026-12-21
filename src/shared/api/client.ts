import axios, { type AxiosRequestConfig, HttpStatusCode, isAxiosError } from "axios";

import { ROUTES } from "@/shared/config/routes";

import { HttpError } from "./error";
import type { ApiResponse } from "./types";

/** 브라우저는 BFF(이 Next 앱의 /api/v1)만 부른다. 백엔드 주소와 토큰은 브라우저에 나가지 않는다. */
export const BFF_BASE_URL = "/api/v1";

const http = axios.create({
  baseURL: BFF_BASE_URL,
  timeout: 60_000,
  // 배열은 ids=1&ids=2 로 보낸다(기본값은 ids[]=1&ids[]=2). null · undefined 값은 빠진다.
  paramsSerializer: { indexes: null },
});

http.interceptors.response.use(undefined, (error) => {
  // 401 은 BFF 가 토큰 갱신까지 실패했다는 뜻 — 로그인 화면으로 보내고, 로그인 뒤 돌아올 주소를 붙인다.
  // 로그인 화면에서 난 401(비밀번호 틀림)은 그대로 둔다.
  if (
    isAxiosError(error) &&
    error.response?.status === HttpStatusCode.Unauthorized &&
    typeof window !== "undefined" &&
    window.location.pathname !== ROUTES.login
  ) {
    const next = window.location.pathname + window.location.search;
    window.location.replace(`${ROUTES.login}?next=${encodeURIComponent(next)}`);
  }
  return Promise.reject(error);
});

/**
 * 응답 본문({ code, message, data })만 돌려주는 클라이언트 — 호출하는 쪽이 AxiosResponse 를 풀지 않는다.
 * 타입 인자는 `data` 의 타입이다: `api.get<ResMe>("/users/me")` → `Promise<ApiResponse<ResMe>>`
 */
export const api = {
  get: <T>(url: string, config?: AxiosRequestConfig) =>
    http.get<ApiResponse<T>>(url, config).then((res) => res.data),
  post: <T>(url: string, body?: unknown, config?: AxiosRequestConfig) =>
    http.post<ApiResponse<T>>(url, body, config).then((res) => res.data),
  put: <T>(url: string, body?: unknown, config?: AxiosRequestConfig) =>
    http.put<ApiResponse<T>>(url, body, config).then((res) => res.data),
  patch: <T>(url: string, body?: unknown, config?: AxiosRequestConfig) =>
    http.patch<ApiResponse<T>>(url, body, config).then((res) => res.data),
  delete: <T>(url: string, config?: AxiosRequestConfig) =>
    http.delete<ApiResponse<T>>(url, config).then((res) => res.data),
};

/**
 * 본문에서 data 를 꺼낸다 — React Query 의 queryFn 에서 쓴다
 * @param res 응답 본문
 * @returns data
 * @throws HttpError code 가 2xx 가 아니거나 data 가 없을 때
 */
export function unwrap<T>({ code, message, data }: ApiResponse<T>): T {
  if (code < 200 || code >= 300 || data === null) throw new HttpError(code, message);
  return data;
}
