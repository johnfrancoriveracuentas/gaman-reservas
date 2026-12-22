import { HeroScene } from "@/components/HeroScene";
import { QuoteForm } from "@/components/QuoteForm";
import { maxPassengers, payment, pricing, site } from "@/lib/config";
import { formatMoney } from "@/lib/format";

const faqs = [
  {
    q: "¿El precio puede cambiar al final del viaje?",
    a: "No. El precio que ves se calcula con tu ruta real e incluye los recargos que aparecen en el desglose (nocturno o aeropuerto, si aplican). Solo cambiaría si tú pides modificar paradas, destino u horario; en ese caso te avisamos el nuevo monto por WhatsApp y lo confirmas antes de continuar.",
  },
  {
    q: "¿El recargo nocturno o de aeropuerto ya está incluido?",
    a: `Sí. Si tu recojo es entre 10:00 p. m. y 6:00 a. m. o incluye el aeropuerto, el recargo se muestra en el desglose antes de reservar y queda incluido en el precio cerrado. No hay cobros sorpresa al final.`,
  },
  {
    q: "¿Cómo coordino un cambio o una cancelación?",
    a: "Escríbenos por WhatsApp con tu código de reserva. Revisamos el cambio con el conductor y te confirmamos la nueva hora o la anulación antes del recojo.",
  },
  {
    q: "¿Qué pasa si mi vuelo se retrasa?",
    a: "Déjanos el número de vuelo en las notas de la reserva y avísanos por WhatsApp si aterrizas tarde. Ajustamos la hora de recojo con el conductor.",
  },
  {
    q: "¿Cuántas personas y maletas entran?",
    a: `El servicio es en un sedán Nissan Tiida, ideal para hasta ${maxPassengers} pasajeros. En maletera entran cómodamente 2 maletas grandes (o 3 medianas) y mochilas pequeñas. Si viajan con más equipaje o bultos grandes, escríbenos antes por WhatsApp para coordinarlo.`,
  },
  {
    q: "¿Puedo hacer varias paradas? ¿Cuánto cuesta la espera?",
    a: "Sí. En el formulario toca “+ Agregar parada”, escribe la dirección o márcala en el mapa. Puedes agregar hasta 3 paradas y el precio se recalcula con la ruta real (km y tiempo), sin tarifa oculta por parada. La espera breve para subir o bajar pasajeros está considerada; si necesitas una espera larga, la coordinamos por WhatsApp antes de confirmar.",
  },
  {
    q: "¿Viajan fuera de Lima?",
    a: "Sí. Indícanos origen, destino y fecha por WhatsApp y cotizamos la ruta, incluidas otras ciudades y aeropuertos del país.",
  },
  {
    q: "¿Puedo pagar con tarjeta o en efectivo?",
    a: "Por ahora solo trabajamos con Yape o Plin para confirmar el servicio de forma rápida y verificable. Antes de pagar te atendemos por WhatsApp, te confirmamos el monto exacto y, cuando envíes tu número de operación, lo verificamos manualmente.",
  },
  {
    q: "¿Cómo sé que mi pago fue recibido?",
    a: `Después de pagar el monto exacto por Yape o Plin al ${payment.yape} (titular ${payment.holder}), envíanos el número de operación por WhatsApp. Lo verificamos manualmente y te respondemos con la confirmación de tu reserva. No hay cobros automáticos.`,
  },
];

