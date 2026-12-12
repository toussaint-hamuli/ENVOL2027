import { setAuthToken } from "./client/src/lib/queryClient";
import WorkerScanner from "./client/src/components/WorkerScanner";

import { useEffect, useState } from "react";
import { Link } from "wouter";
import { MessageCircle, Megaphone, ScanLine, ArrowLeft, Music } from "lucide-react";
import type { FormEvent } from "react";

type Worker = {
  id: number;
  nom: string;
  departements: string[];
};

type Membership = {
  id: number;
  name: string;
  role: string;
  chief_position: string;
};

type Announcement = {
  id: number;
  departmentId: number | null;
  title: string;
  content: string;
  author: string;
  createdAt: number;
  departmentName: string | null;
};
type WorkerMessage = {
  id: number;
  message: string;
  created_at: number;
  worker_name: string;
};
const DEPARTEMENTS = [
  "Évangélisation",
  "Intercession",
  "Chorale",
  "Balai culturel",
  "Protocole",
];

export default function EspaceOuvrier() {
  const [scanOuvert, setScanOuvert] = useState(false);
  const [telephone, setTelephone] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [departement, setDepartement] = useState("");
  const [ouvrier, setOuvrier] = useState<Worker | null>(null);
  const [jeton, setJeton] = useState("");
  const [erreur, setErreur] = useState("");
  const [chargement, setChargement] = useState(false);
  const [needsAdminLogin, setNeedsAdminLogin] = useState(false);
  const [adminUsername, setAdminUsername] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [vue, setVue] = useState<"accueil" | "chat">("accueil");

  const [appartenances, setAppartenances] = useState<Membership[]>([]);
  const [annonces, setAnnonces] = useState<Announcement[]>([]);
  const [nouvellesAnnonces, setNouvellesAnnonces] = useState<number[]>([]);
  const [titre, setTitre] = useState("");
  const [contenu, setContenu] = useState("");
  const [departementPublication, setDepartementPublication] = useState("");
  const [messages, setMessages] = useState<WorkerMessage[]>([]);
  const [nouveauMessage, setNouveauMessage] = useState("");
  const [envoiMessage, setEnvoiMessage] = useState(false);
  const [departementsDb, setDepartementsDb] = useState<{ id: number; name: string }[]>([]);
  const [choraleSongs, setChoraleSongs] = useState<any[]>([]);
  const [activiteFiltre, setActiviteFiltre] = useState("");
  const [choraleRepetitions, setChoraleRepetitions] = useState<any[]>([]);
  const [vueChorale, setVueChorale] = useState<"repertoire" | "repetitions" | "excuse">("repertoire");
  useEffect(() => {
    fetch("/api/public/departements")
      .then((r) => r.json())
      .then((d) => setDepartementsDb(Array.isArray(d) ? d : []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }, []);
  useEffect(() => {
    if (!appartenances.some((a) => ((a as any).departmentName === "Chorale" || (a as any).name === "Chorale"))) return;
    const headers = { Authorization: `Bearer ${jeton}` };
    fetch("/api/chorale/songs", { headers })
      .then((r) => r.json())
      .then((d) => setChoraleSongs(Array.isArray(d) ? d : []))
      .catch(() => {});
    fetch("/api/chorale/repetitions", { headers })
      .then((r) => r.json())
      .then((d) => setChoraleRepetitions(Array.isArray(d) ? d : []))
      .catch(() => {});
  }, [appartenances, jeton]);

  const estChorale = appartenances.some((a) => ((a as any).departmentName === "Chorale" || (a as any).name === "Chorale"));

  function marquerAnnoncesLues() {
    localStorage.setItem(
      "envol_annonces_vues",
      JSON.stringify(annonces.map((annonce) => annonce.id))
    );
    setNouvellesAnnonces([]);
  }

  async function chargerAnnonces(token: string) {
    const reponse = await fetch("/api/ouvriers/annonces", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const resultat = await reponse.json();


    if (!reponse.ok) {
      throw new Error(resultat.message || "Impossible de charger les annonces.");
    }

    const cleVues = "envol_annonces_vues";
      const brutVues = localStorage.getItem(cleVues);
      const premierChargement = brutVues === null;
      const annoncesVues: number[] = brutVues ? JSON.parse(brutVues) : [];

      const nouvelles = premierChargement
        ? []
        : resultat.filter(
            (annonce: Announcement) => !annoncesVues.includes(annonce.id)
          );

      setAnnonces(resultat);
      setNouvellesAnnonces(nouvelles.map((annonce: Announcement) => annonce.id));

      if (
        nouvelles.length > 0 &&
        "Notification" in window &&
        Notification.permission === "granted"
      ) {
        nouvelles.slice(0, 3).forEach((annonce: Announcement) => {
          new Notification("ENVOL 2027 — Nouvelle annonce", {
            body: annonce.title,
          });
        });
      }
  }
  async function chargerMessages(token: string) {
  const reponse = await fetch("/api/ouvriers/messages", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const resultat = await reponse.json();

  if (!reponse.ok) {
    throw new Error(
      resultat.message || "Impossible de charger les messages."
    );
  }

  setMessages(resultat);
}
  // Restauration de session au chargement
  useEffect(() => {
    const token = localStorage.getItem("envol_ouvrier_token");
    if (!token) return;
    setJeton(token);
          fetch("/api/ouvriers/profil", {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then(async (r) => {
          if (r.status === 401) {
            localStorage.removeItem("envol_ouvrier_token");
            setJeton("");
            return;
          }
          if (!r.ok) return;
          const profil = await r.json();
          setOuvrier(profil.ouvrier);
          setAppartenances(profil.departements || []);
          await chargerAnnonces(token);
          await chargerMessages(token);
        })
        .catch(() => {});
  }, []);

  async function seConnecter(e: FormEvent) {
    e.preventDefault();
    setErreur("");
    setChargement(true);

    try {
      const reponse = await fetch("/api/ouvriers/connexion", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          telephone,
          motDePasse,
          departement,
        }),
      });

      const resultat = await reponse.json();

      if (resultat.requiresAdminLogin) {
        setNeedsAdminLogin(true);
        return;
      }

      if (!reponse.ok) {
        throw new Error(resultat.message || "Connexion impossible.");
      }

      if (!resultat.token || !resultat.ouvrier) {
        throw new Error("Réponse du serveur incomplète.");
      }

      const token = resultat.token;

      setJeton(token);
      localStorage.setItem("envol_ouvrier_token", token);
      window.scrollTo(0, 0);
      setOuvrier(resultat.ouvrier);
      setMotDePasse("");

      // Récupération des rôles et des départements autorisés.
      const profilReponse = await fetch("/api/ouvriers/profil", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const profil = await profilReponse.json();

      if (!profilReponse.ok) {
        throw new Error(profil.message || "Impossible de charger le profil.");
      }

      setAppartenances(profil.departements || []);

      // Chargement des annonces accessibles.
      await chargerAnnonces(token);
      await chargerMessages(token);
      const premierResponsable = (profil.departements || []).find(
        (d: Membership) =>
          d.role === "responsable" &&
          ["principal", "adjoint"].includes(d.chief_position)
      );

      if (premierResponsable) {
        setDepartementPublication(String(premierResponsable.id));
      }
    } catch (error) {
      setErreur(
        error instanceof Error ? error.message : "Une erreur est survenue."
      );
    } finally {
      setChargement(false);
    }
  }

  async function seConnecterAdmin(e: FormEvent) {
    e.preventDefault();
    setErreur("");
    setChargement(true);

    try {
      const reponse = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: adminUsername,
          password: adminPassword,
        }),
      });

      const resultat = await reponse.json();

      if (!reponse.ok) {
        throw new Error(resultat.message || "Identifiants administrateur incorrects.");
      }

      setAuthToken(resultat.token);
      window.location.hash = "#/admin";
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

  async function publierAnnonce(e: FormEvent) {
    e.preventDefault();
    setErreur("");

    if (!departementPublication || !titre.trim() || !contenu.trim()) {
      setErreur("Remplis tous les champs de l'annonce.");
      return;
    }

    setChargement(true);

    try {
      const reponse = await fetch("/api/ouvriers/annonces", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jeton}`,
        },
        body: JSON.stringify({
          departmentId: Number(departementPublication),
          title: titre,
          content: contenu,
        }),
      });

      const resultat = await reponse.json();

      if (!reponse.ok) {
        throw new Error(resultat.message || "Publication impossible.");
      }

      setTitre("");
      setContenu("");

      await chargerAnnonces(jeton);
    } catch (error) {
      setErreur(
        error instanceof Error ? error.message : "Erreur de publication."
      );
    } finally {
      setChargement(false);
    }
  }
  
  async function envoyerMessage(e: FormEvent) {
  e.preventDefault();
  setErreur("");

  if (!nouveauMessage.trim()) {
    setErreur("Écris un message avant de l'envoyer.");
    return;
  }

  setEnvoiMessage(true);

  try {
    const reponse = await fetch("/api/ouvriers/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${jeton}`,
      },
      body: JSON.stringify({
        message: nouveauMessage.trim(),
      }),
    });

    const resultat = await reponse.json();

    if (!reponse.ok) {
      throw new Error(resultat.message || "Envoi impossible.");
    }

    setNouveauMessage("");
    await chargerMessages(jeton);
  } catch (error) {
    setErreur(
      error instanceof Error
        ? error.message
        : "Erreur lors de l'envoi."
    );
  } finally {
    setEnvoiMessage(false);
  }
}

  async function seDeconnecter() {
    setChargement(true);
    setErreur("");

    try {
      if (jeton) {
        const reponse = await fetch("/api/ouvriers/deconnexion", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${jeton}`,
          },
        });

        if (!reponse.ok) {
          throw new Error("La déconnexion serveur a échoué.");
        }
      }
    } catch (error) {
      setErreur(
        error instanceof Error ? error.message : "Erreur de déconnexion."
      );
    } finally {
      setOuvrier(null);
      setJeton("");
      setTelephone("");
      setMotDePasse("");
      setDepartement("");
      setAppartenances([]);
      setAnnonces([]);
      setMessages([]);
      setNouveauMessage("");
      setTitre("");
      setContenu("");
      setDepartementPublication("");
      setChargement(false);
    }
  }

  const departementsResponsables = appartenances.filter(
    (d) =>
      d.role === "responsable" &&
      ["principal", "adjoint"].includes(d.chief_position)
  );

  function afficherDate(timestamp: number) {
    return new Date(timestamp).toLocaleString("fr-FR");
  }

    const estChef = appartenances.some(
    (m: Membership) =>
      String(m.role || "").toLowerCase().includes("chef") ||
      String(m.chief_position || "").trim() !== ""
  );

return (
    <main className="min-h-screen bg-nuit px-4 py-8 text-white">
      <div className="mx-auto max-w-2xl">
        <header className="mb-8 text-center">
          <h1 className="text-3xl font-bold">
            Espace Ouvrier
          </h1>

          <p className="mt-2 text-orange-400">
            Jeunesse au Seuil de la Vie
          </p>

          <p className="text-sm text-gray-300">
            Église Gloire de Dieu
          </p>
        </header>

        {!ouvrier ? (
          <section className="rounded-2xl bg-white p-6 text-gray-900 shadow-xl">
            <h2 className="mb-2 text-xl font-bold">
              Connexion
            </h2>

            <p className="mb-6 text-sm text-gray-600">
              Connecte-toi avec les informations de ton compte ouvrier.
            </p>

            <form onSubmit={seConnecter} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium">
                  Numéro de téléphone
                </label>

                <input
                  type="tel"
                  value={telephone}
                  onChange={(e) => setTelephone(e.target.value)}
                  required
                  className="w-full rounded-lg border p-3"
                  placeholder="Ton numéro WhatsApp"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  Mot de passe
                </label>

                <input
                  type="password"
                  value={motDePasse}
                  onChange={(e) => setMotDePasse(e.target.value)}
                  required
                  className="w-full rounded-lg border p-3"
                  placeholder="Ton mot de passe"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  Département
                </label>

                <select
                  value={departement}
                  onChange={(e) => setDepartement(e.target.value)}
                  
                  className="w-full rounded-lg border bg-white p-3"
                >
                  <option value="">Choisir un département</option>

                  {departementsDb.map((d) => (
                    <option key={d.id} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              {erreur && (
                <p className="rounded-lg bg-red-100 p-3 text-sm text-red-700">
                  {erreur}
                </p>
              )}

              {needsAdminLogin && (
              <div className="rounded-xl border border-orange-200 bg-orange-50 p-4">
                <h3 className="mb-3 font-bold text-orange-700">
                  Deuxième authentification administrateur
                </h3>

                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block text-sm font-medium">
                      Identifiant administrateur
                    </label>
                    <input
                      value={adminUsername}
                      onChange={(e) => setAdminUsername(e.target.value)}
                      required
                      className="w-full rounded-lg border p-3"
                      placeholder="Identifiant administrateur"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium">
                      Mot de passe administrateur
                    </label>
                    <input
                      type="password"
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      required
                      className="w-full rounded-lg border p-3"
                      placeholder="Mot de passe administrateur"
                    />
                  </div>

                  <button
                    type="button" onClick={(e) => seConnecterAdmin(e)}
                    disabled={chargement}
                    className="w-full rounded-lg bg-orange-600 p-3 font-bold text-white"
                  >
                    Accéder à l’administration
                  </button>
                </div>
              </div>
            )}

              <button
                type="submit"
                disabled={chargement}
                style={{
                  width: "100%",
                  backgroundColor: "#f97316",
                  color: "#ffffff",
                  padding: "14px",
                  fontSize: "18px",
                  fontWeight: "bold",
                  border: "none",
                  borderRadius: "10px",
                  cursor: "pointer",
                }}
              >
                Se connecter
              </button>
              <a href="#/participer" className="mt-4 block text-center text-sm font-semibold text-orange-600 underline">
    Pas encore ouvrier ? S'inscrire
  </a>
</form>
          </section>
        ) : (
          <div className="space-y-6">
            <section className="rounded-2xl bg-white p-6 text-gray-900 shadow-xl">
              <div
                data-worker-profile="true"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 14,
                  marginBottom: 18,
                  paddingBottom: 16,
                  borderBottom: "1px solid #e2e8f0"
                }}
              >
                <div style={{
                  width: 64,
                  height: 64,
                  flexShrink: 0,
                  borderRadius: 20,
                  background: "#fff7ed",
                  color: "#ea580c",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  border: "1px solid #fed7aa"
                }}>
                  <svg
                    width="34" height="34" viewBox="0 0 24 24"
                    fill="none" stroke="currentColor" strokeWidth="1.8"
                    strokeLinecap="round" strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="8" r="4" />
                    <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
                  </svg>
                </div>
                <div>
                  <p style={{
                    margin: 0,
                    fontSize: 12,
                    fontWeight: 700,
                    letterSpacing: 1,
                    color: "#64748b",
                    textTransform: "uppercase"
                  }}>Mon profil ouvrier</p>
                  <p style={{
                    margin: "5px 0 0",
                    fontSize: 16,
                    fontWeight: 800,
                    color: "#0f172a"
                  }}>{ouvrier.nom}</p>
                  <p style={{
                    margin: "4px 0 0",
                    fontSize: 13,
                    color: "#9a3412"
                  }}>{departement}</p>
                </div>
              </div>
              <h2 className="text-2xl font-bold">
                Bienvenue, {ouvrier.nom}
              </h2>

              <p className="mt-2 text-gray-600">
                Département sélectionné : {departement}
              </p>

              <h3 className="mb-3 mt-6 font-bold">
                Tes départements autorisés
              </h3>

              <ul className="space-y-2">
                {appartenances.some((a) => ((a as any).departmentName === "Chorale" || (a as any).name === "Chorale")) && (
        <section style={{
          marginBottom: 32,
          borderRadius: 24,
          overflow: "hidden",
          border: "1px solid #e5e7eb",
          background: "#ffffff",
          boxShadow: "0 10px 30px rgba(0,0,0,0.08)",
        }}>
          <div style={{
            background: "linear-gradient(90deg, #4f46e5, #7c3aed, #c026d3)",
            padding: "20px 24px",
            color: "#ffffff",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <span style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: 44,
                height: 44,
                borderRadius: 16,
                background: "rgba(255,255,255,0.2)",
              }}>
                <Music aria-hidden="true" size={24} />
              </span>
              <div>
                <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Chorale</h2>
                <p style={{ margin: "4px 0 0", fontSize: 13, color: "rgba(255,255,255,0.85)" }}>
                  Répertoire, répétitions et absences
                </p>
              </div>
            </div>
          </div>
          <div style={{ padding: 20 }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {([["repertoire", "Répertoire"], ["repetitions", "Répétitions"], ["excuse", "Excuse d’absence"]] as const).map(([cle, label]) => (
                <button
                  key={cle}
                  type="button"
                  onClick={() => setVueChorale(cle)}
                  style={{
                    borderRadius: 999,
                    padding: "8px 16px",
                    fontSize: 14,
                    fontWeight: 700,
                    border: "none",
                    cursor: "pointer",
                    background: vueChorale === cle ? "#4f46e5" : "#f1f5f9",
                    color: vueChorale === cle ? "#ffffff" : "#334155",
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
            {vueChorale === "repertoire" && (
              <div style={{ marginTop: 20, display: "flex", flexDirection: "column", gap: 12 }}>
                <select
                    style={{
                      padding: "10px 12px",
                      borderRadius: 12,
                      border: "1px solid #e5e7eb",
                      background: "#ffffff",
                      fontSize: 14,
                      color: "#0f172a",
                    }}
                    value={activiteFiltre}
                    onChange={(e) => setActiviteFiltre(e.target.value)}
                  >
                    <option value="">Toutes les activités</option>
                    {Array.from(new Set(choraleSongs.map((s2: any) => s2.activity_titre || "Sans activité"))).map((act) => (
                      <option key={act} value={act}>{act}</option>
                    ))}
                  </select>
                  {choraleSongs.filter((song: any) => !activiteFiltre || (song.activity_titre || "Sans activité") === activiteFiltre).map((song) => (
                  <div key={song.id} style={{
                    borderRadius: 16,
                    border: "1px solid #e5e7eb",
                    background: "#f8fafc",
                    padding: 16,
                  }}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                      <div>
                        <p style={{ margin: 0, fontWeight: 700, color: "#0f172a" }}>{song.titre}</p>
                        <p style={{ margin: "4px 0 0", fontSize: 13, color: "#475569" }}>
                          {song.artiste || "Artiste non renseigné"}
                        </p>
                      </div>
                      {song.tonalite && (
                        <span style={{
                          borderRadius: 999,
                          background: "#e0e7ff",
                          color: "#4338ca",
                          padding: "4px 12px",
                          fontSize: 12,
                          fontWeight: 700,
                        }}>
                          {song.tonalite}
                        </span>
                      )}
                    </div>
                    <div style={{ marginTop: 12, display: "flex", gap: 16 }}>
                      {song.audioUrl && (
                        <a href={song.audioUrl} target="_blank" rel="noreferrer" style={{ color: "#4f46e5", fontWeight: 700, fontSize: 13 }}>
                          Écouter
                        </a>
                      )}
                      {song.parolesUrl && (
                        <a href={song.parolesUrl} target="_blank" rel="noreferrer" style={{ color: "#4f46e5", fontWeight: 700, fontSize: 13 }}>
                          Paroles
                        </a>
                      )}
                    </div>
                  </div>
                ))}
                {choraleSongs.filter((song: any) => !activiteFiltre || (song.activity_titre || "Sans activité") === activiteFiltre).length === 0 && (
                  <p style={{ margin: 0, color: "#475569", fontSize: 14 }}>Aucun chant pour le moment.</p>
                )}
              </div>
            )}
            {vueChorale === "repetitions" && (
              <div style={{ marginTop: 20, display: "flex", flexDirection: "column", gap: 12 }}>
                {choraleRepetitions.map((rep) => (
                  <div key={rep.id} style={{
                    borderRadius: 16,
                    border: "1px solid #e5e7eb",
                    background: "#f8fafc",
                    padding: 16,
                  }}>
                    <p style={{ margin: 0, fontWeight: 700, color: "#0f172a" }}>{rep.titre}</p>
                    <p style={{ margin: "4px 0 0", fontSize: 13, color: "#475569" }}>
                      {rep.date} {rep.heure ? `à ${rep.heure}` : ""} — {rep.lieu || "Lieu non renseigné"}
                    </p>
                  </div>
                ))}
                {choraleRepetitions.length === 0 && (
                  <p style={{ margin: 0, color: "#475569", fontSize: 14 }}>Aucune répétition programmée.</p>
                )}
              </div>
            )}
            {vueChorale === "excuse" && (
              <div style={{
                marginTop: 20,
                borderRadius: 16,
                border: "1px solid #fcd34d",
                background: "#fffbeb",
                padding: 16,
              }}>
                <p style={{ margin: 0, fontSize: 14, color: "#92400e" }}>
                  Pour toute excuse d’absence, contactez un responsable de la chorale.
                </p>
              </div>
            )}
          </div>
        </section>
      )}
      {appartenances.map((d) => (
                  <li
                    key={d.id}
                    className="rounded-lg bg-gray-100 p-3"
                  >
                    <strong>{d.name}</strong>
                    <p className="text-sm text-gray-600">
                      {d.role === "responsable"
                        ? `Responsable (${d.chief_position})`
                        : "Ouvrier"}
                    </p>
                  </li>
                ))}
              </ul>
            </section>

            <section
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                gap: 20,
                marginTop: 24,
                marginBottom: 28,
                padding: "8px 0"
              }}
            >
              <button
                type="button"
                onClick={() => setVue("chat")}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "flex-start",
                  gap: 14,
                  padding: 20,
                  minHeight: 145,
                  background: "#ffffff",
                  color: "#0f172a",
                  border: "1px solid #e2e8f0",
                  borderRadius: 22,
                  boxShadow: "0 8px 24px rgba(0,0,0,0.10)",
                  cursor: "pointer",
                  textAlign: "left"
                }}
              >
                <span style={{
                  width: 52,
                  height: 52,
                  borderRadius: 16,
                  background: "#fff7ed",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center"
                }}>
                  <MessageCircle aria-hidden="true" size={28} strokeWidth={2.2} style={{ width: 28, height: 28, minWidth: 28, color: "#ea580c", display: "block", opacity: 1, visibility: "visible" }} />
                </span>
                <span>
                  <span className="block text-lg font-bold text-gray-900">Messages</span>
                  <span className="block text-sm text-gray-500">Discussion entre ouvriers</span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => document.getElementById("annonces")?.scrollIntoView({ behavior: "smooth" })}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "flex-start",
                  gap: 14,
                  padding: 20,
                  minHeight: 145,
                  background: "#ffffff",
                  color: "#0f172a",
                  border: "1px solid #e2e8f0",
                  borderRadius: 22,
                  boxShadow: "0 8px 24px rgba(0,0,0,0.10)",
                  cursor: "pointer",
                  textAlign: "left"
                }}
              >
                <span style={{
                  width: 52,
                  height: 52,
                  borderRadius: 16,
                  background: "#eff6ff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center"
                }}>
                  <Megaphone aria-hidden="true" size={28} strokeWidth={2.2} style={{ width: 28, height: 28, minWidth: 28, color: "#2563eb", display: "block", opacity: 1, visibility: "visible" }} />
                </span>
                <span>
                  <span className="block text-lg font-bold text-gray-900">Annonces</span>
                  <span className="block text-sm text-gray-500">Informations du département</span>
                </span>
              </button>

              {!estChorale && (
              <>
              <button type="button"
                onClick={() => setScanOuvert(true)}
                className="col-span-2 flex items-center gap-4 rounded-3xl bg-nuit p-6 text-white shadow-xl transition active:scale-[0.98]"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10">
                  <ScanLine aria-hidden="true" size={28} strokeWidth={2.2} style={{ width: 28, height: 28, minWidth: 28, color: "#fb923c", display: "block", opacity: 1, visibility: "visible" }} />
                </span>
                <span>
                  <span className="block text-lg font-bold">Scanner un billet</span>
                  <span className="block text-sm text-white/70">Ouvrir la camera et enregistrer les presences</span>
                </span>
              </button>
            {scanOuvert && (
              <WorkerScanner
                token={jeton}
                onClose={() => setScanOuvert(false)}
              />
              )}
              </>
            )}

            </section>

            {vue === "chat" && (
            <section id="discussion" className="rounded-2xl bg-white p-6 text-gray-900 shadow-xl">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setVue("accueil")}
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-100"
                    aria-label="Retour"
                  >
                    <ArrowLeft aria-hidden="true" size={28} strokeWidth={2.2} style={{ width: 28, height: 28, minWidth: 28, color: "#334155", display: "block", opacity: 1, visibility: "visible" }} />
                  </button>
                  <h2 className="text-xl font-bold">Discussion générale</h2>
                </div>
              
                  <button
                    type="button"
                    onClick={() => chargerMessages(jeton)}
                    className="rounded-lg bg-gray-100 px-3 py-2 text-sm font-medium"
                  >
                    Actualiser
                  </button>
                </div>
              
                <p className="mb-4 text-sm text-gray-600">
                  Tous les ouvriers peuvent participer à cette discussion.
                </p>
              
                <div className="mb-5 max-h-96 space-y-3 overflow-y-auto rounded-xl bg-gray-100 p-3">
                  {messages.length === 0 ? (
                    <p className="p-3 text-center text-sm text-gray-500">
                      Aucun message pour le moment.
                    </p>
                  ) : (
                    messages.map((m) => (
                      <article
                        key={m.id}
                        className="rounded-lg bg-white p-3 shadow-sm"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <strong className="text-sm text-orange-700">
                            {m.worker_name}
                          </strong>
              
                          <span className="text-xs text-gray-400">
                            {afficherDate(m.created_at)}
                          </span>
                        </div>
              
                        <p className="mt-2 whitespace-pre-wrap break-words text-gray-800">
                          {m.message}
                        </p>
                      </article>
                    ))
                  )}
                </div>
              
                <form onSubmit={envoyerMessage} className="space-y-3">
                  <textarea
                    value={nouveauMessage}
                    onChange={(e) => setNouveauMessage(e.target.value)}
                    maxLength={2000}
                    rows={3}
                    required
                    placeholder="Écris ton message..."
                    className="w-full rounded-lg border p-3 text-gray-900"
                  />
              
                  <button
                    type="submit"
                    disabled={envoiMessage || !nouveauMessage.trim()}
                    className="w-full rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 p-3 font-bold text-white shadow-lg shadow-orange-500/30 transition hover:brightness-110 active:scale-[0.99] disabled:opacity-50"
                  >
                    {envoiMessage ? "Envoi..." : "Envoyer le message"}
                  </button>
                </form>
              </section>
            )}

            {departementsResponsables.length > 0 && (
              <section id="annonces" className="rounded-2xl bg-white p-6 text-gray-900 shadow-xl">
              {nouvellesAnnonces.length > 0 ? (
                <button
                  type="button"
                  onClick={marquerAnnoncesLues}
                  className="mb-4 rounded-full bg-emerald-600 px-4 py-2 text-sm font-semibold text-white"
                >
                  Marquer {nouvellesAnnonces.length} nouvelle(s) annonce(s) comme lue(s)
                </button>
              ) : null}
                <h2 className="mb-4 text-xl font-bold">
                  Publier une annonce
                </h2>

                <form onSubmit={publierAnnonce} className="space-y-4">
                  <div>
                    <label className="mb-1 block text-sm font-medium">
                      Département
                    </label>

                    <select
                      value={departementPublication}
                      onChange={(e) =>
                        setDepartementPublication(e.target.value)
                      }
                      required
                      className="w-full rounded-lg border bg-white p-3"
                    >
                      {departementsResponsables.map((d) => (
                        <option key={d.id} value={String(d.id)}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium">
                      Titre
                    </label>

                    <input
                      value={titre}
                      onChange={(e) => setTitre(e.target.value)}
                      required
                      maxLength={120}
                      className="w-full rounded-lg border p-3"
                      placeholder="Titre de l'annonce"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium">
                      Message
                    </label>

                    <textarea
                      value={contenu}
                      onChange={(e) => setContenu(e.target.value)}
                      required
                      maxLength={5000}
                      rows={5}
                      className="w-full rounded-lg border p-3"
                      placeholder="Écris ton annonce ici..."
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={chargement}
                    className="w-full rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 p-3 font-bold text-white shadow-lg shadow-orange-500/30 transition hover:brightness-110 active:scale-[0.99] disabled:opacity-50"
                  >
                    {chargement ? "Publication..." : "Publier l'annonce"}
                  </button>
                </form>
              </section>
            )}

            <section className="rounded-2xl bg-white p-6 text-gray-900 shadow-xl">
              <h2 className="mb-5 text-xl font-bold">
                Annonces et informations
              </h2>

              {annonces.length === 0 ? (
                <p className="rounded-lg bg-gray-100 p-4 text-gray-600">
                  Aucune annonce pour le moment.
                </p>
              ) : (
                <div className="space-y-4">
                  {annonces.map((annonce) => (
                    <article
                      key={annonce.id}
                      className="rounded-xl border border-gray-200 p-4"
                    >
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-orange-800">
                          {annonce.departmentName || "Annonce générale"}
                        </span>

                        <span className="text-xs text-gray-500">
                          {afficherDate(annonce.createdAt)}
                        </span>
                      </div>

                      <h3 className="text-lg font-bold">
                        {annonce.title}
                      </h3>

                      <p className="mt-2 whitespace-pre-wrap text-gray-700">
                        {annonce.content}
                      </p>

                      <p className="mt-3 text-xs text-gray-500">
                        Publié par : {annonce.author}
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </section>

            {estChef && (
              <Link
                href="/chef"
                className="mb-3 block rounded-lg bg-emerald-600 p-3 text-center font-bold text-white"
              >
                Espace chef
              </Link>
            )}
            <button
              onClick={seDeconnecter}
              disabled={chargement}
              className="w-full rounded-lg bg-gray-800 p-3 font-bold text-white disabled:opacity-50"
            >
              {chargement ? "Déconnexion..." : "Se déconnecter"}
            </button>
          </div>
        )}

        {erreur && ouvrier && (
          <p className="mt-4 rounded-lg bg-red-100 p-3 text-sm text-red-700">
            {erreur}
          </p>
        )}

        <footer className="mt-8 text-center text-xs text-gray-400">
          ENVOL 2027 — Prendre son envol
        </footer>
      </div>
    </main>
  );
}
