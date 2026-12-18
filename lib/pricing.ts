import { pricing } from "./config";

export type PriceLine = { label: string; cents: number };

export type PriceResult = {
  totalCents: number;
  lines: PriceLine[];
  nightSurcharge: boolean;
  airportFee: boolean;
};

export function pickupHour(pickupAt: string): number {
  const time = pickupAt.split("T")[1] ?? "00:00";
  return Number.parseInt(time.slice(0, 2), 10) || 0;
}

export function isNight(pickupAt: string): boolean {
  const hour = pickupHour(pickupAt);
  const { nightFrom, nightTo } = pricing;
  return nightFrom > nightTo ? hour >= nightFrom || hour < nightTo : hour >= nightFrom && hour < nightTo;
}

export function isAirportAddress(...values: string[]): boolean {
  const text = values.join(" ").toLowerCase();
  return /aeropuerto|jorge ch[aá]vez|callao/.test(text);
}

function roundToHalfSol(cents: number): number {
  return Math.round(cents / 50) * 50;
}

export type PriceInput = {
  distanceKm: number;
  durationMin: number;
  pickupAt: string;
  roundTrip: boolean;
  airport: boolean;
};

export function priceTrip(input: PriceInput): PriceResult {
  const lines: PriceLine[] = [];
  const distanceKm = Math.max(0, input.distanceKm);
  const durationMin = Math.max(0, input.durationMin);

  lines.push({ label: "Reserva de horario y coordinación", cents: pricing.baseCents });

  const distanceCents = Math.round(distanceKm * pricing.perKmCents);
  lines.push({
    label: `Recorrido privado (${distanceKm.toFixed(1)} km)`,
    cents: distanceCents,
  });

  const timeCents = Math.round(durationMin * pricing.perMinCents);
  if (timeCents > 0) {
    lines.push({
      label: `Tiempo de servicio reservado (${Math.round(durationMin)} min)`,
      cents: timeCents,
    });
  }

  if (input.roundTrip) {
    const extra = Math.round((distanceCents + timeCents) * (pricing.roundTripFactor - 1));
    lines.push({ label: "Ruta de regreso (tarifa preferencial ida y vuelta)", cents: extra });
  }

  const subtotal = lines.reduce((sum, line) => sum + line.cents, 0);

  const nightSurcharge = isNight(input.pickupAt);
  if (nightSurcharge) {
    lines.push({
      label: `Servicio nocturno (${pricing.nightSurchargePct}%, 10 pm a 6 am)`,
      cents: Math.round((subtotal * pricing.nightSurchargePct) / 100),
    });
  }

  if (input.airport) {
    lines.push({ label: "Coordinación de recojo en aeropuerto", cents: pricing.airportFeeCents });
  }

  const gross = lines.reduce((sum, line) => sum + line.cents, 0);
  let totalCents = roundToHalfSol(gross);

  if (totalCents < pricing.minCents) {
    lines.push({ label: "Ajuste a tarifa mínima de servicio", cents: pricing.minCents - totalCents });
    totalCents = pricing.minCents;
  }

  return { totalCents, lines, nightSurcharge, airportFee: input.airport };
}
