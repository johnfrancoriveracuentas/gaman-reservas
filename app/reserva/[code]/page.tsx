import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CopyValue } from "@/components/CopyValue";
import { MapCanvas } from "@/components/MapCanvas";
import { payment, site } from "@/lib/config";
import { getBooking } from "@/lib/db";
import {
  formatDate,
  formatMoney,
  paymentLabel,
  paymentMethodLabel,
  statusLabel,
  whatsappLink,
} from "@/lib/format";
import { reportPayment } from "./actions";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tu reserva",
  robots: { index: false, follow: false },
};

type Props = {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ pago?: string }>;
};

const flash: Record<string, { ok: boolean; text: string }> = {
  reportado: {
    ok: true,
    text: "Registramos tu aviso de pago. Lo verificamos y te confirmamos por WhatsApp.",
  },
  metodo: { ok: false, text: "Elige Yape o Plin para registrar el pago." },
  limite: {
    ok: false,
    text: "Demasiados avisos seguidos. Espera un momento o escríbenos por WhatsApp.",
  },
  error: {
    ok: false,
    text: "No pudimos registrar el aviso. Escríbenos por WhatsApp con tu código de reserva.",
  },
};

export default async function BookingPage({ params, searchParams }: Props) {
  const { code } = await params;
  const { pago } = await searchParams;
  const booking = await getBooking(code);

  if (!booking) notFound();

  const message = flash[pago ?? ""];
  const price = booking.price_cents;
  const isPaid = booking.payment_status === "paid";
  const isReported = booking.payment_status === "pending";
  const method = booking.payment_provider
    ? paymentMethodLabel[booking.payment_provider] ?? booking.payment_provider
    : null;
  const canReportPayment = price !== null && !isPaid && !isReported && booking.status !== "cancelled";

  const waMessage = `Hola, soy ${booking.customer_name}. Mi reserva es ${booking.code}: ${booking.origin} a ${booking.destination}, ${formatDate(booking.pickup_at)}.`;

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
    <>
      <header className="top">
        <div className="container top__inner">
          <Link className="wordmark" href="/">
            <span className="wordmark__mark" aria-hidden="true" />
            {site.name}
          </Link>
          <a
            className="btn btn--small top__cta"
            href={whatsappLink(site.whatsapp, waMessage)}
            target="_blank"
            rel="noreferrer"
          >
            WhatsApp
          </a>
        </div>
      </header>

      <main className="container page">
        <div className="page__head">
          <div>
            <h1>Reserva {booking.code}</h1>
            <p className="note mt-sm">
              {statusLabel[booking.status]}. Recojo el {formatDate(booking.pickup_at)}.
            </p>
          </div>
          <span className={isPaid ? "tag tag--paid" : "tag"}>{paymentLabel[booking.payment_status]}</span>
        </div>

        {message ? (
          <div className={message.ok ? "flash flash--ok" : "flash"} role="status">
            {message.text}
          </div>
        ) : null}

        <div className="panel-grid">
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
              <span>Pasajeros</span>
              <span>{booking.passengers}</span>
            </div>
            <div className="summary__row">
              <span>Maletas</span>
              <span>{booking.luggage}</span>
            </div>
            {booking.distance_km ? (
              <div className="summary__row">
                <span>Distancia estimada</span>
                <span>{booking.distance_km.toFixed(1)} km</span>
              </div>
            ) : null}
            <div className="summary__row">
              <span>A nombre de</span>
              <span>{booking.customer_name}</span>
            </div>
            <div className="summary__row">
              <span>WhatsApp</span>
              <span>{booking.customer_phone}</span>
            </div>
            {booking.customer_email ? (
              <div className="summary__row">
                <span>Correo</span>
                <span>{booking.customer_email}</span>
              </div>
            ) : null}
            {booking.notes ? (
              <div className="summary__row">
                <span>Notas</span>
                <span>{booking.notes}</span>
              </div>
            ) : null}
          </div>

          <aside className="paybox">
            <div className="label-quiet">Total</div>
            <div className="paybox__price">{price === null ? "Por confirmar" : formatMoney(price)}</div>
            <p className="note">
              {isPaid
                ? "Pago recibido. Guarda este enlace para consultar tu reserva."
                : price === null
                  ? "Te enviamos el precio y la disponibilidad por WhatsApp."
                  : isReported
                    ? `Registramos tu aviso de pago${method ? ` con ${method}` : ""}${
                        booking.payment_ref ? `, operación ${booking.payment_ref}` : ""
                      }. Lo verificamos y te confirmamos por WhatsApp.`
                    : "El precio incluye la ruta indicada. Peajes o paradas extra se avisan antes."}
            </p>

            {canReportPayment ? (
              <div className="wallet">
                <h2 className="wallet__title">Paga con Yape o Plin</h2>
                <p className="wallet__lead">
                  Transfiere {formatMoney(price)} al número de abajo, desde Yape o desde la app de tu banco
                  con Plin.
                </p>
                <div className="wallet__row">
                  <span>{payment.plin === payment.yape ? "Yape y Plin" : "Yape"}</span>
                  <CopyValue value={payment.yape} />
                </div>
                {payment.plin !== payment.yape ? (
                  <div className="wallet__row">
                    <span>Plin</span>
                    <CopyValue value={payment.plin} />
                  </div>
                ) : null}
                <div className="wallet__row">
                  <span>Titular</span>
                  <strong>{payment.holder}</strong>
                </div>
                <p className="wallet__hint">
                  Usa el código {booking.code} como referencia del pago.
                </p>

                <form action={reportPayment} className="wallet__form">
                  <input type="hidden" name="code" value={booking.code} />
                  <div className="cells">
                    <label className="field">
                      <span>¿Con qué pagaste?</span>
                      <select name="method" defaultValue="yape">
                        <option value="yape">Yape</option>
                        <option value="plin">Plin</option>
                      </select>
                    </label>
                    <label className="field">
                      <span>N° de operación (opcional)</span>
                      <input name="ref" placeholder="Ej. 12345678" maxLength={40} />
                    </label>
                  </div>
                  <button type="submit" className="btn btn--ink btn--block">
                    Ya pagué, avisar
                  </button>
                </form>

                <p className="note note--tight">
                  Si prefieres pagar al terminar el viaje, avísanos por WhatsApp y lo coordinamos.
                </p>
              </div>
            ) : null}

            <a
              className={canReportPayment ? "btn btn--block mt-sm" : "btn btn--ink btn--block mt-sm"}
              href={whatsappLink(site.whatsapp, waMessage)}
              target="_blank"
              rel="noreferrer"
            >
              {price === null ? "Pedir precio por WhatsApp" : "Coordinar por WhatsApp"}
            </a>
          </aside>
        </div>

        {routePoints ? (
          <section className="booking-map">
            <div className="booking-map__head">
              <h2>Ruta del servicio</h2>
              <span>
                {booking.distance_km ? `${booking.distance_km.toFixed(1)} km` : "Distancia por confirmar"}
              </span>
            </div>
            <MapCanvas points={routePoints} className="booking-map__canvas" />
          </section>
        ) : null}

        <p className="note">
          Guarda este enlace: es tu comprobante de reserva. Si necesitas cambiarla, escríbenos por WhatsApp
          con el código {booking.code}.
        </p>
      </main>
    </>
  );
}