export default function Home() {
  return (
    <>
      <header className="top">
        <div className="container top__inner">
          <a className="wordmark" href="#top">
            <span className="wordmark__mark" aria-hidden="true" />
            {site.name}
          </a>
          <nav className="top__nav" aria-label="Principal">
            <a href="#como">Cómo funciona</a>
            <a href="#tarifas">Tarifas</a>
            <a href="#pagos">Pagos</a>
            <a href="#preguntas">Preguntas</a>
          </nav>
          <a
            className="btn btn--small top__cta"
            href={`https://wa.me/${site.whatsapp}`}
            target="_blank"
            rel="noreferrer"
          >
            WhatsApp
          </a>
        </div>
      </header>

      <main id="top">
        <section className="hero">
          <div className="container hero__grid">
            <div className="hero__copy">
              <p className="hero__eyebrow">Servicio privado en Lima y alrededores</p>
              <h1>Tu traslado, sin sorpresas.</h1>
              <p className="lead">
                Precio cerrado antes de subir. Un conductor reservado para ti, puntual y con coordinación directa por WhatsApp.
              </p>
              <ul className="hero__facts">
                <li>
                  <span>Servicio</span>
                  <strong>100% privado</strong>
                </li>
                <li>
                  <span>Precio</span>
                  <strong>Cerrado al cotizar</strong>
                </li>
                <li>
                  <span>Pago</span>
                  <strong>Yape o Plin</strong>
                </li>
              </ul>

              <div className="hero__includes">
                <p className="hero__includes-title">Lo que ya va incluido en tu precio</p>
                <ul>
                  <li>Sedán <strong>Nissan Tiida</strong> solo para ti · hasta 4 pasajeros y 3 maletas</li>
                  <li>Recargos de aeropuerto y nocturno <strong>mostrados antes de pagar</strong></li>
                  <li>Hasta <strong>3 paradas</strong> calculadas con tu ruta real</li>
                  <li>Conductor asignado y coordinación directa por <strong>WhatsApp</strong></li>
                </ul>
              </div>

              <div className="hero__paystrip">
                <div>
                  <span>Pago con Yape o Plin · monto exacto</span>
                  <strong>{payment.yape}</strong>
                  <small>Titular: {payment.holder} · verificación manual</small>
                </div>
                <a
                  className="btn btn--small"
                  href={`https://wa.me/${site.whatsapp}?text=${encodeURIComponent("Hola GAMAN, tengo una consulta sobre un traslado.")}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Consultar
                </a>
              </div>
            </div>
            <QuoteForm />
          </div>
        </section>

        <section className="section container" id="como">
          <div className="section__head">
            <h2>Reserva en tres pasos</h2>
            <p>Del formulario al asiento, sin llamadas ni regateo. Si algo no calza, lo resolvemos por WhatsApp.</p>
          </div>
          <div className="cells steps">
            <article className="step">
              <p className="step__n">01</p>
              <h3>Cotiza</h3>
              <p>Escribe origen, destino, fecha y hora. Ves la ruta y el precio antes de dejar tus datos.</p>
            </article>
            <article className="step">
              <p className="step__n">02</p>
              <h3>Confirma</h3>
              <p>Deja tu nombre y WhatsApp. Guardamos tu reserva y te enviamos el detalle del recojo.</p>
            </article>
            <article className="step">
              <p className="step__n">03</p>
              <h3>Viaja tranquilo</h3>
              <p>Tu horario queda separado para ti. Pagas con Yape o Plin y nos envías el número de operación.</p>
            </article>
          </div>
        </section>

        <HeroScene />

        <section className="section container" id="tarifas">
          <div className="section__head">
            <h2>Un precio claro, con sentido</h2>
            <p>
              No es una tarifa genérica: calculamos tu ruta real para darte un precio justo y cerrado antes de confirmar.
            </p>
          </div>
          <div className="tariff-grid">
            <div className="rows tariff-cards">
              <article className="tariff-card">
                <p className="tariff-card__eyebrow">Reserva de horario</p>
                <div className="tariff-card__row">
                  <h3>{formatMoney(pricing.baseCents)}</h3>
                  <span>Base</span>
                </div>
                <p>Separa tu servicio y cubre la coordinación de tu recojo puntual.</p>
              </article>
              <article className="tariff-card">
                <p className="tariff-card__eyebrow">Ruta real</p>
                <div className="tariff-card__row">
                  <h3>{formatMoney(pricing.perKmCents)} / km</h3>
                  <span>+ {formatMoney(pricing.perMinCents)} / min</span>
                </div>
                <p>Se calcula por distancia y tiempo estimado del recorrido, no por suposiciones.</p>
              </article>
              <article className="tariff-card">
                <p className="tariff-card__eyebrow">Servicio privado</p>
                <div className="tariff-card__row">
                  <h3>Solo para ti</h3>
                  <span>Sin compartir</span>
                </div>
                <p>Viajas en un sedán Nissan Tiida, reservado solo para ti. Capacidad ideal: hasta 4 pasajeros y 2-3 maletas en la maletera.</p>
              </article>
            </div>
            <div className="tariff-note">
              <p className="tariff-note__title">Condiciones claras</p>
              <ul className="tariff-note__list">
                <li><strong>Horario nocturno (22:00 a 06:00):</strong> +{pricing.nightSurchargePct}% por coordinación fuera de horario habitual.</li>
                <li><strong>Recojo o llegada en aeropuerto:</strong> +{formatMoney(pricing.airportFeeCents)} por acceso y espera de zona aeroportuaria.</li>
                <li><strong>Ida y vuelta:</strong> se considera la ruta de regreso con una tarifa preferencial (no se cobra el doble completo).</li>
                <li><strong>Varias paradas o puntos:</strong> se pueden coordinar; si la ruta cambia, te confirmamos el ajuste antes de salir.</li>
                <li><strong>Tarifa mínima:</strong> {formatMoney(pricing.minCents)} para cubrir traslados cortos.</li>
              </ul>
              <p className="tariff-note__small">
                El cálculo usa la ruta en auto y puede variar por tráfico, peajes o paradas extra. Cualquier cambio se avisa antes de confirmar.
              </p>
            </div>
          </div>
        </section>

        <section className="section container" id="pagos">
          <div className="section__head">
            <h2>Paga con Yape o Plin</h2>
            <p>
              Sin tarjeta, sin POS y sin comisión por reserva. No hay cobros automáticos: pagas solo cuando
              coordinamos tu servicio por WhatsApp.
            </p>
          </div>
          <div className="pays">
            <article className="pay">
              <h3>1. Coordina por WhatsApp</h3>
              <p>
                Al reservar te atendemos por WhatsApp para confirmar horario, ruta y disponibilidad. Si
                prefieres, escríbenos o llámanos antes de pagar al{" "}
                <a href={`https://wa.me/${site.whatsapp}`} target="_blank" rel="noreferrer">
                  {site.phone}
                </a>
                .
              </p>
              <span className="pay__tag">Atención real</span>
            </article>
            <article className="pay">
              <h3>2. Paga el monto exacto</h3>
              <p>
                Transfiere por Yape o Plin al <strong>{payment.yape}</strong> a nombre de{" "}
                <strong>{payment.holder}</strong>. Te indicamos el monto exacto de tu reserva antes de pagar.
              </p>
              <span className="pay__tag pay__tag--on">Yape / Plin</span>
            </article>
            <article className="pay">
              <h3>3. Envía tu operación</h3>
              <p>
                Envíanos el número de operación por WhatsApp. Lo verificamos manualmente y te respondemos con
                la confirmación escrita de tu reserva.
              </p>
              <span className="pay__tag">Verificación manual</span>
            </article>
          </div>
        </section>

        <section className="section section--last container" id="preguntas">
          <div className="section__head">
            <h2>Preguntas frecuentes</h2>
            <p>Lo que suelen preguntarnos antes de reservar. Si falta algo, escríbenos por WhatsApp.</p>
          </div>
          <div className="faq">
            {faqs.map((item) => (
              <details key={item.q}>
                <summary>{item.q}</summary>
                <p className="faq__a">{item.a}</p>
              </details>
            ))}
          </div>
          <div className="mt-lg">
            <a className="btn btn--ink" href="#reservar">
              Reservar un traslado
            </a>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="container">
          <div className="footer__grid">
            <div>
              <a className="wordmark" href="#top">
                <span className="wordmark__mark" aria-hidden="true" />
                {site.name}
              </a>
              <p className="footer__blurb">
                Traslados privados en {site.city} con precio cerrado, confirmación por WhatsApp y pago con
                Yape o Plin.
              </p>
              <p className="footer__blurb">{site.hours}</p>
            </div>
            <div>
              <h2>Contacto</h2>
              <ul>
                <li>
                  <a href={`https://wa.me/${site.whatsapp}`} target="_blank" rel="noreferrer">
                    WhatsApp
                  </a>
                </li>
                <li>
                  <a href={`tel:${site.phone.replace(/[^\d+]/g, "")}`}>{site.phone}</a>
                </li>
                <li>
                  <a href={`mailto:${site.email}`}>{site.email}</a>
                </li>
              </ul>
            </div>
            <div>
              <h2>Reservas</h2>
              <ul>
                <li>
                  <a href="#reservar">Cotizar un viaje</a>
                </li>
                <li>
                  <a href="#tarifas">Tarifas</a>
                </li>
                <li>
                  <a href="#preguntas">Preguntas frecuentes</a>
                </li>
              </ul>
            </div>
          </div>
          <div className="footer__legal">
            <span>
              © {new Date().getFullYear()} {site.name}. {site.address}.
            </span>
            <span>La tarifa se calcula con tu ruta y se confirma por WhatsApp antes del viaje.</span>
          </div>
        </div>
      </footer>
    </>
  );
}
