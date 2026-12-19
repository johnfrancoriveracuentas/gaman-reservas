import { site } from "./config";

export type GeoPoint = { lat: number; lon: number; label: string };

export type RoutePointInput = {
  query: string;
  lat?: number | null;
  lon?: number | null;
};

export type RouteEstimate = {
  distanceKm: number;
  durationMin: number;
  originLabel: string;
  destinationLabel: string;
  origin: GeoPoint;
  destination: GeoPoint;
  stops: GeoPoint[];
  /** Route geometry as [lat, lon] pairs for drawing on a map. */
  geometry: Array<[number, number]>;
};

const CACHE_TTL = 1000 * 60 * 60 * 24;

type CacheEntry<T> = { value: T; expires: number };
const points = new Map<string, CacheEntry<GeoPoint | null>>();
const searches = new Map<string, CacheEntry<GeoPoint[]>>();
const routes = new Map<string, CacheEntry<RouteEstimate>>();

function readCache<T>(cache: Map<string, CacheEntry<T>>, key: string): T | undefined {
  const hit = cache.get(key);
  if (!hit) return undefined;
  if (hit.expires < Date.now()) {
    cache.delete(key);
    return undefined;
  }
  return hit.value;
}

function writeCache<T>(cache: Map<string, CacheEntry<T>>, key: string, value: T) {
  cache.set(key, { value, expires: Date.now() + CACHE_TTL });
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Nominatim allows one request per second. Serialise every lookup.
let lastNominatim = 0;
let nominatimQueue: Promise<unknown> = Promise.resolve();

async function nominatim<T>(path: string, params: Record<string, string>): Promise<T> {
  const task = nominatimQueue.then(async () => {
    const wait = lastNominatim + 1100 - Date.now();
    if (wait > 0) await sleep(wait);
    lastNominatim = Date.now();

    const url = new URL(`https://nominatim.openstreetmap.org${path}`);
    for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);

    let res: Response | null = null;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        res = await fetch(url, {
          headers: {
            "User-Agent": `GAMAN-Traslados/1.0 (${site.email})`,
            "Accept-Language": "es",
          },
          signal: AbortSignal.timeout(7000),
          cache: "no-store",
        });
      } catch {
        res = null;
      }
      if (res?.ok) break;
      if (res && res.status !== 429 && res.status < 500) break;
      await sleep(1500);
    }
    if (!res || !res.ok) throw new RouteError("El buscador de direcciones no respondi?. Intenta de nuevo o pide una cotización manual.");
    return (await res.json()) as T;
  });

  nominatimQueue = task.catch(() => undefined);
  return task;
}

function parsePlace(place: { lat: string; lon: string; display_name: string }): GeoPoint {
  return {
    lat: Number(place.lat),
    lon: Number(place.lon),
    label: place.display_name,
  };
}

async function geocode(query: string): Promise<GeoPoint | null> {
  const clean = query.trim();
  const key = clean.toLowerCase();
  const cached = readCache(points, key);
  if (cached !== undefined) return cached;

  const data = await nominatim<Array<{ lat: string; lon: string; display_name: string }>>("/search", {
    format: "jsonv2",
    limit: "1",
    countrycodes: "pe",
    q: clean,
  });
  const point = data.length ? parsePlace(data[0]) : null;
  writeCache(points, key, point);
  return point;
}

export async function searchPlaces(query: string): Promise<GeoPoint[]> {
  const clean = query.trim();
  const key = clean.toLowerCase();
  const cached = readCache(searches, key);
  if (cached !== undefined) return cached;

  const data = await nominatim<Array<{ lat: string; lon: string; display_name: string }>>("/search", {
    format: "jsonv2",
    limit: "6",
    countrycodes: "pe",
    "accept-language": "es",
    // Bias results around Lima without excluding other cities.
    viewbox: "-77.35,-11.80,-76.75,-12.45",
    bounded: "0",
    q: clean,
  });
  const results = data.map(parsePlace);
  writeCache(searches, key, results);
  return results;
}

export async function reverseGeocode(lat: number, lon: number): Promise<GeoPoint> {
  const key = `${lat.toFixed(5)},${lon.toFixed(5)}`;
  const cached = readCache(points, key);
  if (cached) return cached;

  const data = await nominatim<{ lat: string; lon: string; display_name?: string }>("/reverse", {
    format: "jsonv2",
    lat: String(lat),
    lon: String(lon),
    zoom: "18",
    "accept-language": "es",
  });
  const point: GeoPoint = {
    lat: Number(data.lat) || lat,
    lon: Number(data.lon) || lon,
    label: data.display_name || `Punto en el mapa (${lat.toFixed(5)}, ${lon.toFixed(5)})`,
  };
  writeCache(points, key, point);
  return point;
}

