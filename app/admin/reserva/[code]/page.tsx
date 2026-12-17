import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MapCanvas } from "@/components/MapCanvas";
import { saveBookingAction } from "../../actions";
import { requireAdmin } from "@/lib/auth";
import { site } from "@/lib/config";
import { getBooking } from "@/lib/db";
import {
  formatDate,
  formatDateTimeShort,
  formatMoney,
  paymentLabel,
  paymentMethodLabel,
  statusLabel,
  whatsappLink,
} from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Detalle de reserva",
  robots: { index: false, follow: false },
};

type Props = {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ ok?: string; error?: string }>;
};

export default async function AdminBookingPage({ params, searchParams }: Props) {
  await requireAdmin();
  const { code } = await params;
  const { ok, error } = await searchParams;
  const booking = await getBooking(code);
  if (!booking) notFound();

  const waMessage = `Hola ${booking.customer_name}, te escribimos de ${site.name} por tu reserva ${booking.code}: ${booking.origin} a ${booking.destination}, ${formatDate(booking.pickup_at)}.`;

  const routePoints =
    booking.origin_lat !== null &&
    booking.origin_lng !== null &&
    booking.destination_lat !== null &&
    booking.destination_lng !== null
      ? [
          { lat: booking.origin_lat, lon: booking.origin_lng, label: booking.origin },
          { lat: booking.destination_lat, lon: booking.destination_lng, label: booking.destination },
        ]
      : null;

  return (
    <main className="container page">
      <div className="admin-head">
        <div>
          <p className="note">
            <Link href="/admin">Reservas</Link> / {booking.code}
          </p>
          <h1>Reserva {booking.code}</h1>
          <p className="note">
            Creada el {formatDateTimeShort(booking.created_at)}. Actualizada el{" "}
            {formatDateTimeShort(booking.updated_at)}.
          </p>
        </div>
        <div className="admin-tools">
          <Link className="btn btn--small" href={`/reserva/${booking.code}`} target="_blank">
            Página del cliente
          </Link>
          <a
            className="btn btn--small btn--ink"
            href={whatsappLink(booking.customer_phone, waMessage)}
            target="_blank"
            rel="noreferrer"
          >
            WhatsApp al cliente
          </a>
        </div>
      </div>

      {ok ? <div className="flash flash--ok">Cambios guardados.</div> : null}
      {error === "precio" ? <div className="flash">El precio no es válido. Usa un número, por ejemplo 65.50.</div> : null}

      {routePoints ? (
        <div className="booking-map">
          <div className="booking-map__head">
            <h2>Ruta para el conductor</h2>
            <span>
              {booking.distance_km ? `${booking.distance_km.toFixed(1)} km` : "Distancia por confirmar"}
            </span>
          </div>
          <MapCanvas points={routePoints} className="booking-map__canvas" />
        </div>
      ) : null}

      <div className="detail-grid">
        <div className="detail-data">
          <div className="summary">
            <div className="summary__row">
              <span>Ruta</span>
              <span>
                {booking.origin} a {booking.destination}
              </span>
            </div>
            <div className="summary__row">
              <span>Recojo</span>
              <span>{formatDate(booking.pickup_at)}</span>
            </div>
            <div className="summary__row">
              <span>Servicio</span>
              <span>{booking.round_trip ? "Ida y vuelta" : "Solo ida"}</span>
            </div>
            <div className="summary__row">
              <span>Pasajeros y maletas</span>
              <span>
                {booking.passengers} pasajeros, {booking.luggage} maletas
              </span>
            </div>
            <div className="summary__row">
              <span>Distancia y duración</span>
              <span>
                {booking.distance_km ? `${booking.distance_km.toFixed(1)} km` : "Sin calcular"}
                {booking.duration_min ? `, ${Math.round(booking.duration_min)} min` : ""}
              </span>
            </div>
            <div className="summary__row">
              <span>Cliente</span>
              <span>
                {booking.customer_name}
                <br />
                {booking.customer_phone}
                {booking.customer_email ? (
                  <>
                    <br />
                    {booking.customer_email}
                  </>
                ) : null}
              </span>
            </div>
            <div className="summary__row">
              <span>Estado</span>
              <span>
                {statusLabel[booking.status]}. {paymentLabel[booking.payment_status]}.
              </span>
            </div>
            <div className="summary__row">
              <span>Precio</span>
              <span>{booking.price_cents === null ? "Por cotizar" : formatMoney(booking.price_cents)}</span>
            </div>
            {booking.payment_provider ? (
              <div className="summary__row">
                <span>Método de pago</span>
                <span>
                  {paymentMethodLabel[booking.payment_provider] ?? booking.payment_provider}
                  {booking.payment_ref ? `, operación ${booking.payment_ref}` : ""}
                </span>
              </div>
            ) : null}
            {booking.notes ? (
              <div className="summary__row">
                <span>Notas del cliente</span>
                <span>{booking.notes}</span>
              </div>
            ) : null}
            {booking.admin_notes ? (
              <div className="summary__row">
                <span>Notas internas</span>
                <span>{booking.admin_notes}</span>
              </div>
            ) : null}
          </div>

          <a className="btn btn--small mt-md" href={`tel:${booking.customer_phone.replace(/[^\d+]/g, "")}`}>
            Llamar al cliente
          </a>
        </div>

        <form className="detail-form" action={saveBookingAction}>
          <input type="hidden" name="code" value={booking.code} />

          <label>
            <span>Precio en soles</span>
            <input
              name="price"
              inputMode="decimal"
              defaultValue={booking.price_cents === null ? "" : (booking.price_cents / 100).toFixed(2)}
              placeholder="65.50"
            />
          </label>

          <label>
            <span>Estado de la reserva</span>
            <select name="status" defaultValue={booking.status}>
              <option value="quote">Por cotizar</option>
              <option value="pending">Pendiente de pago</option>
              <option value="confirmed">Confirmada</option>
              <option value="completed">Completada</option>
              <option value="cancelled">Cancelada</option>
            </select>
          </label>

          <label>
            <span>Estado del pago</span>
            <select name="paymentStatus" defaultValue={booking.payment_status}>
              <option value="unpaid">Sin pago</option>
              <option value="pending">Pago en proceso</option>
              <option value="paid">Pagado</option>
              <option value="refunded">Reembolsado</option>
            </select>
          </label>

          <label>
            <span>Método de pago</span>
            <select name="paymentProvider" defaultValue={booking.payment_provider ?? ""}>
              <option value="">Sin registrar</option>
              <option value="yape">Yape</option>
              <option value="plin">Plin</option>
            </select>
          </label>

          <label>
            <span>N° de operación</span>
            <input
              name="paymentRef"
              defaultValue={booking.payment_ref ?? ""}
              placeholder="12345678"
              maxLength={40}
            />
          </label>

          <label>
            <span>Notas internas</span>
            <textarea
              name="adminNotes"
              defaultValue={booking.admin_notes ?? ""}
              placeholder="Datos del vuelo, acuerdos de pago, incidencias…"
            />
          </label>

          <button type="submit" className="btn btn--ink btn--block">
            Guardar cambios
          </button>
          <p className="note">Deja el precio vacío para mantenerla como cotización manual.</p>
        </form>
      </div>
    </main>
  );
}
