// Pehle login par phone ka purana data server par chadhana — proxy.
import type { NextRequest } from "next/server";
import { handleAppAuth } from "@/lib/app-auth-server";

export async function POST(req: NextRequest) {
  return handleAppAuth(req, "import");
}
