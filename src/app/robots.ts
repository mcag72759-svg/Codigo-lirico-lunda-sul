import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = (process.env.APP_URL || "https://codigo-lirico-lunda-sul.vercel.app").replace(/\/+$/, "");

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/admin",
        "/configurar",
        "/mensagens/",
        "/definicoes",
        "/painel",
        "/estudio",
      ],
    },
    sitemap: baseUrl + "/sitemap.xml",
  };
}
