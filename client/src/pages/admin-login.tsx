import { useEffect, useState, type FormEvent } from "react";
import { useLocation } from "wouter";

export default function AdminLoginPage() {
  useEffect(() => {
    const lien = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
    const ancien = lien?.href;

    if (lien) {
      lien.href = "/admin-manifest.webmanifest";
    }

    return () => {
      if (lien && ancien) {
        lien.href = ancien;
      }
    };
  }, []);

  const [, navigate] = useLocation();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [erreur, setErreur] = useState("");
  const [chargement, setChargement] = useState(false);

  const [motDePasseActuel, setMotDePasseActuel] = useState("");
  const [nouveauMotDePasse, setNouveauMotDePasse] = useState("");
  const [confirmationMotDePasse, setConfirmationMotDePasse] = useState("");
  const [messageMotDePasse, setMessageMotDePasse] = useState("");
  const [erreurMotDePasse, setErreurMotDePasse] = useState("");
  const [chargementMotDePasse, setChargementMotDePasse] = useState(false);
  const [afficherChangement, setAfficherChangement] = useState(false);

  async function seConnecter(e: FormEvent) {
    e.preventDefault();
    setErreur("");
    setChargement(true);

    try {
      const reponse = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      const resultat = await reponse.json();

      if (!reponse.ok) {
        throw new Error(resultat.message || "Identifiants administrateur incorrects.");
      }

      if (resultat.token) {
        localStorage.setItem("admin_token", resultat.token);
      }

      navigate("/admin");
    } catch (error) {
      setErreur(
        error instanceof Error
          ? error.message
          : "Erreur lors de la connexion administrateur."
      );
    } finally {
      setChargement(false);
    }
  }

  async function changerMotDePasse(e: FormEvent) {
    e.preventDefault();
    setMessageMotDePasse("");
    setErreurMotDePasse("");

    if (nouveauMotDePasse !== confirmationMotDePasse) {
      setErreurMotDePasse("Les deux nouveaux mots de passe ne sont pas identiques.");
      return;
    }

    setChargementMotDePasse(true);

    try {
      const token = localStorage.getItem("admin_token");

      if (!token) {
        throw new Error("Connecte-toi d’abord comme administrateur.");
      }

      const reponse = await fetch("/api/admin/password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          current: motDePasseActuel,
          next: nouveauMotDePasse,
        }),
      });

      const resultat = await reponse.json();

      if (!reponse.ok) {
        throw new Error(resultat.message || "Impossible de changer le mot de passe.");
      }

      setMessageMotDePasse("Mot de passe administrateur changé avec succès.");
      setMotDePasseActuel("");
      setNouveauMotDePasse("");
      setConfirmationMotDePasse("");
    } catch (error) {
      setErreurMotDePasse(
        error instanceof Error
          ? error.message
          : "Erreur lors du changement du mot de passe."
      );
    } finally {
      setChargementMotDePasse(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-900 p-4">
      <div className="mx-auto max-w-md space-y-6 py-8">
        <div className="rounded-2xl bg-white p-6 shadow-xl">
          <h1 className="mb-2 text-center text-2xl font-bold text-slate-900">
            Administration ENVOL 2027
          </h1>
          <p className="mb-6 text-center text-sm text-slate-600">
            Connecte-toi avec ton identifiant et ton mot de passe administrateur.
          </p>

          <form onSubmit={seConnecter} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-700">
                Identifiant administrateur
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-300 p-3"
                placeholder="admin"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-700">
                Mot de passe administrateur
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-300 p-3"
                placeholder="Ton mot de passe"
              />
            </div>

            {erreur && (
              <div className="rounded-lg bg-red-100 p-3 text-sm text-red-700">
                {erreur}
              </div>
            )}

            <button
              type="submit"
              disabled={chargement}
              style={{
                width: "100%",
                backgroundColor: "#ea580c",
                color: "#ffffff",
                padding: "12px",
                borderRadius: "8px",
                fontWeight: "700",
                border: "none",
                opacity: chargement ? 0.6 : 1,
              }}
            >
              {chargement ? "Connexion..." : "Se connecter"}
            </button>
          </form>
        </div>

        {afficherChangement ? (
        <div className="rounded-2xl bg-white p-6 shadow-xl">
          <h2 className="mb-2 text-center text-xl font-bold text-slate-900">
            Changer le mot de passe administrateur
          </h2>
          <p className="mb-6 text-center text-sm text-slate-600">
            Connecte-toi d’abord, puis change ton mot de passe ici.
          </p>

          <form onSubmit={changerMotDePasse} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-700">
                Mot de passe actuel
              </label>
              <input
                type="password"
                value={motDePasseActuel}
                onChange={(e) => setMotDePasseActuel(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-300 p-3"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-700">
                Nouveau mot de passe
              </label>
              <input
                type="password"
                value={nouveauMotDePasse}
                onChange={(e) => setNouveauMotDePasse(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-300 p-3"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-700">
                Confirmer le nouveau mot de passe
              </label>
              <input
                type="password"
                value={confirmationMotDePasse}
                onChange={(e) => setConfirmationMotDePasse(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-300 p-3"
              />
            </div>

            {messageMotDePasse && (
              <div className="rounded-lg bg-green-100 p-3 text-sm text-green-700">
                {messageMotDePasse}
              </div>
            )}

            {erreurMotDePasse && (
              <div className="rounded-lg bg-red-100 p-3 text-sm text-red-700">
                {erreurMotDePasse}
              </div>
            )}

            <button
              type="submit"
              disabled={chargementMotDePasse}
              style={{
                width: "100%",
                backgroundColor: "#0f766e",
                color: "#ffffff",
                padding: "12px",
                borderRadius: "8px",
                fontWeight: "700",
                border: "none",
                opacity: chargementMotDePasse ? 0.6 : 1,
              }}
            >
              {chargementMotDePasse ? "Changement..." : "Changer le mot de passe"}
            </button>
          </form>
        </div>
        ) : (
          <div className="text-center">
            <button
              type="button"
              onClick={() => setAfficherChangement(true)}
              style={{
                background: "none",
                border: "none",
                color: "#ea580c",
                fontWeight: "600",
                fontSize: "14px",
                cursor: "pointer",
                textDecoration: "underline",
              }}
            >
              Changer le mot de passe administrateur
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
