import type { Metadata } from "next";

import { LoginForm } from "@/features/auth/login";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/shadcn/card";

export const metadata: Metadata = { title: "로그인" };

export default function LoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>
            <h1>로그인</h1>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <LoginForm />
        </CardContent>
      </Card>
    </main>
  );
}
