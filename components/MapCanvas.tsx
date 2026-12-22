"use client";

import { useEffect, useRef, useState } from "react";

export type MapPoint = { lat: number; lon: number; label?: string };

type Props = {
  points?: MapPoint[];
  geometry?: Array<[number, number]>;
  center?: [number, number];
  zoom?: number;
  onPick?: (lat: number, lon: number) => void;
  className?: string;
  fit?: boolean;
  dashed?: boolean;
};

export const LIMA_CENTER: [number, number] = [-12.0464, -77.0428];

// Dark tiles keep the map inside the GAMAN palette instead of punching a
// bright rectangle through the page. We use OpenStreetMap (no key required)
// and darken it with a CSS filter; CARTO now serves "API key required"
// watermarks to keyless sites and Esri's first tiles are very slow here.
const TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

export function MapCanvas({
  points = [],
  geometry = [],
  center,
  zoom = 12,
  onPick,
  className,
  fit = true,
  dashed = false,
}: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const layersRef = useRef<import("leaflet").LayerGroup | null>(null);
  const pickRef = useRef(onPick);
  pickRef.current = onPick;
  const [ready, setReady] = useState(false);

  const pointsKey = JSON.stringify(points);
  const geometryKey = JSON.stringify(geometry);

  useEffect(() => {
    let cancelled = false;
    let map: import("leaflet").Map | null = null;

    void import("leaflet").then((L) => {
      if (cancelled || !containerRef.current) return;
      const coarsePointer = window.matchMedia?.("(pointer: coarse)").matches ?? false;
      map = L.map(containerRef.current, {
        center: center ?? LIMA_CENTER,
        zoom,
        zoomControl: true,
        // Desktop: avoid hijacking page scroll with the mouse wheel.
        // Touch devices: allow natural pinch/gesture zoom.
        scrollWheelZoom: false,
        touchZoom: true,
        dragging: true,
      });
      // On touch-first devices, allow two-finger gesture zoom naturally;
      // keep wheel zoom off everywhere to prevent accidental page-scroll capture.
      if (coarsePointer) {
        map.touchZoom.enable();
      }
      L.tileLayer(TILE_URL, {
        attribution: TILE_ATTRIBUTION,
        maxZoom: 19,
        className: "map-tiles-dark",
      }).addTo(map);
      layersRef.current = L.layerGroup().addTo(map);
      map.on("click", (event: import("leaflet").LeafletMouseEvent) => {
        pickRef.current?.(event.latlng.lat, event.latlng.lng);
      });
      mapRef.current = map;
      setReady(true);
      // The panel animates in; give Leaflet a frame to measure it.
      requestAnimationFrame(() => map?.invalidateSize());
    });

    return () => {
      cancelled = true;
      map?.remove();
      map = null;
      mapRef.current = null;
      layersRef.current = null;
      setReady(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;

    void import("leaflet").then((L) => {
      const map = mapRef.current;
      const layers = layersRef.current;
      if (cancelled || !map || !layers) return;

      layers.clearLayers();
      const bounds: Array<[number, number]> = [];

      if (geometry.length > 1) {
        L.polyline(geometry, {
          color: "#C44C58",
          weight: dashed ? 3 : 4,
          opacity: dashed ? 0.6 : 0.9,
          dashArray: dashed ? "8 8" : undefined,
        }).addTo(layers);
        bounds.push(...geometry);
      }

      points.forEach((point, index) => {
        const isEnd = index === points.length - 1 && points.length > 1;
        const icon = L.divIcon({
          className: "map-pin",
          html: `<span class="map-pin__dot${isEnd ? " map-pin__dot--end" : ""}"></span>`,
          iconSize: [22, 22],
          iconAnchor: [11, 11],
        });
        const marker = L.marker([point.lat, point.lon], { icon, title: point.label }).addTo(layers);
        if (point.label) marker.bindTooltip(point.label, { direction: "top", offset: [0, -12] });
        bounds.push([point.lat, point.lon]);
      });

      if (fit && bounds.length > 1) {
        map.fitBounds(L.latLngBounds(bounds), { padding: [40, 40], maxZoom: 15 });
      } else if (bounds.length === 1) {
        map.setView(bounds[0], Math.max(map.getZoom(), 15));
      }
      map.invalidateSize();
    });

    return () => {
      cancelled = true;
    };
  }, [ready, pointsKey, geometryKey, fit, dashed]);

  const classes = ["map-canvas", onPick ? "map-canvas--pick" : "", className].filter(Boolean).join(" ");
  return <div ref={containerRef} className={classes} />;
}
