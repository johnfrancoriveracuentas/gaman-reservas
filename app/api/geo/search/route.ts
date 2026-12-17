import { NextResponse } from "next/server";
import { RouteError, searchPlaces } from "@/lib/geo";
import { clientIp } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const query = new URL(req.url).searchParams.get("q")?.trim() ?? "";
  if (query.length < 3) {
    return NextResponse.json({ ok: true, results: [] });
  }
  if (!rateLimit(`geo-search:${clientIp(req)}`, 20, 60_000)) {
    return NextResponse.json(
      { ok: false, message: "Demasiadas búsquedas seguidas. Espera un momento." },
      { status: 429 },
    );
  }

  try {
    const results = await searchPlaces(query);
    return NextResponse.json({ ok: true, results });
  } catch (error) {
    const message =
      error instanceof RouteError ? error.message : "No pudimos buscar direcciones en este momento.";
    return NextResponse.json({ ok: false, message }, { status: 422 });
  }
}
