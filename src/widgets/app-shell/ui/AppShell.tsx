"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { useQuery } from "@tanstack/react-query";
import { PanelLeft } from "lucide-react";

import { userQueries } from "@/entities/user";
import { LogoutButton } from "@/features/auth/logout";
import { ROUTES } from "@/shared/config/routes";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/shadcn/button";
import { useShellStore } from "@/widgets/app-shell/model/shell.store";

const NAV_ITEMS = [{ href: ROUTES.home, label: "홈" }];

/** 앱 틀 — 헤더 · 사이드바 · 본문. 각 기능은 features · entities 에서 가져와 배치만 한다. */
export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const sidebarOpen = useShellStore((s) => s.sidebarOpen);
  const toggleSidebar = useShellStore((s) => s.toggleSidebar);
  const { data: me } = useQuery(userQueries.me());

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="flex h-14 items-center gap-3 border-b px-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={toggleSidebar}
          aria-label={sidebarOpen ? "사이드바 닫기" : "사이드바 열기"}
          aria-expanded={sidebarOpen}
          aria-controls="app-sidebar"
        >
          <PanelLeft />
        </Button>
        <span className="font-semibold">FSD Standard</span>
        <div className="ml-auto flex items-center gap-3">
          {me && <span className="text-sm text-muted-foreground">{me.name}</span>}
          <LogoutButton />
        </div>
      </header>
      <div className="flex flex-1">
        {sidebarOpen && (
          <aside id="app-sidebar" className="w-56 border-r p-3">
            <nav className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={pathname === item.href ? "page" : undefined}
                  className={cn(
                    "rounded-md px-3 py-2 text-sm hover:bg-accent",
                    pathname === item.href && "bg-accent font-medium"
                  )}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </aside>
        )}
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
