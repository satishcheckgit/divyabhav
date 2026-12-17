// Kundli BFF — browser sirf is route ko bulata hai, AstroServ API key
// server par hi rehti hai. Galat input yahin ruk jata hai (400, Hindi
// message), backend tak jaata hi nahi — credits barbaad nahi hote.
// Jawab kabhi cache nahi hota: ye personal janm data hai.
import { NextResponse, type NextRequest } from "next/server";
import { fetchKundali, todayIn } from "@/lib/astroserv";
import { validateKundliInput } from "@/lib/kundli-map";

const MAX_BODY_BYTES = 4096;

export async function POST(req: NextRequest) {
  const text = await req.text().catch(() => "");
  if (text.length > MAX_BODY_BYTES) {
    return NextResponse.json(
      { error: "कुंडली की जानकारी बहुत लंबी है, फिर से भरें।" },
      { status: 413, headers: { "Cache-Control": "no-store" } }
    );
  }
  let raw: unknown = null;
  try {
    raw = JSON.parse(text);
  } catch {
    return NextResponse.json(
      { error: "कुंडली की जानकारी सही नहीं मिली, फिर से भरें।" },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const validation = validateKundliInput(raw, todayIn());
  if (!validation.ok) {
    return NextResponse.json(
      { error: validation.error },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const result = await fetchKundali(validation.input);
  return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
}
