import { useEffect, useState } from "react";
import WorkerScanner from "../components/WorkerScanner";

type WorkerRow = {
  id: number;
  nom: string;
  whatsapp: string;
  departement: string;
  statut: string;
};

export default function ChefPage() {
  const [form, setForm] = useState({
    nom: "",
    departement: "",
    code: "",
  });
  const [newWorker, setNewWorker] = useState({
    nom: "",
    whatsapp: "",
  });
  const [token, setToken] = useState("");
  const [chef, setChef] = useState<any>(null);
  const estPrincipal = (chef?.departments || []).some((d: any) => String(d.chief_position || "").trim() === "Chef principal");
  const estChorale = (chef?.departments || []).some((d: any) => String(d.name || "").trim() === "Chorale");
  const [choraleSongs, setChoraleSongs] = useState<any[]>([]);
  const [choraleActivities, setChoraleActivities] = useState<any[]>([]);
  const [choraleRepetitions, setChoraleRepetitions] = useState<any[]>([]);
  const [choraleAcces, setChoraleAcces] = useState<any[]>([]);
  const [nouveauChant, setNouveauChant] = useState({ titre: "", activityId: "", artiste: "", tonalite: "", audioUrl: "", parolesUrl: "", intervenants: "" });
  const [nouvelleRepetition, setNouvelleRepetition] = useState({ titre: "", date: "", heure: "", lieu: "" });
  const [nouvelAcces, setNouvelAcces] = useState({ workerId: "", peutAnnoncer: false, peutRepertoire: false, peutAppel: false });
  const [photo, setPhoto] = useState("");
  const [team, setTeam] = useState<WorkerRow[]>([]);
  const [checked, setChecked] = useState<number[]>([]);
  const [online, setOnline] = useState(
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  const [syncStatus, setSyncStatus] = useState("");

  useEffect(() => {
    const sauvegarde = localStorage.getItem("envol_appel_checked");

    if (sauvegarde) {
      try {
        const ids = JSON.parse(sauvegarde);

        if (Array.isArray(ids)) {
          setChecked(ids);
        }
      } catch {}
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(
      "envol_appel_checked",
      JSON.stringify(checked)
    );
  }, [checked]);

  useEffect(() => {
        const t = localStorage.getItem("envol_chef_token") || localStorage.getItem("envol_ouvrier_token");
    if (!t) return;
    setToken(t);
    setPhoto(localStorage.getItem("envol_chef_photo") || "");
    (async () => {
      try {
        let utilisateur: any = null;
        try {
          utilisateur = JSON.parse(localStorage.getItem("envol_chef_user") || "null");
        } catch {}
        if (!utilisateur) {
          const profil = await fetch("/api/ouvriers/profil", {
            headers: { Authorization: "Bearer " + t },
          });
          if (profil.ok) {
            const p = await profil.json();
            const deps = p.departements || [];
            utilisateur = {
              id: p.ouvrier?.id,
              nom: p.ouvrier?.nom,
              departement: deps[0]?.name || "",
              departments: deps,
            };
            localStorage.setItem("envol_chef_user", JSON.stringify(utilisateur));
          }
        }
        if (utilisateur) setChef(utilisateur);
        await charger(t);
        await chargerAnnonces(t);
      } catch {
        localStorage.removeItem("envol_chef_token");
        localStorage.removeItem("envol_chef_user");
        localStorage.removeItem("envol_chef_photo");
        setToken("");
        setChef(null);
        setTeam([]);
      }
    })();
  }, []);


  useEffect(() => {
    if (!token || !estChorale) return;
    const headers = { Authorization: "Bearer " + token };
    fetch("/api/chorale/songs", { headers })
      .then((r) => r.json())
      .then((d) => setChoraleSongs(Array.isArray(d) ? d : []))
      .catch(() => {});
    fetch("/api/chorale/repetitions", { headers })
      .then((r) => r.json())
      .then((d) => setChoraleRepetitions(Array.isArray(d) ? d : []))
      .catch(() => {});
    fetch("/api/chorale/acces", { headers })
      .then((r) => r.json())
      .then((d) => setChoraleAcces(Array.isArray(d) ? d : []))
      .catch(() => {});
  fetch("/api/activities")
        .then((r) => r.json())
        .then((d) => setChoraleActivities(Array.isArray(d) ? d : []))
        .catch(() => {});
  }, [token, estChorale]);

  async function ajouterChant() {
    const reponse = await fetch("/api/chorale/songs", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
      body: JSON.stringify({ ...nouveauChant, activityId: nouveauChant.activityId ? Number(nouveauChant.activityId) : null }),
    });
    if (reponse.ok) {
      const chant = await reponse.json();
      setChoraleSongs([chant, ...choraleSongs]);
      setNouveauChant({ titre: "", activityId: "", artiste: "", tonalite: "", audioUrl: "", parolesUrl: "", intervenants: "" });
    }
  }

  async function ajouterRepetition() {
    const reponse = await fetch("/api/chorale/repetitions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
      body: JSON.stringify(nouvelleRepetition),
    });
    if (reponse.ok) {
      const repetition = await reponse.json();
      setChoraleRepetitions([repetition, ...choraleRepetitions]);
      setNouvelleRepetition({ titre: "", date: "", heure: "", lieu: "" });
    }
  }

  async function accorderAcces() {
    const reponse = await fetch("/api/chorale/acces", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
      body: JSON.stringify({ ...nouvelAcces, workerId: Number(nouvelAcces.workerId) }),
    });
    if (reponse.ok) {
      const acces = await reponse.json();
      setChoraleAcces([acces, ...choraleAcces]);
      setNouvelAcces({ workerId: "", peutAnnoncer: false, peutRepertoire: false, peutAppel: false });
    }
  }

  useEffect(() => {
    const passerEnLigne = () => setOnline(true);
    const passerHorsLigne = () => setOnline(false);

    window.addEventListener("online", passerEnLigne);
    window.addEventListener("offline", passerHorsLigne);

    return () => {
      window.removeEventListener("online", passerEnLigne);
      window.removeEventListener("offline", passerHorsLigne);
    };
  }, []);

  async function synchroniserAppel() {
    if (!online || !token || checked.length === 0) {
      return;
    }

    setSyncStatus("Synchronisation…");

    try {
      const reponse = await fetch("/api/worker/appel/sauvegarder", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ checked }),
      });

      if (!reponse.ok) {
        throw new Error("Synchronisation impossible.");
      }

      setSyncStatus("Synchronisation terminée");
    } catch {
      setSyncStatus("Synchronisation en attente");
    }
  }

  useEffect(() => {
    if (!online || !token || checked.length === 0) {
      return;
    }

    const delai = setTimeout(() => {
      synchroniserAppel();
    }, 1500);

    return () => clearTimeout(delai);
  }, [online, token, checked]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [announcement, setAnnouncement] = useState({
    title: "",
    content: "",
  });
  const [announcements, setAnnouncements] = useState<any[]>([]);


  const field =
    "w-full rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-white placeholder:text-white/50";

  const isProtocole = Boolean(
    chef && String(chef.departement || "").toLowerCase() === "protocole"
  );

  async function connexion() {
    setMessage("");
    setBusy(true);

    try {
      const response = await fetch("/api/worker/login-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Connexion impossible.");
        return;
      }

      if (!data.isChef) {
        setMessage("Accès réservé aux chefs de département.");
        return;
      }

      setToken(data.token);
      localStorage.setItem("envol_chef_token", data.token);
      localStorage.setItem("envol_chef_user", JSON.stringify(data.worker));
      localStorage.setItem("envol_chef_photo", data.ouvrier?.photo || "");
      setPhoto(data.ouvrier?.photo || "");
      setChef(data.worker);
      await charger(data.token);
      await chargerAnnonces(data.token);
    } catch {
      setMessage("Impossible de contacter le serveur.");
    } finally {
      setBusy(false);
    }
  }

  async function charger(t: string) {
    const response = await fetch("/api/worker/team", {
      headers: { Authorization: "Bearer " + t },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Impossible de charger ton équipe.");
    }

    setTeam(Array.isArray(data) ? data : []);
    setChecked([]);
  }

  async function chargerAnnonces(t: string) {
    try {
      const response = await fetch("/api/ouvriers/annonces", {
        headers: { Authorization: "Bearer " + t },
      });

      const data = await response.json();

      if (response.ok) {
        setAnnouncements(Array.isArray(data) ? data : []);
      }
    } catch {
      setAnnouncements([]);
    }
  }

  async function publierAnnonce() {
    setMessage("");
    setBusy(true);

    try {
      const response = await fetch("/api/ouvriers/annonces", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          departmentId: (((chef?.departments || []).find((d: any) => String(d.chief_position || "").trim() !== "") || (chef?.departments || [])[0] || {}) as any).id,
          title: announcement.title,
          content: announcement.content,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Publication impossible.");
      }

      setAnnouncement({ title: "", content: "" });
      setMessage("Annonce publiée.");
      await chargerAnnonces(token);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Publication impossible."
      );
    } finally {
      setBusy(false);
    }
  }

  async function action(id: number, acte: "confirm" | "reject") {
    setMessage("");
    setBusy(true);

    try {
      const response = await fetch("/api/worker/" + acte + "/" + id, {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Action impossible.");
      }

      setMessage(
        acte === "confirm"
          ? "Compte ouvrier validé."
          : "Compte ouvrier refusé."
      );

      await charger(token);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Action impossible."
      );
    } finally {
      setBusy(false);
    }
  }

  async function ajouterOuvrier() {
    setMessage("");
    setBusy(true);

    try {
      const response = await fetch("/api/worker/team/add", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(newWorker),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Ajout impossible.");
      }

      setNewWorker({ nom: "", whatsapp: "" });
      setMessage("Ouvrier ajouté à la liste.");
      await charger(token);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Ajout impossible."
      );
    } finally {
      setBusy(false);
    }
  }

  async function exporterAppel() {
    if (exporting) return;

    setExporting(true);
    setMessage("");

    try {
      const response = await fetch(
        "/api/worker/appel/export?checked=" + checked.join(","),
        {
          headers: { Authorization: "Bearer " + token },
        }
      );

      if (!response.ok) {
        let text = "Export impossible.";

        try {
          const data = await response.json();
          text = data.message || text;
        } catch {}

        throw new Error(text);
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "appel-ouvriers.xlsx";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Export impossible."
      );
    } finally {
      setExporting(false);
    }
  }

  function toggleChecked(id: number) {
    setChecked((current) =>
      current.includes(id)
        ? current.filter((value) => value !== id)
        : [...current, id]
    );
  }

  const changerPhoto = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        setBusy(true);
        const response = await fetch("/api/worker/photo", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + token,
          },
          body: JSON.stringify({ dataUrl: reader.result }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Erreur");
        setPhoto(data.url);
      } catch (e: any) {
        setMessage(e.message);
      } finally {
        setBusy(false);
      }
    };
    reader.readAsDataURL(file);
  };

  function deconnexion() {
    localStorage.removeItem("envol_chef_token");
    localStorage.removeItem("envol_chef_user");
    localStorage.removeItem("envol_chef_photo");
    setToken("");
    setChef(null);
    setTeam([]);
    setChecked([]);
    setMessage("");
    setForm({ nom: "", departement: "", code: "" });
    setNewWorker({ nom: "", whatsapp: "" });
    setAnnouncement({ title: "", content: "" });
    setAnnouncements([]);
  }

  if (!token) {
    return (
      <div className="min-h-screen bg-nuit p-6 text-white">
        <div className="mx-auto max-w-md">
          <h1 className="mb-2 text-2xl font-bold">
            Espace chef de département
          </h1>
          <p className="mb-6 text-sm text-white/70">
            Connecte-toi avec ton nom, ton département et ton code privé.
          </p>

          <div className="space-y-3">
            <input
              className={field}
              placeholder="Nom"
              value={form.nom}
              onChange={(event) =>
                setForm({ ...form, nom: event.target.value })
              }
            />
            <input
              className={field}
              placeholder="Département"
              value={form.departement}
              onChange={(event) =>
                setForm({ ...form, departement: event.target.value })
              }
            />
            <input
              className={field}
              type="password"
              placeholder="Code privé"
              value={form.code}
              onChange={(event) =>
                setForm({ ...form, code: event.target.value })
              }
            />

            <button
              type="button"
              onClick={connexion}
              disabled={busy}
              className="w-full rounded-xl bg-amber-500 px-4 py-3 font-bold text-black disabled:opacity-60"
            >
              {busy ? "Connexion…" : "Se connecter"}
            </button>

            {message ? (
              <p className="rounded-xl border border-red-400/30 bg-red-500/10 p-3 text-sm text-red-200">
                {message}
              </p>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  const pending = team.filter((worker) => worker.statut !== "confirme");
  const confirmed = team.filter((worker) => worker.statut === "confirme");

  return (
    <div className="min-h-screen bg-nuit p-6 text-white">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">
              Tableau de bord — {chef?.departement}
            </h1>
            <p className="mt-1 text-sm text-white/70">
              {chef?.nom}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <label className="relative cursor-pointer">
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={changerPhoto}
              />
              {photo ? (
                <img
                  src={photo}
                  alt="Photo de profil"
                  className="h-14 w-14 rounded-full border-2 border-white/30 object-cover"
                />
              ) : (
                <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-white/30 bg-white/10 text-xl font-bold">
                  {(chef?.nom || "C").charAt(0).toUpperCase()}
                </div>
              )}
              <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-xs">
                ✎
              </span>
            </label>
            <div>
              <p className="font-semibold">{chef?.nom}</p>
              <p className="text-sm text-white/70">{chef?.departement}</p>
            </div>
            <button
              type="button"
              onClick={deconnexion}
              className="rounded-xl border border-white/20 px-4 py-2 text-sm font-semibold"
            >
              Se déconnecter
            </button>
          </div>
        </div>

                <div className="mb-6 rounded-2xl border border-white/15 bg-white/5 p-5 shadow-lg shadow-black/20 backdrop-blur">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              {photo ? (
                <img
                  src={photo}
                  alt="Photo de profil"
                  className="h-16 w-16 rounded-full border-2 border-white/30 object-cover"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-white/30 bg-white/10 text-2xl font-bold">
                  {(chef?.nom || "C").charAt(0).toUpperCase()}
                </div>
              )}
              <div>
                <p className="text-lg font-bold">{chef?.nom || "Chef de département"}</p>
                <p className="text-sm text-white/70">
                  {chef?.departement || "Non renseigné"} — {estPrincipal ? "Chef principal" : "Sous-chef"}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-6 text-sm">
              <div>
                <p className="text-white/60">WhatsApp</p>
                <p className="font-semibold">{chef?.whatsapp || "—"}</p>
              </div>
              <div>
                <p className="text-white/60">Ouvriers</p>
                <p className="font-semibold">{team.length}</p>
              </div>
              <div>
                <p className="text-white/60">Cochés à l’appel</p>
                <p className="font-semibold">{checked.length}</p>
              </div>
            </div>
          </div>
        </div>

<div className="mb-6 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/15 bg-white/5 p-4 shadow-lg shadow-black/20 backdrop-blur">
            <p className="text-sm text-white/70">Ouvriers en attente</p>
            <p className="mt-1 text-2xl font-bold">{pending.length}</p>
          </div>
          <div className="rounded-2xl border border-white/15 bg-white/5 p-4 shadow-lg shadow-black/20 backdrop-blur">
            <p className="text-sm text-white/70">Ouvriers validés</p>
            <p className="mt-1 text-2xl font-bold">{confirmed.length}</p>
          </div>
          

        <div className="rounded-2xl border border-white/15 bg-white/5 p-4 shadow-lg shadow-black/20 backdrop-blur">
            <p className="text-sm text-white/70">Cochés à l’appel</p>
            <p className="mt-1 text-2xl font-bold">{checked.length}</p>
            <p
              className={
                online
                  ? "text-xs font-semibold text-emerald-300"
                  : "text-xs font-semibold text-amber-300"
              }
            >
              {online
                ? "En ligne"
                : "Hors ligne — l’appel est sauvegardé sur ce téléphone"}
            </p>
            {syncStatus ? (
              <p className="text-xs font-semibold text-sky-300">
                {syncStatus}
              </p>
            ) : null}
          </div>
        </div>

        {message ? (
          <p className="mb-5 rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-sm text-amber-200">
            {message}
          </p>
        ) : null}

        {isProtocole ? (
          <WorkerScanner token={token} onClose={() => {}} />
        ) : null}

        
        {estChorale && (
        <section className="mb-8 rounded-2xl border border-white/20 bg-white/10 p-5">
          <h2 className="text-lg font-bold">Chorale — Répertoire</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <input className="rounded-xl border border-white/20 bg-white/5 px-3 py-2" placeholder="Titre du chant" value={nouveauChant.titre} onChange={(e) => setNouveauChant({ ...nouveauChant, titre: e.target.value })} />
            <input className="rounded-xl border border-white/20 bg-white/5 px-3 py-2" placeholder="Artiste" value={nouveauChant.artiste} onChange={(e) => setNouveauChant({ ...nouveauChant, artiste: e.target.value })} />
            <input className="rounded-xl border border-white/20 bg-white/5 px-3 py-2" placeholder="Tonalité" value={nouveauChant.tonalite} onChange={(e) => setNouveauChant({ ...nouveauChant, tonalite: e.target.value })} />
            <input className="rounded-xl border border-white/20 bg-white/5 px-3 py-2" placeholder="Lien audio" value={nouveauChant.audioUrl} onChange={(e) => setNouveauChant({ ...nouveauChant, audioUrl: e.target.value })} />
            <input className="rounded-xl border border-white/20 bg-white/5 px-3 py-2" placeholder="Lien paroles" value={nouveauChant.parolesUrl} onChange={(e) => setNouveauChant({ ...nouveauChant, parolesUrl: e.target.value })} />
            <input className="rounded-xl border border-white/20 bg-white/5 px-3 py-2" placeholder="Intervenants" value={nouveauChant.intervenants} onChange={(e) => setNouveauChant({ ...nouveauChant, intervenants: e.target.value })} />
          </div>
          <select className="rounded-xl border border-white/20 bg-white/5 px-3 py-2" value={nouveauChant.activityId || ""} onChange={(e) => setNouveauChant({ ...nouveauChant, activityId: e.target.value })}>
              <option value="">— Activité liée —</option>
              {choraleActivities.map((a) => (
                <option key={a.id} value={a.id}>{a.title}</option>
              ))}
            </select>
          <button type="button" onClick={ajouterChant} className="mt-3 rounded-xl bg-amber-500 px-4 py-2 font-bold text-black">Ajouter le chant</button>
          <div className="mt-4 space-y-2">
            {choraleSongs.map((song) => (
              <div key={song.id} className="rounded-xl border border-white/20 bg-white/5 p-3">
                <p className="font-semibold">{song.titre}</p>
                <p className="text-xs text-white/60">{song.activity_titre || "Sans activité"}</p>
                <p className="text-sm text-white/70">{song.artiste || "—"} — {song.tonalite || "—"}</p>
              </div>
            ))}
          </div>
          <h3 className="mt-6 text-lg font-bold">Répétitions</h3>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <input className="rounded-xl border border-white/20 bg-white/5 px-3 py-2" placeholder="Titre" value={nouvelleRepetition.titre} onChange={(e) => setNouvelleRepetition({ ...nouvelleRepetition, titre: e.target.value })} />
            <input className="rounded-xl border border-white/20 bg-white/5 px-3 py-2" placeholder="Date (AAAA-MM-JJ)" value={nouvelleRepetition.date} onChange={(e) => setNouvelleRepetition({ ...nouvelleRepetition, date: e.target.value })} />
            <input className="rounded-xl border border-white/20 bg-white/5 px-3 py-2" placeholder="Heure" value={nouvelleRepetition.heure} onChange={(e) => setNouvelleRepetition({ ...nouvelleRepetition, heure: e.target.value })} />
            <input className="rounded-xl border border-white/20 bg-white/5 px-3 py-2" placeholder="Lieu" value={nouvelleRepetition.lieu} onChange={(e) => setNouvelleRepetition({ ...nouvelleRepetition, lieu: e.target.value })} />
          </div>
          <button type="button" onClick={ajouterRepetition} className="mt-3 rounded-xl bg-amber-500 px-4 py-2 font-bold text-black">Ajouter la répétition</button>
          <div className="mt-4 space-y-2">
            {choraleRepetitions.map((rep) => (
              <div key={rep.id} className="rounded-xl border border-white/20 bg-white/5 p-3">
                <p className="font-semibold">{rep.titre}</p>
                <p className="text-sm text-white/70">{rep.date} {rep.heure ? `à ${rep.heure}` : ""} — {rep.lieu || "—"}</p>
              </div>
            ))}
          </div>
          {estPrincipal && (
            <div className="mt-6">
              <h3 className="text-lg font-bold">Accès des membres</h3>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <input className="rounded-xl border border-white/20 bg-white/5 px-3 py-2" placeholder="ID de l'ouvrier" value={nouvelAcces.workerId} onChange={(e) => setNouvelAcces({ ...nouvelAcces, workerId: e.target.value })} />
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={nouvelAcces.peutAnnoncer} onChange={(e) => setNouvelAcces({ ...nouvelAcces, peutAnnoncer: e.target.checked })} /> Annoncer</label>
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={nouvelAcces.peutRepertoire} onChange={(e) => setNouvelAcces({ ...nouvelAcces, peutRepertoire: e.target.checked })} /> Répertoire</label>
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={nouvelAcces.peutAppel} onChange={(e) => setNouvelAcces({ ...nouvelAcces, peutAppel: e.target.checked })} /> Appel</label>
                </div>
              </div>
              <button type="button" onClick={accorderAcces} className="mt-3 rounded-xl bg-amber-500 px-4 py-2 font-bold text-black">Accorder l'accès</button>
              <div className="mt-4 space-y-2">
                {choraleAcces.map((a) => (
                  <div key={a.id} className="rounded-xl border border-white/20 bg-white/5 p-3">
                    <p className="font-semibold">{a.nom || `Ouvrier #${a.worker_id}`}</p>
                    <p className="text-sm text-white/70">
                      {a.peut_annoncer ? "Annoncer " : ""}{a.peut_repertoire ? "Répertoire " : ""}{a.peut_appel ? "Appel" : ""}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
        )}
                {estPrincipal && (
<section className="mb-8 rounded-2xl border border-white/20 bg-white/10 p-5">
          <h2 className="text-lg font-bold">Ajouter un ouvrier</h2>
          <p className="mt-1 text-sm text-white/70">
            Ajoute un ouvrier même s’il ne s’est pas encore inscrit. Il
            apparaîtra dans la liste d’appel de ton département.
          </p>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <input
              className={field}
              placeholder="Nom complet"
              value={newWorker.nom}
              onChange={(event) =>
                setNewWorker({ ...newWorker, nom: event.target.value })
              }
            />
            <input
              className={field}
              placeholder="WhatsApp (facultatif)"
              value={newWorker.whatsapp}
              onChange={(event) =>
                setNewWorker({ ...newWorker, whatsapp: event.target.value })
              }
            />
          </div>

          <button
            type="button"
            onClick={ajouterOuvrier}
            disabled={busy}
            className="mt-3 rounded-xl bg-amber-500 px-4 py-2 font-bold text-black disabled:opacity-60"
          >
            Ajouter à la liste
          </button>
        </section>
)}

        <section className="mb-8 rounded-2xl border border-white/20 bg-white/10 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold">Appel des ouvriers</h2>

            {estPrincipal && (
<button
              type="button"
              onClick={exporterAppel}
              disabled={exporting || team.length === 0}
              className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold disabled:opacity-60"
            >
              {exporting ? "Export…" : "Exporter la fiche d’appel"}
            </button>
)}
          </div>

          <p className="mt-1 text-sm text-white/70">
            Coche les ouvriers présents, puis exporte la fiche Excel.
          </p>

          <div className="mt-4 space-y-2">
            {team.map((worker) => (
              <label
                key={worker.id}
                className="flex items-center gap-3 rounded-xl border border-white/20 bg-white/5 p-3"
              >
                <input
                  type="checkbox"
                  checked={checked.includes(worker.id)}
                  onChange={() => toggleChecked(worker.id)}
                  className="h-5 w-5"
                />
                <span>
                  <span className="font-semibold">{worker.nom}</span>
                  <span className="block text-sm text-white/70">
                    {worker.whatsapp || "WhatsApp non renseigné"} — {worker.statut}
                  </span>
                </span>
              </label>
            ))}

            {team.length === 0 ? (
              <p className="text-sm text-white/70">
                Aucun ouvrier dans ton département.
              </p>
            ) : null}
          </div>
        </section>

        <section className="mb-8 rounded-2xl border border-white/20 bg-white/10 p-5">
          <h2 className="text-lg font-bold">Annonces du département</h2>

          <div className="mt-4 space-y-3">
            <input
              className={field}
              placeholder="Titre de l’annonce"
              value={announcement.title}
              onChange={(event) =>
                setAnnouncement({
                  ...announcement,
                  title: event.target.value,
                })
              }
            />
            <textarea
              className={field}
              placeholder="Message pour les ouvriers"
              rows={4}
              value={announcement.content}
              onChange={(event) =>
                setAnnouncement({
                  ...announcement,
                  content: event.target.value,
                })
              }
            />

            <button
              type="button"
              onClick={publierAnnonce}
              disabled={busy}
              className="rounded-xl bg-sky-600 px-4 py-2 font-semibold disabled:opacity-60"
            >
              Publier l’annonce
            </button>
          </div>

          <div className="mt-5 space-y-3">
            {announcements.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-white/20 bg-white/5 p-4"
              >
                <p className="font-semibold">{item.title}</p>
                <p className="mt-1 whitespace-pre-wrap text-sm text-white/80">
                  {item.content}
                </p>
                <p className="mt-2 text-xs text-white/50">
                  {item.author} —{" "}
                  {(() => {
                    const raw = (item as any).createdAt ?? (item as any).created_at;
                    const d = new Date(/^\d+$/.test(String(raw)) ? Number(raw) : raw);
                    return isNaN(d.getTime())
                      ? "—"
                      : new Intl.DateTimeFormat("fr-FR", {
                          timeZone: "Africa/Lubumbashi",
                          dateStyle: "short",
                          timeStyle: "short",
                        }).format(d);
                  })()}
                </p>
              </div>
            ))}

            {announcements.length === 0 ? (
              <p className="text-sm text-white/70">
                Aucune annonce pour le moment.
              </p>
            ) : null}
          </div>
        </section>

        {estPrincipal && (
<section className="mb-8">
          <h2 className="mb-3 text-lg font-bold">
            Comptes à valider ({pending.length})
          </h2>

          <div className="space-y-3">
            {pending.map((worker) => (
              <div
                key={worker.id}
                className="rounded-2xl border border-white/15 bg-white/5 p-4 shadow-lg shadow-black/20 backdrop-blur"
              >
                <p className="font-semibold">{worker.nom}</p>
                <p className="mt-1 text-sm text-white/70">
                  {worker.whatsapp} — {worker.departement} — {worker.statut}
                </p>

                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => action(worker.id, "confirm")}
                    disabled={busy}
                    className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold disabled:opacity-60"
                  >
                    Valider
                  </button>
                  <button
                    type="button"
                    onClick={() => action(worker.id, "reject")}
                    disabled={busy}
                    className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold disabled:opacity-60"
                  >
                    Refuser
                  </button>
                </div>
              </div>
            ))}

            {pending.length === 0 ? (
              <p className="text-sm text-white/70">
                Aucun compte en attente de validation.
              </p>
            ) : null}
          </div>
        </section>
)}
      </div>
    </div>
  );
}
