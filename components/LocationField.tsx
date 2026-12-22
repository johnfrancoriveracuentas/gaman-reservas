"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { MapPoint } from "./MapCanvas";
import { MapPicker } from "./MapPicker";

type Props = {
  label: string;
  placeholder: string;
  value: string;
  point: MapPoint | null;
  onChange: (value: string) => void;
  onPointChange: (point: MapPoint | null) => void;
  full?: boolean;
  active?: boolean;
  onMapFocus?: () => void;
  onFocus?: () => void;
  onLocate?: () => void;
  locating?: boolean;
};

function shortLabel(label: string): string {
  const parts = label
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  return parts.slice(0, 3).join(", ") || label;
}

type PlacePoint = { lat: number; lon: number; label: string };

export function LocationField({
  label,
  placeholder,
  value,
  point,
  onChange,
  onPointChange,
  full = false,
  active = false,
  onMapFocus,
  onFocus,
  onLocate,
  locating = false,
}: Props) {
  const listId = useId();
  const inputId = useId();
  const [results, setResults] = useState<PlacePoint[]>([]);
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [hint, setHint] = useState<string | null>(null);
  const [mapOpen, setMapOpen] = useState(false);
  const blurTimer = useRef<number | null>(null);

  useEffect(() => {
    const query = value.trim();
    if (query.length < 3 || point) {
      setResults([]);
      setSearching(false);
      setHint(null);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/geo/search?q=${encodeURIComponent(query)}`, {
          signal: controller.signal,
        });
        const data = (await res.json()) as {
          ok: boolean;
          results?: PlacePoint[];
          message?: string;
        };
        if (controller.signal.aborted) return;
        if (res.ok && data.ok) {
          setResults(data.results ?? []);
          setHint(data.results?.length ? null : "Sin resultados. Prueba con más detalle o marca el mapa.");
        } else {
          setResults([]);
          setHint(data.message ?? "No pudimos buscar direcciones. Usa el mapa.");
        }
      } catch {
        if (!controller.signal.aborted) {
          setResults([]);
          setHint("No pudimos buscar direcciones. Usa el mapa o escribe la dirección.");
        }
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, 450);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [value, point]);

  useEffect(() => {
    return () => {
      if (blurTimer.current !== null) window.clearTimeout(blurTimer.current);
    };
  }, []);

  function choose(place: PlacePoint) {
    onChange(place.label);
    onPointChange(place);
    setOpen(false);
    setResults([]);
  }

  return (
    <div className={[full ? "loc field field--full" : "loc field", active ? "loc--active" : ""].filter(Boolean).join(" ")}>
      <label htmlFor={inputId}>{label}</label>
      <div className="loc__row">
        <input
          id={inputId}
          value={value}
          onChange={(event) => {
            const next = event.target.value;
            onChange(next);
            if (point && next !== point.label) onPointChange(null);
            setOpen(true);
          }}
          onFocus={() => {
            setOpen(true);
            onFocus?.();
          }}
          onBlur={() => {
            blurTimer.current = window.setTimeout(() => setOpen(false), 140);
          }}
          placeholder={placeholder}
          autoComplete="off"
          role="combobox"
          aria-expanded={open && (results.length > 0 || searching)}
          aria-controls={listId}
          aria-autocomplete="list"
        />
        {onLocate ? (
          <button
            type="button"
            className="loc__map"
            onClick={onLocate}
            disabled={locating}
            aria-label="Usar mi ubicación actual"
          >
            <span aria-hidden="true">&#9673;</span> {locating ? "Ubicando…" : "Mi ubicación"}
          </button>
        ) : null}
        <button
          type="button"
          className="loc__map"
          onClick={() => (onMapFocus ? onMapFocus() : setMapOpen(true))}
          aria-label={`Elegir ${label.toLowerCase()} en el mapa`}
        >
          <span aria-hidden="true">&#9678;</span> Mapa
        </button>
      </div>

      {point ? (
        <div className="loc__picked">
          <span>Punto exacto marcado</span>
          <button type="button" onClick={() => onPointChange(null)} aria-label="Quitar el punto exacto">
            Quitar
          </button>
        </div>
      ) : null}

      {open && !point && (searching || results.length > 0 || hint) ? (
        <div className="loc__menu" id={listId} role="listbox">
          {searching ? <p className="loc__state">Buscando direcciones…</p> : null}
          {results.map((place, index) => (
            <button
              key={`${place.lat},${place.lon},${index}`}
              type="button"
              role="option"
              aria-selected={false}
              className="loc__option"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose(place)}
            >
              <span className="loc__option-name">{shortLabel(place.label)}</span>
              <span className="loc__option-full">{place.label}</span>
            </button>
          ))}
          {hint && !searching ? <p className="loc__state">{hint}</p> : null}
        </div>
      ) : null}

      <MapPicker
        open={mapOpen}
        title={`Ubica el punto: ${label.toLowerCase()}`}
        initial={point}
        onClose={() => setMapOpen(false)}
        onConfirm={(place) => {
          choose({ lat: place.lat, lon: place.lon, label: place.label ?? "" });
          setMapOpen(false);
        }}
      />
    </div>
  );
}
