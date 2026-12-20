import { useEffect, useId, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";

const button = {
  width: "100%",
  padding: 14,
  marginTop: 12,
  background: "#ea580c",
  color: "#fff",
  border: "none",
  borderRadius: 10,
  fontSize: 16,
  fontWeight: 700,
  cursor: "pointer",
} as const;

const manualInput = {
  padding: 10,
  borderRadius: 10,
  border: "1px solid #cbd5e1",
  fontSize: 15,
} as const;

export default function WorkerScanner({
  token,
  onClose,
}: {
  token: string;
  onClose: () => void;
}) {
  const id = "scanner-" + useId().replace(/:/g, "");
  const [camera, setCamera] = useState(false);
  const [code, setCode] = useState("");
  const [ticket, setTicket] = useState<any>(null);
  const [valid, setValid] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [saved, setSaved] = useState(false);
  type AttendanceRow = {
    attendanceId: number;
    ticketCode: string;
    nom: string;
    postnom: string;
    prenom: string;
    telephone: string;
    quartier: string;
    eglise: string;
    activityId: number;
    activityTitle: string;
    activityDate: string;
    activityLieu: string;
    scannedAt: number;
    deviceId: string;
    scannedBy: string;
  };

  const [attendanceActivities, setAttendanceActivities] = useState<any[]>([]);
  const [attendanceActivityId, setAttendanceActivityId] = useState("");
  const [attendance, setAttendance] = useState<any>(null);
  const [attendanceLoading, setAttendanceLoading] = useState(false);
  const [attendanceMessage, setAttendanceMessage] = useState("");
  const [attendanceExporting, setAttendanceExporting] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [manualNom, setManualNom] = useState("");
  const [manualPostnom, setManualPostnom] = useState("");
  const [manualPrenom, setManualPrenom] = useState("");
  const [manualEglise, setManualEglise] = useState("");
  const [manualQuartier, setManualQuartier] = useState("");
  const [manualTelephone, setManualTelephone] = useState("");
  const [manualSaving, setManualSaving] = useState(false);
  const [manualMessage, setManualMessage] = useState("");

  const [scanEventType, setScanEventType] = useState("");
  const [scanEventId, setScanEventId] = useState("");
  const [scanEvents, setScanEvents] = useState<{ announcements: any[]; activities: any[] }>({ announcements: [], activities: [] });

  const syncId = useRef("");
  const lookupRef = useRef<(value: string) => Promise<void>>(
    async () => {}
  );

  async function api(url: string, body?: unknown) {
    const response = await fetch(url, {
      method: body === undefined ? "GET" : "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body === undefined
          ? {}
          : { "Content-Type": "application/json" }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });

    if (!response.headers.get("content-type")?.includes("application/json")) {
      throw new Error("Réponse non JSON. Redémarre le serveur.");
    }

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || "Opération impossible.");
    }
    return data;
  }

  const flushing = useRef(false);

  function newClientId() {
    return Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
  }
  function readQueue(): any[] {
    try { return JSON.parse(localStorage.getItem("envol_manual_queue") || "[]"); } catch { return []; }
  }
  function writeQueue(q: any[]) {
    localStorage.setItem("envol_manual_queue", JSON.stringify(q));
  }
  async function sendManual(payload: any): Promise<boolean> {
    if (!navigator.onLine) {
      writeQueue([...readQueue(), payload]);
      return true;
    }
    try {
      await api("/api/worker/attendance/manual", payload);
      return false;
    } catch (e) {
      if (e instanceof TypeError) {
        writeQueue([...readQueue(), payload]);
        return true;
      }
      throw e;
    }
  }
  async function flushQueue() {
    if (flushing.current || !navigator.onLine) return;
    const q = readQueue();
    if (q.length === 0) return;
    flushing.current = true;
    let envoyes = 0;
    const restant: any[] = [];
    try {
      for (let i = 0; i < q.length; i++) {
        try {
          await api("/api/worker/attendance/manual", q[i]);
          envoyes++;
        } catch (e) {
          restant.push(...q.slice(i));
          setManualMessage("Synchronisation en attente : " + (e instanceof Error ? e.message : "erreur"));
          break;
        }
      }
      writeQueue(restant);
      if (envoyes > 0) {
        setManualMessage(envoyes + " enregistrement(s) synchronisé(s).");
        try { await loadAttendance(); } catch {}
      }
    } finally {
      flushing.current = false;
    }
  }
  useEffect(() => {
    flushQueue();
    window.addEventListener("online", flushQueue);
    const t = setInterval(flushQueue, 30000);
    return () => {
      window.removeEventListener("online", flushQueue);
      clearInterval(t);
    };
  }, [token]);

  async function addManual() {
    setManualMessage("");
    if (!attendanceActivityId) {
      setManualMessage("Choisis d’abord une activité.");
      return;
    }
    const noms = [manualNom, manualPostnom, manualPrenom].filter((v) => v.trim().length > 0).length;
    if (noms < 2) {
      setManualMessage("Indique au moins deux noms.");
      return;
    }
    setManualSaving(true);
    try {
      const clientId = newClientId();
      const queued = await sendManual({
        clientId,
        eventId: Number(attendanceActivityId),
        nom: manualNom,
        postnom: manualPostnom,
        prenom: manualPrenom,
        eglise: manualEglise,
        quartier: manualQuartier,
        telephone: manualTelephone.trim() || "MANUEL-" + clientId,
      });
      setManualNom("");
      setManualPostnom("");
      setManualPrenom("");
      setManualEglise("");
      setManualQuartier("");
      setManualTelephone("");
      setManualMessage(
        queued
          ? "Hors ligne : enregistré sur le téléphone (" + readQueue().length + " en attente). Envoi automatique au retour du réseau."
          : "Présence enregistrée."
      );
      if (queued) return;
      await loadAttendance();
    } catch (error) {
      setManualMessage(error instanceof Error ? error.message : "Ajout impossible.");
    } finally {
      setManualSaving(false);
    }
  }

  async function lookup(value: string) {
    if (!value.trim()) return;
    if (!scanEventType || !scanEventId) {
      setMessage("Choisis d’abord l’annonce ou l’activité pour laquelle tu scannes.");
      return;
    }
    setBusy(true);
    setMessage("");
    setTicket(null);
    setSaved(false);
    setValid(false);

    try {
      const data = await api(
        "/api/worker/scan/preview?value=" +
        encodeURIComponent(value.trim()) +
        "&eventType=" + encodeURIComponent(scanEventType) +
        "&eventId=" + encodeURIComponent(scanEventId)
      );
      setTicket(data.ticket);
      setValid(data.result === "valid");
      syncId.current = crypto.randomUUID();

      if (data.result !== "valid") {
        setMessage("Billet non valide : enregistrement interdit.");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Erreur.");
    } finally {
      setBusy(false);
    }
  }

  lookupRef.current = lookup;
  useEffect(() => {
    let alive = true;

    api("/api/worker/scan/events")
      .then((data) => {
        if (alive) setScanEvents(data);
      })
      .catch(() => {});

    api("/api/worker/attendance/activities")
      .then((data) => {
        if (alive) setAttendanceActivities(data);
      })
      .catch((error) => {
        if (alive) {
          setAttendanceMessage(
            error instanceof Error
              ? error.message
              : "Impossible de charger les activités."
          );
        }
      });

    return () => {
      alive = false;
    };
  }, []);


  useEffect(() => {
    if (!camera) return;

    let disposed = false;
    let detected = false;
    const reader = new Html5Qrcode(id);

    const started = reader.start(
      { facingMode: "environment" },
      { fps: 10 },
      (text) => {
        if (disposed || detected) return;
        detected = true;
        setCamera(false);
        setCode(text);
        void lookupRef.current(text);
      },
      () => {}
    );

    void started.catch(() => {
      if (disposed) return;
      setCamera(false);
      setMessage(
        "Caméra inaccessible. Vérifie l'autorisation caméra du navigateur."
      );
    });

    return () => {
      disposed = true;
      void started
        .then(() => reader.stop())
        .then(() => reader.clear())
        .catch(() => {});
    };
  }, [camera, id]);

  async function confirm() {
    if (!ticket || !valid || busy || saved) return;
    if (!scanEventType || !scanEventId) {
      setMessage("Choisis d’abord l’annonce ou l’activité pour laquelle tu scannes.");
      return;
    }
    setBusy(true);
    setMessage("");

    try {
      let deviceId = localStorage.getItem("envol_scanner_device");
      if (!deviceId) {
        deviceId = crypto.randomUUID();
        localStorage.setItem("envol_scanner_device", deviceId);
      }

      const data = await api("/api/worker/scan/confirm", {
        ticketCode: ticket.ticketCode,
        eventType: scanEventType,
        eventId: Number(scanEventId),
        deviceId,
        syncId: syncId.current,
      });

      if (!["valid", "already_scanned"].includes(data.result)) {
        throw new Error("Présence non enregistrée.");
      }

      setSaved(true);
      setMessage(
        data.result === "already_scanned"
          ? "Ce participant est déjà enregistré présent."
          : "Présence enregistrée."
      );
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Erreur.");
    } finally {
      setBusy(false);
    }
  }

  async function loadAttendance() {
    if (!attendanceActivityId) {
      setAttendanceMessage("Choisis une activité.");
      return;
    }

    setAttendanceLoading(true);
    setAttendanceMessage("");

    try {
      const data = await api(
        "/api/worker/attendance?activityId=" + attendanceActivityId
      );
      setAttendance(data);
    } catch (error) {
      setAttendance(null);
      setAttendanceMessage(
        error instanceof Error ? error.message : "Erreur."
      );
    } finally {
      setAttendanceLoading(false);
    }
  }

  async function exportAttendance() {
    if (!attendanceActivityId || attendanceExporting) return;

    setAttendanceExporting(true);
    setAttendanceMessage("");

    try {
      const response = await fetch(
        "/api/worker/attendance/export?activityId=" + attendanceActivityId,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        let message = "Export impossible.";

        try {
          const data = await response.json();
          message = data.message || message;
        } catch {}

        throw new Error(message);
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "presences-activite-" + attendanceActivityId + ".xlsx";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (error) {
      setAttendanceMessage(
        error instanceof Error ? error.message : "Erreur."
      );
    } finally {
      setAttendanceExporting(false);
    }
  }

  function startCamera() {
    setTicket(null);
    setSaved(false);
    setValid(false);
    setMessage("");
    setCode("");
    setCamera(true);
  }

  return (
    <section style={{
      background: "#fff",
      color: "#0f172a",
      padding: 20,
      borderRadius: 16,
      margin: "24px 0",
      gridColumn: "1 / -1",
    }}>
      <h2 style={{ fontSize: 22, fontWeight: 800 }}>
        Scanner un billet
      </h2>

      <div style={{ marginTop: 16 }}>
        <label style={{ display: "block", marginBottom: 8 }}>
          Événement à scanner
          <select value={scanEventType} onChange={(event) => { setScanEventType(event.target.value); setScanEventId(""); setTicket(null); setValid(false); setSaved(false); setMessage(""); }} style={{ width: "100%", boxSizing: "border-box", padding: 14, marginTop: 8, border: "1px solid #94a3b8", borderRadius: 10, color: "#0f172a", background: "#fff" }}>
            <option value="">Choisir le type d’événement</option>
            <option value="announcement">Annonce avec inscription</option>
            <option value="activity">Activité</option>
          </select>
        </label>
        <label style={{ display: "block" }}>
          {scanEventType === "announcement" ? "Annonce" : "Activité"}
          <select value={scanEventId} onChange={(event) => { setScanEventId(event.target.value); setTicket(null); setValid(false); setSaved(false); setMessage(""); }} disabled={!scanEventType} style={{ width: "100%", boxSizing: "border-box", padding: 14, marginTop: 8, border: "1px solid #94a3b8", borderRadius: 10, color: "#0f172a", background: "#fff" }}>
            <option value="">{scanEventType === "announcement" ? "Choisir une annonce" : "Choisir une activité"}</option>
            {scanEventType === "announcement" && scanEvents.announcements.map((a) => <option key={a.id} value={String(a.id)}>{a.title}</option>)}
            {scanEventType === "activity" && scanEvents.activities.map((a) => <option key={a.id} value={String(a.id)}>{a.title}</option>)}
          </select>
        </label>
      </div>

      <div
        id={id}
        style={{ width: "100%", overflow: "hidden", marginTop: 16 }}
      />

      {!camera && !ticket && (
        <button
          type="button"
          onClick={startCamera}
          disabled={busy}
          style={button}
        >
          Ouvrir la caméra
        </button>
      )}

      {camera && (
        <button
          type="button"
          onClick={() => setCamera(false)}
          style={{ ...button, background: "#334155" }}
        >
          Arrêter la caméra
        </button>
      )}

      {!camera && !ticket && (
        <form onSubmit={(event) => {
          event.preventDefault();
          void lookup(code);
        }}>
          <label style={{ display: "block", marginTop: 20 }}>
            Ou saisir le code du billet
            <input
              value={code}
              onChange={(event) => setCode(event.target.value)}
              placeholder="ENV-..."
              required
              disabled={busy}
              style={{
                width: "100%",
                boxSizing: "border-box",
                padding: 14,
                marginTop: 8,
                border: "1px solid #94a3b8",
                borderRadius: 10,
                color: "#0f172a",
                background: "#fff",
              }}
            />
          </label>
          <button type="submit" disabled={busy} style={button}>
            {busy ? "Recherche..." : "Afficher le billet"}
          </button>
        </form>
      )}

      {ticket && (
        <div style={{ marginTop: 20 }}>
          <h3 style={{ fontSize: 20, fontWeight: 800 }}>
            {[ticket.nom, ticket.postnom, ticket.prenom]
              .filter(Boolean).join(" ")}
          </h3>
          <p>Billet : {ticket.ticketCode}</p>
          <p>Événement : {ticket.eventTitle || "—"}</p>
          <p>Date : {ticket.eventDate || "—"}</p>
          <p>Lieu : {ticket.eventLieu || "—"}</p>
          <p>Quartier : {ticket.quartier || "—"}</p>
          <p>Église : {ticket.eglise || "—"}</p>

          {valid && !saved && (
            <button
              type="button"
              onClick={() => void confirm()}
              disabled={busy}
              style={button}
            >
              {busy ? "Enregistrement..." : "OK, enregistrer"}
            </button>
          )}

          <button
            type="button"
            onClick={startCamera}
            disabled={busy}
            style={{ ...button, background: "#334155" }}
          >
            Scanner le suivant
          </button>
        </div>
      )}

      {message && (
        <p role="status" style={{
          marginTop: 16,
          padding: 14,
          background: "#f1f5f9",
          borderRadius: 10,
        }}>
          {message}
        </p>
      )}

      <button
        type="button"
        onClick={onClose}
        disabled={busy}
        style={{ ...button, background: "#334155" }}
      >
        Fermer le scanner
      </button>
    
      <section style={{
        background: "#fff",
        color: "#0f172a",
        padding: 20,
        borderRadius: 16,
        marginTop: 24,
        gridColumn: "1 / -1",
      }}>
        <div style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 12,
          alignItems: "center",
          justifyContent: "space-between",
        }}>
          <div>
            <h2 style={{ fontSize: 22, fontWeight: 800 }}>
              Présences / Excel
            </h2>
            <p style={{ marginTop: 4, color: "#475569" }}>
              Liste des participants enregistrés présents, par activité.
            </p>
          </div>

          <div style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 8,
          }}>
            <select
              value={attendanceActivityId}
              onChange={(event) => {
                setAttendanceActivityId(event.target.value);
                setAttendance(null);
                setAttendanceMessage("");
              }}
              style={{
                padding: 10,
                borderRadius: 10,
                border: "1px solid #cbd5e1",
                minWidth: 220,
              }}
            >
              <option value="">Choisir une activité</option>
              {attendanceActivities.map((activity) => (
                <option key={activity.id} value={String(activity.id)}>
                  {activity.title}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={loadAttendance}
              disabled={!attendanceActivityId || attendanceLoading}
              style={{
                padding: 10,
                borderRadius: 10,
                border: "none",
                background: "#0f172a",
                color: "#fff",
                fontWeight: 700,
              }}
            >
              {attendanceLoading ? "Chargement…" : "Actualiser"}
            </button>

            <button
              type="button"
              onClick={exportAttendance}
              disabled={!attendanceActivityId || attendanceExporting}
              style={{
                padding: 10,
                borderRadius: 10,
                border: "none",
                background: "#059669",
                color: "#fff",
                fontWeight: 700,
              }}
            >
              {attendanceExporting ? "Export…" : "Exporter Excel"}
            </button>

            <button
              type="button"
              onClick={() => {
                setManualOpen((v) => !v);
                setManualMessage("");
              }}
              style={{
                padding: 10,
                borderRadius: 10,
                border: "none",
                background: "#ea580c",
                color: "#fff",
                fontWeight: 700,
              }}
            >
              + Ajouter manuellement
            </button>
          </div>

          {manualOpen ? (
            <div style={{ marginTop: 12, padding: 12, border: "1px solid #e2e8f0", borderRadius: 12, display: "grid", gap: 8 }}>
              <p style={{ margin: 0, fontWeight: 700, color: "#0f172a" }}>
                Ajouter une personne sans téléphone
              </p>
              <input value={manualNom} onChange={(e) => setManualNom(e.target.value)} placeholder="Nom" style={manualInput} />
              <input value={manualPostnom} onChange={(e) => setManualPostnom(e.target.value)} placeholder="Postnom" style={manualInput} />
              <input value={manualPrenom} onChange={(e) => setManualPrenom(e.target.value)} placeholder="Prénom" style={manualInput} />
              <input value={manualEglise} onChange={(e) => setManualEglise(e.target.value)} placeholder="Église" style={manualInput} />
              <input value={manualQuartier} onChange={(e) => setManualQuartier(e.target.value)} placeholder="Quartier" style={manualInput} />
              <input value={manualTelephone} onChange={(e) => setManualTelephone(e.target.value)} placeholder="Téléphone (facultatif)" style={manualInput} />
              {manualMessage ? (
                <p style={{ margin: 0, color: "#b91c1c", fontSize: 14 }}>{manualMessage}</p>
              ) : null}
              <button
                type="button"
                onClick={addManual}
                disabled={manualSaving}
                style={{
                  padding: 12,
                  borderRadius: 10,
                  border: "none",
                  background: "#059669",
                  color: "#fff",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                {manualSaving ? "Ajout…" : "Enregistrer la présence"}
              </button>
            </div>
          ) : null}
        </div>

        {attendanceMessage ? (
          <p style={{
            marginTop: 16,
            padding: 12,
            borderRadius: 10,
            background: "#fef3c7",
            color: "#92400e",
          }}>
            {attendanceMessage}
          </p>
        ) : null}

        {attendance ? (
          <div style={{ marginTop: 20 }}>
            <p style={{ fontWeight: 700 }}>
              {attendance.activity.title} — {attendance.total} participant
              {attendance.total === 1 ? "" : "s"} présent
              {attendance.total === 1 ? "" : "s"}
            </p>

            <div style={{
              marginTop: 12,
              overflowX: "auto",
            }}>
              <table style={{
                width: "100%",
                minWidth: 900,
                borderCollapse: "collapse",
                fontSize: 14,
              }}>
                <thead>
                  <tr style={{ background: "#0f172a", color: "#fff" }}>
                    <th style={{ padding: 10, textAlign: "left" }}>Code du billet</th>
                    <th style={{ padding: 10, textAlign: "left" }}>Participant</th>
                    <th style={{ padding: 10, textAlign: "left" }}>Téléphone</th>
                    <th style={{ padding: 10, textAlign: "left" }}>Église</th>
                    <th style={{ padding: 10, textAlign: "left" }}>Scan — CAT</th>
                    <th style={{ padding: 10, textAlign: "left" }}>Scanné par</th>
                  </tr>
                </thead>
                <tbody>
                  {attendance.rows.map((row: AttendanceRow) => (
                    <tr key={row.attendanceId} style={{
                      borderBottom: "1px solid #e2e8f0",
                    }}>
                      <td style={{ padding: 10, fontFamily: "monospace", fontSize: 12 }}>
                        {row.ticketCode}
                      </td>
                      <td style={{ padding: 10 }}>
                        {[row.nom, row.postnom, row.prenom]
                          .filter(Boolean)
                          .join(" ") || "Non renseigné"}
                      </td>
                      <td style={{ padding: 10 }}>{row.telephone || "—"}</td>
                      <td style={{ padding: 10 }}>{row.eglise || "—"}</td>
                      <td style={{ padding: 10 }}>
                        {new Intl.DateTimeFormat("fr-FR", {
                          timeZone: "Africa/Lubumbashi",
                          dateStyle: "short",
                          timeStyle: "medium",
                        }).format(new Date(Number(row.scannedAt)))}
                      </td>
                      <td style={{ padding: 10 }}>{row.scannedBy}</td>
                    </tr>
                  ))}
                  {attendance.rows.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{
                        padding: 24,
                        textAlign: "center",
                        color: "#475569",
                      }}>
                        Aucune présence enregistrée pour cette activité.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <p style={{ marginTop: 16, color: "#475569" }}>
            Choisis une activité, puis appuie sur « Actualiser ».
          </p>
        )}
      </section>

</section>
  );
}
