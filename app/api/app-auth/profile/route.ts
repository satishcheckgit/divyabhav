// Profile padhna (GET) + badlav save karna (PATCH) — proxy.
import type { NextRequest } from "next/server";
import { handleAppAuth } from "@/lib/app-auth-server";

export async function GET(req: NextRequest) {
  return handleAppAuth(req, "profileGet");
}

export async function PATCH(req: NextRequest) {
  return handleAppAuth(req, "profilePatch");
}
