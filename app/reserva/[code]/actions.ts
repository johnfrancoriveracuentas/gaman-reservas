"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getBooking, updateBooking } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";

const METHODS = new Set(["yape", "plin"]);

export async function reportPayment(formData: FormData) {
  const code = String(formData.get("code") ?? "").toUpperCase().trim();
  const method = String(formData.get("method") ?? "").toLowerCase().trim();
  const ref = String(formData.get("ref") ?? "")
    .replace(/[^\w-]/g, "")
    .slice(0, 40);

  const booking = await getBooking(code);
  if (!booking) redirect("/");

  const headerList = await headers();
  const forwarded = headerList.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || headerList.get("x-real-ip") || "local";
  if (!rateLimit(`payment-report:${ip}`, 8, 60_000)) {
    redirect(`/reserva/${code}?pago=limite`);
  }

  if (!METHODS.has(method)) {
    redirect(`/reserva/${code}?pago=metodo`);
  }
  if (booking.price_cents === null || booking.status === "cancelled") {
    redirect(`/reserva/${code}?pago=error`);
  }
  if (booking.payment_status === "paid") {
    redirect(`/reserva/${code}`);
  }

  await updateBooking(code, {
    paymentStatus: "pending",
    paymentProvider: method,
    paymentRef: ref || null,
  });

  redirect(`/reserva/${code}?pago=reportado`);
}
