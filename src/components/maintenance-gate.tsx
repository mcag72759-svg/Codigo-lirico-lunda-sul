"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

type SiteStatus = { maintenance: boolean; message: string };

export default function MaintenanceGate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [status, setStatus] = useState<SiteStatus | null>(null);
  const isAdmin = pathname === "/admin" || pathname.startsWith("/admin/");

  useEffect(() => {
    if (isAdmin) {
      setStatus({ maintenance: false, message: "" });
      return;
    }
    let active = true;
    fetch("/api/site-status", { cache: "no-store" })
      .then((response) => response.json())
      .then((data: SiteStatus) => { if (active) setStatus(data); })
      .catch(() => { if (active) setStatus({ maintenance: false, message: "" }); });
    return () => { active = false; };
  }, [isAdmin, pathname]);

  if (isAdmin || !status?.maintenance) return <>{children}</>;

  return (
    <main className="maintenance-screen" role="status" aria-live="polite">
      <div className="maintenance-screen-card">
        <span className="section-kicker">CÓDIGO LÍRICO · MANUTENÇÃO</span>
        <h1>Estamos a preparar<br /><em>uma nova experiência.</em></h1>
        <p>{status.message}</p>
        <p className="admin-security-note">O acesso público está temporariamente suspenso. A equipa administrativa continua a ter acesso ao painel.</p>
        <Link className="button button-light" href="/admin/publicar">Acesso da equipa ↗</Link>
      </div>
    </main>
  );
}
