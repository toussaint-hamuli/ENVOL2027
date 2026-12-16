import { useEffect, useState } from "react";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice?: Promise<{ outcome: string }>;
};

export default function AddToHomeScreen() {
  const [visible, setVisible] = useState(false);
  const [installEvent, setInstallEvent] = useState<InstallPromptEvent | null>(null);
  const [showHelp, setShowHelp] = useState(false);
  const [installed, setInstalled] = useState(false);

  const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
  const isAndroid = /Android/i.test(navigator.userAgent);
  const isStandalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as any).standalone === true;

  useEffect(() => {
    if (isStandalone) return;

    function surInstall(e: Event) {
      e.preventDefault();
      setInstallEvent(e as InstallPromptEvent);
      setVisible(true);
    }

    function surInstalled() {
      setInstalled(true);
      setVisible(false);
    }

    window.addEventListener("beforeinstallprompt", surInstall);
    window.addEventListener("appinstalled", surInstalled);

    const timer = setTimeout(() => setVisible(true), 2000);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("beforeinstallprompt", surInstall);
      window.removeEventListener("appinstalled", surInstalled);
    };
  }, []);

  function fermer() {
    setVisible(false);
  }

  async function installer() {
    if (installEvent) {
      await installEvent.prompt();
      setInstallEvent(null);
      fermer();
      return;
    }
    setShowHelp(true);
  }

  function allerAdmin() {
    window.location.hash = "#/admin-login";
    fermer();
  }

  if (installed || isStandalone) return null;

  const closeBtn = (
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
      ✕
    </button>
  );

  return (
    <>
      {visible && (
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
              Ajoute l'application à ton écran d'accueil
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

          {closeBtn}
        </div>
      )}

      {showHelp && (
        <div
          onClick={() => setShowHelp(false)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 70,
            background: "rgba(0,0,0,0.55)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "380px",
              background: "#ffffff",
              color: "#0A1931",
              borderRadius: "18px",
              padding: "20px",
            }}
          >
            <h3 style={{ fontSize: "18px", fontWeight: "800", marginBottom: "10px" }}>
              Installer l'application
            </h3>

            {isIOS ? (
              <ol style={{ paddingLeft: "20px", fontSize: "14px", lineHeight: 1.7 }}>
                <li>Appuie sur le bouton Partager (le carré avec une flèche, en bas de Safari).</li>
                <li>Fais défiler et choisis « Sur l'écran d'accueil ».</li>
                <li>Appuie sur « Ajouter » en haut à droite.</li>
              </ol>
            ) : (
              <p style={{ fontSize: "14px", lineHeight: 1.7 }}>
                Ouvre ce site dans Chrome ou Edge, puis appuie sur le menu ⋮ et choisis
                « Installer l'application » ou « Ajouter à l'écran d'accueil ».
              </p>
            )}

            <button
              onClick={() => setShowHelp(false)}
              style={{
                marginTop: "18px",
                width: "100%",
                height: "46px",
                borderRadius: "999px",
                border: "none",
                background: "#ea580c",
                color: "#ffffff",
                fontWeight: "700",
                fontSize: "14px",
                cursor: "pointer",
              }}
            >
              Compris
            </button>
          </div>
        </div>
      )}
    </>
  );
}
