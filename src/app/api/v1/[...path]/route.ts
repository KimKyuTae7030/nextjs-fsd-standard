import type { NextRequest } from "next/server";

import { proxyWithAuth } from "@/shared/api/bff";

/** /api/v1/* 전부를 업스트림으로 넘긴다. 따로 만든 라우트(auth/login 등)가 이 catch-all 보다 먼저 잡힌다. */
async function handler(req: NextRequest, ctx: RouteContext<"/api/v1/[...path]">) {
  const { path } = await ctx.params;
  return proxyWithAuth(req, path);
}

export { handler as DELETE, handler as GET, handler as PATCH, handler as POST, handler as PUT };
