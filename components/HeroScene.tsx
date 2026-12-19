"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { LIMA_CENTER, type MapPoint } from "@/components/MapCanvas";

// Short, referential route (real OSRM geometry, sampled): Aeropuerto Jorge Chávez -> Callao.
// It is illustrative, not the quotation route.
const ROUTE: Array<[number, number]> = [
  [-12.018, -77.11012], [-12.01786, -77.1082], [-12.01937, -77.10759], [-12.02081, -77.1068],
  [-12.02224, -77.10634], [-12.02342, -77.10545], [-12.02435, -77.10519], [-12.02607, -77.10389],
  [-12.02771, -77.10314], [-12.03, -77.10202], [-12.03089, -77.10138], [-12.03313, -77.10047],
  [-12.03426, -77.09983],
];

const POINTS: Array<MapPoint & { tag: string; detail: string }> = [
  { lat: ROUTE[0][0], lon: ROUTE[0][1], label: "Recojo", tag: "Recojo", detail: "Aeropuerto Jorge Chávez" },
  { lat: ROUTE[6][0], lon: ROUTE[6][1], label: "Parada", tag: "Parada", detail: "Punto opcional en Callao" },
  { lat: ROUTE[ROUTE.length - 1][0], lon: ROUTE[ROUTE.length - 1][1], label: "Destino", tag: "Destino", detail: "Tu destino en Lima" },
];

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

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

// Minimal black sedan: simple silhouette + two wheels, no fine detail.
const CAR_SVG = encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" width="70" height="32" viewBox="0 0 70 32">
  <ellipse cx="35" cy="28" rx="27" ry="3" fill="rgba(0,0,0,0.18)"/>
  <path d="M6 20Q7 16 12 15L19 14L26 7Q28 5 32 5L45 5Q49 5 52 8L57 14L63 16Q66 17 66 21V23Q66 25 64 25H59Q58 20 53 20Q48 20 47 25H23Q22 20 17 20Q12 20 11 25H8Q6 25 6 23Z" fill="#171719"/>
  <path d="M21 14L27 8Q28 7 32 7L44 7Q47 7 49 9L53 14Z" fill="#4a4d52"/>
  <circle cx="17" cy="25" r="5" fill="#0d0d0e"/>
  <circle cx="17" cy="25" r="2.6" fill="#e2e3e5"/>
  <circle cx="53" cy="25" r="5" fill="#0d0d0e"/>
  <circle cx="53" cy="25" r="2.6" fill="#e2e3e5"/>
  <path d="M60 16L65 19Q65.5 20 65.5 21H61Q60 21 60 19.5Z" fill="#f2d36a"/>
</svg>`);

function carIconHtml(angle: number) {
  return `<div class="scene-car" style="transform: rotate(${angle}deg)"><img src="data:image/svg+xml,${CAR_SVG}" alt="" width="70" height="32" draggable="false" /></div>`;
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
  const nextPos = useMemo(() => pointAt(progress + 0.02), [progress]);
  // SVG faces east (0deg = right). Bearing is 0=north, 90=east.
  const angle = useMemo(() => bearingDeg(carPos, nextPos) - 90, [carPos, nextPos]);

  useEffect(() => {
    if (!playing) return;
    const tick = (now: number) => {
      if (lastRef.current == null) lastRef.current = now;
      const delta = now - lastRef.current;
      lastRef.current = now;
      // short route in ~9s
      setProgress((p) => (p + delta / 9000) % 1);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      lastRef.current = null;
    };
  }, [playing]);

  useEffect(() => {
    let cancelled = false;
    let map: import("leaflet").Map | null = null;
    void import("leaflet").then((L) => {
      if (cancelled || !wrapRef.current) return;
      const coarsePointer = window.matchMedia?.("(pointer: coarse)").matches ?? false;
      map = L.map(wrapRef.current, {
        center: LIMA_CENTER,
        zoom: 13,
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

      L.polyline(ROUTE, { color: "#ffffff", weight: 9, opacity: 0.6, lineCap: "round" }).addTo(map).bringToBack();
      L.polyline(ROUTE, { color: "#c62e4b", weight: 4, opacity: 0.95, lineCap: "round" }).addTo(map);

      POINTS.forEach((point, index) => {
        const icon = L.divIcon({
          className: "scene-stop",
          html: `<span class="scene-stop__dot${index === POINTS.length - 1 ? " scene-stop__dot--end" : ""}">${index + 1}</span>`,
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        });
        L.marker([point.lat, point.lon], { icon }).addTo(map!).bindTooltip(point.tag, { direction: "top", offset: [0, -14] });
      });

      carRef.current = L.marker(ROUTE[0], {
        icon: L.divIcon({ className: "scene-car-icon", html: carIconHtml(0), iconSize: [70, 32], iconAnchor: [35, 16] }),
        interactive: false,
        keyboard: false,
        zIndexOffset: 1000,
      }).addTo(map);

      map.fitBounds(L.latLngBounds(ROUTE), { padding: [48, 48], maxZoom: 15 });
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
        iconSize: [70, 32],
        iconAnchor: [35, 16],
      }));
    });
  }, [carPos, angle]);

  const onEnter = () => { if (!manualPauseRef.current) setPlaying(false); };
  const onLeave = () => { if (!manualPauseRef.current) setPlaying(true); };

  return (
    <section className="scene container" aria-label="Vista previa referencial de tu ruta">
      <div className="scene__card">
        <div className="scene__intro">
          <span className="scene__eyebrow">Ruta privada · GAMAN</span>
          <h2>Tu viaje, de un vistazo</h2>
          <p>
            Recojo, parada opcional y destino. Una referencia clara antes de cotizar tu precio cerrado.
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
          <div ref={wrapRef} className="scene__map" aria-label="Mapa referencial con ruta corta en Lima" />
          <div className="scene__status" aria-live="polite">
            <span className="scene__status-dot" />
            <strong>{POINTS[active].tag}:</strong> {POINTS[active].detail}
          </div>
        </div>
      </div>
    </section>
  );
}
