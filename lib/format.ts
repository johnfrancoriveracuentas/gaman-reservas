import { site } from "./config";

const money = new Intl.NumberFormat(site.locale, {
  style: "currency",
  currency: site.currency,
  minimumFractionDigits: 2,
});

export function formatMoney(cents: number): string {
  return money.format(cents / 100);
}

export function formatDate(isoLocal: string): string {
  // Stored as "YYYY-MM-DDTHH:mm" wall time in Lima; Peru is UTC-5 all year.
  const dt = new Date(`${isoLocal}:00-05:00`);
  return new Intl.DateTimeFormat(site.locale, {
    timeZone: site.timeZone,
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(dt);
}

export function formatDateTimeShort(iso: string): string {
  return new Intl.DateTimeFormat(site.locale, {
    timeZone: site.timeZone,
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function nowInSiteZone(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: site.timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "00";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}

export type BookingStatus = "quote" | "pending" | "confirmed" | "completed" | "cancelled";

export const statusLabel: Record<BookingStatus, string> = {
  quote: "Por cotizar",
  pending: "Pendiente de pago",
  confirmed: "Confirmada",
  completed: "Completada",
  cancelled: "Cancelada",
};

export type PaymentStatus = "unpaid" | "pending" | "paid" | "refunded";

export const paymentLabel: Record<PaymentStatus, string> = {
  unpaid: "Sin pago",
  pending: "Pago en proceso",
  paid: "Pagado",
  refunded: "Reembolsado",
};

export const paymentMethodLabel: Record<string, string> = {
  yape: "Yape",
  plin: "Plin",
};

export function whatsappLink(phone: string, message: string): string {
  const digits = phone.replace(/[^\d]/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
