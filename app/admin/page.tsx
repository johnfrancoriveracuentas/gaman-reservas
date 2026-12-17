import type { Metadata } from "next";
import Link from "next/link";
import { logoutAction } from "./actions";
import { requireAdmin } from "@/lib/auth";
import { site } from "@/lib/config";
import { listBookings } from "@/lib/db";
import {
  formatDate,
  formatDateTimeShort,
  formatMoney,
  paymentLabel,
  paymentMethodLabel,
  statusLabel,
  type BookingStatus,
  type PaymentStatus,
} from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Reservas",
  robots: { index: false, follow: false },
};

const filters: Array<{ key: string; label: string }> = [
  { key: "", label: "Todas" },
  { key: "quote", label: "Por cotizar" },
  { key: "pending", label: "Pendientes" },
  { key: "confirmed", label: "Confirmadas" },
  { key: "completed", label: "Completadas" },
  { key: "cancelled", label: "Canceladas" },
];

const statuses: BookingStatus[] = ["quote", "pending", "confirmed", "completed", "cancelled"];

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdmin();
  const { status } = await searchParams;
  const filter = status && statuses.includes(status as BookingStatus) ? (status as BookingStatus) : undefined;
  const bookings = await listBookings(filter);

  return (
    <main className="container page">
      <div className="admin-head">
        <div>
          <h1>Reservas</h1>
          <p className="note">{bookings.length} en esta vista</p>
        </div>
        <div className="admin-tools">
          <Link className="btn btn--small" href="/">
            Ver el sitio
          </Link>
          <form action={logoutAction}>
            <button type="submit" className="btn btn--small">
              Salir
            </button>
          </form>
        </div>
      </div>

      <nav className="filters" aria-label="Filtrar por estado">
        {filters.map((item) => (
          <Link
            key={item.key || "all"}
            href={item.key ? `/admin?status=${item.key}` : "/admin"}
            aria-current={filter === item.key || (!filter && !item.key) ? "page" : undefined}
          >
            {item.label}
          </Link>
        ))}
      </nav>

      {bookings.length === 0 ? (
        <div className="empty">
          No hay reservas en esta vista. Abre el sitio y crea una para probar el flujo completo.
        </div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Código</th>
                <th>Recojo</th>
                <th>Cliente</th>
                <th>Ruta</th>
                <th>Precio</th>
                <th>Estado</th>
                <th>Pago</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((booking) => (
                <tr key={booking.id}>
                  <td>
                    <Link className="strong" href={`/admin/reserva/${booking.code}`}>
                      {booking.code}
                    </Link>
                    <div className="note note--tight">
                      {formatDateTimeShort(booking.created_at)}
                    </div>
                  </td>
                  <td>{formatDate(booking.pickup_at)}</td>
                  <td>
                    {booking.customer_name}
                    <div className="note note--tight">
                      {booking.customer_phone}
                    </div>
                  </td>
                  <td>
                    {booking.origin}
                    <div className="note note--tight">
                      a {booking.destination}
                    </div>
                  </td>
                  <td className="num">
                    {booking.price_cents === null ? "—" : formatMoney(booking.price_cents)}
                  </td>
                  <td>
                    <span className="tag">{statusLabel[booking.status]}</span>
                  </td>
                  <td>
                    <span className={booking.payment_status === "paid" ? "tag tag--paid" : "tag tag--muted"}>
                      {paymentLabel[booking.payment_status as PaymentStatus]}
                    </span>
                    {booking.payment_provider ? (
                      <div className="note note--tight">
                        {paymentMethodLabel[booking.payment_provider] ?? booking.payment_provider}
                        {booking.payment_ref ? ` · ${booking.payment_ref}` : ""}
                      </div>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="note">
        Panel de {site.name}. Los cambios se guardan en la ficha de cada reserva.
      </p>
    </main>
  );
}
