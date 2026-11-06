import { useEffect, useState } from "react";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
};

export default function AddToHomeScreen() {
  const [visible, setVisible] = useState(false);
  const [installEvent, setInstallEvent] = useState<InstallPromptEvent | null>(null);

  useEffect(() => {
    const dejaFerme = localStorage.getItem("envol_install_bar_ferme") === "1";
    if (dejaFerme) return;

    function surInstall(e: Event) {
      e.preventDefault();
      setInstallEvent(e as InstallPromptEvent);
      setVisible(true);
    }

    window.addEventListener("beforeinstallprompt", surInstall);

    const estMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (estMobile && !window.matchMedia("(display-mode: standalone)").matches) {
      const timer = setTimeout(() => setVisible(true), 2500);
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
        "Sur iPhone : appuie sur le bouton Partager en bas de Safari, puis choisis « Sur l’écran d’accueil »."
      );
      return;
    }

    alert(
      "Pour ajouter ENVOL 2027 à ton écran d’accueil, ouvre le menu de ton navigateur puis choisis « Ajouter à l’écran d’accueil »."
    );
  }

  if (!visible) return null;

  return (
    <div
      style={{
        position: "fixed",
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 50,
        backgroundColor: "#0f172a",
        color: "#ffffff",
        padding: "10px 12px",
        display: "flex",
        alignItems: "center",
        gap: "10px",
        boxShadow: "0 -4px 16px rgba(0,0,0,0.25)",
      }}
    >
      <div style={{ flex: 1, fontSize: "13px", lineHeight: 1.3 }}>
        Ajoute <strong>ENVOL 2027</strong> à ton écran d’accueil pour un accès rapide.
      </div>

      <button
        onClick={installer}
        style={{
          backgroundColor: "#ea580c",
          color: "#ffffff",
          border: "none",
          borderRadius: "8px",
          padding: "8px 10px",
          fontWeight: "700",
          fontSize: "12px",
          whiteSpace: "nowrap",
        }}
      >
        Ajouter
      </button>

      <button
        onClick={fermer}
        aria-label="Fermer"
        style={{
          backgroundColor: "transparent",
          color: "#ffffff",
          border: "none",
          fontSize: "18px",
          lineHeight: 1,
          padding: "4px",
        }}
      >
        ×
      </button>
    </div>
  );
}
