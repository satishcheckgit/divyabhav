// Push subscription हटाना — proxy.
import type { NextRequest } from "next/server";
import { handlePush } from "@/lib/push-server";

export async function POST(req: NextRequest) {
  return handlePush(req, "unsubscribe");
}
