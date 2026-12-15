import { useEffect, useState } from "react";

type BIPEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export function InstallAppButton() {
  const [deferred, setDeferred] = useState<BIPEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  const isIOS =
    /iPad|iPhone|iPod/.test(navigator.userAgent) &&
    !(window as any).MSStream;

  const isStandalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as any).standalone === true;

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BIPEvent);
    };
    const onInstalled = () => setInstalled(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed || isStandalone) return null;

  const handleClick = async () => {
    if (deferred) {
      await deferred.prompt();
      const choice = await deferred.userChoice;
      if (choice.outcome === "accepted") setInstalled(true);
      setDeferred(null);
      return;
    }
    setShowHelp(true);
  };

  return (
    <>
      <button
        onClick={handleClick}
        className="inline-flex h-10 items-center gap-2 rounded-full border border-nuit/15 px-4 text-sm font-semibold text-nuit"
      >
        Installer l'application
      </button>

      {showHelp && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setShowHelp(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-soft"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-bold text-nuit">Installer l'application</h3>

            {isIOS ? (
              <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-muted-foreground">
                <li>Appuyez sur le bouton Partager (le carré avec une flèche).</li>
                <li>Choisissez « Sur l'écran d'accueil ».</li>
                <li>Appuyez sur « Ajouter ».</li>
              </ol>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">
                Ouvrez ce site dans Chrome ou Edge, puis menu ⋮ →
                « Installer l'application » ou « Ajouter à l'écran d'accueil ».
              </p>
            )}

            <button
              onClick={() => setShowHelp(false)}
              className="mt-5 h-11 w-full rounded-full bg-orange font-semibold text-white"
            >
              Compris
            </button>
          </div>
        </div>
      )}
    </>
  );
}
