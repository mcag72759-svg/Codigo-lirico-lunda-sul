import { ImageResponse } from "next/og";

export const alt = "Código Lírico Lunda Sul: música, cultura e oportunidades para artistas e criadores.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const bars = [42, 76, 112, 84, 138, 92, 56, 104, 146, 88, 118, 64, 96, 132, 72, 48];

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          position: "relative",
          overflow: "hidden",
          background: "linear-gradient(125deg, #080808 0%, #141414 58%, #260707 100%)",
          color: "#f0f0f0",
          fontFamily: "Arial, sans-serif",
        }}
      >
        <div style={{ position: "absolute", inset: "22px", border: "1px solid #383838", borderRadius: "26px", display: "flex" }} />
        <div style={{ position: "absolute", top: "-210px", right: "-105px", width: "610px", height: "610px", borderRadius: "50%", border: "2px solid #666", display: "flex" }} />
        <div style={{ position: "absolute", top: "-165px", right: "-60px", width: "520px", height: "520px", borderRadius: "50%", border: "1px solid #333", display: "flex" }} />
        <div style={{ position: "absolute", right: "0", bottom: "0", width: "720px", height: "14px", background: "linear-gradient(90deg, #222 0%, #c0c0c0 52%, #8b0000 100%)", display: "flex" }} />
        <div style={{ position: "absolute", left: "0", bottom: "0", width: "460px", height: "14px", background: "#8b0000", display: "flex" }} />

        <div style={{ position: "absolute", left: "78px", top: "72px", width: "150px", height: "150px", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <svg width="150" height="150" viewBox="0 0 150 150">
            <path d="M75 132 L18 76 C-10 46 14 8 48 15 C62 18 71 29 75 38 C84 20 103 10 122 18 C153 31 150 62 130 82 Z" fill="none" stroke="#c0c0c0" strokeWidth="5" />
          </svg>
          <div style={{ position: "absolute", fontSize: "43px", fontWeight: 800, color: "#eeeeee", letterSpacing: "-3px" }}>AG</div>
        </div>

        <div style={{ position: "absolute", left: "92px", top: "280px", display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: "62px", lineHeight: 1.05, fontWeight: 800, letterSpacing: "-2px" }}>CÓDIGO LÍRICO</div>
          <div style={{ marginTop: "14px", fontSize: "34px", lineHeight: 1, fontWeight: 700, letterSpacing: "7px", color: "#c0c0c0" }}>LUNDA SUL</div>
          <div style={{ marginTop: "22px", width: "190px", height: "5px", borderRadius: "8px", background: "#8b0000", display: "flex" }} />
          <div style={{ marginTop: "22px", fontSize: "25px", color: "#dedede" }}>Música · Cultura · Oportunidades</div>
          <div style={{ marginTop: "12px", fontSize: "21px", color: "#a0a0a0" }}>A rede que liga artistas e criadores.</div>
        </div>

        <div style={{ position: "absolute", right: "84px", bottom: "102px", width: "480px", height: "240px", display: "flex", alignItems: "flex-end", justifyContent: "center", gap: "8px", opacity: 0.82 }}>
          {bars.map((height, index) => (
            <div key={index} style={{ width: "18px", height: height + "px", borderRadius: "5px 5px 0 0", background: index % 5 === 0 ? "#8b0000" : "#b8b8b8", display: "flex" }} />
          ))}
        </div>

        <div style={{ position: "absolute", right: "92px", top: "84px", width: "390px", height: "220px", borderRadius: "24px", border: "1px solid #555", background: "linear-gradient(145deg, rgba(192,192,192,.13), rgba(139,0,0,.14))", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ fontSize: "118px", lineHeight: 1, fontWeight: 800, color: "#c0c0c0", letterSpacing: "-7px" }}>CL</div>
          <div style={{ position: "absolute", right: "28px", bottom: "20px", fontSize: "14px", letterSpacing: "4px", color: "#b7b7b7" }}>LUNDA SUL · ANGOLA</div>
        </div>

        <div style={{ position: "absolute", left: "92px", bottom: "45px", fontSize: "16px", color: "#b6b6b6", letterSpacing: "1px" }}>codigo-lirico-lunda-sul.vercel.app</div>
      </div>
    ),
    { ...size }
  );
}
