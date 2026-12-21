"use client";

import { createStore } from "zustand/vanilla";

import { createStoreContext } from "@/shared/lib/create-store-context";

/** 앱 틀의 화면 상태 — 서버 데이터는 두지 않는다 */
interface ShellStore {
  sidebarOpen: boolean;
  toggleSidebar: () => void;
}

export const [ShellStoreProvider, useShellStore] = createStoreContext("Shell", () =>
  createStore<ShellStore>()((set) => ({
    sidebarOpen: true,
    toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  }))
);
