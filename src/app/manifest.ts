import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Código Lírico Lunda Sul",
    short_name: "CL",
    description: "CL — comunidade artística da Lunda Sul e de Angola.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#0f0f0f",
    theme_color: "#0f0f0f",
    categories: ["social", "music", "entertainment"],
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icon-maskable.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" }
    ],
    shortcuts: [
      { name: "Reels", short_name: "Reels", description: "Descobre vídeos curtos de artistas.", url: "/reels", icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }] },
      { name: "A seguir", short_name: "A seguir", description: "Publicações das contas que segues.", url: "/seguindo", icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }] },
      { name: "Preferências do feed", short_name: "Feed", description: "Controla as recomendações.", url: "/preferencias-feed", icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }] },
      { name: "Histórias", short_name: "Histórias", description: "Vê as histórias de quem segues.", url: "/historias", icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }] },
      { name: "Estúdio do Criador", short_name: "Estúdio", description: "Consulta as métricas das tuas publicações.", url: "/estudio", icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }] }
    ]
  };
}
