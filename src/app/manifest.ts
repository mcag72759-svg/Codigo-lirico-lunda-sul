import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Código Lírico — Lunda Sul",
    short_name: "Código Lírico",
    description: "Cultura independente angolana: artistas, música, eventos e oportunidades.",
    lang: "pt-AO",
    start_url: "/?source=pwa",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0F0F0F",
    theme_color: "#0F0F0F",
    categories: ["music", "entertainment", "social"],
    icons: [
      { src: "/icons/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icons/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" }
    ],
    shortcuts: [
      { name: "Comunidade", url: "/comunidade" },
      { name: "Estúdio do artista", url: "/artista" },
      { name: "Downloads", url: "/downloads" }
    ]
  };
}
