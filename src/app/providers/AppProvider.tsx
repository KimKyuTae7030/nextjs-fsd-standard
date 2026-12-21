"use client";

import { useState } from "react";

import { QueryClientProvider } from "@tanstack/react-query";

import { createQueryClient } from "@/shared/lib/query-client";

/**
 * 앱 전체 Provider — React Query 만 둔다.
 * Zustand 스토어 Provider 는 전역에 두지 않고, 필요한 라우트의 layout 에서 감싼다.
 */
export function AppProvider({ children }: { children: React.ReactNode }) {
  // 함수를 넘겨(lazy init) 클라이언트를 한 번만 만든다. 렌더마다 새로 만들면 캐시가 사라진다.
  const [queryClient] = useState(createQueryClient);
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
