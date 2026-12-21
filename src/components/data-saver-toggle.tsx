"use client";

import { useEffect, useState } from "react";

export function DataSaverToggle() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    setEnabled(window.localStorage.getItem("clls-data-saver") === "1");
  }, []);

  function toggle() {
    const next = !enabled;
    window.localStorage.setItem("clls-data-saver", next ? "1" : "0");
    setEnabled(next);
    window.dispatchEvent(new Event("clls-data-saver"));
  }

  return (
    <section className="card stack">
      <h2>Poupança de dados</h2>
      <p className="small muted">
        Reduz a qualidade das imagens e impede o pré-carregamento de vídeo neste dispositivo.
        A preferência fica guardada apenas neste navegador.
      </p>
      <button type="button" className={enabled ? "btn" : "btn primary"} onClick={toggle}>
        {enabled ? "Desativar poupança de dados" : "Ativar poupança de dados"}
      </button>
      <span className="small muted" role="status">{enabled ? "Modo de poupança activo neste dispositivo." : "Modo normal."}</span>
    </section>
  );
}
