import { QuoteForm } from "@/components/QuoteForm";
import { maxPassengers, payment, pricing, site } from "@/lib/config";
import { formatMoney } from "@/lib/format";

const faqs = [
  {
    q: "¿El precio puede cambiar al final del viaje?",
    a: "El precio que ves se calcula con la ruta que indicas. Si agregas paradas, cambias el destino o el recojo se mueve, te avisamos el ajuste por WhatsApp antes de continuar.",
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
    a: `Hasta ${maxPassengers} pasajeros y 6 maletas por reserva. Si llevas equipaje especial, silla para niño o un grupo más grande, escríbenos antes para asignar el vehículo correcto.`,
  },
  {
    q: "¿Viajan fuera de Lima?",
    a: "Sí. Indícanos origen, destino y fecha por WhatsApp y cotizamos la ruta, incluidas otras ciudades y aeropuertos del país.",
  },
  {
    q: "¿Puedo pagar con tarjeta o en efectivo?",
    a: "No. Trabajamos solo con Yape y Plin para no depender de un POS. Pagas desde tu celular y nos dejas el número de operación al confirmar.",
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
              <h1>Tu traslado, sin sorpresas.</h1>
              <p className="lead">Precio cerrado antes de subir. Conductor puntual y pago a tu manera.</p>
              <ul className="hero__facts">
                <li>
                  <span>Tarifa</span>
                  <strong>Cerrada</strong>
                </li>
                <li>
                  <span>Pago</span>
                  <strong>Yape o Plin</strong>
                </li>
                <li>
                  <span>Coordinación</span>
                  <strong>Por WhatsApp</strong>
                </li>
              </ul>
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
              <h3>Cotiza</h3>
              <p>Escribe origen, destino, fecha y hora. Ves la ruta y el precio antes de dejar tus datos.</p>
            </article>
            <article className="step">
              <h3>Confirma</h3>
              <p>Deja tu nombre y WhatsApp. Te enviamos la confirmación y el detalle del recojo.</p>
            </article>
            <article className="step">
              <h3>Viaja</h3>
              <p>El conductor llega a la hora acordada. Pagas con Yape o Plin y dejas el número de operación.</p>
            </article>
          </div>
        </section>

        <section className="section container" id="tarifas">
          <div className="section__head">
            <h2>Lo que cuesta, a la vista</h2>
            <p>Sin comisión por reserva ni cargos escondidos. El precio final se muestra antes de confirmar.</p>
          </div>
          <div className="tariff-grid">
            <dl className="rows">
              <div>
                <dt>Tarifa base</dt>
                <dd>{formatMoney(pricing.baseCents)}</dd>
              </div>
              <div>
                <dt>Por kilómetro</dt>
                <dd>{formatMoney(pricing.perKmCents)}</dd>
              </div>
              <div>
                <dt>Por minuto de recorrido</dt>
                <dd>{formatMoney(pricing.perMinCents)}</dd>
              </div>
              <div>
                <dt>Recargo nocturno, de 22:00 a 06:00</dt>
                <dd>+{pricing.nightSurchargePct}%</dd>
              </div>
              <div>
                <dt>Recargo por aeropuerto</dt>
                <dd>+{formatMoney(pricing.airportFeeCents)}</dd>
              </div>
              <div>
                <dt>Tarifa mínima</dt>
                <dd>{formatMoney(pricing.minCents)}</dd>
              </div>
            </dl>
            <div className="tariff-note">
              <p>
                <strong>Ida y vuelta:</strong> se cobra 1.8 veces la parte variable de la ruta, más la tarifa
                base.
              </p>
              <p>
                El cálculo usa la ruta en auto y puede variar por tráfico, peajes o paradas extra. Cualquier
                cambio se avisa antes de confirmar.
              </p>
              <p>Los montos están en soles peruanos.</p>
            </div>
          </div>
        </section>

        <section className="section container" id="pagos">
          <div className="section__head">
            <h2>Paga con Yape o Plin</h2>
            <p>
              Sin tarjeta, sin POS y sin comisión por reserva. Al confirmar te mostramos el número, el
              titular y el monto exacto.
            </p>
          </div>
          <div className="pays">
            <article className="pay">
              <h3>Yape</h3>
              <p>
                Transfiere al número <strong>{payment.yape}</strong> a nombre de {payment.holder}. Deja tu
                código de reserva en el mensaje.
              </p>
              <span className="pay__tag pay__tag--on">Disponible</span>
            </article>
            <article className="pay">
              <h3>Plin</h3>
              <p>
                Mismo número y mismo titular, desde la app de tu banco. Sirve para cualquier billetera
                afiliada a Plin.
              </p>
              <span className="pay__tag pay__tag--on">Disponible</span>
            </article>
            <article className="pay">
              <h3>Confirmación</h3>
              <p>
                Después de pagar, registra el número de operación en tu reserva. Lo revisamos y te
                confirmamos por WhatsApp.
              </p>
              <span className="pay__tag">Manual</span>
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
            <span>Las tarifas mostradas son estimados y se confirman antes del viaje.</span>
          </div>
        </div>
      </footer>
    </>
  );
}
