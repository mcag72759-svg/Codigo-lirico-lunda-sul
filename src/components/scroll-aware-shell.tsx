"use client";

import { useEffect, useState, type ReactNode } from "react";

type Props = { header: ReactNode; footer?: ReactNode; children: ReactNode };

export function ScrollAwareShell({ header, footer, children }: Props) {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    let lastY = window.scrollY;
    let timer: ReturnType<typeof window.setTimeout> | undefined;
    const reveal = () => setHidden(false);
    const onScroll = () => {
      const nextY = window.scrollY;
      const delta = nextY - lastY;
      if (Math.abs(delta) >= 5) {
        if (delta > 0 && nextY > 88) setHidden(true);
        else if (delta < 0) setHidden(false);
        lastY = nextY;
      }
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(reveal, 220);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("focusin", reveal);
    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("focusin", reveal);
      if (timer) window.clearTimeout(timer);
    };
  }, []);

  return (
    <div className={\`scroll-chrome\${hidden ? " is-hidden" : ""}\`}>
      {header}
      {children}
      {footer}
    </div>
  );
}