function isValidCoord(lat: number | null | undefined, lon: number | null | undefined): boolean {
  return (
    typeof lat === "number" &&
    typeof lon === "number" &&
    Number.isFinite(lat) &&
    Number.isFinite(lon) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lon) <= 180
  );
}

export async function resolvePoint(input: RoutePointInput): Promise<GeoPoint | null> {
  if (isValidCoord(input.lat, input.lon)) {
    if (input.query.trim().length >= 3) {
      return { lat: input.lat as number, lon: input.lon as number, label: input.query.trim() };
    }
    return reverseGeocode(input.lat as number, input.lon as number);
  }
  return geocode(input.query);
}

function pointKey(point: RoutePointInput): string {
  return isValidCoord(point.lat, point.lon)
    ? `${(point.lat as number).toFixed(5)},${(point.lon as number).toFixed(5)}`
    : point.query.trim().toLowerCase();
}

function routeKey(origin: RoutePointInput, destination: RoutePointInput, stops: RoutePointInput[]): string {
  return [origin, ...stops, destination].map(pointKey).join("|");
}

export async function estimateRoute(
  origin: RoutePointInput,
  destination: RoutePointInput,
  stops: RoutePointInput[] = [],
): Promise<RouteEstimate> {
  const cleanStops = stops.filter((s) => s.query.trim().length >= 3 || isValidCoord(s.lat, s.lon)).slice(0, 3);
  const key = routeKey(origin, destination, cleanStops);
  const cached = readCache(routes, key);
  if (cached) return cached;

  const [from, to, ...resolvedStops] = await Promise.all([
    resolvePoint(origin),
    resolvePoint(destination),
    ...cleanStops.map((s) => resolvePoint(s)),
  ]);

  if (!from) {
    throw new RouteError(`No encontramos "${origin.query}". Prueba con una dirección más específica o elige el punto en el mapa.`);
  }
  if (!to) {
    throw new RouteError(`No encontramos "${destination.query}". Prueba con una dirección más específica o elige el punto en el mapa.`);
  }
  const validStops: GeoPoint[] = [];
  for (let i = 0; i < cleanStops.length; i += 1) {
    const resolved = resolvedStops[i];
    if (!resolved) {
      throw new RouteError(`No encontramos la parada "${cleanStops[i].query}". Prueba con una dirección más específica o marca el punto en el mapa.`);
    }
    validStops.push(resolved);
  }

  const coords = [from, ...validStops, to].map((p) => `${p.lon},${p.lat}`).join(";");
  const url = `https://router.project-osrm.org/route/v1/driving/${coords}?overview=full&geometries=geojson&alternatives=false&steps=false`;
  let res: Response | null = null;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      res = await fetch(url, { signal: AbortSignal.timeout(8000), cache: "no-store" });
    } catch {
      res = null;
    }
    if (res?.ok) break;
    if (res && res.status !== 429 && res.status < 500) break;
    await sleep(1200);
  }
  if (!res || !res.ok) throw new RouteError("No pudimos calcular la ruta en este momento. Pide una cotización manual.");

  const data = (await res.json()) as {
    code: string;
    routes?: Array<{
      distance: number;
      duration: number;
      geometry?: { coordinates?: Array<[number, number]> };
    }>;
  };
  const route = data.routes?.[0];
  if (data.code !== "Ok" || !route) {
    throw new RouteError("No pudimos calcular la ruta entre esos puntos. Pide una cotización manual.");
  }

  const geometry = (route.geometry?.coordinates ?? []).map(
    ([lon, lat]) => [Math.round(lat * 100000) / 100000, Math.round(lon * 100000) / 100000] as [number, number],
  );

  const estimate: RouteEstimate = {
    distanceKm: Math.round((route.distance / 1000) * 10) / 10,
    durationMin: Math.round(route.duration / 60),
    originLabel: from.label,
    destinationLabel: to.label,
    origin: from,
    destination: to,
    stops: validStops,
    geometry,
  };
  writeCache(routes, key, estimate);
  return estimate;
}

export class RouteError extends Error {}
