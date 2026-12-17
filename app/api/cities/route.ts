// City search proxy — browser sirf is route ko bulata hai,
// AstroServ API key server par hi rehti hai.
// Backend/key na ho toh built-in major cities list se jawab milta hai,
// taaki picker sample/offline mode mein bhi chale.
import { NextResponse, type NextRequest } from "next/server";
import { filterCities, POPULAR_CITIES } from "@/lib/city";
import { searchCities } from "@/lib/astroserv";

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") || "").slice(0, 64);
  const remote = await searchCities(q);
  const cities = remote ?? (q.trim() ? filterCities(q) : POPULAR_CITIES);
  return NextResponse.json(
    { cities, source: remote ? "astroserv" : "fallback" },
    { headers: { "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400" } }
  );
}
