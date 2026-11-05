import { useEffect, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Heart, Lightbulb, Loader2, RefreshCw, ShieldCheck, CheckCircle2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHero } from "@/components/Layout";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { relTime } from "@/lib/site";
import { SUGG_CATS } from "@shared/constants";
import type { Suggestion } from "@shared/schema";

type PublicSugg = Omit<Suggestion, "status">;
const COOLDOWN = 5 * 60 * 1000;
const CAT_STYLE: Record<string, string> = {
  Atelier: "bg-orange/15 text-[#B34A00]", Témoignage: "bg-jaune/30 text-nuit", Logistique: "bg-nuit/10 text-nuit", Autre: "bg-muted text-muted-foreground",
};

function SuggestionForm() {
  const [content, setContent] = useState("");
  const [category, setCategory] = useState<string>("");
  const [confirm, setConfirm] = useState(false);
  const [answer, setAnswer] = useState("");
  const [err, setErr] = useState("");
  const [sentAt, setSentAt] = useState<number | null>(null);
  const [, tick] = useState(0);
  const captcha = useQuery<{ question: string; token: string }>({ queryKey: ["/api/public/captcha"], staleTime: 0 });
  useEffect(() => { if (!sentAt) return; const t = setInterval(() => tick((x) => x + 1), 15000); return () => clearInterval(t); }, [sentAt]);
  const remaining = sentAt ? Math.max(0, COOLDOWN - (Date.now() - sentAt)) : 0;
  const m = useMutation({
    mutationFn: () => apiRequest("POST", "/api/public/suggestions", {
      content, category: category || "Autre", anonymousConfirm: confirm, captchaToken: captcha.data?.token ?? "", captchaAnswer: answer,
    }),
    onSuccess: () => { setSentAt(Date.now()); setContent(""); setCategory(""); setConfirm(false); setAnswer(""); setErr(""); captcha.refetch(); },
    onError: (e: Error) => { setErr(e.message); setAnswer(""); captcha.refetch(); },
  });
  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (content.trim().length < 10) return setErr("Votre suggestion est trop courte (10 caractères min.).");
    if (!confirm) return setErr("Veuillez cocher la case de confirmation d'anonymat.");
    if (!answer.trim()) return setErr("Répondez à la question anti-robot.");
    setErr(""); m.mutate();
  }
  return (
    <form onSubmit={submit} className="rounded-3xl bg-white p-5 sm:p-7 shadow-soft border border-card-border" noValidate data-testid="form-suggestion">
      <div className="flex items-center gap-3">
        <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-jaune text-nuit"><Lightbulb className="h-5 w-5" /></span>
        <div><h2 className="text-xl font-bold text-nuit">Proposer une idée</h2><p className="text-sm text-muted-foreground">100 % anonyme, aucune donnée personnelle.</p></div>
      </div>
      {sentAt && remaining > 0 && (
        <div className="mt-5 flex gap-3 rounded-2xl bg-[#E8F7EE] p-4 text-sm text-[#14532D]" role="status" data-testid="status-sent">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <p>Merci ! Votre suggestion a été reçue et sera publiée après validation par un modérateur. Vous pourrez en envoyer une autre dans {Math.ceil(remaining / 60000)} min.</p>
        </div>
      )}
      <label className="mt-5 block">
        <span className="text-sm font-semibold text-nuit">Votre suggestion (anonyme)</span>
        <textarea value={content} onChange={(e) => setContent(e.target.value)} rows={6} maxLength={800} data-testid="input-suggestion"
          placeholder={"Ex : un atelier sur l'orientation après les études, inviter tel intervenant, un temps de témoignages, améliorer l'accueil…"}
          className="mt-2 w-full rounded-2xl border border-input bg-oeuf/60 p-4 text-base focus:outline-none focus:ring-2 focus:ring-orange" />
        <span className="mt-1 block text-right text-xs text-muted-foreground">{content.length}/800</span>
      </label>
      <fieldset className="mt-3">
        <legend className="text-sm font-semibold text-nuit">Catégorie <span className="font-normal text-muted-foreground">(optionnel)</span></legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {SUGG_CATS.map((c) => (
            <button type="button" key={c} onClick={() => setCategory(category === c ? "" : c)} aria-pressed={category === c} data-testid={`button-cat-${c}`}
              className={`rounded-full px-4 h-10 text-sm font-semibold border transition ${category === c ? "bg-nuit text-white border-nuit" : "bg-white text-nuit border-border hover:border-nuit/40"}`}>{c}</button>
          ))}
        </div>
      </fieldset>
      <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
        <label className="block">
          <span className="text-sm font-semibold text-nuit flex items-center gap-2">Anti-robot : {captcha.isLoading ? "…" : captcha.data?.question}
            <button type="button" onClick={() => captcha.refetch()} aria-label="Nouvelle question" className="text-muted-foreground hover:text-nuit"><RefreshCw className="h-3.5 w-3.5" /></button>
          </span>
          <input value={answer} onChange={(e) => setAnswer(e.target.value.replace(/[^0-9]/g, ""))} inputMode="numeric" maxLength={3} data-testid="input-captcha"
            className="mt-2 h-12 w-full sm:w-40 rounded-xl border border-input bg-white px-3 text-base focus:outline-none focus:ring-2 focus:ring-orange" />
        </label>
      </div>
      <label className="mt-5 flex items-start gap-3 cursor-pointer">
        <input type="checkbox" checked={confirm} onChange={(e) => setConfirm(e.target.checked)} className="mt-1 h-5 w-5 accent-[#FF6B00]" data-testid="checkbox-anonyme" />
        <span className="text-[15px] text-nuit">Je confirme que c'est anonyme (je n'ai mis ni mon nom, ni mon numéro).</span>
      </label>
      {err && <p className="mt-4 text-sm font-medium text-destructive" role="alert" data-testid="text-error">{err}</p>}
      <button type="submit" disabled={m.isPending || remaining > 0} data-testid="button-envoyer-suggestion"
        className="mt-5 w-full h-12 rounded-full bg-orange text-white font-semibold inline-flex items-center justify-center gap-2 hover:brightness-110 disabled:opacity-60">
        {m.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Envoyer la suggestion
      </button>
      <p className="mt-4 flex gap-2 text-xs text-muted-foreground"><ShieldCheck className="h-4 w-4 shrink-0" />Nous n'enregistrons ni nom, ni e-mail, ni adresse IP. Chaque suggestion est relue avant publication.</p>
    </form>
  );
}

