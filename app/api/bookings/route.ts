import { NextResponse } from "next/server";
import { createBooking } from "@/lib/db";
import { estimateRoute } from "@/lib/geo";
import { clientIp } from "@/lib/http";
import { isAirportAddress, priceTrip } from "@/lib/pricing";
import { rateLimit } from "@/lib/rate-limit";
import { parseBookingPayload } from "@/lib/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!rateLimit(`booking:${clientIp(req)}`, 6, 60_000)) {
    return NextResponse.json(
      { ok: false, message: "Demasiados intentos seguidos. Espera un minuto o escríbenos por WhatsApp." },
      { status: 429 },
    );
  }

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ ok: false, message: "Solicitud inválida." }, { status: 400 });
  }

  const parsed = parseBookingPayload(raw);
  if (!parsed.ok) {
    return NextResponse.json({ ok: false, message: parsed.message }, { status: 400 });
  }
  const value = parsed.value;

  let distanceKm = value.distanceKm;
  let durationMin = value.durationMin;
  let originLat = value.originLat;
  let originLng = value.originLng;
  let destinationLat = value.destinationLat;
  let destinationLng = value.destinationLng;
  let serverPriced = false;
  let resolvedStopLabels: string[] = [];

  try {
    const route = await estimateRoute(
      {
        query: value.origin,
        lat: value.originLat,
        lon: value.originLng,
      },
      {
        query: value.destination,
        lat: value.destinationLat,
        lon: value.destinationLng,
      },
      value.stops.map((s) => ({ query: s.query, lat: s.lat, lon: s.lng })),
    );
    distanceKm = route.distanceKm;
    durationMin = route.durationMin;
    originLat = route.origin.lat;
    originLng = route.origin.lon;
    destinationLat = route.destination.lat;
    destinationLng = route.destination.lon;
    resolvedStopLabels = route.stops.map((s) => s.label);
    serverPriced = true;
  } catch {
    // Do not trust a browser-supplied distance for the price. Without a
    // verified route the booking stays as a manual quote.
    resolvedStopLabels = value.stops.map((s) => s.query).filter(Boolean);
  }

  let priceCents: number | null = null;
  if (serverPriced && distanceKm !== null && distanceKm > 0) {
    priceCents = priceTrip({
      distanceKm,
      durationMin: durationMin ?? 0,
      pickupAt: value.pickupAt,
      roundTrip: value.roundTrip,
      airport: isAirportAddress(value.origin, value.destination),
    }).totalCents;
  }

  const notes = [
    resolvedStopLabels.length ? `Paradas: ${resolvedStopLabels.join(" -> ")}` : "",
    value.notes ?? "",
  ]
    .filter(Boolean)
    .join(" | ") || null;

  try {
    const booking = await createBooking({
      roundTrip: value.roundTrip,
      origin: value.origin,
      destination: value.destination,
      pickupAt: value.pickupAt,
      passengers: value.passengers,
      luggage: value.luggage,
      distanceKm,
      durationMin,
      originLat,
      originLng,
      destinationLat,
      destinationLng,
      priceCents,
      customerName: value.customerName,
      customerPhone: value.customerPhone,
      customerEmail: value.customerEmail,
      notes,
    });

    return NextResponse.json({ ok: true, code: booking.code });
  } catch (error) {
    console.error("Booking creation failed", error);
    return NextResponse.json(
      { ok: false, message: "No pudimos guardar la reserva. Intenta de nuevo en un momento." },
      { status: 500 },
    );
  }
}
