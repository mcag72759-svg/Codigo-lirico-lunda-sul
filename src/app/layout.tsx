import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { PwaRegister } from "@/components/pwa-register";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Código Lírico Lunda Sul", template: "%s · Código Lírico" },
  applicationName: "Código Lírico",
  description: "Rede social para artistas da Lunda Sul e de Angola: publique, conecte-se e negocie.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.svg", apple: "/icon.svg" },
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "Código Lírico" },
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
