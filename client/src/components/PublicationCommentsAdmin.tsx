import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

type Comment = {
  id: number;
  name: string;
  content: string;
  createdAt: number;
};

export default function PublicationCommentsAdmin({ id }: { id: number }) {
  const cache = useQueryClient();
  const [open, setOpen] = useState(false);
  const [older, setOlder] = useState<Comment[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState<number | null>(null);
  const [error, setError] = useState("");
  const url = `/api/admin/publications/${id}/comments`;

  const comments = useQuery<Comment[]>({
    queryKey: [url],
    queryFn: async () => (await apiRequest("GET", url)).json(),
    enabled: open,
  });

  async function loadOlder() {
    const all = [...(comments.data ?? []), ...older];
    const last = all[all.length - 1];
    if (!last || loading) return;

    setLoading(true);
    setError("");
    try {
      const rows: Comment[] = await (
        await apiRequest("GET", `${url}?before=${last.id}`)
      ).json();

      setOlder((previous) => {
        const seen = new Set(previous.map((comment) => comment.id));
        return [
          ...previous,
          ...rows.filter((comment) => !seen.has(comment.id)),
        ];
      });
      setHasMore(rows.length === 30);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Chargement impossible."
      );
    } finally {
      setLoading(false);
    }
  }

  async function remove(comment: Comment) {
    if (deleting !== null) return;

    const confirmed = window.confirm(
      `Supprimer définitivement le commentaire de ${comment.name} ?\n\n${comment.content}`
    );
    if (!confirmed) return;

    setDeleting(comment.id);
    setError("");
    try {
      await apiRequest(
        "DELETE",
        `/api/admin/publication-comments/${comment.id}`
      );

      setOlder([]);
      setHasMore(true);
      await Promise.all([
        cache.invalidateQueries({ queryKey: [url] }),
        cache.invalidateQueries({
          queryKey: [`/api/public/publications/${id}`],
        }),
      ]);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Suppression impossible."
      );
    } finally {
      setDeleting(null);
    }
  }

  return (
    <div className="mt-3 border-t pt-3">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="text-sm font-semibold text-nuit underline"
      >
        {open ? "Masquer les commentaires" : "Gérer les commentaires"}
      </button>

      {open && (
        <div className="mt-3 space-y-3">
          <button
            type="button"
            onClick={() => {
              setOlder([]);
              setHasMore(true);
              void comments.refetch();
            }}
            className="text-xs underline"
          >
            Actualiser
          </button>

          {comments.isLoading && (
            <p className="text-sm">Chargement…</p>
          )}

          {comments.isError && (
            <p role="alert" className="text-sm text-red-600">
              Impossible de charger les commentaires.
            </p>
          )}

          {comments.data?.length === 0 && (
            <p className="text-sm text-muted-foreground">
              Aucun commentaire.
            </p>
          )}

          {[...(comments.data ?? []), ...older].map((comment) => (
            <div
              key={comment.id}
              className="rounded-xl bg-slate-100 p-3"
            >
              <p className="break-words text-sm font-semibold">
                {comment.name}
              </p>
              <p className="whitespace-pre-wrap break-words text-sm">
                {comment.content}
              </p>
              <button
                type="button"
                disabled={deleting !== null}
                onClick={() => remove(comment)}
                className="mt-2 text-xs font-semibold text-red-600 underline disabled:opacity-50"
              >
                {deleting === comment.id
                  ? "Suppression…"
                  : "Supprimer ce commentaire"}
              </button>
            </div>
          ))}

          {comments.data?.length === 30 && hasMore && (
            <button
              type="button"
              disabled={loading}
              onClick={loadOlder}
              className="text-sm underline"
            >
              {loading ? "Chargement…" : "Voir les précédents"}
            </button>
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="mt-2 text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
