"use client";

import { useRouter } from "next/navigation";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { logout } from "@/features/auth/logout/api";
import { ROUTES } from "@/shared/config/routes";
import { Button } from "@/shared/ui/shadcn/button";

export function LogoutButton() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: logout,
    // 실패해도 로그인 화면으로 — BFF 는 업스트림 실패와 상관없이 쿠키를 지운다.
    onSettled: () => {
      // 다음 사용자에게 이전 사용자의 캐시가 보이지 않게 비운다.
      queryClient.clear();
      router.replace(ROUTES.login);
    },
  });

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={() => mutation.mutate()}
      disabled={mutation.isPending}
    >
      로그아웃
    </Button>
  );
}
