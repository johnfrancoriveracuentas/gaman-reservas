import type { MetadataRoute } from "next";
import { site } from "@/lib/config";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${site.name}, traslados privados en ${site.city}`,
    short_name: site.name,
    description: `Cotiza y reserva tu traslado privado en ${site.city} con precio cerrado.`,
    start_url: "/#reservar",
    scope: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#1d1d1f",
    lang: "es-PE",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
