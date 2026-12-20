import { maxLuggage, maxPassengers } from "./config";
import { nowInSiteZone } from "./format";

export type StopPayload = { query: string; lat: number | null; lng: number | null };

export type BookingPayload = {
  roundTrip: boolean;
  origin: string;
  destination: string;
  pickupAt: string;
  passengers: number;
  luggage: number;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  notes: string | null;
  stops: StopPayload[];
  distanceKm: number | null;
  durationMin: number | null;
  originLat: number | null;
  originLng: number | null;
  destinationLat: number | null;
  destinationLng: number | null;
};

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function digits(value: string): string {
  return value.replace(/[^\d]/g, "");
}

function coordPair(latValue: unknown, lngValue: unknown, maxLat: number, maxLng: number) {
  const lat = Number(latValue);
  const lng = Number(lngValue);
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    Math.abs(lat) > maxLat ||
    Math.abs(lng) > maxLng
  ) {
    return null;
  }
  return { lat, lng };
}

function validPickup(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return false;
  const [datePart, timePart] = value.split("T");
  const [y, m, d] = datePart.split("-").map(Number);
  const [hh, mm] = timePart.split(":").map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31 || hh > 23 || mm > 59) return false;
  const date = new Date(`${datePart}T${timePart}:00-05:00`);
  if (Number.isNaN(date.getTime())) return false;
  // Compare wall times, so a UTC server and a Lima customer agree.
  return value >= nowInSiteZone() && date.getTime() > Date.now() - 5 * 60 * 1000;
}

function parseStops(value: unknown): StopPayload[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      const row = (item ?? {}) as Record<string, unknown>;
      const query = text(row.query).slice(0, 160);
      const point = coordPair(row.lat, row.lng, 90, 180);
      if (query.length < 3 && !point) return null;
      return { query, lat: point?.lat ?? null, lng: point?.lng ?? null } as StopPayload;
    })
    .filter((s): s is StopPayload => s !== null)
    .slice(0, 3);
}

export function parseBookingPayload(input: unknown): { ok: true; value: BookingPayload } | { ok: false; message: string } {
  const data = (input ?? {}) as Record<string, unknown>;

  const origin = text(data.origin).slice(0, 160);
  const destination = text(data.destination).slice(0, 160);
  const pickupAt = text(data.pickupAt);
  const customerName = text(data.customerName).slice(0, 80);
  const customerPhone = text(data.customerPhone).slice(0, 30);
  const customerEmail = text(data.customerEmail).slice(0, 120);
  const notes = text(data.notes).slice(0, 400);

  if (origin.length < 3) return { ok: false, message: "Indica un punto de recojo." };
  if (destination.length < 3) return { ok: false, message: "Indica un destino." };
  if (!validPickup(pickupAt)) return { ok: false, message: "Elige una fecha y hora válidas, desde ahora en adelante." };

  const passengers = Number(data.passengers);
  if (!Number.isInteger(passengers) || passengers < 1 || passengers > maxPassengers) {
    return { ok: false, message: `El Nissan Tiida admite de 1 a ${maxPassengers} pasajeros.` };
  }

  const luggage = Number(data.luggage ?? 0);
  if (!Number.isInteger(luggage) || luggage < 0 || luggage > maxLuggage) {
    return { ok: false, message: `El Nissan Tiida admite hasta ${maxLuggage} maletas grandes (o combina maletas y mochilas). Escríbenos por WhatsApp si llevas equipaje especial.` };
  }

  if (customerName.length < 2) return { ok: false, message: "Escribe tu nombre." };

  const phoneDigits = digits(customerPhone);
  if (phoneDigits.length < 6 || phoneDigits.length > 15) {
    return { ok: false, message: "Escribe un número de WhatsApp válido." };
  }

  if (customerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(customerEmail)) {
    return { ok: false, message: "Revisa el correo electrónico." };
  }

  const stops = parseStops(data.stops);

  const distance = Number(data.distanceKm);
  const duration = Number(data.durationMin);
  const originPoint = coordPair(data.originLat, data.originLng, 90, 180);
  const destinationPoint = coordPair(data.destinationLat, data.destinationLng, 90, 180);

  return {
    ok: true,
    value: {
      roundTrip: Boolean(data.roundTrip),
      origin,
      destination,
      pickupAt,
      passengers,
      luggage,
      customerName,
      customerPhone,
      customerEmail: customerEmail || null,
      notes: notes || null,
      stops,
      distanceKm: Number.isFinite(distance) && distance > 0 ? distance : null,
      durationMin: Number.isFinite(duration) && duration > 0 ? duration : null,
      originLat: originPoint?.lat ?? null,
      originLng: originPoint?.lng ?? null,
      destinationLat: destinationPoint?.lat ?? null,
      destinationLng: destinationPoint?.lng ?? null,
    },
  };
}
