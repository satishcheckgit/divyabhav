// Ek saved kundli: padho (GET), mitayo (DELETE), badlo (PATCH —
// label/mukhya aadi). Proxy, cookie token, jawab no-store.
import type { NextRequest } from "next/server";
import { handleAppAuth } from "@/lib/app-auth-server";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, ctx: Ctx) {
  return handleAppAuth(req, "kundliGet", (await ctx.params).id);
}

export async function DELETE(req: NextRequest, ctx: Ctx) {
  return handleAppAuth(req, "kundliDelete", (await ctx.params).id);
}

export async function PATCH(req: NextRequest, ctx: Ctx) {
  return handleAppAuth(req, "kundliPatch", (await ctx.params).id);
}
