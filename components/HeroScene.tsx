"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { LIMA_CENTER, type MapPoint } from "@/components/MapCanvas";

// Real route (OSRM, sampled): Aeropuerto Jorge Chávez -> San Isidro -> Miraflores
const ROUTE: Array<[number, number]> = [
  [-12.018, -77.11012], [-12.01919, -77.10759], [-12.0217, -77.10655], [-12.02378, -77.10527],
  [-12.02665, -77.10354], [-12.03009, -77.10193], [-12.03305, -77.10052], [-12.03575, -77.09948],
  [-12.03924, -77.09933], [-12.04256, -77.09915], [-12.0454, -77.09874], [-12.04966, -77.09844],
  [-12.05296, -77.09843], [-12.054, -77.10014], [-12.05449, -77.09812], [-12.05752, -77.09767],
  [-12.06435, -77.0973], [-12.06956, -77.09814], [-12.07358, -77.09992], [-12.07556, -77.09744],
  [-12.07796, -77.09169], [-12.07814, -77.08729], [-12.07823, -77.08332], [-12.08003, -77.07592],
  [-12.08207, -77.07026], [-12.08377, -77.06557], [-12.08507, -77.06453], [-12.0883, -77.06057],
  [-12.09077, -77.05683], [-12.09298, -77.05347], [-12.09471, -77.05085], [-12.09432, -77.04743],
  [-12.09355, -77.04194], [-12.09296, -77.03774], [-12.0965, -77.03583], [-12.09961, -77.03341],
  [-12.10362, -77.03165], [-12.11162, -77.03029], [-12.11786, -77.02923], [-12.1193, -77.02926],
  [-12.12103, -77.0302],
];

const POINTS: Array<MapPoint & { tag: string; detail: string }> = [
  { lat: ROUTE[0][0], lon: ROUTE[0][1], label: "Recojo", tag: "Recojo", detail: "Aeropuerto Jorge Chávez, Callao" },
  { lat: ROUTE[33][0], lon: ROUTE[33][1], label: "Parada", tag: "Parada", detail: "San Isidro (parada opcional)" },
  { lat: ROUTE[ROUTE.length - 1][0], lon: ROUTE[ROUTE.length - 1][1], label: "Destino", tag: "Destino", detail: "Miraflores, Lima" },
];

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function pointAt(progress: number): [number, number] {
  const max = ROUTE.length - 1;
  const p = ((progress % 1) + 1) % 1;
  const scaled = p * max;
  const i = Math.min(Math.floor(scaled), max - 1);
  const t = scaled - i;
  return [lerp(ROUTE[i][0], ROUTE[i + 1][0], t), lerp(ROUTE[i][1], ROUTE[i + 1][1], t)];
}

function bearingDeg(a: [number, number], b: [number, number]) {
  const lat1 = (a[0] * Math.PI) / 180;
  const lat2 = (b[0] * Math.PI) / 180;
  const dLon = ((b[1] - a[1]) * Math.PI) / 180;
  const y = Math.sin(dLon) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
  return (Math.atan2(y, x) * 180) / Math.PI;
}

