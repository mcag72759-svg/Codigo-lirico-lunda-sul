// Coração de prata com "AG" — a marca do projeto.
export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" role="img" aria-label="Código Lírico">
      <defs>
        <linearGradient id="prata" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f5f5f5" />
          <stop offset="0.55" stopColor="#c0c0c0" />
          <stop offset="1" stopColor="#7a7a7a" />
        </linearGradient>
      </defs>
      <path
        d="M12 21s-7.5-4.6-9.8-9C.6 8.9 2.3 4.5 6.6 4.5c2.3 0 3.8 1.3 5.4 3.3 1.6-2 3.1-3.3 5.4-3.3 4.3 0 6 4.4 4.4 7.5C19.5 16.4 12 21 12 21z"
        fill="url(#prata)"
      />
      <text
        x="12"
        y="13.6"
        textAnchor="middle"
        fontSize="6.2"
        fontWeight="800"
        fill="#0f0f0f"
        fontFamily="system-ui, sans-serif"
      >
        AG
      </text>
    </svg>
  );
}
