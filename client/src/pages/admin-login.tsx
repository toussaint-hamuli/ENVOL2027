import { useState, type FormEvent } from "react";
import { useLocation } from "wouter";

export default function AdminLoginPage() {
  const [, navigate] = useLocation();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [erreur, setErreur] = useState("");
  const [chargement, setChargement] = useState(false);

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

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-900 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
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
    </div>
  );
}
