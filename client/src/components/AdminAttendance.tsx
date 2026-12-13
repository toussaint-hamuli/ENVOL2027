import { useEffect, useState } from "react";
import { getAuthToken, API_BASE } from "@/lib/queryClient";

type Source = { id: number; title: string; date: string; lieu: string };
type Row = {
  attendanceId: number; ticketCode: string; nom: string; postnom: string; prenom: string;
  telephone: string; quartier: string; eglise: string; scannedAt: number; dayNumber: number; scannedBy: string;
};

export default function AdminAttendance() {
  const [sources, setSources] = useState<Source[]>([]);
  const [selected, setSelected] = useState<string>("");
  const [rows, setRows] = useState<Row[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const token = getAuthToken();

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
    if (!id) return;
    setLoading(true);
    setError("");
    try {
      const r = await fetch(`${API_BASE}/api/worker/attendance?activityId=${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!r.ok) throw new Error();
      const data = await r.json();
      setRows(data.rows || []);
      setTotal(data.total || 0);
    } catch {
      setRows([]);
      setTotal(0);
      setError("Impossible de charger les présences.");
    } finally {
      setLoading(false);
    }
  }

  const exportUrl = selected
    ? `${API_BASE}/api/worker/attendance/export?activityId=${selected}&token=${token}`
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
          <span className="text-sm font-semibold">Total présents : {total}</span>
          {exportUrl && (
            <a href={exportUrl} className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 h-10 text-sm font-semibold text-white">
              Exporter Excel
            </a>
          )}
        </div>
      )}

      {loading && <p className="text-sm">Chargement…</p>}

      {!!rows.length && (
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full text-sm">
            <thead className="bg-nuit text-white">
              <tr>
                <th className="p-2 text-left">N°</th>
                <th className="p-2 text-left">Nom</th>
                <th className="p-2 text-left">Téléphone</th>
                <th className="p-2 text-left">Église</th>
                <th className="p-2 text-left">Scan</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.attendanceId} className="border-t border-border">
                  <td className="p-2">{i + 1}</td>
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
