function env(name: string, fallback: string): string {
  const value = process.env[name];
  return value && value.trim() ? value.trim() : fallback;
}

function intEnv(name: string, fallback: number): number {
  const value = Number.parseInt(process.env[name] ?? "", 10);
  return Number.isFinite(value) ? value : fallback;
}

export const site = {
  name: env("SITE_NAME", "GAMAN"),
  city: env("SITE_CITY", "Lima"),
  country: "Perú",
  phone: env("SITE_PHONE", "+51 965 896 225"),
  whatsapp: env("SITE_WHATSAPP", "51965896225"),
  email: env("SITE_EMAIL", "johnfrancoriveracuentas@gmail.com"),
  address: env("SITE_ADDRESS", "Lima, Perú"),
  taxId: env("SITE_TAX_ID", ""),
  hours: env("SITE_HOURS", "Reservas todos los días, con coordinación por WhatsApp"),
  currency: "PEN",
  locale: "es-PE",
  timeZone: env("SITE_TIMEZONE", "America/Lima"),
  appUrl: env("APP_URL", ""),
};

export const payment = {
  yape: env("PAYMENT_YAPE", "965 896 225"),
  plin: env("PAYMENT_PLIN", "965 896 225"),
  holder: env("PAYMENT_HOLDER", "John Franco Rivera Cuentas"),
};

export const pricing = {
  baseCents: intEnv("PRICE_BASE_CENTS", 800),
  perKmCents: intEnv("PRICE_PER_KM_CENTS", 220),
  perMinCents: intEnv("PRICE_PER_MIN_CENTS", 30),
  minCents: intEnv("PRICE_MIN_CENTS", 1500),
  airportFeeCents: intEnv("PRICE_AIRPORT_FEE_CENTS", 500),
  nightSurchargePct: intEnv("PRICE_NIGHT_PCT", 20),
  roundTripFactor: 1.8,
  nightFrom: 22,
  nightTo: 6,
};

export const maxPassengers = 4;
export const maxLuggage = 3;
