import { randomBytes, randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { createClient, type Client, type Row } from "@libsql/client";
import type { BookingStatus, PaymentStatus } from "./format";

export type Booking = {
  id: string;
  code: string;
  created_at: string;
  updated_at: string;
  status: BookingStatus;
  round_trip: number;
  origin: string;
  destination: string;
  pickup_at: string;
  passengers: number;
  luggage: number;
  distance_km: number | null;
  duration_min: number | null;
  origin_lat: number | null;
  origin_lng: number | null;
  destination_lat: number | null;
  destination_lng: number | null;
  price_cents: number | null;
  currency: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  notes: string | null;
  payment_status: PaymentStatus;
  payment_provider: string | null;
  payment_ref: string | null;
  admin_notes: string | null;
};

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS bookings (
    id TEXT PRIMARY KEY,
    code TEXT NOT NULL UNIQUE,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'quote',
    round_trip INTEGER NOT NULL DEFAULT 0,
    origin TEXT NOT NULL,
    destination TEXT NOT NULL,
    pickup_at TEXT NOT NULL,
    passengers INTEGER NOT NULL DEFAULT 1,
    luggage INTEGER NOT NULL DEFAULT 0,
    distance_km REAL,
    duration_min REAL,
    origin_lat REAL,
    origin_lng REAL,
    destination_lat REAL,
    destination_lng REAL,
    price_cents INTEGER,
    currency TEXT NOT NULL DEFAULT 'PEN',
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    customer_email TEXT,
    notes TEXT,
    payment_status TEXT NOT NULL DEFAULT 'unpaid',
    payment_provider TEXT,
    payment_ref TEXT,
    admin_notes TEXT
  )`,
  "CREATE INDEX IF NOT EXISTS idx_bookings_created ON bookings (created_at DESC)",
  "CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings (status)",
];

const ADDITIONS: Array<[string, string]> = [
  ["origin_lat", "REAL"],
  ["origin_lng", "REAL"],
  ["destination_lat", "REAL"],
  ["destination_lng", "REAL"],
];

const globalForDb = globalThis as unknown as {
  __gamanDb?: Client;
  __gamanDbReady?: Promise<Client>;
};

function localUrl(): string {
  const dir = process.env.DATA_DIR || path.join(process.cwd(), "data");
  mkdirSync(dir, { recursive: true });
  return `file:${path.resolve(dir, "miruta.db").replace(/\\/g, "/")}`;
}

function client(): Client {
  if (!globalForDb.__gamanDb) {
    const url = process.env.DATABASE_URL?.trim() || localUrl();
    const authToken = process.env.DATABASE_AUTH_TOKEN?.trim();
    globalForDb.__gamanDb = createClient({ url, authToken: authToken || undefined });
  }
  return globalForDb.__gamanDb;
}

async function openDb(): Promise<Client> {
  const db = client();
  for (const statement of SCHEMA) await db.execute(statement);
  const columns = await db.execute("PRAGMA table_info(bookings)");
  const names = new Set(columns.rows.map((row) => String(row.name)));
  for (const [name, type] of ADDITIONS) {
    if (!names.has(name)) await db.execute(`ALTER TABLE bookings ADD COLUMN ${name} ${type}`);
  }
  return db;
}

function getDb(): Promise<Client> {
  if (!globalForDb.__gamanDbReady) {
    globalForDb.__gamanDbReady = openDb().catch((error) => {
      globalForDb.__gamanDbReady = undefined;
      throw error;
    });
  }
  return globalForDb.__gamanDbReady;
}

function numberOrNull(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function toBooking(row: Row): Booking {
  return {
    id: String(row.id),
    code: String(row.code),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
    status: String(row.status) as BookingStatus,
    round_trip: Number(row.round_trip ?? 0),
    origin: String(row.origin),
    destination: String(row.destination),
    pickup_at: String(row.pickup_at),
    passengers: Number(row.passengers ?? 1),
    luggage: Number(row.luggage ?? 0),
    distance_km: numberOrNull(row.distance_km),
    duration_min: numberOrNull(row.duration_min),
    origin_lat: numberOrNull(row.origin_lat),
    origin_lng: numberOrNull(row.origin_lng),
    destination_lat: numberOrNull(row.destination_lat),
    destination_lng: numberOrNull(row.destination_lng),
    price_cents: numberOrNull(row.price_cents),
    currency: String(row.currency ?? "PEN"),
    customer_name: String(row.customer_name),
    customer_phone: String(row.customer_phone),
    customer_email: row.customer_email === null ? null : String(row.customer_email),
    notes: row.notes === null ? null : String(row.notes),
    payment_status: String(row.payment_status) as PaymentStatus,
    payment_provider: row.payment_provider === null ? null : String(row.payment_provider),
    payment_ref: row.payment_ref === null ? null : String(row.payment_ref),
    admin_notes: row.admin_notes === null ? null : String(row.admin_notes),
  };
}

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function newCode(): string {
  const bytes = randomBytes(6);
  let code = "";
  for (let i = 0; i < 6; i += 1) code += ALPHABET[bytes[i] % ALPHABET.length];
  return `MR-${code}`;
}

export type NewBooking = {
  roundTrip: boolean;
  origin: string;
  destination: string;
  pickupAt: string;
  passengers: number;
  luggage: number;
  distanceKm: number | null;
  durationMin: number | null;
  originLat: number | null;
  originLng: number | null;
  destinationLat: number | null;
  destinationLng: number | null;
  priceCents: number | null;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  notes: string | null;
};

export async function createBooking(input: NewBooking): Promise<Booking> {
  const db = await getDb();
  const now = new Date().toISOString();
  let code = newCode();
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const exists = await db.execute({
      sql: "SELECT 1 FROM bookings WHERE code = ?",
      args: [code],
    });
    if (exists.rows.length === 0) break;
    code = newCode();
  }

  const status: BookingStatus = input.priceCents === null ? "quote" : "pending";
  await db.execute({
    sql: `INSERT INTO bookings (
      id, code, created_at, updated_at, status, round_trip, origin, destination, pickup_at,
      passengers, luggage, distance_km, duration_min, origin_lat, origin_lng,
      destination_lat, destination_lng, price_cents, customer_name,
      customer_phone, customer_email, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      randomUUID(),
      code,
      now,
      now,
      status,
      input.roundTrip ? 1 : 0,
      input.origin,
      input.destination,
      input.pickupAt,
      input.passengers,
      input.luggage,
      input.distanceKm,
      input.durationMin,
      input.originLat,
      input.originLng,
      input.destinationLat,
      input.destinationLng,
      input.priceCents,
      input.customerName,
      input.customerPhone,
      input.customerEmail,
      input.notes,
    ],
  });

  const booking = await getBooking(code);
  if (!booking) throw new Error("No se pudo crear la reserva");
  return booking;
}

