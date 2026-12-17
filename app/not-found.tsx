import Link from "next/link";
import { site } from "@/lib/config";

export default function NotFound() {
  return (
    <main className="container page">
      <div className="page__head">
        <div>
          <h1>No encontramos esta página</h1>
          <p className="note">
            Puede que el enlace esté mal escrito o que la reserva ya no exista. Escríbenos por WhatsApp y la
            buscamos contigo.
          </p>
        </div>
        <span className="tag">404</span>
      </div>
      <div className="mt-lg">
        <Link className="btn btn--ink" href="/">
          Volver al inicio
        </Link>
      </div>
      <p className="note">
        {site.name}. {site.hours}.
      </p>
    </main>
  );
}