function SuggestionList() {
  const { data, isLoading } = useQuery<{ items: PublicSugg[]; total: number; goal: number }>({ queryKey: ["/api/public/suggestions"] });
  const [liked, setLiked] = useState<Set<number>>(new Set());
  const [filter, setFilter] = useState("");
  const [sort, setSort] = useState<"top" | "recent">("top");
  const [shown, setShown] = useState(10);
  const like = useMutation({
    mutationFn: async ({ id, undo }: { id: number; undo: boolean }) => (await apiRequest("POST", `/api/public/suggestions/${id}/like`, { undo })).json(),
    onMutate: ({ id, undo }) => setLiked((s) => { const n = new Set(s); undo ? n.delete(id) : n.add(id); return n; }),
    onSuccess: (r: { id: number; likes: number }) => queryClient.setQueryData(["/api/public/suggestions"], (old: any) => old && ({ ...old, items: old.items.map((x: PublicSugg) => x.id === r.id ? { ...x, likes: r.likes } : x) })),
  });
  const total = data?.total ?? 0, goal = data?.goal ?? 100;
  const items = [...(data?.items ?? [])].filter((s) => !filter || s.category === filter).sort((a, b) => sort === "top" ? b.likes - a.likes : b.createdAt - a.createdAt);
  return (
    <div>
      <div className="rounded-3xl bg-nuit p-5 sm:p-6 text-white">
        <div className="flex items-end justify-between gap-4">
          <div><p className="text-sm text-white/70">Suggestions validées</p><p className="text-4xl font-extrabold" data-testid="text-sugg-total">{total}<span className="text-lg font-semibold text-white/60"> / {goal}</span></p></div>
          <p className="text-sm text-jaune font-semibold">Objectif {goal}</p>
        </div>
        <div className="mt-4 h-2.5 rounded-full bg-white/15 overflow-hidden"><div className="h-full rounded-full bg-gradient-to-r from-jaune to-orange transition-all" style={{ width: `${Math.min(100, (total / goal) * 100)}%` }} /></div>
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {["", ...SUGG_CATS].map((c) => (
            <button key={c || "all"} onClick={() => setFilter(c)} data-testid={`filter-${c || "all"}`}
              className={`rounded-full px-3 h-9 text-sm font-semibold ${filter === c ? "bg-nuit text-white" : "bg-white border border-border text-nuit"}`}>{c || "Toutes"}</button>
          ))}
        </div>
        <select value={sort} onChange={(e) => setSort(e.target.value as any)} aria-label="Trier" className="h-9 rounded-full border border-border bg-white px-3 text-sm" data-testid="select-sort">
          <option value="top">Plus soutenues</option><option value="recent">Plus récentes</option>
        </select>
      </div>
      <ul className="mt-4 grid gap-3">
        {isLoading ? [0, 1, 2, 3].map((k) => <Skeleton key={k} className="h-24 rounded-2xl" />) : items.slice(0, shown).map((s) => (
          <li key={s.id} className="flex gap-4 rounded-2xl bg-white p-4 shadow-soft border border-card-border" data-testid={`card-suggestion-${s.id}`}>
            <div className="min-w-0 flex-1">
              <p className="text-[15px] text-nuit leading-relaxed wrap-anywhere">{s.content}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                <span className={`rounded-full px-2.5 py-0.5 font-semibold ${CAT_STYLE[s.category] ?? CAT_STYLE.Autre}`}>{s.category}</span>
                <span className="text-muted-foreground">{relTime(s.createdAt)}</span>
              </div>
            </div>
            <button onClick={() => like.mutate({ id: s.id, undo: liked.has(s.id) })} aria-pressed={liked.has(s.id)} aria-label={`Soutenir (${s.likes})`} data-testid={`button-like-${s.id}`}
              className={`flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-2xl border transition ${liked.has(s.id) ? "bg-orange/10 border-orange text-orange" : "border-border text-muted-foreground hover:text-orange hover:border-orange/50"}`}>
              <Heart className={`h-5 w-5 ${liked.has(s.id) ? "fill-current" : ""}`} />
              <span className="text-xs font-bold" data-testid={`text-likes-${s.id}`}>{s.likes}</span>
            </button>
          </li>
        ))}
      </ul>
      {items.length > shown && (
        <button onClick={() => setShown((n) => n + 10)} className="mt-4 w-full rounded-full border border-nuit/20 bg-white h-11 font-semibold text-nuit hover:bg-nuit hover:text-white transition" data-testid="button-more-suggestions">
          Voir plus de suggestions ({items.length - shown})
        </button>
      )}
    </div>
  );
}

export default function SuggestionsPage() {
  return (
    <>
      <PageHero eyebrow="Boîte à idées" title="Suggestions" subtitle="Propositions et idées pour la jeunesse : thèmes d'ateliers, intervenants, témoignages, logistique. Anonyme et modéré." image="images/hero4-sm.webp" />
      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-10 md:py-14 grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] items-start">
        <div className="lg:sticky lg:top-24"><SuggestionForm /></div>
        <SuggestionList />
      </section>
    </>
  );
}
