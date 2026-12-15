import { useEffect, useMemo, useState } from "react";
import { getAuthToken, API_BASE } from "@/lib/queryClient";

type Source = { id: number; title: string; date: string; lieu: string };
type Row = {
  attendanceId: number; ticketCode: string; nom: string; postnom: string; prenom: string;
  telephone: string; quartier: string; eglise: string; scannedAt: number; dayNumber: number; scannedBy: string;
};

export default function AdminAttendance() {
  const [sources, setSources] = useState<Source[]>([]);
  const [selected, setSelected] = useState<string>("");
  const [day, setDay] = useState<string>("");
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const token = getAuthToken();

  const [showForm, setShowForm] = useState(false);
  const [nom, setNom] = useState("");
  const [postnom, setPostnom] = useState("");
  const [prenom, setPrenom] = useState("");
  const [eglise, setEglise] = useState("");
  const [quartier, setQuartier] = useState("");
  const [telephone, setTelephone] = useState("");
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState("");

  useEffect(() => {
    fetch(`${API_BASE}/api/worker/attendance/activities`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : Promise.reject(r)))
      .then(setSources)
      .catch(() => setError("Impossible de charger la liste des événements."));
  }, [token]);

  async function load(id: string) {
    setSelected(id);
    setDay("");
    setShowForm(false);
    if (!id) {
      setRows([]);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const r = await fetch(`${API_BASE}/api/worker/attendance?activityId=${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!r.ok) throw new Error();
      const data = await r.json();
      setRows(data.rows || []);
    } catch {
      setRows([]);
      setError("Impossible de charger les présences.");
    } finally {
      setLoading(false);
    }
  }

  async function ajouter() {
    setAddError("");
    const nomsFournis = [nom, postnom, prenom].filter((v) => v.trim().length > 0).length;
    if (nomsFournis < 2) {
      setAddError("Indique au moins deux noms (nom, postnom ou prénom).");
      return;
    }
    setAdding(true);
    try {
      const r = await fetch(`${API_BASE}/api/worker/attendance/manual`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          eventId: Number(selected),
          nom,
          postnom,
          prenom,
          eglise,
          quartier,
          telephone,
        }),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) {
        setAddError(data.message || "Ajout impossible.");
        return;
      }
      setNom(""); setPostnom(""); setPrenom(""); setEglise(""); setQuartier(""); setTelephone("");
      setShowForm(false);
      await load(selected);
    } catch {
      setAddError("Ajout impossible.");
    } finally {
      setAdding(false);
    }
  }

  const availableDays = useMemo(() => {
    const set = new Set<number>();
    rows.forEach((r) => set.add(Number(r.dayNumber || 1)));
    return Array.from(set).sort((a, b) => a - b);
  }, [rows]);

  const filteredRows = useMemo(() => {
    if (!day) return rows;
    return rows.filter((r) => Number(r.dayNumber || 1) === Number(day));
  }, [rows, day]);

  const exportUrl = selected
    ? `${API_BASE}/api/worker/attendance/export?activityId=${selected}${day ? `&day=${day}` : ""}&token=${token}`
    : "";

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-bold">Présences</h2>
        <p className="text-sm text-muted-foreground">Choisis un événement, consulte les présences et exporte en Excel.</p>
      </div>

      <select
        value={selected}
        onChange={(e) => load(e.target.value)}
        className="w-full rounded-xl border border-border bg-white px-3 h-11 text-sm"
        data-testid="select-admin-attendance"
      >
        <option value="">— Choisir un événement —</option>
        {sources.map((s) => (
          <option key={s.id} value={s.id}>
            {s.title}{s.date ? ` — ${s.date}` : ""}
          </option>
        ))}
      </select>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {selected && (
        <div className="flex flex-wrap items-center gap-3">
          {availableDays.length > 1 && (
            <select
              value={day}
              onChange={(e) => setDay(e.target.value)}
              className="rounded-xl border border-border bg-white px-3 h-10 text-sm"
              data-testid="select-admin-day"
            >
              <option value="">Tous les jours</option>
              {availableDays.map((d) => (
                <option key={d} value={d}>Jour {d}</option>
              ))}
            </select>
          )}

          <span className="text-sm font-semibold">
            {day ? `Jour ${day} — ` : ""}Total présents : {filteredRows.length}
          </span>

          {exportUrl && (
            <a href={exportUrl} className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 h-10 text-sm font-semibold text-white">
              Exporter Excel
            </a>
          )}

          <button
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-2 rounded-xl bg-nuit px-4 h-10 text-sm font-semibold text-white"
          >
            + Ajouter une personne
          </button>
        </div>
      )}

      {showForm && (
        <div className="rounded-xl border border-border p-4 space-y-3 bg-white">
          <p className="text-sm font-semibold">Ajouter une personne présente</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <input value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Nom" className="rounded-xl border border-border px-3 h-11 text-sm" />
            <input value={postnom} onChange={(e) => setPostnom(e.target.value)} placeholder="Postnom" className="rounded-xl border border-border px-3 h-11 text-sm" />
            <input value={prenom} onChange={(e) => setPrenom(e.target.value)} placeholder="Prénom" className="rounded-xl border border-border px-3 h-11 text-sm" />
            <input value={eglise} onChange={(e) => setEglise(e.target.value)} placeholder="Église" className="rounded-xl border border-border px-3 h-11 text-sm" />
            <input value={quartier} onChange={(e) => setQuartier(e.target.value)} placeholder="Quartier" className="rounded-xl border border-border px-3 h-11 text-sm" />
            <input value={telephone} onChange={(e) => setTelephone(e.target.value)} placeholder="Téléphone (facultatif)" className="rounded-xl border border-border px-3 h-11 text-sm sm:col-span-2" />
          </div>
          {addError && <p className="text-sm text-red-600">{addError}</p>}
          <button
            onClick={ajouter}
            disabled={adding}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 h-10 text-sm font-semibold text-white disabled:opacity-60"
          >
            {adding ? "Ajout…" : "Enregistrer la présence"}
          </button>
        </div>
      )}

      {loading && <p className="text-sm">Chargement…</p>}

      {!!filteredRows.length && (
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full text-sm">
            <thead className="bg-nuit text-white">
              <tr>
                <th className="p-2 text-left">N°</th>
                <th className="p-2 text-left">Jour</th>
                <th className="p-2 text-left">Nom</th>
                <th className="p-2 text-left">Téléphone</th>
                <th className="p-2 text-left">Église</th>
                <th className="p-2 text-left">Scan</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((r, i) => (
                <tr key={r.attendanceId} className="border-t border-border">
                  <td className="p-2">{i + 1}</td>
                  <td className="p-2">Jour {Number(r.dayNumber || 1)}</td>
                  <td className="p-2">{r.nom} {r.postnom} {r.prenom}</td>
                  <td className="p-2">{r.telephone}</td>
                  <td className="p-2">{r.eglise}</td>
                  <td className="p-2">{new Date(Number(r.scannedAt)).toLocaleString("fr-FR")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
