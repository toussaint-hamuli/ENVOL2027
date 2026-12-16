import { useEffect, useState } from "react";

const LOGO = "/images/logo.png";

const FEATURES = [
  "Activités et programmes",
  "Annonces et actualités",
  "Billets et participations",
  "Suggestions et communauté",
];

export default function SplashScreen({ onDone }: { onDone: () => void }) {
  const [stage, setStage] = useState(0);
  const [logoOk, setLogoOk] = useState(true);

  useEffect(() => {
    const t = [
      setTimeout(() => setStage(1), 1400),
      setTimeout(() => setStage(2), 2000),
      setTimeout(() => setStage(3), 2600),
      setTimeout(() => setStage(4), 3300),
      setTimeout(() => setStage(5), 4400),
    ];
    return () => t.forEach(clearTimeout);
  }, []);

  const reveal = (n: number): React.CSSProperties => ({
    opacity: stage >= n ? 1 : 0,
    transform: stage >= n ? "translateY(0)" : "translateY(14px)",
    transition: "opacity 0.7s ease, transform 0.7s ease",
  });

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 100,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "28px",
        textAlign: "center",
        color: "#ffffff",
        background: "radial-gradient(circle at 50% 30%, #1e293b 0%, #0A1931 70%)",
        overflowY: "auto",
      }}
    >
      <div
        style={{
          width: "clamp(72px, 22vw, 96px)",
          height: "clamp(72px, 22vw, 96px)",
          borderRadius: "24px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #f97316, #ea580c)",
          boxShadow: "0 18px 40px rgba(234,88,12,0.35)",
          animation: "envolPulse 1.6s ease-in-out infinite",
          overflow: "hidden",
        }}
      >
        {logoOk ? (
          <img
            src={LOGO}
            alt="Logo"
            onError={() => setLogoOk(false)}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        ) : (
          <span style={{ fontSize: "34px", fontWeight: 800 }}>JSV</span>
        )}
      </div>

      <h1
        style={{
          marginTop: "22px",
          fontSize: "clamp(15px, 5vw, 20px)",
          fontWeight: 800,
          letterSpacing: "0.5px",
          lineHeight: 1.3,
          maxWidth: "100%",
          wordBreak: "break-word",
          ...reveal(1),
        }}
      >
        JEUNESSE AU SEUIL DE LA VIE
      </h1>

      <p style={{ fontSize: "13px", opacity: 0.75, marginTop: "6px", letterSpacing: "2px", ...reveal(2) }}>
        ÉGLISE GLOIRE DE DIEU
      </p>

      <p style={{ fontSize: "15px", fontWeight: 600, marginTop: "18px", color: "#fdba74", ...reveal(3) }}>
        Une jeunesse. Une vision. Un avenir.
      </p>

      <div style={{ marginTop: "26px", display: "flex", flexDirection: "column", gap: "10px", width: "100%", maxWidth: "320px" }}>
        {FEATURES.map((f, i) => (
          <div
            key={f}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              padding: "10px 14px",
              borderRadius: "12px",
              background: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.1)",
              fontSize: "13px",
              opacity: stage >= 4 ? 1 : 0,
              transform: stage >= 4 ? "translateX(0)" : "translateX(-16px)",
              transition: `opacity 0.5s ease ${i * 0.12}s, transform 0.5s ease ${i * 0.12}s`,
            }}
          >
            <span style={{ color: "#fb923c" }}>✦</span>
            {f}
          </div>
        ))}
      </div>

      <button
        onClick={onDone}
        style={{
          marginTop: "30px",
          padding: "14px 28px",
          borderRadius: "999px",
          border: "none",
          background: "#ea580c",
          color: "#ffffff",
          fontWeight: 800,
          fontSize: "14px",
          letterSpacing: "0.5px",
          cursor: "pointer",
          boxShadow: "0 12px 28px rgba(234,88,12,0.4)",
          ...reveal(5),
        }}
      >
        DÉCOUVRIR L'APPLICATION
      </button>

      <style>{`@keyframes envolPulse { 0%,100% { transform: scale(1); } 50% { transform: scale(1.06); } }`}</style>
    </div>
  );
}
