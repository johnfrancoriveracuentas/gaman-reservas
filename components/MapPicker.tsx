"use client";

import { useEffect, useState } from "react";
import { MapCanvas, MapPoint } from "./MapCanvas";

type Props = {
  open: boolean;
  title: string;
  initial: MapPoint | null;
  onClose: () => void;
  onConfirm: (point: MapPoint) => void;
};

function fallbackLabel(lat: number, lon: number): string {
  return `Punto en el mapa (${lat.toFixed(5)}, ${lon.toFixed(5)})`;
}

export function MapPicker({ open, title, initial, onClose, onConfirm }: Props) {
  const [point, setPoint] = useState<MapPoint | null>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setPoint(initial);
      setError(null);
    }
  }, [open, initial]);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  async function pick(lat: number, lon: number) {
    setPoint({ lat, lon, label: fallbackLabel(lat, lon) });
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/geo/reverse?lat=${lat}&lng=${lon}`);
      const data = (await res.json()) as { ok: boolean; point?: MapPoint; message?: string };
      if (res.ok && data.ok && data.point) {
        setPoint({ lat, lon, label: data.point.label });
      } else {
        setError("El punto qued? marcado, pero no pudimos leer la direcci?n. Puedes escribirla t?.");
      }
    } catch {
      setError("El punto qued? marcado, pero no pudimos leer la direcci?n. Puedes escribirla t?.");
    } finally {
      setBusy(false);
    }
  }

  if (!open) return null;

  return (
    <div className="map-modal" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" className="map-modal__backdrop" aria-label="Cerrar el mapa" onClick={onClose} />
      <div className="map-modal__panel">
        <div className="map-modal__head">
          <div>
            <span className="map-modal__eyebrow">Punto exacto</span>
            <h2>{title}</h2>
          </div>
          <button type="button" className="btn btn--small" onClick={onClose}>
            Cerrar
          </button>
        </div>

        <div className="map-modal__map">
          <MapCanvas
            points={point ? [point] : []}
            center={point ? [point.lat, point.lon] : undefined}
            zoom={point ? 16 : 12}
            onPick={pick}
            fit={false}
          />
          <p className="map-modal__tip">
            Toca el mapa para marcar el punto exacto. En celular, pellizca para acercar; en computadora, usa los botones + y ?.
          </p>
        </div>

        <div className="map-modal__foot">
          <div className="map-modal__address">
            <span>{busy ? "Buscando la direcci?n..." : "Direcci?n del punto"}</span>
            <input
              value={point?.label ?? ""}
              onChange={(event) =>
                setPoint((current) =>
                  current ? { ...current, label: event.target.value } : current,
                )
              }
              placeholder="Toca el mapa o escribe una referencia"
              aria-label="Direcci?n del punto marcado"
            />
            {error ? <p className="map-modal__error">{error}</p> : null}
          </div>
          <div className="map-modal__actions">
            <button type="button" className="btn" onClick={onClose}>
              Cancelar
            </button>
            <button
              type="button"
              className="btn btn--ink"
              disabled={!point || busy}
              onClick={() => {
                if (!point) return;
                onConfirm({
                  lat: point.lat,
                  lon: point.lon,
                  label: (point.label ?? "").trim() || fallbackLabel(point.lat, point.lon),
                });
              }}
            >
              Usar este punto
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
