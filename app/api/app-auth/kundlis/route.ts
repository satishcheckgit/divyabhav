// Saved kundlis list (GET) + nayi save (POST) — proxy, cookie token.
import type { NextRequest } from "next/server";
import { handleAppAuth } from "@/lib/app-auth-server";

export async function GET(req: NextRequest) {
  return handleAppAuth(req, "kundlisGet");
}

export async function POST(req: NextRequest) {
  return handleAppAuth(req, "kundlisPost");
}
