import { randomBytes, randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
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

const SCHEMA = `
CREATE TABLE IF NOT EXISTS bookings (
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
);
CREATE INDEX IF NOT EXISTS idx_bookings_created ON bookings (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings (status);
`;

const globalForDb = globalThis as unknown as { __mirutaDb?: DatabaseSync };

function migrate(db: DatabaseSync) {
  const columns = db.prepare("PRAGMA table_info(bookings)").all() as unknown as Array<{ name: string }>;
  const names = new Set(columns.map((column) => column.name));
  const additions: Array<[string, string]> = [
    ["origin_lat", "REAL"],
    ["origin_lng", "REAL"],
    ["destination_lat", "REAL"],
    ["destination_lng", "REAL"],
  ];
  for (const [name, type] of additions) {
    if (!names.has(name)) db.exec(`ALTER TABLE bookings ADD COLUMN ${name} ${type}`);
  }
}

function openDb(): DatabaseSync {
  const dir = process.env.DATA_DIR || path.join(process.cwd(), "data");
  mkdirSync(dir, { recursive: true });
  const db = new DatabaseSync(path.join(dir, "miruta.db"));
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec(SCHEMA);
  migrate(db);
  return db;
}

export function getDb(): DatabaseSync {
  if (!globalForDb.__mirutaDb) globalForDb.__mirutaDb = openDb();
  return globalForDb.__mirutaDb;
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

export function createBooking(input: NewBooking): Booking {
  const db = getDb();
  const now = new Date().toISOString();
  let code = newCode();
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const exists = db.prepare("SELECT 1 FROM bookings WHERE code = ?").get(code);
    if (!exists) break;
    code = newCode();
  }

  const status: BookingStatus = input.priceCents === null ? "quote" : "pending";
  db.prepare(
    `INSERT INTO bookings (
      id, code, created_at, updated_at, status, round_trip, origin, destination, pickup_at,
      passengers, luggage, distance_km, duration_min, origin_lat, origin_lng,
      destination_lat, destination_lng, price_cents, customer_name,
      customer_phone, customer_email, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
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
  );

  const booking = getBooking(code);
  if (!booking) throw new Error("No se pudo crear la reserva");
  return booking;
}

export function getBooking(code: string): Booking | null {
  const row = getDb()
    .prepare("SELECT * FROM bookings WHERE code = ?")
    .get(code.toUpperCase()) as unknown as Booking | undefined;
  return row ?? null;
}

export function listBookings(status?: string): Booking[] {
  const db = getDb();
  const rows = status
    ? db.prepare("SELECT * FROM bookings WHERE status = ? ORDER BY created_at DESC LIMIT 200").all(status)
    : db.prepare("SELECT * FROM bookings ORDER BY created_at DESC LIMIT 200").all();
  return rows as unknown as Booking[];
}

export type BookingPatch = {
  status?: BookingStatus;
  priceCents?: number | null;
  paymentStatus?: PaymentStatus;
  paymentProvider?: string | null;
  paymentRef?: string | null;
  adminNotes?: string | null;
};

export function updateBooking(code: string, patch: BookingPatch): Booking | null {
  const current = getBooking(code);
  if (!current) return null;

  getDb()
    .prepare(
      `UPDATE bookings SET
        updated_at = ?, status = ?, price_cents = ?, payment_status = ?,
        payment_provider = ?, payment_ref = ?, admin_notes = ?
      WHERE code = ?`,
    )
    .run(
      new Date().toISOString(),
      patch.status ?? current.status,
      patch.priceCents === undefined ? current.price_cents : patch.priceCents,
      patch.paymentStatus ?? current.payment_status,
      patch.paymentProvider === undefined ? current.payment_provider : patch.paymentProvider,
      patch.paymentRef === undefined ? current.payment_ref : patch.paymentRef,
      patch.adminNotes === undefined ? current.admin_notes : patch.adminNotes,
      current.code,
    );

  return getBooking(current.code);
}

