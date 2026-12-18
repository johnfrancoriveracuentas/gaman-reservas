import { QuoteForm } from "@/components/QuoteForm";
import { maxPassengers, payment, pricing, site } from "@/lib/config";
import { formatMoney } from "@/lib/format";

const faqs = [
  {
    q: "?El precio puede cambiar al final del viaje?",
    a: "El precio que ves se calcula con la ruta que indicas. Si agregas paradas, cambias el destino o el recojo se mueve, te avisamos el ajuste por WhatsApp antes de continuar.",
  },
  {
    q: "?C?mo coordino un cambio o una cancelaci?n?",
    a: "Escr?benos por WhatsApp con tu c?digo de reserva. Revisamos el cambio con el conductor y te confirmamos la nueva hora o la anulaci?n antes del recojo.",
  },
  {
    q: "?Qu? pasa si mi vuelo se retrasa?",
    a: "D?janos el n?mero de vuelo en las notas de la reserva y av?sanos por WhatsApp si aterrizas tarde. Ajustamos la hora de recojo con el conductor.",
  },
  {
    q: "?Cu?ntas personas y maletas entran?",
    a: `Hasta ${maxPassengers} pasajeros y 6 maletas por reserva. Si llevas equipaje especial, silla para ni?o o un grupo m?s grande, escr?benos antes para asignar el veh?culo correcto.`,
  },
  {
    q: "?Viajan fuera de Lima?",
    a: "S?. Ind?canos origen, destino y fecha por WhatsApp y cotizamos la ruta, incluidas otras ciudades y aeropuertos del pa?s.",
  },
  {
    q: "?Puedo pagar con tarjeta o en efectivo?",
    a: "No. Trabajamos solo con Yape y Plin para que puedas pagar f?cil desde tu celular. Pagas y nos dejas el n?mero de operaci?n al confirmar.",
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
            <a href="#como">C?mo funciona</a>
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
                Precio cerrado antes de subir. Un conductor reservado para ti, puntual y con coordinaci?n directa por WhatsApp.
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
              <p>Tu horario queda separado para ti. Pagas con Yape o Plin y nos env?as el n?mero de operaci?n.</p>
            </article>
          </div>
        </section>

        <section className="section container" id="tarifas">
          <div className="section__head">
            <h2>Un precio claro, con sentido</h2>
            <p>
              No es una tarifa gen?rica: calculamos tu ruta real para darte un precio justo y cerrado antes de confirmar.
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
                <p>Separa tu servicio y cubre la coordinaci?n de tu recojo puntual.</p>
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
                <p>El veh?culo y el horario se reservan para tu viaje, con espacio para pasajeros y equipaje.</p>
              </article>
            </div>
            <div className="tariff-note">
              <p className="tariff-note__title">Condiciones claras</p>
              <ul className="tariff-note__list">
                <li><strong>Horario nocturno (22:00 a 06:00):</strong> +{pricing.nightSurchargePct}% por coordinaci?n fuera de horario habitual.</li>
                <li><strong>Recojo o llegada en aeropuerto:</strong> +{formatMoney(pricing.airportFeeCents)} por acceso y espera de zona aeroportuaria.</li>
                <li><strong>Ida y vuelta:</strong> se considera la ruta de regreso con una tarifa preferencial (no se cobra el doble completo).</li>
                <li><strong>Tarifa m?nima:</strong> {formatMoney(pricing.minCents)} para cubrir traslados cortos.</li>
              </ul>
              <p className="tariff-note__small">
                El c?lculo usa la ruta en auto y puede variar por tr?fico, peajes o paradas extra. Cualquier cambio se avisa antes de confirmar.
              </p>
            </div>
          </div>
        </section>

        <section className="section container" id="pagos">
          <div className="section__head">
            <h2>Paga con Yape o Plin</h2>
            <p>
              Sin tarjeta, sin POS y sin comisi?n por reserva. Al confirmar te mostramos el n?mero, el
              titular y el monto exacto.
            </p>
          </div>
          <div className="pays">
            <article className="pay">
              <h3>Yape</h3>
              <p>
                Transfiere al n?mero <strong>{payment.yape}</strong> a nombre de {payment.holder}. Deja tu
                c?digo de reserva en el mensaje.
              </p>
              <span className="pay__tag pay__tag--on">Disponible</span>
            </article>
            <article className="pay">
              <h3>Plin</h3>
              <p>
                Mismo n?mero y mismo titular, desde la app de tu banco. Sirve para cualquier billetera
                afiliada a Plin.
              </p>
              <span className="pay__tag pay__tag--on">Disponible</span>
            </article>
            <article className="pay">
              <h3>Confirmaci?n</h3>
              <p>
                Despu?s de pagar, registra el n?mero de operaci?n en tu reserva. Lo revisamos y te
                confirmamos por WhatsApp.
              </p>
              <span className="pay__tag">Manual</span>
            </article>
          </div>
        </section>

        <section className="section section--last container" id="preguntas">
          <div className="section__head">
            <h2>Preguntas frecuentes</h2>
            <p>Lo que suelen preguntarnos antes de reservar. Si falta algo, escr?benos por WhatsApp.</p>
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
                Traslados privados en {site.city} con precio cerrado, confirmaci?n por WhatsApp y pago con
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
              ? {new Date().getFullYear()} {site.name}. {site.address}.
            </span>
            <span>Las tarifas mostradas son estimados y se confirman antes del viaje.</span>
          </div>
        </div>
      </footer>
    </>
  );
}
