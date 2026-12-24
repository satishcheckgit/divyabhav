// Logout — AstroServ token band + cookie saaf (har haal mein).
import type { NextRequest } from "next/server";
import { handleAppAuth } from "@/lib/app-auth-server";

export async function POST(req: NextRequest) {
  return handleAppAuth(req, "logout");
}
