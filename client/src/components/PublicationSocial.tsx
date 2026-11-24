import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ThumbsUp, MessageCircle, Share2 } from "lucide-react";

type Social = { likes: number; comments: number; liked: boolean };
type Comment = {
  id: number;
  name: string;
  content: string;
  createdAt: number;
};

let memoryVisitor = "";

function visitorId() {
  const key = "envol-publication-visitor";
  try {
    const saved = localStorage.getItem(key);
    if (saved && /^[a-zA-Z0-9_-]{16,100}$/.test(saved)) return saved;
  } catch {}
  if (!memoryVisitor) {
    memoryVisitor = crypto.randomUUID();
  }
  try {
    localStorage.setItem(key, memoryVisitor);
  } catch {}
  return memoryVisitor;
}

export default function PublicationSocial({ id }: { id: number }) {
  const cache = useQueryClient();
  const [visitor] = useState(visitorId);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sending, setSending] = useState(false);
  const [name, setName] = useState("");
  const [content, setContent] = useState("");
  const [message, setMessage] = useState("");
  const [older, setOlder] = useState<Comment[]>([]);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const base = `/api/public/publications/${id}`;

  async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
    const response = await fetch(url, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        "x-visitor-id": visitor,
      },
    });
    const body = await response.json();
    if (!response.ok) {
      throw new Error(body.message || "Une erreur est survenue.");
    }
    return body as T;
  }

  const social = useQuery<Social>({
    queryKey: [base, "social", visitor],
    queryFn: () => request<Social>(`${base}/social`),
    refetchInterval: 30000,
  });

  const comments = useQuery<Comment[]>({
    queryKey: [base, "comments"],
    queryFn: () => request<Comment[]>(`${base}/comments`),
    enabled: open,
  });

  useEffect(() => {
    const target = new URLSearchParams(
      window.location.hash.split("?")[1] || ""
    ).get("publication");
    if (target === String(id)) {
      document.getElementById(`publication-${id}`)
        ?.scrollIntoView({ block: "center" });
    }
  }, [id]);

  async function toggleLike() {
    if (!social.data || busy) return;
    setBusy(true);
    setMessage("");
    try {
      const updated = await request<Social>(`${base}/like`, {
        method: "PUT",
        body: JSON.stringify({ liked: !social.data.liked }),
      });
      cache.setQueryData([base, "social", visitor], updated);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Action impossible.");
    } finally {
      setBusy(false);
    }
  }

  async function sendComment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    setSending(true);
    setMessage("");
    try {
      await request<Comment>(`${base}/comments`, {
        method: "POST",
        body: JSON.stringify({ name, content }),
      });
      setContent("");
      setOlder([]);
      setHasMore(true);
      await Promise.all([
        cache.invalidateQueries({ queryKey: [base, "comments"] }),
        cache.invalidateQueries({ queryKey: [base, "social"] }),
      ]);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Envoi impossible.");
    } finally {
      setSending(false);
    }
  }

  async function loadOlder() {
    const all = [...(comments.data ?? []), ...older];
    const last = all[all.length - 1];
    if (!last || loadingOlder) return;
    setLoadingOlder(true);
    setMessage("");
    try {
      const rows = await request<Comment[]>(
        `${base}/comments?before=${last.id}`
      );
      setOlder((previous) => {
        const seen = new Set(previous.map((comment) => comment.id));
        return [...previous, ...rows.filter((comment) => !seen.has(comment.id))];
      });
      setHasMore(rows.length === 30);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Chargement impossible.");
    } finally {
      setLoadingOlder(false);
    }
  }

  async function share() {
    const url = new URL(window.location.href);
    url.hash = `/?publication=${id}`;
    setMessage("");
    try {
      if (navigator.share) {
        await navigator.share({ url: url.toString() });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(url.toString());
        setMessage("Lien copié.");
      } else {
        window.prompt("Copie le lien de la publication :", url.toString());
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      window.prompt("Copie le lien de la publication :", url.toString());
    }
  }

  const rows = [...(comments.data ?? []), ...older];
  const action = "flex min-h-12 items-center justify-center gap-2 rounded-md px-1 text-sm font-semibold hover:bg-slate-100 disabled:opacity-50";

  return (
    <div className="px-3 pb-2 text-slate-600">
      <div className="flex min-h-10 items-center justify-between gap-3 text-sm">
        {social.data ? (
          <>
            <span>{social.data.likes} J’aime</span>
            <button type="button" onClick={() => setOpen((value) => !value)}>
              {social.data.comments} commentaire{social.data.comments !== 1 ? "s" : ""}
            </button>
          </>
        ) : (
          <span>{social.isError ? "Interactions indisponibles." : "Chargement…"}</span>
        )}
      </div>

      <div className="grid grid-cols-3 border-t border-slate-200 py-1">
        <button
          type="button"
          className={`${action} ${social.data?.liked ? "text-blue-600" : ""}`}
          aria-pressed={social.data?.liked ?? false}
          disabled={busy || !social.data}
          onClick={toggleLike}
        >
          <ThumbsUp className="h-4 w-4 shrink-0" />
          J’aime
        </button>
        <button
          type="button"
          className={action}
          aria-expanded={open}
          aria-controls={`comments-${id}`}
          onClick={() => setOpen((value) => !value)}
        >
          <MessageCircle className="h-4 w-4 shrink-0" />
          Commenter
        </button>
        <button type="button" className={action} onClick={share}>
          <Share2 className="h-4 w-4 shrink-0" />
          Partager
        </button>
      </div>

      {open && (
        <div id={`comments-${id}`} className="space-y-3 border-t py-3">
          <form onSubmit={sendComment} className="space-y-2">
            <label className="block">
              <span className="sr-only">Ton prénom</span>
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Ton prénom"
                required minLength={2} maxLength={60}
                className="w-full rounded-xl border bg-slate-50 px-3 py-2 text-base text-slate-900"
              />
            </label>
            <label className="block">
              <span className="sr-only">Ton commentaire</span>
              <textarea
                value={content}
                onChange={(event) => setContent(event.target.value)}
                placeholder="Écris un commentaire…"
                required maxLength={1500} rows={2}
                className="w-full resize-y rounded-xl border bg-slate-50 px-3 py-2 text-base text-slate-900"
              />
            </label>
            <p className="text-xs">Ton prénom et ton commentaire seront publics.</p>
            <button
              type="submit"
              disabled={sending || name.trim().length < 2 || !content.trim()}
              className="rounded-full bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              {sending ? "Envoi…" : "Envoyer"}
            </button>
          </form>

          {comments.isLoading && <p className="text-sm">Chargement…</p>}
          {comments.isError && (
            <button type="button" onClick={() => comments.refetch()} className="text-sm underline">
              Chargement impossible. Réessayer
            </button>
          )}
          {rows.map((comment) => (
            <div key={comment.id} className="rounded-2xl bg-slate-100 px-3 py-2">
              <p className="break-words text-sm font-semibold text-slate-900">{comment.name}</p>
              <p className="whitespace-pre-wrap break-words text-sm text-slate-800">{comment.content}</p>
            </div>
          ))}
          {comments.data && comments.data.length === 0 && (
            <p className="text-sm">Aucun commentaire pour le moment.</p>
          )}
          {comments.data?.length === 30 && hasMore && (
            <button type="button" disabled={loadingOlder} onClick={loadOlder} className="text-sm font-semibold underline">
              {loadingOlder ? "Chargement…" : "Voir les commentaires précédents"}
            </button>
          )}
        </div>
      )}
      {message && <p role="status" className="py-2 text-sm">{message}</p>}
    </div>
  );
}
