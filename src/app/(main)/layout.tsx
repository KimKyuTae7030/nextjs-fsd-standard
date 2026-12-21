import { AppShell, ShellStoreProvider } from "@/widgets/app-shell";

/** 로그인한 화면 묶음 — 앱 틀의 스토어는 이 라우트 아래에서만 산다 */
export default function MainLayout({ children }: LayoutProps<"/">) {
  return (
    <ShellStoreProvider>
      <AppShell>{children}</AppShell>
    </ShellStoreProvider>
  );
}
