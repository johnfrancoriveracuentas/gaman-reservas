"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { maxPassengers, site } from "@/lib/config";
import { LocationField } from "./LocationField";
import { MapCanvas, type MapPoint } from "./MapCanvas";

type PriceLine = { label: string; cents: number };

type Stop = { id: string; value: string; point: MapPoint | null };

type Quote = {
  priceCents: number;
  distanceKm: number;
  durationMin: number;
  lines: PriceLine[];
  originLabel: string;
  destinationLabel: string;
  origin: MapPoint;
  destination: MapPoint;
  stops: MapPoint[];
  geometry: Array<[number, number]>;
};

const money = new Intl.NumberFormat(site.locale, {
  style: "currency",
  currency: site.currency,
});

const MAX_STOPS = 3;

function todayInSiteZone(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: site.timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function newStop(): Stop {
  return { id: `s-${Math.random().toString(36).slice(2, 9)}`, value: "", point: null };
}

export function QuoteForm() {
  const router = useRouter();
  const [step, setStep] = useState<"quote" | "details">("quote");
  const [roundTrip, setRoundTrip] = useState(false);
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [originPoint, setOriginPoint] = useState<MapPoint | null>(null);
  const [destinationPoint, setDestinationPoint] = useState<MapPoint | null>(null);
  const [stops, setStops] = useState<Stop[]>([]);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [passengers, setPassengers] = useState("1");
  const [luggage, setLuggage] = useState("0");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [manual, setManual] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [minDate, setMinDate] = useState("");

  useEffect(() => {
    const today = todayInSiteZone();
    setMinDate(today);
    setDate((current) => current || today);
  }, []);

  const pickupAt = `${date}T${time}`;

  function activeStops() {
    return stops.filter((s) => s.value.trim().length >= 3 || s.point);
  }

  function stopPayload() {
    return activeStops().map((s) => ({
      query: s.value.trim(),
      lat: s.point?.lat ?? null,
      lng: s.point?.lon ?? null,
    }));
  }

  function updateStop(id: string, patch: Partial<Stop>) {
    setStops((current) => current.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  }

  function removeStop(id: string) {
    setStops((current) => current.filter((s) => s.id !== id));
  }

  async function requestQuote(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!origin.trim() || !destination.trim()) {
      setError("Indica desde dónde te recogemos y a dónde vas.");
      return;
    }
    if (!date || !time) {
      setError("Elige la fecha y la hora del recojo.");
      return;
    }

    const payloadStops = stopPayload();

    setLoading(true);
    try {
      const res = await fetch("/api/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          origin,
          destination,
          pickupAt,
          roundTrip,
          stops: payloadStops,
          originLat: originPoint?.lat ?? null,
          originLng: originPoint?.lon ?? null,
          destinationLat: destinationPoint?.lat ?? null,
          destinationLng: destinationPoint?.lon ?? null,
        }),
      });
      const data = (await res.json()) as Quote & { ok: boolean; message?: string };
      if (!res.ok || !data.ok) {
        setError(data.message || "No pudimos calcular el precio. Pide una cotización manual.");
        return;
      }
      setQuote(data);
      // Keep the verified route points so the map and the booking use them.
      if (data.origin) setOriginPoint(data.origin);
      if (data.destination) setDestinationPoint(data.destination);
      if (Array.isArray(data.stops)) {
        const resolved = data.stops;
        setStops((current) => {
          const next = activeStops();
          return next.map((s, i) =>
            resolved[i]
              ? { ...s, value: resolved[i].label ?? s.value, point: resolved[i] }
              : s,
          );
        });
      }
      setManual(false);
      setStep("details");
    } catch {
      setError("No pudimos calcular el precio. Revisa tu conexi?n o pide una cotizaci?n manual.");
    } finally {
      setLoading(false);
    }
  }

  function requestManual() {
    setQuote(null);
    setManual(true);
    setError(null);
    setStep("details");
  }

  async function submitBooking(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!customerName.trim() || !customerPhone.trim()) {
      setError("Necesitamos tu nombre y un WhatsApp para confirmar.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          origin,
          destination,
          pickupAt,
          roundTrip,
          stops: stopPayload(),
          passengers: Number(passengers),
          luggage: Number(luggage),
          customerName,
          customerPhone,
          customerEmail,
          notes,
          distanceKm: quote?.distanceKm ?? null,
          durationMin: quote?.durationMin ?? null,
          originLat: originPoint?.lat ?? null,
          originLng: originPoint?.lon ?? null,
          destinationLat: destinationPoint?.lat ?? null,
          destinationLng: destinationPoint?.lon ?? null,
        }),
      });
      const data = (await res.json()) as { ok: boolean; code?: string; message?: string };
      if (!res.ok || !data.ok || !data.code) {
        setError(data.message || "No pudimos registrar la reserva. Intenta de nuevo.");
        return;
      }
      router.push(`/reserva/${data.code}`);
    } catch {
      setError("No pudimos registrar la reserva. Revisa tu conexión e intenta de nuevo.");
    } finally {
      setLoading(false);
    }
  }

  const routeStops = quote?.stops ?? activeStops().map((s) => s.point).filter((p): p is MapPoint => p !== null);

  return (
    <div className="quote" id="reservar">
      <div className="quote__head">
        <h2 className="quote__title">Cotiza tu traslado</h2>
        <span className="quote__step">{step === "quote" ? "Paso 1 de 2" : "Paso 2 de 2"}</span>
      </div>

      <div className="quote__body">
        {step === "quote" ? (
          <form onSubmit={requestQuote} noValidate>
            <div className="choice" role="radiogroup" aria-label="Tipo de servicio">
              <label>
                <input
                  type="radio"
                  name="trip"
                  checked={!roundTrip}
                  onChange={() => setRoundTrip(false)}
                />
                Solo ida
              </label>
              <label>
                <input
                  type="radio"
                  name="trip"
                  checked={roundTrip}
                  onChange={() => setRoundTrip(true)}
                />
                Ida y vuelta
              </label>
            </div>

            <div className="cells cells--2">
              <LocationField
                label="Desde"
                placeholder="Aeropuerto Jorge Chávez, Callao"
                value={origin}
                point={originPoint}
                onChange={setOrigin}
                onPointChange={setOriginPoint}
                full
              />

              {stops.map((stop, index) => (
                <div key={stop.id} className="field--full stop-field">
                  <div className="stop-field__head">
                    <span className="stop-field__label">Parada {index + 1} (opcional)</span>
                    <button
                      type="button"
                      className="btn btn--small"
                      onClick={() => removeStop(stop.id)}
                    >
                      Quitar
                    </button>
                  </div>
                  <LocationField
                    label={`Parada ${index + 1}`}
                    placeholder="Ej.: recoger a alguien, hotel, centro comercial"
                    value={stop.value}
                    point={stop.point}
                    onChange={(value) => updateStop(stop.id, { value, point: stop.point && value === stop.point.label ? stop.point : null })}
                    onPointChange={(point) => updateStop(stop.id, { point, value: point?.label ?? stop.value })}
                    full
                  />
                </div>
              ))}

              <div className="field field--full">
                <button
                  type="button"
                  className="btn btn--small"
                  onClick={() => setStops((current) => (current.length < MAX_STOPS ? [...current, newStop()] : current))}
                  disabled={stops.length >= MAX_STOPS}
                >
                  + Agregar parada
                </button>
                <p className="note note--tight">
                  Puedes agregar hasta {MAX_STOPS} paradas. El precio se recalcula con la ruta completa.
                </p>
              </div>

              <LocationField
                label="Hasta"
                placeholder="Miraflores, Lima"
                value={destination}
                point={destinationPoint}
                onChange={setDestination}
                onPointChange={setDestinationPoint}
                full
              />
              <label className="field">
                <span>Fecha</span>
                <input
                  type="date"
                  value={date}
                  min={minDate}
                  onChange={(event) => setDate(event.target.value)}
                />
              </label>
              <label className="field">
                <span>Hora</span>
                <input
                  type="time"
                  value={time}
                  onChange={(event) => setTime(event.target.value)}
                />
              </label>
              <label className="field">
                <span>Pasajeros</span>
                <select value={passengers} onChange={(event) => setPassengers(event.target.value)}>
                  {Array.from({ length: maxPassengers }, (_, index) => index + 1).map((count) => (
                    <option key={count} value={count}>
                      {count}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Maletas</span>
                <select value={luggage} onChange={(event) => setLuggage(event.target.value)}>
                  {Array.from({ length: 7 }, (_, index) => index).map((count) => (
                    <option key={count} value={count}>
                      {count}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="quote__trust" aria-label="Beneficios">
              <span>Precio cerrado</span>
              <span>Servicio privado</span>
              <span>Sin comisión por reserva</span>
            </div>

            {error ? (
              <div className="quote__error" role="alert">
                {error}
                <button type="button" className="btn btn--small btn--block mt-sm" onClick={requestManual}>
                  Pedir cotización por WhatsApp
                </button>
              </div>
            ) : null}

            <div className="quote__actions">
              <button type="submit" className="btn btn--ink btn--block" disabled={loading}>
                {loading ? "Calculando ruta..." : "Ver mi precio"}
              </button>
            </div>
            <p className="quote__hint">
              Elige una dirección de la lista o marca el punto exacto en el mapa. Si tienes paradas, agrégalas y el precio se calcula con la ruta completa.
            </p>
          </form>
        ) : (
          <form onSubmit={submitBooking} noValidate>
            <button type="button" className="btn btn--small" onClick={() => setStep("quote")} disabled={loading}>
              Editar viaje
            </button>

            <div className="cells mt-md">
              <div className="field">
                <span>Ruta</span>
                <strong className="value-line">
                  {origin}
                  {activeStops().length ? ` ? ${activeStops().map((s) => s.value).join(" ? ")}` : ""} ? {destination}
                </strong>
              </div>
              <div className="field">
                <span>Recojo</span>
                <strong className="value-line">
                  {date ? `${date.split("-").reverse().join("/")}, ${time || "hora por definir"}` : "Por definir"}
                </strong>
              </div>
              <div className="field">
                <span>Pasajeros y maletas</span>
                <strong className="value-line">
                  {passengers} {passengers === "1" ? "pasajero" : "pasajeros"}, {luggage}{" "}
                  {luggage === "1" ? "maleta" : "maletas"}
                </strong>
              </div>
            </div>

            {quote ? (
              <div className="quote__result" aria-live="polite">
                <div className="quote__result-label">
                  Tu precio estimado ? ruta verificada de {quote.distanceKm.toFixed(1)} km, aprox. {Math.round(quote.durationMin)} min.
                </div>
                <div className="quote__price">{money.format(quote.priceCents / 100)}</div>
                <p className="quote__price-note">Precio cerrado para este servicio privado. Sin comisión por reserva.</p>
                <div className="breakdown">
                  {quote.lines.map((line) => (
                    <div key={line.label}>
                      <span>{line.label}</span>
                      <span>{money.format(line.cents / 100)}</span>
                    </div>
                  ))}
                </div>
                <p className="quote__fineprint">
                  Incluye la coordinación de tu recojo y un horario reservado solo para ti. Si agregas o cambias paradas o la ruta, lo confirmamos por WhatsApp antes de salir.
                </p>
              </div>
            ) : (
              <div className="quote__result">
                <div className="quote__result-label">Precio</div>
                <div className="quote__price">Por confirmar</div>
                <p className="mt-sm text-sm">
                  No pudimos calcular la ruta automáticamente. Te enviamos el precio por WhatsApp antes de
                  confirmar el viaje.
                </p>
              </div>
            )}

            {quote && quote.geometry.length > 0 ? (
              <div className="quote__map-wrap">
                <MapCanvas
                  className="quote__map"
                  points={[quote.origin, ...routeStops, quote.destination]}
                  geometry={quote.geometry}
                />
                <p className="quote__map-note">
                  <span>Ruta verificada</span>
                  <span>{quote.distanceKm.toFixed(1)} km</span>
                  <span>{Math.round(quote.durationMin)} min aprox.</span>
                  {routeStops.length ? <span>{routeStops.length} parada{routeStops.length === 1 ? "" : "s"}</span> : null}
                </p>
              </div>
            ) : null}

            <div className="cells mt-md">
              <label className="field">
                <span>Nombre</span>
                <input
                  value={customerName}
                  onChange={(event) => setCustomerName(event.target.value)}
                  placeholder="Tu nombre"
                  autoComplete="name"
                />
              </label>
              <label className="field">
                <span>WhatsApp</span>
                <input
                  value={customerPhone}
                  onChange={(event) => setCustomerPhone(event.target.value)}
                  placeholder="+51 999 999 999"
                  inputMode="tel"
                  autoComplete="tel"
                />
              </label>
              <label className="field">
                <span>Correo (opcional)</span>
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(event) => setCustomerEmail(event.target.value)}
                  placeholder="tu@correo.com"
                  autoComplete="email"
                />
              </label>
              <label className="field field--full">
                <span>Detalles para el conductor (opcional)</span>
                <textarea
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="Número de vuelo, referencia exacta, silla para niño, equipaje especial..."
                  rows={2}
                />
              </label>
            </div>

            {error ? (
              <div className="quote__error" role="alert">
                {error}
              </div>
            ) : null}

            <div className="quote__actions">
              <button type="submit" className="btn btn--ink btn--block" disabled={loading}>
                {loading ? "Guardando..." : manual ? "Enviar solicitud" : "Confirmar reserva"}
              </button>
            </div>
            <p className="quote__hint">
              {manual
                ? "Te escribimos por WhatsApp con el precio, la disponibilidad y el número para pagar."
                : "Reservas ahora y pagas con Yape o Plin. Si agregas o cambias paradas o la ruta, te confirmamos el ajuste por WhatsApp."}
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
