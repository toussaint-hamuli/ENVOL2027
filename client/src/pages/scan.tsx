import { useState } from "react";

export default function ScanPage() {
  const [code, setCode] = useState("");
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  async function valider() {
    if (!code.trim()) return;
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticketCode: code.trim() }),
      });
      setResult(await res.json());
    } catch {
      setResult({ message: "Impossible de contacter le serveur." });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-nuit text-white p-6">
      <h1 className="text-2xl font-bold mb-4">Scanner un billet</h1>
      <div className="flex gap-2 mb-4">
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Code du billet (ENV-...)"
          className="flex-1 rounded-md border border-white/20 bg-white/10 px-3 py-2 text-white"
        />
        <button
          onClick={valider}
          disabled={loading}
          className="rounded-md bg-amber-500 px-4 py-2 font-semibold text-black disabled:opacity-50"
        >
          {loading ? "..." : "Valider"}
        </button>
      </div>
      {result && (
        <div className="rounded-md border border-white/20 bg-white/10 p-4">
          <pre className="whitespace-pre-wrap text-sm">
            {JSON.stringify(result, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}
