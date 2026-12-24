// Google login BFF — idToken AstroServ ko, token HttpOnly cookie mein.
import type { NextRequest } from "next/server";
import { handleAppAuth } from "@/lib/app-auth-server";

export async function POST(req: NextRequest) {
  return handleAppAuth(req, "google");
}
