"use client";

import { useState } from "react";

const routePoints = [
  { x: 70, y: 232, tag: "Recojo", label: "Aeropuerto Jorge Chávez, Callao" },
  { x: 470, y: 100, tag: "Parada", label: "Punto adicional que tú eliges" },
  { x: 890, y: 168, tag: "Destino", label: "Tu destino final en Lima" },
];

export function HeroScene() {
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(true);

  return (
    <section className="scene container" aria-label="Vista previa de tu ruta">
      <div className="scene__card">
        <div className="scene__intro">
          <span className="scene__eyebrow">Ruta privada · GAMAN</span>
          <h2>Tu viaje, antes de subir</h2>
          <p>
            Elige origen, paradas y destino. Calculamos la ruta real y te mostramos el precio cerrado antes de confirmar.
          </p>
          <button
            type="button"
            className="scene__toggle"
            onClick={() => setPlaying((value) => !value)}
            aria-pressed={!playing}
          >
            <span aria-hidden="true">{playing ? "❚❚" : "▶"}</span>
            {playing ? "Pausar ruta" : "Ver ruta en movimiento"}
          </button>
          <div className="scene__hint">Pasa el cursor o toca cada punto de la ruta.</div>
        </div>

        <div className={`scene__visual${playing ? "" : " is-paused"}`}>
          <svg viewBox="0 0 960 320" role="img" aria-label="Auto recorriendo una ruta con tres puntos">
            <defs>
              <linearGradient id="sceneRoute" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#c62e4b" />
                <stop offset="100%" stopColor="#1d1d1f" />
              </linearGradient>
            </defs>

            <g className="scene__grid" aria-hidden="true">
              <path d="M0 80H960M0 160H960M0 240H960M120 0V320M280 0V320M440 0V320M600 0V320M760 0V320M920 0V320" />
            </g>

            <path
              className="scene__route"
              d="M70 232C260 232 260 100 470 100S720 230 890 168"
              fill="none"
            />
            <path
              className="scene__route-flow"
              d="M70 232C260 232 260 100 470 100S720 230 890 168"
              fill="none"
            />

            {routePoints.map((point, index) => (
              <g
                key={point.tag}
                className={`scene__pin${active === index ? " is-active" : ""}`}
                transform={`translate(${point.x} ${point.y})`}
                role="button"
                tabIndex={0}
                aria-label={`${point.tag}: ${point.label}`}
                onClick={() => setActive(index)}
                onMouseEnter={() => setActive(index)}
                onFocus={() => setActive(index)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    setActive(index);
                  }
                }}
              >
                <circle className="scene__pin-halo" r="17" />
                <circle className="scene__pin-dot" r="9" />
                <text className="scene__pin-index" textAnchor="middle" dy="4">
                  {index + 1}
                </text>
              </g>
            ))}

            <g className="scene__car" aria-hidden="true">
              <g transform="scale(0.92)">
                <ellipse className="scene__car-shadow" cx="0" cy="20" rx="48" ry="7" />
                <path
                  className="scene__car-body"
                  d="M-46 2Q-44-6-30-8H-12L2-22Q8-26 20-24L34-22Q42-20 46-10L48 2Q48 8 42 8H-40Q-46 8-46 2Z"
                />
                <path
                  className="scene__car-glass"
                  d="M-6-8L6-20Q9-22 18-21L28-19Q34-18 36-10Z"
                />
                <path className="scene__car-line" d="M-40-2H40" />
                <circle className="scene__car-wheel" cx="-26" cy="10" r="9" />
                <circle className="scene__car-wheel" cx="28" cy="10" r="9" />
                <circle className="scene__car-hub" cx="-26" cy="10" r="3.5" />
                <circle className="scene__car-hub" cx="28" cy="10" r="3.5" />
                <circle className="scene__car-light" cx="46" cy="-3" r="3.5" />
              </g>
            </g>
          </svg>

          <div className="scene__status" aria-live="polite">
            <span className="scene__status-dot" />
            <strong>{routePoints[active].tag}:</strong> {routePoints[active].label}
          </div>
        </div>
      </div>
    </section>
  );
}
