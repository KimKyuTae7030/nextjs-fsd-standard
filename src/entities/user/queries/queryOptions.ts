import { queryOptions } from "@tanstack/react-query";

import { requestMe } from "@/entities/user/api";
import { unwrap } from "@/shared/api";

import { userKeys } from "./queryKeys";

/**
 * 쿼리 옵션 — 컴포넌트는 `useQuery(userQueries.me())` 로 쓴다.
 * queryFn 은 unwrap 으로 data 를 꺼낸다 — 실패 본문이면 HttpError 를 던져 React Query 의 error 로 간다.
 */
export const userQueries = {
  me: () =>
    queryOptions({
      queryKey: userKeys.me(),
      queryFn: async () => unwrap(await requestMe()),
    }),
};
