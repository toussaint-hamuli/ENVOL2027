import { useState } from "react";
import { useParams, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { PageHero } from "@/components/Layout";
import { API_BASE } from "@/lib/queryClient";
import type { Announcement } from "@shared/schema";

export default function ParticiperAnnoncePage() {
  const { id } = useParams();
  const announcementId = Number(id);
  const { data, isLoading } = useQuery<Announcement[]>({
    queryKey: ["/api/public/announcements"],
  });
  const announcement = (data ?? []).find((a) => a.id === announcementId);
  const [form, setForm] = useState({
    nom: "",
    postnom: "",
    prenom: "",
    quartier: "",
    eglise: "",
    telephone: "",
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [ticketCode, setTicketCode] = useState("");

  async function envoyer() {
    setMessage("");
    if (!form.nom.trim() || !form.postnom.trim() || !form.prenom.trim() || !form.quartier.trim() || !form.telephone.trim()) {
      setMessage("Remplis tous les champs obligatoires.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/public/participants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, announcementId }),
      });
      const result = await res.json();
      if (!res.ok) {
        setMessage(result.message || "Inscription impossible.");
        return;
      }
      setTicketCode(result.ticketCode);
    } catch {
      setMessage("Impossible de contacter le serveur.");
    } finally {
      setLoading(false);
    }
  }

  const field = "h-12 w-full rounded-xl border border-input bg-white px-3 text-[15px] text-nuit focus:outline-none focus:ring-2 focus:ring-orange";

  if (isLoading) {
    return <div className="min-h-screen bg-oeuf p-6 text-nuit">Chargement…</div>;
  }

  if (!announcement) {
    return (
      <div className="min-h-screen bg-oeuf p-6 text-nuit">
        <PageHero eyebrow="Inscription" title="Annonce introuvable" subtitle="Cette annonce n’est pas disponible." />
      </div>
    );
  }

  return (
    <>
      <PageHero
        eyebrow={announcement.tag}
        title={announcement.title}
        subtitle={`${(() => {
          const start = announcement.date;
          const end = (announcement as any).endDate;
          if (!start) return "";
          if (!end || end === start) return start;
          return `Du ${start} au ${end}`;
        })()}${announcement.lieu ? ` · ${announcement.lieu}` : ""}`}
        image={announcement.image || "images/hero4-sm.webp"}
      />
      <section className="mx-auto max-w-2xl px-4 py-10">
        {ticketCode ? (
          <div className="rounded-2xl bg-white p-6 shadow-soft border border-card-border text-center">
            <h2 className="text-2xl font-bold text-nuit">Inscription confirmée</h2>
            <p className="mt-2 text-muted-foreground">Ton billet a été créé.</p>
            <p className="mt-4 font-mono text-xl font-bold text-nuit">{ticketCode}</p>
            <img
              src={`${API_BASE}/api/public/tickets/${ticketCode}/png`}
              alt={`QR code du billet ${ticketCode}`}
              className="mx-auto mt-4 h-56 w-56 rounded-xl bg-white p-2"
            />
            <Link href="/mes-billets" className="mt-5 inline-flex h-12 items-center rounded-xl bg-nuit px-6 font-bold text-white">
              Voir mes billets
            </Link>
          </div>
        ) : (
          <form
            onSubmit={(e) => { e.preventDefault(); envoyer(); }}
            className="space-y-4 rounded-2xl bg-white p-6 shadow-soft border border-card-border"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block"><span className="text-sm font-semibold text-nuit">Nom *</span>
                <input className={`${field} mt-1.5`} value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} required />
              </label>
              <label className="block"><span className="text-sm font-semibold text-nuit">Postnom *</span>
                <input className={`${field} mt-1.5`} value={form.postnom} onChange={(e) => setForm({ ...form, postnom: e.target.value })} required />
              </label>
              <label className="block"><span className="text-sm font-semibold text-nuit">Prénom *</span>
                <input className={`${field} mt-1.5`} value={form.prenom} onChange={(e) => setForm({ ...form, prenom: e.target.value })} required />
              </label>
              <label className="block"><span className="text-sm font-semibold text-nuit">Quartier *</span>
                <input className={`${field} mt-1.5`} value={form.quartier} onChange={(e) => setForm({ ...form, quartier: e.target.value })} required />
              </label>
              <label className="block"><span className="text-sm font-semibold text-nuit">Église</span>
                <input className={`${field} mt-1.5`} value={form.eglise} onChange={(e) => setForm({ ...form, eglise: e.target.value })} />
              </label>
              <label className="block"><span className="text-sm font-semibold text-nuit">Téléphone WhatsApp *</span>
                <input className={`${field} mt-1.5`} type="tel" value={form.telephone} onChange={(e) => setForm({ ...form, telephone: e.target.value })} required />
              </label>
            </div>
            {announcement.isPaid && (
              <div className="rounded-xl bg-jaune/20 p-4 text-sm text-nuit">
                <p className="font-semibold">Activité payante : {announcement.price || "prix à confirmer"}</p>
                {announcement.paymentInstructions && <p className="mt-1">{announcement.paymentInstructions}</p>}
              </div>
            )}
            {message && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{message}</p>}
            <button type="submit" disabled={loading} className="h-12 w-full rounded-xl bg-orange font-bold text-white disabled:opacity-60">
              {loading ? "Envoi…" : "Confirmer mon inscription"}
            </button>
          </form>
        )}
      </section>
    </>
  );
}
