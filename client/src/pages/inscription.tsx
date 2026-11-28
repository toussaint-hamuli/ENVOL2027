import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";

export default function InscriptionPage() {
  const [form, setForm] = useState({ nom: "", whatsapp: "", departement: "", code: "", code2: "" });
  const [message, setMessage] = useState("");
  const [ok, setOk] = useState(false);
  const [loading, setLoading] = useState(false);

  async function envoyer() {
    setMessage("");
    if (!form.nom.trim() || !form.whatsapp.trim() || !form.departement.trim()) {
      setMessage("Remplis ton nom, ton numero WhatsApp et ton departement.");
      return;
    }
    if (form.code.length < 8) {
      setMessage("Le code prive doit contenir au moins 8 caracteres.");
      return;
    }
    if (form.code !== form.code2) {
      setMessage("Les deux codes prives ne sont pas identiques.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/worker/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nom: form.nom,
          whatsapp: form.whatsapp,
          departement: form.departement,
          code: form.code,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(data.message || "Inscription impossible.");
        return;
      }
      setOk(true);
    } catch {
      setMessage("Impossible de contacter le serveur.");
    } finally {
      setLoading(false);
    }
  }

  const field = "w-full rounded-lg border p-3 text-gray-900";
  const { data: activeDepartments = [] } = useQuery<{ id: number; name: string }[]>({
    queryKey: ["/api/public/departments"],
  });
  const departments = activeDepartments.map((department) => department.name);

  return (
    <div className="min-h-screen bg-gray-950 p-6 text-white">
      <div className="mx-auto max-w-md">
        <h1 className="mb-1 text-2xl font-bold">Devenir ouvrier</h1>
        <p className="mb-6 text-sm text-gray-400">
          Inscris-toi et choisis ton departement. Ton chef validera ton compte.
        </p>

        {ok ? (
          <div className="rounded-2xl bg-white p-6 text-gray-900 shadow-xl">
            <h2 className="text-xl font-bold">Inscription envoyee</h2>
            <p className="mt-2 text-sm text-gray-600">
              Ton chef de departement doit maintenant valider ton compte. Tu pourras te
              connecter avec ton numero WhatsApp, ton departement et ton code prive.
            </p>
            <Link href="/ouvrier" className="mt-4 inline-block font-semibold text-orange-600 underline">
              Aller a la connexion
            </Link>
          </div>
        ) : (
          <form
            onSubmit={(e) => { e.preventDefault(); envoyer(); }}
            className="space-y-4 rounded-2xl bg-white p-6 text-gray-900 shadow-xl"
          >
            <div>
              <label className="mb-1 block text-sm font-medium">Nom complet</label>
              <input className={field} value={form.nom}
                onChange={(e) => setForm({ ...form, nom: e.target.value })}
                placeholder="Ton nom complet" required />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">Numero WhatsApp</label>
              <input className={field} type="tel" value={form.whatsapp}
                onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                placeholder="+243..." required />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">Departement</label>
              <select className={field} value={form.departement}
                onChange={(e) => setForm({ ...form, departement: e.target.value })} required>
                <option value="">Choisir un departement</option>
                {departments.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">Code prive</label>
              <input className={field} type="password" value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                placeholder="8 caracteres minimum" required />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">Confirmer le code prive</label>
              <input className={field} type="password" value={form.code2}
                onChange={(e) => setForm({ ...form, code2: e.target.value })}
                placeholder="Repeter le code prive" required />
            </div>

            {message && (
              <p className="rounded-lg bg-red-100 p-3 text-sm text-red-700">{message}</p>
            )}

            <button type="submit" disabled={loading}
              className="w-full rounded-lg bg-orange-500 p-3 font-bold text-white disabled:opacity-50">
              {loading ? "Envoi..." : "Envoyer mon inscription"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