// Side-view sedan icon styled as a black Nissan Tiida (compact 4-door sedan).
const CAR_SVG = encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" width="84" height="40" viewBox="0 0 84 40">
  <defs>
    <linearGradient id="body" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#3a3a3d"/>
      <stop offset="35%" stop-color="#17181a"/>
      <stop offset="100%" stop-color="#0a0a0b"/>
    </linearGradient>
    <linearGradient id="glass" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#9fb3c7"/>
      <stop offset="100%" stop-color="#5f7488"/>
    </linearGradient>
  </defs>
  <ellipse cx="42" cy="35" rx="31" ry="3.5" fill="rgba(0,0,0,0.24)"/>
  <!-- body: Tiida-like compact sedan silhouette -->
  <path d="M7 24.5 L7 21.5 C7 19 8.2 17.2 11.5 16.5 L20.5 15.2 L28.8 6.8 C30.8 4.8 33 4 36.5 3.8 L53.5 3.8 C57.2 4 59.5 5.2 62 7.8 L68.5 15.5 L76 17.2 C79 18 80.5 19.8 80.5 22.5 L80.5 26.5 C80.5 28.2 79.2 29.5 77.5 29.5 L72 29.5 C72 24.8 68.2 21 63.5 21 C58.8 21 55 24.8 55 29.5 L29 29.5 C29 24.8 25.2 21 20.5 21 C15.8 21 12 24.8 12 29.5 L9.5 29.5 C8 29.5 7 28.2 7 26.5 Z" fill="url(#body)" stroke="#4a4b4f" stroke-width="0.6"/>
  <!-- windows -->
  <path d="M23 15.2 L30.5 7.8 C32 6.3 33.8 5.6 36.8 5.5 L41.5 5.5 L41.5 15.2 Z" fill="url(#glass)" opacity="0.95"/>
  <path d="M43 5.5 L52.8 5.6 C55.5 5.8 57.2 6.8 59.2 8.9 L64.8 15.2 L43 15.2 Z" fill="url(#glass)" opacity="0.9"/>
  <!-- pillars -->
  <rect x="41.5" y="5.4" width="1.6" height="10.2" rx="0.4" fill="#141518"/>
  <path d="M28 15.2 L30.5 8" stroke="#1a1b1d" stroke-width="1.2"/>
  <path d="M64.8 15.2 L60.2 8.5" stroke="#1a1b1d" stroke-width="1.1"/>
  <!-- door lines -->
  <path d="M41.8 15.2 L41.2 27" stroke="#2b2c2f" stroke-width="0.9"/>
  <path d="M56.5 15.5 L55.8 24.5" stroke="#2b2c2f" stroke-width="0.8"/>
  <path d="M29.5 15.5 L29 24.5" stroke="#2b2c2f" stroke-width="0.8"/>
  <!-- handles -->
  <path d="M33 18.2 L37.5 18.2" stroke="#7a7c80" stroke-width="0.9" stroke-linecap="round"/>
  <path d="M46 18.2 L50.5 18.2" stroke="#7a7c80" stroke-width="0.9" stroke-linecap="round"/>
  <!-- front/rear lights -->
  <path d="M74.5 18.2 L79 20.2 C79.8 21 80 21.8 80 22.8 L75.5 22.8 C74.5 22.8 73.8 22 73.8 21 Z" fill="#f3d46a"/>
  <path d="M7.5 21.5 L12 20.8 L12 24.2 L8.2 24.8 C7.6 24.8 7.2 24.2 7.2 23.2 Z" fill="#d94a4a"/>
  <!-- bumper details -->
  <path d="M13 25.5 L54 25.5" stroke="#2a2b2e" stroke-width="0.8"/>
  <path d="M76.5 26.5 L79.8 26.5" stroke="#8a8c90" stroke-width="1" stroke-linecap="round"/>
  <!-- wheels -->
  <circle cx="20.5" cy="29.2" r="6.2" fill="#111214"/>
  <circle cx="20.5" cy="29.2" r="4.1" fill="#cfd2d6"/>
  <circle cx="20.5" cy="29.2" r="2.5" fill="#e7e8ea"/>
  <circle cx="20.5" cy="29.2" r="1" fill="#8a8d92"/>
  <circle cx="63.5" cy="29.2" r="6.2" fill="#111214"/>
  <circle cx="63.5" cy="29.2" r="4.1" fill="#cfd2d6"/>
  <circle cx="63.5" cy="29.2" r="2.5" fill="#e7e8ea"/>
  <circle cx="63.5" cy="29.2" r="1" fill="#8a8d92"/>
