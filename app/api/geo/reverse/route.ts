import { NextResponse } from "next/server";
import { reverseGeocode, RouteError } from "@/lib/geo";
import { clientIp } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const lat = Number(params.get("lat"));
  const lon = Number(params.get("lng") ?? params.get("lon"));

  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lon) ||
    Math.abs(lat) > 90 ||
    Math.abs(lon) > 180
  ) {
    return NextResponse.json({ ok: false, message: "Coordenadas inválidas." }, { status: 400 });
  }
  if (!rateLimit(`geo-reverse:${clientIp(req)}`, 30, 60_000)) {
    return NextResponse.json(
      { ok: false, message: "Demasiados puntos seguidos. Espera un momento." },
      { status: 429 },
    );
  }

  try {
    const point = await reverseGeocode(lat, lon);
    return NextResponse.json({ ok: true, point });
  } catch (error) {
    const message =
      error instanceof RouteError ? error.message : "No pudimos identificar ese punto.";
    return NextResponse.json({ ok: false, message }, { status: 422 });
  }
}
