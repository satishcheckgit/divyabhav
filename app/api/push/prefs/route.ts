// सूचना पसंद (prefs) बदलना — proxy.
import type { NextRequest } from "next/server";
import { handlePush } from "@/lib/push-server";

export async function POST(req: NextRequest) {
  return handlePush(req, "prefs");
}

export async function PATCH(req: NextRequest) {
  return handlePush(req, "prefs");
}
