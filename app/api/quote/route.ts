import { NextResponse } from "next/server";
import { estimateRoute, RouteError } from "@/lib/geo";
import { clientIp } from "@/lib/http";
import { nowInSiteZone } from "@/lib/format";
import { isAirportAddress, priceTrip } from "@/lib/pricing";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function coord(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

export async function POST(req: Request) {
  if (!rateLimit(`quote:${clientIp(req)}`, 12, 60_000)) {
    return NextResponse.json(
      { ok: false, message: "Demasiadas solicitudes seguidas. Espera un minuto o escríbenos por WhatsApp." },
      { status: 429 },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, message: "Solicitud inválida." }, { status: 400 });
  }

  const origin = String(body.origin ?? "").trim();
  const destination = String(body.destination ?? "").trim();
  const pickupAt = String(body.pickupAt ?? "");
  const roundTrip = Boolean(body.roundTrip);
  const originLat = coord(body.originLat);
  const originLng = coord(body.originLng);
  const destinationLat = coord(body.destinationLat);
  const destinationLng = coord(body.destinationLng);
  const stops = Array.isArray(body.stops)
    ? (body.stops as Record<string, unknown>[])
        .map((s) => ({
          query: String(s?.query ?? "").trim(),
          lat: coord(s?.lat),
          lon: coord(s?.lng ?? s?.lon),
        }))
        .filter((s) => s.query.length >= 3 || (s.lat !== null && s.lon !== null))
        .slice(0, 3)
    : [];

  if (origin.length < 3 || destination.length < 3) {
    return NextResponse.json(
      { ok: false, message: "Indica desde dónde te recogemos y a dónde vas." },
      { status: 400 },
    );
  }
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(pickupAt)) {
    return NextResponse.json({ ok: false, message: "Elige fecha y hora del recojo." }, { status: 400 });
  }
  if (pickupAt < nowInSiteZone()) {
    return NextResponse.json(
      { ok: false, message: "Esa hora ya pasó. Elige una fecha y hora futuras." },
      { status: 400 },
    );
  }

  try {
    const route = await estimateRoute(
      {
        query: origin,
        lat: originLat !== null && originLng !== null ? originLat : null,
        lon: originLat !== null && originLng !== null ? originLng : null,
      },
      {
        query: destination,
        lat: destinationLat !== null && destinationLng !== null ? destinationLat : null,
        lon: destinationLat !== null && destinationLng !== null ? destinationLng : null,
      },
      stops,
    );
    const price = priceTrip({
      distanceKm: route.distanceKm,
      durationMin: route.durationMin,
      pickupAt,
      roundTrip,
      airport: isAirportAddress(origin, destination, route.originLabel, route.destinationLabel),
    });

    return NextResponse.json({
      ok: true,
      priceCents: price.totalCents,
      distanceKm: route.distanceKm,
      durationMin: route.durationMin,
      lines: price.lines,
      originLabel: route.originLabel,
      destinationLabel: route.destinationLabel,
      origin: route.origin,
      destination: route.destination,
      stops: route.stops,
      geometry: route.geometry,
    });
  } catch (error) {
    const message =
      error instanceof RouteError
        ? error.message
        : "No pudimos calcular el precio en este momento. Pide una cotización manual.";
    return NextResponse.json({ ok: false, message }, { status: 422 });
  }
}
