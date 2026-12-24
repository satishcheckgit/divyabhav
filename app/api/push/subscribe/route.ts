// Push subscription + prefs AstroServ को — proxy (API key server पर ही).
import type { NextRequest } from "next/server";
import { handlePush } from "@/lib/push-server";

export async function POST(req: NextRequest) {
  return handlePush(req, "subscribe");
}
