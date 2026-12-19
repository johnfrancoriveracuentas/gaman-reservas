"use client";

import { useState } from "react";

const routePoints = [
  { x: 112, y: 252, tag: "Recojo", detail: "Aeropuerto Jorge Chávez" },
  { x: 430, y: 118, tag: "Parada", detail: "Punto opcional en Callao" },
  { x: 730, y: 170, tag: "Destino", detail: "Tu destino en Lima" },
];

// Synthesized street network: irregular blocks + avenues matching real road shapes,
// drawn as a clean SVG instead of heavy map tiles.
const secondaryStreets = [
  "M182 0L174 340",
  "M262 0L250 340",
  "M344 0L332 340",
  "M428 0L418 340",
  "M512 0L504 340",
  "M598 0L592 340",
  "M684 0L680 340",
  "M770 0L768 340",
  "M100 66L820 58",
  "M110 148L820 140",
  "M116 228L820 222",
  "M124 306L820 300",
];

const primaryStreets = [
  "M112 252L250 200L430 118L600 160L790 188",
  "M204 0L286 122L372 340",
  "M316 0L390 132L470 340",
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
              <clipPath id="sceneLand">
                <path d="M104 0H820V340H126Q100 258 130 172Q96 86 104 0Z" />
              </clipPath>
            </defs>

            <rect className="scene-map__bg" x="0" y="0" width="820" height="340" />

            {/* ocean + land */}
            <path className="scene-map__ocean" d="M0 0H104Q96 86 130 172Q100 258 126 340H0Z" />
            <path className="scene-map__land" d="M104 0H820V340H126Q100 258 130 172Q96 86 104 0Z" />

            <g clipPath="url(#sceneLand)">
              {/* irregular blocks */}
              <g className="scene-map__blocks" aria-hidden="true">
                <path d="M148 18H242L238 62H160Z" />
                <path d="M272 14H340L334 58H276Z" />
                <path d="M356 12H424L420 54H362Z" />
                <path d="M444 10H508L504 52H450Z" />
                <path d="M528 8H594L590 50H534Z" />
                <path d="M614 8H678L674 48H620Z" />
                <path d="M700 6H780L776 46H706Z" />
                <path d="M152 82H242L236 132H162Z" />
                <path d="M272 78H342L336 128H278Z" />
                <path d="M356 74H426L420 124H362Z" />
                <path d="M444 70H510L506 120H450Z" />
                <path d="M528 68H596L592 118H534Z" />
                <path d="M614 66H680L676 114H620Z" />
                <path d="M700 64H782L778 112H706Z" />
                <path d="M160 164H244L240 216H170Z" />
                <path d="M278 158H348L344 210H284Z" />
                <path d="M362 152H432L428 204H368Z" />
                <path d="M452 148H518L514 198H458Z" />
                <path d="M538 144H604L600 194H544Z" />
                <path d="M626 140H692L688 190H632Z" />
                <path d="M712 138H790L786 188H718Z" />
                <path d="M172 244H250L246 296H180Z" />
                <path d="M286 238H354L350 290H292Z" />
                <path d="M370 232H438L434 286H376Z" />
                <path d="M460 226H526L522 280H466Z" />
                <path d="M546 220H612L608 276H552Z" />
                <path d="M634 216H700L696 272H640Z" />
                <path d="M720 212H796L792 268H726Z" />
              </g>

              {/* park + airport apron */}
              <path className="scene-map__park" d="M540 148H612L608 194H546Z" />
              <path className="scene-map__apron" d="M112 236L188 214L210 262L124 292Z" />

              {/* streets: thin casing + light center for a real-map read */}
              <g className="scene-map__streets" aria-hidden="true">
                {secondaryStreets.map((d, i) => <path key={`c${i}`} className="scene-map__street-casing" d={d} />)}
                {secondaryStreets.map((d, i) => <path key={`s${i}`} className="scene-map__street" d={d} />)}
                {primaryStreets.map((d, i) => <path key={`pc${i}`} className="scene-map__avenue-casing" d={d} />)}
                {primaryStreets.map((d, i) => <path key={`p${i}`} className="scene-map__avenue" d={d} />)}
              </g>

              {/* labels placed along real geometry */}
              <g className="scene-map__labels" aria-hidden="true">
                <text x="150" y="76" className="scene-map__district">CALLAO</text>
                <text x="566" y="76" className="scene-map__district">LIMA</text>
                <text x="246" y="192" className="scene-map__street-label" transform="rotate(-21 246 192)">Av. Elmer Faucett</text>
                <text x="352" y="150" className="scene-map__street-label" transform="rotate(-24 352 150)">Av. La Marina</text>
                <text x="612" y="180" className="scene-map__street-label" transform="rotate(14 612 180)">Av. Javier Prado</text>
                <text x="122" y="304" className="scene-map__place">✈ Aeropuerto Jorge Chávez</text>
                <text x="560" y="176" className="scene-map__poi">Parque</text>
              </g>
            </g>

            {/* north arrow + scale */}
            <g className="scene-map__meta" aria-hidden="true">
              <g transform="translate(782 40)">
                <path className="scene-map__north-arrow" d="M0 -13L5 6L0 2L-5 6Z" />
                <text x="0" y="19" textAnchor="middle">N</text>
              </g>
              <g transform="translate(684 306)">
                <path d="M0 0H66M0 -4V4M66 -4V4" />
                <text x="33" y="16" textAnchor="middle">1 km</text>
              </g>
            </g>

            {/* route */}
            <path className="scene__route" d="M112 252L250 200L430 118L600 160L730 170" fill="none" />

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

            {/* minimal black sedan following the synthesized streets */}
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
