import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./experience.css";
import "./social.css";
import AppShell from "@/components/app-shell";
import MaintenanceGate from "@/components/maintenance-gate";
import BootIndicator from "@/components/boot-indicator";

export const metadata: Metadata = {
  metadataBase: new URL("https://codigo-lirico-lunda-sul.vercel.app"),
  alternates: { canonical: "/" },
  title: "Código Lírico — Cultura independente angolana",
  description: "Uma plataforma para aproximar artistas, ideias e oportunidades. Da Lunda Sul para Angola e para o mundo.",
  applicationName: "Código Lírico",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icons/icon.svg", apple: "/icons/icon.svg" },
  appleWebApp: { capable: true, title: "Código Lírico", statusBarStyle: "black-translucent" },
  openGraph: {
    title: "Código Lírico — Cultura independente angolana",
    description: "A cultura tem voz. A nossa também.",
    type: "website",
    locale: "pt_AO",
  },
  twitter: {
    card: "summary_large_image",
    title: "Código Lírico — Cultura independente angolana",
    description: "Um espaço para artistas, ideias e oportunidades.",
  },
};

export const viewport: Viewport = {
  themeColor: "#0f0f0f",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-AO">
      <body><BootIndicator /><MaintenanceGate><AppShell />{children}</MaintenanceGate></body>
    </html>
  );
}
