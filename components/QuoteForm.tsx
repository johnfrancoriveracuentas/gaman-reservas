"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { maxLuggage, maxPassengers, payment, site } from "@/lib/config";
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

function dateWithOffset(base: string, days: number): string {
  const d = new Date(`${base}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function formatDateLabel(value: string): string {
  if (!value) return "Elegir fecha";
  const d = new Date(`${value}T12:00:00Z`);
  return new Intl.DateTimeFormat("es-PE", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(d);
}

function formatTimeLabel(value: string): string {
  if (!value) return "Elegir hora";
  const [h, m] = value.split(":").map(Number);
  const date = new Date();
  date.setHours(h, m, 0, 0);
  return new Intl.DateTimeFormat("es-PE", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

function newStop(): Stop {
  return { id: `s-${Math.random().toString(36).slice(2, 9)}`, value: "", point: null };
}

function Counter({
  label,
  value,
  min,
  max,
  onChange,
  nounSingular,
  nounPlural,
  hint,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
  nounSingular: string;
  nounPlural: string;
  hint?: string;
}) {
  return (
    <div className="field counter-field">
      <span>{label}</span>
      {hint ? <span className="field__hint">{hint}</span> : null}
      <div className="counter" aria-label={label}>
        <button
          type="button"
          className="counter__btn"
          onClick={() => onChange(Math.max(min, value - 1))}
          disabled={value <= min}
          aria-label={`Menos ${nounPlural}`}
        >
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M5 12h14" />
          </svg>
        </button>
        <div className="counter__value" aria-live="polite">
          <strong>{value}</strong>
          <span>{value === 1 ? nounSingular : nounPlural}</span>
        </div>
        <button
          type="button"
          className="counter__btn"
          onClick={() => onChange(Math.min(max, value + 1))}
          disabled={value >= max}
          aria-label={`Más ${nounPlural}`}
        >
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </button>
      </div>
    </div>
  );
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
  const [passengers, setPassengers] = useState(1);
  const [luggage, setLuggage] = useState(0);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [manual, setManual] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [minDate, setMinDate] = useState("");
  const [pickMode, setPickMode] = useState<"origin" | "destination" | { stopId: string }>("origin");
  const [locating, setLocating] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const today = todayInSiteZone();
    setMinDate(today);
    setDate((current) => current || today);
  }, []);

  useEffect(() => {
    if (originPoint || origin.trim()) return;
    if (!("geolocation" in navigator)) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        try {
          const res = await fetch(`/api/geo/reverse?lat=${lat}&lng=${lon}`);
          const data = (await res.json()) as { ok: boolean; point?: MapPoint };
          const label = data.ok && data.point?.label ? data.point.label : "Mi ubicación actual";
          setOrigin(label);
          setOriginPoint({ lat, lon, label });
          setPickMode("destination");
        } catch {
          setOrigin("Mi ubicación actual");
          setOriginPoint({ lat, lon, label: "Mi ubicación actual" });
          setPickMode("destination");
        } finally {
          setLocating(false);
        }
      },
      () => setLocating(false),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 },
    );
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
    setPickMode((current) => (typeof current !== "string" && current.stopId === id ? "destination" : current));
  }

  async function reversePlace(lat: number, lon: number): Promise<MapPoint> {
    try {
      const res = await fetch(`/api/geo/reverse?lat=${lat}&lng=${lon}`);
      const data = (await res.json()) as { ok: boolean; point?: MapPoint };
      if (res.ok && data.ok && data.point?.label) {
        return { lat, lon, label: data.point.label };
      }
    } catch {
      // Keep the coordinates even if reverse geocoding fails.
    }
    return { lat, lon, label: `Punto en el mapa (${lat.toFixed(5)}, ${lon.toFixed(5)})` };
  }

  async function handleMapPick(lat: number, lon: number) {
    const place = await reversePlace(lat, lon);
    if (pickMode === "origin") {
      setOrigin(place.label ?? "");
      setOriginPoint(place);
      setPickMode("destination");
      return;
    }
    if (pickMode === "destination") {
      setDestination(place.label ?? "");
      setDestinationPoint(place);
      return;
    }
    updateStop(pickMode.stopId, { value: place.label ?? "", point: place });
  }

  function useMyLocation() {
    if (!("geolocation" in navigator)) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const place = await reversePlace(pos.coords.latitude, pos.coords.longitude);
        setOrigin(place.label ?? "");
        setOriginPoint(place);
        setPickMode("destination");
        setLocating(false);
      },
      () => setLocating(false),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 },
    );
  }

  function focusMap(mode: "origin" | "destination" | { stopId: string }) {
    setPickMode(mode);
    document.getElementById("quote-map")?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function addStop() {
    if (stops.length >= MAX_STOPS) return;
    const stop = newStop();
    setStops((current) => [...current, stop]);
    setPickMode({ stopId: stop.id });
  }

  async function copyPaymentNumber() {
    const digits = payment.yape.replace(/[^\d]/g, "");
    try {
      await navigator.clipboard.writeText(digits);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  function isPickMode(mode: "origin" | "destination" | { stopId: string }): boolean {
    if (typeof pickMode === "string" && typeof mode === "string") return pickMode === mode;
    if (typeof pickMode !== "string" && typeof mode !== "string") return pickMode.stopId === mode.stopId;
    return false;
  }

  const pickLabel = typeof pickMode === "string"
    ? pickMode === "origin" ? "el recojo" : "el destino"
    : `la parada ${stops.findIndex((s) => s.id === pickMode.stopId) + 1}`;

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
      setError("No pudimos calcular el precio. Revisa tu conexión o pide una cotización manual.");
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
          passengers,
          luggage,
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
  const previewPoints = [originPoint, ...routeStops, destinationPoint].filter((p): p is MapPoint => p !== null);
  const previewGeometry: Array<[number, number]> = previewPoints.map((p) => [p.lat, p.lon]);
  const whatsappMessage = [
    "Hola GAMAN, acabo de cotizar un traslado:",
    `Desde: ${origin || "por definir"}`,
    ...activeStops().map((s, i) => `Parada ${i + 1}: ${s.value}`),
    `Hasta: ${destination || "por definir"}`,
    `Recojo: ${date || "por definir"} ${time || ""}`.trim(),
    `${passengers} ${passengers === 1 ? "pasajero" : "pasajeros"}, ${luggage} ${luggage === 1 ? "maleta" : "maletas"}`,
    quote ? `Precio cerrado: ${money.format(quote.priceCents / 100)}` : "Precio por confirmar",
    "Quiero coordinar la confirmación y el pago.",
  ].join("\n");
  const whatsappHref = `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(whatsappMessage)}`;
  const today = minDate || todayInSiteZone();
  const tomorrow = today ? dateWithOffset(today, 1) : "";
  const quickTimes = ["06:00", "08:00", "10:00", "14:00", "18:00", "21:00"];

  return (
    <div className="quote" id="reservar">
      <div className="quote__head">
        <h2 className="quote__title">Cotiza tu traslado</h2>
        <span className="quote__step">{step === "quote" ? "Paso 1 de 2" : "Paso 2 de 2"}</span>
      </div>

      <div className="quote__body">
        {step === "quote" ? (
          <form onSubmit={requestQuote} noValidate>
            <div className="quote__planner" id="quote-map">
              <div className="quote__planner-top">
                <span className="quote__planner-title">Marca tu ruta en el mapa</span>
                <button
                  type="button"
                  className="btn btn--small"
                  onClick={useMyLocation}
                  disabled={locating}
                >
                  {locating ? "Ubicando…" : "Usar mi ubicación"}
                </button>
              </div>
              <div className="quote__map-modes">
                <div role="group" aria-label="Punto a marcar en el mapa" className="quote__map-chips">
                  <button
                    type="button"
                    className={`pick-chip${isPickMode("origin") ? " is-active" : ""}`}
                    onClick={() => setPickMode("origin")}
                  >
                    Recojo
                  </button>
                  <button
                    type="button"
                    className={`pick-chip${isPickMode("destination") ? " is-active" : ""}`}
                    onClick={() => setPickMode("destination")}
                  >
                    Destino
                  </button>
                  {stops.map((stop, index) => (
                    <button
                      key={stop.id}
                      type="button"
                      className={`pick-chip${isPickMode({ stopId: stop.id }) ? " is-active" : ""}`}
                      onClick={() => setPickMode({ stopId: stop.id })}
                    >
                      Parada {index + 1}
                    </button>
                  ))}
                </div>
                <div className="choice choice--inline" role="radiogroup" aria-label="Tipo de servicio">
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
              </div>
              <MapCanvas
                className="quote__map quote__map--pick"
                points={previewPoints}
                geometry={previewGeometry}
                dashed
                onPick={handleMapPick}
                center={originPoint ? [originPoint.lat, originPoint.lon] : undefined}
              />
              <p className="quote__map-note">
                <span>Toca el mapa para marcar <strong>{pickLabel}</strong></span>
                {previewPoints.length > 1 ? <span>Ruta referencial · se calcula al cotizar</span> : null}
              </p>
            </div>

            <div className="cells cells--2">
              <LocationField
                label="Desde"
                placeholder="Aeropuerto Jorge Chávez, Callao"
                value={origin}
                point={originPoint}
                onChange={setOrigin}
                onPointChange={setOriginPoint}
                onFocus={() => setPickMode("origin")}
                onMapFocus={() => focusMap("origin")}
                onLocate={useMyLocation}
                locating={locating}
                active={isPickMode("origin")}
                full
              />

              <LocationField
                label="Hasta"
                placeholder="Miraflores, Lima"
                value={destination}
                point={destinationPoint}
                onChange={setDestination}
                onPointChange={setDestinationPoint}
                onFocus={() => setPickMode("destination")}
                onMapFocus={() => focusMap("destination")}
                active={isPickMode("destination")}
                full
              />

              <div className="field field--full stop-suggest">
                <div className="stop-field__head">
                  <span className="stop-field__label">¿Paradas en el camino? <em>hasta 3, opcional</em></span>
                  <button
                    type="button"
                    className="btn btn--small"
                    onClick={addStop}
                    disabled={stops.length >= MAX_STOPS}
                  >
                    + Agregar parada
                  </button>
                </div>
              </div>

              {stops.map((stop, index) => (
                <div key={stop.id} className="field--full stop-field">
                  <div className="stop-field__head">
                    <span className="stop-field__label">Parada intermedia {index + 1} (en el camino)</span>
                    <button
                      type="button"
                      className="btn btn--small"
                      onClick={() => removeStop(stop.id)}
                    >
                      Quitar
                    </button>
                  </div>
                  <LocationField
                    label={`Parada intermedia ${index + 1}`}
                    placeholder="Ej.: recoger a alguien, hotel, centro comercial"
                    value={stop.value}
                    point={stop.point}
                    onChange={(value) => updateStop(stop.id, { value, point: stop.point && value === stop.point.label ? stop.point : null })}
                    onPointChange={(point) => updateStop(stop.id, { point, value: point?.label ?? stop.value })}
                    onFocus={() => setPickMode({ stopId: stop.id })}
                    onMapFocus={() => focusMap({ stopId: stop.id })}
                    active={isPickMode({ stopId: stop.id })}
                    full
                  />
                </div>
              ))}

              <div className="field field--full schedule-field">
                <div className="schedule-field__top">
                  <span className="schedule-field__label">¿Cuándo te recogemos?</span>
                  <span className="schedule-field__value">
                    {formatDateLabel(date)}{time ? ` · ${formatTimeLabel(time)}` : ""}
                  </span>
                </div>
                <div className="schedule-field__controls">
                  <label className="schedule-input">
                    <span>Fecha</span>
                    <input
                      type="date"
                      value={date}
                      min={minDate}
                      onChange={(event) => setDate(event.target.value)}
                    />
                  </label>
                  <label className="schedule-input">
                    <span>Hora</span>
                    <input
                      type="time"
                      value={time}
                      onChange={(event) => setTime(event.target.value)}
                    />
                  </label>
                </div>
                <div className="quick-picks" aria-label="Fechas rápidas">
                  <button
                    type="button"
                    className={`pick-chip${date === today ? " is-active" : ""}`}
                    onClick={() => setDate(today)}
                  >
                    Hoy
                  </button>
                  <button
                    type="button"
                    className={`pick-chip${date === tomorrow ? " is-active" : ""}`}
                    onClick={() => setDate(tomorrow)}
                  >
                    Mañana
                  </button>
                  {quickTimes.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      className={`pick-chip pick-chip--time${time === slot ? " is-active" : ""}`}
                      onClick={() => setTime(slot)}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>

              <Counter
                label="Pasajeros"
                value={passengers}
                min={1}
                max={maxPassengers}
                onChange={setPassengers}
                nounSingular="pasajero"
                nounPlural="pasajeros"
                hint="Sedán Nissan Tiida (hasta 4)"
              />
              <Counter
                label="Maletas"
                value={luggage}
                min={0}
                max={maxLuggage}
                onChange={setLuggage}
                nounSingular="maleta"
                nounPlural="maletas"
                hint="Hasta 3 grandes en maletera"
              />
            </div>

            <div className="quote__trust" aria-label="Beneficios">
              <span>Precio cerrado</span>
              <span>Servicio privado</span>
              <span>Sin comisión por reserva</span>
            </div>

            {error ? (
              <div className="quote__error" role="alert">
                {error}
                <div className="quote__error-actions">
                  <a className="btn btn--small" href={whatsappHref} target="_blank" rel="noreferrer">
                    Escribir por WhatsApp
                  </a>
                  <button type="button" className="btn btn--small" onClick={requestManual}>
                    Ver cómo pagar
                  </button>
                </div>
              </div>
            ) : null}

            <div className="quote__actions">
              <button type="submit" className="btn btn--ink btn--block" disabled={loading}>
                {loading ? "Calculando ruta..." : "Ver mi precio"}
              </button>
            </div>
            <p className="quote__hint">
              Partimos de tu ubicación actual. Ajusta puntos en el mapa o escribe la dirección; el precio se calcula con la ruta completa.
            </p>
          </form>
        ) : (
          <form onSubmit={submitBooking} noValidate>
            <div className="quote__result-head">
              <div>
                <span className="quote__result-kicker">Tu cotización</span>
                <strong className="value-line">
                  {origin}
                  {activeStops().length ? ` → ${activeStops().map((s) => s.value).join(" → ")}` : ""} → {destination}
                </strong>
                <span className="quote__result-meta">
                  {date ? `${date.split("-").reverse().join("/")}, ${time || "hora por definir"}` : "Por definir"} ·{" "}
                  {passengers} {passengers === 1 ? "pasajero" : "pasajeros"}, {luggage}{" "}
                  {luggage === 1 ? "maleta" : "maletas"}
                </span>
              </div>
              <button type="button" className="btn btn--small" onClick={() => setStep("quote")} disabled={loading}>
                Editar ruta
              </button>
            </div>

            <div className="quote__result-grid">
              <div className="quote__result-main">
                {quote ? (
                  <div className="quote__result" aria-live="polite">
                    <div className="quote__result-label">
                      Precio cerrado · {quote.distanceKm.toFixed(1)} km, aprox. {Math.round(quote.durationMin)} min.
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
                      Precio final para esta ruta. Ya incluye los recargos mostrados (nocturno o aeropuerto) cuando aplican. No hay cobros sorpresa. Solo cambiaría si tú pides modificar paradas, destino u horario: te confirmamos el nuevo monto por WhatsApp antes de salir.
                    </p>
                  </div>
                ) : (
                  <div className="quote__result">
                    <div className="quote__result-label">Precio</div>
                    <div className="quote__price">Por confirmar</div>
                    <p className="mt-sm text-sm">
                      No pudimos calcular la ruta automáticamente. Escríbenos por WhatsApp y te confirmamos el
                      monto exacto antes de pagar.
                    </p>
                  </div>
                )}
              </div>

              <div className="quote__result-side">
                <aside className="quote__whatsapp">
                  <h3>¿Prefieres hablar por WhatsApp?</h3>
                  <p>
                    Si quieres confirmar el pago, enviar tu número de operación o dar detalles (vuelo, referencia,
                    paradas), escríbenos. El mensaje ya lleva tu ruta{quote ? " y tu precio" : ""} lista.
                  </p>
                  <a className="btn btn--ink btn--block" href={whatsappHref} target="_blank" rel="noreferrer">
                    Escribir por WhatsApp
                  </a>
                  <p className="quote__whatsapp-phone">
                    O llámanos al <a href={`tel:${site.phone.replace(/[^\d+]/g, "")}`}>{site.phone}</a>
                  </p>
                  <p className="quote__whatsapp-note">Atención directa, sin registro ni cuenta.</p>

                  <div className="quote__side-info">
                    <p className="quote__side-info-title">Tu servicio incluye</p>
                    <ul>
                      <li>Sedán Nissan Tiida privado · hasta {maxPassengers} pasajeros y {maxLuggage} maletas</li>
                      <li>Precio cerrado: recargos mostrados en el desglose, sin cobros extra</li>
                      <li>Conductor asignado y pago verificado manualmente</li>
                    </ul>
                  </div>
                </aside>
              </div>
            </div>

            <div className="quote__pay quote__pay--full">
              <div className="quote__pay-head">
                <h3>Paga con Yape o Plin</h3>
                <span className="pay__tag pay__tag--on">Monto exacto</span>
              </div>
              <div className="quote__pay-grid">
                <div className="quote__pay-main">
                  {quote ? (
                    <p className="quote__pay-amount">
                      Transfiere <strong>{money.format(quote.priceCents / 100)}</strong> al{" "}
                      <strong>{payment.yape}</strong> (titular <strong>{payment.holder}</strong>).
                    </p>
                  ) : (
                    <p className="quote__pay-amount">
                      Transfiere al <strong>{payment.yape}</strong> (titular <strong>{payment.holder}</strong>) el
                      monto exacto que te confirmemos por WhatsApp.
                    </p>
                  )}
                  <button type="button" className="btn btn--small" onClick={copyPaymentNumber}>
                    {copied ? "Número copiado" : "Copiar número"}
                  </button>
                  <p className="quote__pay-note">Sin tarjeta, sin POS y sin cobros automáticos.</p>
                </div>
                <ol className="quote__pay-steps">
                  <li>Coordina horario y ruta por WhatsApp.</li>
                  <li>Paga el monto exacto por Yape o Plin.</li>
                  <li>Envía el número de operación: verificamos el pago manualmente y te confirmamos por WhatsApp.</li>
                </ol>
              </div>
            </div>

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

            <details className="quote__details">
              <summary>
                <span>Registrar mi reserva <em>sin crear cuenta</em></span>
                <span className="quote__details-arrow" aria-hidden="true">▾</span>
              </summary>
              <p className="note note--tight">
                Nos sirve para identificarte al verificar tu pago. Si prefieres, coordina directo por WhatsApp
                usando el botón de arriba.
              </p>
              <div className="cells mt-sm">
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
            </details>
          </form>
        )}
      </div>
    </div>
  );
}
