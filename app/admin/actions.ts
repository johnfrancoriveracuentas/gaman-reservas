"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { endSession, requireAdmin } from "@/lib/auth";
import { updateBooking } from "@/lib/db";
import type { BookingStatus, PaymentStatus } from "@/lib/format";

const BOOKING_STATUSES: BookingStatus[] = ["quote", "pending", "confirmed", "completed", "cancelled"];
const PAYMENT_STATUSES: PaymentStatus[] = ["unpaid", "pending", "paid", "refunded"];

export async function logoutAction() {
  await endSession();
  redirect("/admin/login");
}

export async function saveBookingAction(formData: FormData) {
  await requireAdmin();

  const code = String(formData.get("code") ?? "").toUpperCase();
  if (!code) redirect("/admin");

  const priceRaw = String(formData.get("price") ?? "")
    .trim()
    .replace(",", ".");
  let priceCents: number | null = null;
  if (priceRaw) {
    const parsed = Number.parseFloat(priceRaw);
    if (!Number.isFinite(parsed) || parsed < 0) {
      redirect(`/admin/reserva/${code}?error=precio`);
    }
    priceCents = Math.round(parsed * 100);
  }

  const status = String(formData.get("status") ?? "");
  const paymentStatus = String(formData.get("paymentStatus") ?? "");
  const paymentProvider = String(formData.get("paymentProvider") ?? "").trim();
  const paymentRef = String(formData.get("paymentRef") ?? "").trim().slice(0, 40);
  const adminNotes = String(formData.get("adminNotes") ?? "").trim().slice(0, 1000);

  const booking = await updateBooking(code, {
    priceCents,
    status: BOOKING_STATUSES.includes(status as BookingStatus) ? (status as BookingStatus) : undefined,
    paymentStatus: PAYMENT_STATUSES.includes(paymentStatus as PaymentStatus)
      ? (paymentStatus as PaymentStatus)
      : undefined,
    paymentProvider: paymentProvider || null,
    paymentRef: paymentRef || null,
    adminNotes: adminNotes || null,
  });

  if (!booking) redirect("/admin");

  revalidatePath("/admin");
  revalidatePath(`/admin/reserva/${code}`);
  redirect(`/admin/reserva/${code}?ok=1`);
}
