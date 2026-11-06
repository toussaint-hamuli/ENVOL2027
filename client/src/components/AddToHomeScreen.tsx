import { useEffect, useState } from "react";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
};

export default function AddToHomeScreen() {
  const [visible, setVisible] = useState(false);
  const [installEvent, setInstallEvent] = useState<InstallPromptEvent | null>(null);

  useEffect(() => {
    if (localStorage.getItem("envol_install_bar_ferme") === "1") return;

    function surInstall(e: Event) {
      e.preventDefault();
      setInstallEvent(e as InstallPromptEvent);
      setVisible(true);
    }

    window.addEventListener("beforeinstallprompt", surInstall);

    const estMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    const dejaInstalle = window.matchMedia("(display-mode: standalone)").matches;

    if (estMobile && !dejaInstalle) {
      const timer = setTimeout(() => setVisible(true), 2000);
      return () => {
        clearTimeout(timer);
        window.removeEventListener("beforeinstallprompt", surInstall);
      };
    }

    return () => window.removeEventListener("beforeinstallprompt", surInstall);
  }, []);

  function fermer() {
    localStorage.setItem("envol_install_bar_ferme", "1");
    setVisible(false);
  }

  async function installer() {
    if (installEvent) {
      await installEvent.prompt();
      fermer();
      return;
    }

    const estIos = /iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (estIos) {
      alert(
        "Sur iPhone : appuie sur Partager en bas de Safari, puis choisis « Sur l’écran d’accueil »."
      );
      return;
    }

    alert(
      "Pour ajouter ENVOL 2027, ouvre le menu de ton navigateur puis choisis « Ajouter à l’écran d’accueil »."
    );
  }

  function allerAdmin() {
    window.location.hash = "#/admin-login";
    fermer();
  }

  if (!visible) return null;

  return (
    <div
      style={{
        position: "fixed",
        left: "50%",
        transform: "translateX(-50%)",
        bottom: "12px",
        width: "min(520px, calc(100% - 24px))",
        zIndex: 60,
        background: "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)",
        color: "#ffffff",
        borderRadius: "18px",
        padding: "14px",
        display: "flex",
        alignItems: "center",
        gap: "10px",
        boxShadow: "0 10px 30px rgba(0,0,0,0.35)",
        border: "1px solid rgba(255,255,255,0.12)",
      }}
    >
      <div
        style={{
          width: "42px",
          height: "42px",
          borderRadius: "12px",
          background: "linear-gradient(135deg, #f97316, #ea580c)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: "20px",
          flexShrink: 0,
        }}
      >
        ✨
      </div>

      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: "14px", fontWeight: "700", lineHeight: 1.2 }}>
          ENVOL 2027
        </div>
        <div style={{ fontSize: "12px", opacity: 0.8, lineHeight: 1.3 }}>
          Ajoute l’application à ton écran d’accueil
        </div>
      </div>

      <button
        onClick={installer}
        style={{
          backgroundColor: "#ea580c",
          color: "#ffffff",
          border: "none",
          borderRadius: "10px",
          padding: "10px 12px",
          fontWeight: "700",
          fontSize: "12px",
          whiteSpace: "nowrap",
          cursor: "pointer",
        }}
      >
        Ajouter
      </button>

      <button
        onClick={fermer}
        aria-label="Fermer"
        style={{
          backgroundColor: "transparent",
          color: "rgba(255,255,255,0.7)",
          border: "none",
          fontSize: "20px",
          lineHeight: 1,
          padding: "2px 4px",
          cursor: "pointer",
        }}
      >
        ×
      </button>
    </div>
  );
}