export async function getBooking(code: string): Promise<Booking | null> {
  const db = await getDb();
  const result = await db.execute({
    sql: "SELECT * FROM bookings WHERE code = ?",
    args: [code.toUpperCase()],
  });
  const row = result.rows[0];
  return row ? toBooking(row) : null;
}

export async function listBookings(status?: string): Promise<Booking[]> {
  const db = await getDb();
  const result = status
    ? await db.execute({
        sql: "SELECT * FROM bookings WHERE status = ? ORDER BY created_at DESC LIMIT 200",
        args: [status],
      })
    : await db.execute("SELECT * FROM bookings ORDER BY created_at DESC LIMIT 200");
  return result.rows.map(toBooking);
}

export type BookingPatch = {
  status?: BookingStatus;
  priceCents?: number | null;
  paymentStatus?: PaymentStatus;
  paymentProvider?: string | null;
  paymentRef?: string | null;
  adminNotes?: string | null;
};

export async function updateBooking(code: string, patch: BookingPatch): Promise<Booking | null> {
  const current = await getBooking(code);
  if (!current) return null;

  const db = await getDb();
  await db.execute({
    sql: `UPDATE bookings SET
      updated_at = ?, status = ?, price_cents = ?, payment_status = ?,
      payment_provider = ?, payment_ref = ?, admin_notes = ?
      WHERE code = ?`,
    args: [
      new Date().toISOString(),
      patch.status ?? current.status,
      patch.priceCents === undefined ? current.price_cents : patch.priceCents,
      patch.paymentStatus ?? current.payment_status,
      patch.paymentProvider === undefined ? current.payment_provider : patch.paymentProvider,
      patch.paymentRef === undefined ? current.payment_ref : patch.paymentRef,
      patch.adminNotes === undefined ? current.admin_notes : patch.adminNotes,
      current.code,
    ],
  });

  return getBooking(current.code);
}
