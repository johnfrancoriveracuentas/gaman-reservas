"use client";

import { useState } from "react";

const routePoints = [
  { x: 176, y: 228, tag: "Recojo", detail: "Aeropuerto Jorge Chávez" },
  { x: 392, y: 140, tag: "Parada", detail: "Punto opcional en ruta" },
  { x: 680, y: 184, tag: "Destino", detail: "Tu destino en Lima" },
];

// Route follows the same street grid as the map: east on Av. Elmer Faucett,
// north on Av. Morales Duárez, east on Av. La Marina, south to the destination.
const ROUTE_D = "M176 228 H392 V140 H608 V184 H680";

// Local street grid (minor roads). Drawn as casings + white fills.
const minorH = [52, 96, 140, 184, 228, 272, 316];
const minorV = [176, 248, 320, 392, 464, 536, 608, 680, 752];

const arterials = [
  ROUTE_D, // Av. Faucett → Av. Morales Duárez → Av. La Marina
  "M248 0 V340", // vertical arterial
  "M536 0 V340", // Av. Morales Duárez (south)
  "M0 96 H820", // upper arterial
  "M0 272 H820", // Av. Javier Prado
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
          <svg viewBox="0 0 820 340" role="img" aria-label="Mapa sintetizado de Lima con una ruta de tres puntos">
            <defs>
              <clipPath id="sceneClip">
                <rect x="0" y="0" width="820" height="340" rx="0" />
              </clipPath>
              <clipPath id="sceneLandClip">
                <path d="M120 0H820V340H108C120 300 132 252 118 196C100 132 112 70 120 0Z" />
              </clipPath>
              <pattern id="sceneBlocks" x="0" y="0" width="72" height="44" patternUnits="userSpaceOnUse">
                <rect width="72" height="44" fill="#eceef1" />
                <rect x="3" y="3" width="65" height="37" rx="2.5" fill="#e3e6ea" />
                <rect x="6" y="6" width="28" height="14" rx="1.5" fill="#dfe3e7" />
                <rect x="38" y="6" width="27" height="14" rx="1.5" fill="#e1e4e8" />
                <rect x="6" y="24" width="28" height="13" rx="1.5" fill="#e1e4e8" />
                <rect x="38" y="24" width="27" height="13" rx="1.5" fill="#dfe3e7" />
              </pattern>
              {/* Remove building blocks wherever a road passes, so cars never drive over houses */}
              <mask id="sceneRoadMask" maskUnits="userSpaceOnUse" x="0" y="0" width="820" height="340">
                <rect x="0" y="0" width="820" height="340" fill="white" />
                <g fill="none" stroke="black" strokeWidth="9" strokeLinecap="round">
                  {minorH.map((y) => <line key={`mh${y}`} x1="120" y1={y} x2="820" y2={y} />)}
                  {minorV.map((x) => <line key={`mv${x}`} x1={x} y1="0" x2={x} y2="340" />)}
                </g>
                <g fill="none" stroke="black" strokeWidth="22" strokeLinecap="round" strokeLinejoin="round">
                  {arterials.map((d, i) => <path key={`ma${i}`} d={d} />)}
                </g>
              </mask>
            </defs>

            <g clipPath="url(#sceneClip)">
              {/* ocean */}
              <rect x="0" y="0" width="820" height="340" fill="#d7e8f2" />
              <path d="M96 0C86 52 78 98 94 150C110 204 108 254 92 304L78 340H0V0Z" fill="#cfe2ee" />
              <path d="M118 0C106 48 98 92 112 142C128 196 126 250 110 300L96 340" fill="none" stroke="#bfd7e6" strokeWidth="2.5" />
              <path d="M82 20C74 70 70 112 84 160C98 210 96 258 82 310" fill="none" stroke="#c6dcea" strokeWidth="1" opacity="0.9" />

              {/* land */}
              <path d="M120 0H820V340H108C120 300 132 252 118 196C100 132 112 70 120 0Z" fill="#eceef1" />

              <g clipPath="url(#sceneLandClip)">
                {/* city blocks texture, with roads cut out */}
                <rect x="120" y="0" width="700" height="340" fill="url(#sceneBlocks)" mask="url(#sceneRoadMask)" />

                {/* district tints */}
                <path d="M120 0H430L390 140L150 255L120 300Z" fill="rgba(198,46,75,0.025)" />
                <path d="M430 0H820V340H420L390 140Z" fill="rgba(45,90,140,0.015)" />

                {/* parks / airport / large areas */}
                <path d="M560 188H662L656 262H566Z" fill="#d7e8d8" stroke="#c4d9c7" strokeWidth="1" />
                <path d="M574 198C590 192 620 194 642 204C650 224 644 244 626 252C602 258 580 252 568 236Z" fill="#cfe2d1" />
                <path d="M602 198L648 252M620 194L652 240" stroke="#bfd5c2" strokeWidth="1" />
                <text x="596" y="232" className="scene-map__poi">Parque</text>

                <path d="M128 228L200 206L226 266L144 296Z" fill="#dde1e5" stroke="#ccd2d8" strokeWidth="1" />
                <path d="M138 244L190 228M144 262L198 244M150 280L204 260" stroke="#c9d0d6" strokeWidth="0.8" />
                <path d="M170 220L184 252" stroke="#c9d0d6" strokeWidth="0.8" />
                <text x="136" y="290" className="scene-map__poi">AEROPUERTO</text>

                {/* minor streets */}
                <g className="scene-map__minor" aria-hidden="true">
                  {minorH.map((y) => (
                    <g key={`h${y}`}>
                      <line x1="120" y1={y} x2="820" y2={y} className="scene-map__street-casing" />
                      <line x1="120" y1={y} x2="820" y2={y} className="scene-map__street" />
                    </g>
                  ))}
                  {minorV.map((x) => (
                    <g key={`v${x}`}>
                      <line x1={x} y1="0" x2={x} y2="340" className="scene-map__street-casing" />
                      <line x1={x} y1="0" x2={x} y2="340" className="scene-map__street" />
                    </g>
                  ))}
                </g>

                {/* arterial roads */}
                <g aria-hidden="true">
                  {arterials.map((d, i) => (
                    <path key={`ac${i}`} d={d} className="scene-map__avenue-casing" />
                  ))}
                  {arterials.map((d, i) => (
                    <path key={`a${i}`} d={d} className="scene-map__avenue" />
                  ))}
                </g>

                {/* small junction dots */}
                <g fill="#fff7cf" stroke="#d8d2a8" strokeWidth="0.8" aria-hidden="true">
                  <circle cx="392" cy="136" r="4" />
                  <circle cx="292" cy="188" r="3" />
                  <circle cx="500" cy="150" r="3" />
                  <circle cx="344" cy="132" r="3" />
                </g>

                {/* labels */}
                <g className="scene-map__labels" aria-hidden="true">
                  <text x="165" y="74" className="scene-map__district">CALLAO</text>
                  <text x="600" y="74" className="scene-map__district">LIMA</text>
                  <text x="228" y="222" className="scene-map__street-label">Av. Elmer Faucett</text>
                  <text x="428" y="134" className="scene-map__street-label">Av. La Marina</text>
                  <text x="540" y="262" className="scene-map__street-label" transform="rotate(-90 540 262)">Av. Morales Duárez</text>
                  <text x="620" y="266" className="scene-map__street-label">Av. Javier Prado</text>
                </g>
              </g>

              <text x="34" y="178" className="scene-map__water-label" transform="rotate(-90 34 178)">OCÉANO PACÍFICO</text>
            </g>

            {/* north + scale */}
            <g className="scene-map__meta" aria-hidden="true">
              <g transform="translate(786 38)">
                <circle cx="0" cy="0" r="16" fill="rgba(255,255,255,0.85)" stroke="rgba(29,29,31,0.1)" />
                <path className="scene-map__north-arrow" d="M0 -10L4 4L0 1L-4 4Z" />
                <text x="0" y="18" textAnchor="middle">N</text>
              </g>
              <g transform="translate(676 318)">
                <rect x="-6" y="-10" width="86" height="28" rx="6" fill="rgba(255,255,255,0.85)" stroke="rgba(29,29,31,0.1)" />
                <path d="M0 0H66M0 -4V4M33 -3V3M66 -4V4" />
                <text x="33" y="12" textAnchor="middle">1 km</text>
              </g>
            </g>

            {/* route line */}
            <path className="scene__route-casing" d={ROUTE_D} fill="none" />
            <path className="scene__route" d={ROUTE_D} fill="none" />

            {/* route points */}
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
                <text className="scene__pin-label" x="14" y="-14">{point.tag}</text>
              </g>
            ))}

            {/* car: compact sedan facing right (direction of travel) */}
            <g className="scene__car" aria-hidden="true">
              <g>
                <ellipse className="scene__car-shadow" cx="0" cy="10" rx="21" ry="4" />
                {/* three-box silhouette: trunk on the left, cabin in the middle, hood on the right */}
                <path className="scene__car-body" d="M-26 3Q-26-2-22-3L-14-4L-8-9Q-6-11-2-11H8Q12-11 15-8L20-4H23Q26-3 27 1Q27 4 24 4H-23Q-26 4-26 3Z" />
                <path className="scene__car-glass" d="M-12-4L-7-9H0V-4Z" />
                <path className="scene__car-glass" d="M2-9H8Q11-9 13-6L15-4H2Z" />
                <path className="scene__car-pillar" d="M1-9V-4M-12-4V3M15-4V3" />
                <path className="scene__car-light" d="M23-2L26 0V2H22Z" />
                <path className="scene__car-tail" d="M-26-1L-22-2V1H-25Z" />
                <circle className="scene__car-wheel" cx="-16" cy="4" r="5" />
                <circle className="scene__car-wheel" cx="14" cy="4" r="5" />
                <circle className="scene__car-hub" cx="-16" cy="4" r="2" />
                <circle className="scene__car-hub" cx="14" cy="4" r="2" />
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
