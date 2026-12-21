import { QueryClient } from "@tanstack/react-query";

/** QueryClient 기본값 — 화면마다 다르게 해야 하면 queryOptions 에서 덮어쓴다 */
export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 5 * 60 * 1000, // 5분 동안 다시 받지 않는다
        gcTime: 10 * 60 * 1000, // 쓰지 않는 캐시는 10분 뒤 정리
        refetchOnWindowFocus: false, // 탭을 오갈 때 화면이 깜빡이지 않게
        retry: 1,
      },
      mutations: {
        retry: 0, // 변경 요청은 다시 보내지 않는다 — 두 번 저장될 수 있다
      },
    },
  });
}