</svg>`);

function carIconHtml(angle: number) {
  return `<div class="scene-car" style="transform: rotate(${angle}deg)"><img src="data:image/svg+xml,${CAR_SVG}" alt="" width="64" height="34" draggable="false" /></div>`;
}

export function HeroScene() {
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [progress, setProgress] = useState(0);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const carRef = useRef<import("leaflet").Marker | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastRef = useRef<number | null>(null);
  const manualPauseRef = useRef(false);

  const carPos = useMemo(() => pointAt(progress), [progress]);
  const nextPos = useMemo(() => pointAt(progress + 0.012), [progress]);
  // SVG faces east (0deg = right). Bearing is 0=north, 90=east.
  const angle = useMemo(() => bearingDeg(carPos, nextPos) - 90, [carPos, nextPos]);

  useEffect(() => {
    if (!playing) return;
    const tick = (now: number) => {
      if (lastRef.current == null) lastRef.current = now;
      const delta = now - lastRef.current;
      lastRef.current = now;
      // full route in ~18s
      setProgress((p) => (p + delta / 18000) % 1);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      lastRef.current = null;
    };
  }, [playing]);

  // Mount a real Leaflet map (separate from MapCanvas to allow a moving marker)
  useEffect(() => {
    let cancelled = false;
    let map: import("leaflet").Map | null = null;
    void import("leaflet").then((L) => {
      if (cancelled || !wrapRef.current) return;
      const coarsePointer = window.matchMedia?.("(pointer: coarse)").matches ?? false;
      map = L.map(wrapRef.current, {
        center: LIMA_CENTER,
        zoom: 12,
        zoomControl: true,
        scrollWheelZoom: false,
        touchZoom: true,
        dragging: true,
        attributionControl: true,
      });
      if (coarsePointer) map.touchZoom.enable();
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
        className: "map-tiles-dark",
      }).addTo(map);

      L.polyline(ROUTE, { color: "#c62e4b", weight: 5, opacity: 0.95, lineCap: "round" }).addTo(map);
      // subtle casing
      L.polyline(ROUTE, { color: "#ffffff", weight: 8, opacity: 0.45, lineCap: "round" }).addTo(map).bringToBack();

      POINTS.forEach((point, index) => {
        const icon = L.divIcon({
          className: "scene-stop",
          html: `<span class="scene-stop__dot${index === POINTS.length - 1 ? " scene-stop__dot--end" : ""}">${index + 1}</span>`,
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        });
        L.marker([point.lat, point.lon], { icon }).addTo(map!).bindTooltip(point.tag, { direction: "top", offset: [0, -14] });
      });

      const carIcon = L.divIcon({
        className: "scene-car-icon",
        html: carIconHtml(0),
        iconSize: [64, 34],
        iconAnchor: [32, 17],
      });
      carRef.current = L.marker(ROUTE[0], { icon: carIcon, interactive: false, keyboard: false, zIndexOffset: 1000 }).addTo(map);

      map.fitBounds(L.latLngBounds(ROUTE), { padding: [34, 34], maxZoom: 14 });
      mapRef.current = map;
      requestAnimationFrame(() => map?.invalidateSize());
    });

    return () => {
      cancelled = true;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      map?.remove();
      mapRef.current = null;
      carRef.current = null;
    };
  }, []);

  // Move car marker
  useEffect(() => {
    const Lmap = mapRef.current;
    const car = carRef.current;
    if (!Lmap || !car) return;
    void import("leaflet").then((L) => {
      if (mapRef.current !== Lmap || carRef.current !== car) return;
      car.setLatLng(carPos);
      car.setIcon(L.divIcon({
        className: "scene-car-icon",
        html: carIconHtml(angle),
        iconSize: [64, 34],
        iconAnchor: [32, 17],
      }));
    });
  }, [carPos, angle]);

  // Pause on hover (respect manual toggle)
  const onEnter = () => { if (!manualPauseRef.current) setPlaying(false); };
  const onLeave = () => { if (!manualPauseRef.current) setPlaying(true); };

  return (
    <section className="scene container" aria-label="Vista previa de tu ruta">
      <div className="scene__card">
        <div className="scene__intro">
          <span className="scene__eyebrow">Ruta privada · GAMAN</span>
          <h2>Tu viaje, en el mapa real</h2>
          <p>
            Así se ve un traslado GAMAN: ruta real en Lima, paradas opcionales y precio cerrado antes de subir.
          </p>
          <button
            type="button"
            className="scene__toggle"
            onClick={() => {
              setPlaying((value) => {
                const next = !value;
                manualPauseRef.current = !next;
                return next;
              });
            }}
            aria-pressed={!playing}
          >
            <span aria-hidden="true">{playing ? "❚❚" : "▶"}</span>
            {playing ? "Pausar ruta" : "Ver ruta en movimiento"}
          </button>

          <div className="scene__points" role="list" aria-label="Puntos de la ruta">
            {POINTS.map((point, index) => (
              <button
                key={point.tag}
                type="button"
                role="listitem"
                className={`scene-point${active === index ? " is-active" : ""}`}
                onMouseEnter={() => { setActive(index); mapRef.current?.panTo([point.lat, point.lon], { animate: true }); }}
                onFocus={() => { setActive(index); mapRef.current?.panTo([point.lat, point.lon], { animate: true }); }}
                onClick={() => { setActive(index); mapRef.current?.panTo([point.lat, point.lon], { animate: true }); }}
              >
                <span className="scene-point__n">{index + 1}</span>
                <span className="scene-point__text">
                  <strong>{point.tag}</strong>
                  <span>{point.detail}</span>
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className={`scene__visual${playing ? "" : " is-paused"}`} onMouseEnter={onEnter} onMouseLeave={onLeave}>
          <div ref={wrapRef} className="scene__map" aria-label="Mapa con ruta de ejemplo en Lima" />
          <div className="scene__status" aria-live="polite">
            <span className="scene__status-dot" />
            <strong>{POINTS[active].tag}:</strong> {POINTS[active].detail}
          </div>
        </div>
      </div>
    </section>
  );
}
