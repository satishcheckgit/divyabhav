// VAPID public key (public है, secret नहीं) — env या AstroServ से.
import type { NextRequest } from "next/server";
import { handlePush } from "@/lib/push-server";

export async function GET(req: NextRequest) {
  return handlePush(req, "vapidPublicKey");
}
