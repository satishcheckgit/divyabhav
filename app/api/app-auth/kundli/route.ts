// Janm kundli server par save (PUT) — proxy.
import type { NextRequest } from "next/server";
import { handleAppAuth } from "@/lib/app-auth-server";

export async function PUT(req: NextRequest) {
  return handleAppAuth(req, "kundliPut");
}
