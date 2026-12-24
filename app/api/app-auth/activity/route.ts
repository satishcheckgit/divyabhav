// Bhakti ginati: GET kul ginati, POST {kind:"bell"|"jaap",count} badhaav.
import type { NextRequest } from "next/server";
import { handleAppAuth } from "@/lib/app-auth-server";

export async function GET(req: NextRequest) {
  return handleAppAuth(req, "activityGet");
}

export async function POST(req: NextRequest) {
  return handleAppAuth(req, "activityPost");
}
