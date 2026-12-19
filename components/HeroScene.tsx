"use client";

import { useState } from "react";

const routePoints = [
  { x: 90, y: 230, tag: "Recojo", detail: "Aeropuerto Jorge Chávez" },
  { x: 430, y: 118, tag: "Parada", detail: "Punto opcional en Callao" },
  { x: 730, y: 170, tag: "Destino", detail: "Tu destino en Lima" },
];

// Minimal illustrated city blocks (just enough to read as a map, no real tiles).
const blocks = [
  [40, 40, 130, 62], [200, 30, 100, 50], [330, 44, 120, 56], [490, 28, 110, 48], [630, 42, 120, 54],
  [58, 132, 120, 56], [210, 126, 90, 48], [332, 132, 118, 52], [486, 116, 96, 44], [622, 132, 126, 56],
  [46, 258, 128, 52], [204, 244, 96, 54], [332, 254, 116, 50], [492, 238, 92, 50], [626, 254, 126, 50],
];

export function HeroScene() {
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(true);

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
            onClick={() => setPlaying((value) => !value)}
            aria-pressed={!playing}
          >
            <span aria-hidden="true">{playing ? "❚❚" : "▶"}</span>
            {playing ? "Pausar ruta" : "Ver ruta en movimiento"}
          </button>

          <div className="scene__points" role="list" aria-label="Puntos de la ruta">
            {routePoints.map((point, index) => (
              <button
                key={point.tag}
                type="button"
                role="listitem"
                className={`scene-point${active === index ? " is-active" : ""}`}
                onMouseEnter={() => setActive(index)}
                onFocus={() => setActive(index)}
                onClick={() => setActive(index)}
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

        <div
          className={`scene__visual${playing ? "" : " is-paused"}`}
          onMouseEnter={() => setPlaying(false)}
          onMouseLeave={() => setPlaying(true)}
        >
          <svg viewBox="0 0 820 340" role="img" aria-label="Ilustración minimalista de una ruta con tres puntos">
            <rect className="scene-map__bg" x="0" y="0" width="820" height="340" />

            {/* soft street grid */}
            <g className="scene-map__streets" aria-hidden="true">
              <path d="M0 110H820M0 230H820M180 0V340M320 0V340M470 0V340M610 0V340M760 0V340" />
            </g>

            {/* simple city blocks */}
            <g className="scene-map__blocks" aria-hidden="true">
              {blocks.map(([x, y, w, h], i) => (
                <rect key={i} x={x} y={y} width={w} height={h} rx="8" />
              ))}
            </g>

            {/* a hint of green + water for map feel */}
            <rect className="scene-map__park" x="500" y="190" width="96" height="40" rx="10" />
            <path className="scene-map__water" d="M0 310Q160 286 300 312T610 308T820 300" fill="none" />

            {/* map cues: district + street labels keep it minimal but real */}
            <g className="scene-map__labels" aria-hidden="true">
              <text x="120" y="70" className="scene-map__district">CALLAO</text>
              <text x="560" y="80" className="scene-map__district">LIMA</text>
              <text x="150" y="104" className="scene-map__street">Av. Elmer Faucett</text>
              <text x="352" y="224" className="scene-map__street">Av. La Marina</text>
              <text x="636" y="292" className="scene-map__street">Av. Javier Prado</text>
              <text x="96" y="292" className="scene-map__place">✈ Aeropuerto Jorge Chávez</text>
              <text x="540" y="212" className="scene-map__poi">Parque</text>
            </g>

            {/* north arrow + scale */}
            <g className="scene-map__meta" aria-hidden="true">
              <g transform="translate(778 42)">
                <path d="M0 -14L5 6L0 2L-5 6Z" />
                <text x="0" y="20" textAnchor="middle">N</text>
              </g>
              <g transform="translate(676 304)">
                <path d="M0 0H64" />
                <path d="M0 -4V4M64 -4V4" />
                <text x="32" y="16" textAnchor="middle">1 km</text>
              </g>
            </g>

            {/* route */}
            <path className="scene__route" d="M90 230C230 230 280 118 430 118S630 190 730 170" fill="none" />

            {routePoints.map((point, index) => (
              <g
                key={point.tag}
                className={`scene__pin${active === index ? " is-active" : ""}`}
                transform={`translate(${point.x} ${point.y})`}
                role="button"
                tabIndex={0}
                aria-label={`${point.tag}: ${point.detail}`}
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
                <circle className="scene__pin-halo" r="18" />
                <circle className="scene__pin-dot" r="10" />
                <text className="scene__pin-index" textAnchor="middle" dy="4">{index + 1}</text>
              </g>
            ))}

            {/* minimal black sedan following the route */}
            <g className="scene__car" aria-hidden="true">
              <g transform="scale(0.9)">
                <ellipse className="scene__car-shadow" cx="0" cy="18" rx="40" ry="5" />
                <path
                  className="scene__car-body"
                  d="M-42 4Q-41-3-30-5H-16L-6-16Q-3-19 4-19H22Q30-19 34-14L40-5L44 0Q46 4 44 7H-40Q-43 7-42 4Z"
                />
                <path className="scene__car-glass" d="M-11-5L-3-14H20L27-5Z" />
                <circle className="scene__car-wheel" cx="-23" cy="8" r="7" />
                <circle className="scene__car-wheel" cx="25" cy="8" r="7" />
                <circle className="scene__car-hub" cx="-23" cy="8" r="3" />
                <circle className="scene__car-hub" cx="25" cy="8" r="3" />
              </g>
            </g>
          </svg>

          <div className="scene__status" aria-live="polite">
            <span className="scene__status-dot" />
            <strong>{routePoints[active].tag}:</strong> {routePoints[active].detail}
          </div>
        </div>
      </div>
    </section>
  );
}
