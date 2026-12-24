// Main kaun hoon (GET) + khata mitana (DELETE).
import type { NextRequest } from "next/server";
import { handleAppAuth } from "@/lib/app-auth-server";

export async function GET(req: NextRequest) {
  return handleAppAuth(req, "me");
}

export async function DELETE(req: NextRequest) {
  return handleAppAuth(req, "deleteMe");
}
