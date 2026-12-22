import type { Metadata } from "next";
import { site } from "@/lib/config";
import "leaflet/dist/leaflet.css";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(site.appUrl || "http://localhost:3000"),
  title: `${site.name}, traslados privados en ${site.city}`,
  description: `Reserva tu traslado privado en ${site.city} con precio cerrado antes de subir. Pago con Yape o Plin y coordinación por WhatsApp.`,
  alternates: { canonical: "/" },
  applicationName: site.name,
  appleWebApp: { capable: true, title: site.name, statusBarStyle: "default" },
  formatDetection: { telephone: true },
  openGraph: {
    title: `${site.name}, traslados privados en ${site.city}`,
    description: "Cotiza, reserva y paga tu traslado con Yape o Plin.",
    type: "website",
    locale: "es_PE",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-PE">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=DM+Mono:wght@400;500&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
