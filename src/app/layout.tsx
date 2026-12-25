import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { PwaRegister } from "@/components/pwa-register";
import "./globals.css";
import "./mobile-layout-fixes.css";

export const metadata: Metadata = {
  metadataBase: new URL((process.env.VERCEL_ENV === "preview" && process.env.VERCEL_URL
    ? "https://" + process.env.VERCEL_URL
    : process.env.APP_URL || "https://codigo-lirico-lunda-sul.vercel.app").replace(/\\/+$/, "")),
  title: { default: "Código Lírico Lunda Sul", template: "%s · Código Lírico" },
  applicationName: "CL",
  description: "Rede social para artistas da Lunda Sul e de Angola: publique, conecte-se e negocie.",
  openGraph: {
    type: "website",
    siteName: "Código Lírico Lunda Sul",
    locale: "pt_AO",
    title: "Código Lírico Lunda Sul",
    description: "Descobre artistas, música, cultura e oportunidades da Lunda Sul e de Angola.",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "Código Lírico Lunda Sul: música, cultura e oportunidades." }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Código Lírico Lunda Sul",
    description: "A rede que liga artistas e criadores.",
    images: ["/opengraph-image"],
  },
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.svg", apple: "/icon.svg" },
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "CL" },
};

export const viewport: Viewport = {
  themeColor: "#0f0f0f",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-AO">
      <body>
        <PwaRegister />
        {children}
      </body>
    </html>
  );
}
