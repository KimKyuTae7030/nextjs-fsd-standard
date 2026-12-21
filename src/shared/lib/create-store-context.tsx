"use client";

import { createContext, useContext, useState } from "react";

import { type StoreApi, useStore } from "zustand";

/**
 * Zustand 스토어를 Context 로 감싼다 — Provider 하나 · 선택 훅 하나를 돌려준다.
 *
 * 전역 `create` 훅을 쓰지 않는 이유: 모듈 전역 스토어는 서버에서 요청끼리 상태가 섞이고,
 * 화면을 떠나도 값이 남는다. Provider 가 마운트될 때 스토어를 만들고, 그 아래에서만 쓰게 한다.
 * 스토어 파일 맨 위에 "use client" 를 둔다 — Context 는 클라이언트에서만 만들 수 있다.
 * @param name 에러 문구에 쓸 이름
 * @param createStore `zustand/vanilla` 의 createStore 로 스토어를 만드는 함수
 * @example
 * export const [CounterProvider, useCounterStore] = createStoreContext("Counter", () =>
 *   createStore<CounterStore>()((set) => ({ count: 0, inc: () => set((s) => ({ count: s.count + 1 })) }))
 * );
 * const count = useCounterStore((s) => s.count); // 필요한 값만 골라 리렌더를 줄인다
 */
export function createStoreContext<S>(name: string, createStore: () => StoreApi<S>) {
  const StoreContext = createContext<StoreApi<S> | null>(null);

  function Provider({ children }: { children: React.ReactNode }) {
    const [store] = useState(createStore);
    return <StoreContext value={store}>{children}</StoreContext>;
  }

  function useSelector<T>(selector: (state: S) => T): T {
    const store = useContext(StoreContext);
    // Provider 밖에서 부르면 바로 알린다 — 조용히 빈 값을 주면 원인을 찾기 어렵다.
    if (!store) throw new Error(`use${name}Store 는 ${name}Provider 안에서만 쓴다.`);
    return useStore(store, selector);
  }

  return [Provider, useSelector] as const;
}
