import re
from pathlib import Path

p = Path('client/src/components/WorkerScanner.tsx')
s = p.read_text()

if 'scanEventType' not in s:
    s = s.replace(
        'const [attendanceExporting, setAttendanceExporting] = useState(false);',
        '''const [attendanceExporting, setAttendanceExporting] = useState(false);

  const [scanEventType, setScanEventType] = useState("");
  const [scanEventId, setScanEventId] = useState("");
  const [scanEvents, setScanEvents] = useState<{ announcements: any[]; activities: any[] }>({ announcements: [], activities: [] });''',
        1,
    )

s = s.replace(
    'async function lookup(value: string) {\n    if (!value.trim()) return;',
    '''async function lookup(value: string) {
    if (!value.trim()) return;
    if (!scanEventType || !scanEventId) {
      setMessage("Choisis d’abord l’annonce ou l’activité pour laquelle tu scannes.");
      return;
    }''',
    1,
)

s = s.replace(
    '"/api/worker/scan/preview?value=" +\n        encodeURIComponent(value.trim())',
    '''"/api/worker/scan/preview?value=" +
        encodeURIComponent(value.trim()) +
        "&eventType=" + encodeURIComponent(scanEventType) +
        "&eventId=" + encodeURIComponent(scanEventId)''',
    1,
)

s = s.replace(
    'api("/api/worker/attendance/activities")',
    '''api("/api/worker/scan/events")
      .then((data) => {
        if (alive) setScanEvents(data);
      })
      .catch(() => {});

    api("/api/worker/attendance/activities")''',
    1,
)

s = s.replace(
    'async function confirm() {\n    if (!ticket || !valid || busy || saved) return;',
    '''async function confirm() {
    if (!ticket || !valid || busy || saved) return;
    if (!scanEventType || !scanEventId) {
      setMessage("Choisis d’abord l’annonce ou l’activité pour laquelle tu scannes.");
      return;
    }''',
    1,
)

s = s.replace(
    'const data = await api("/api/worker/scan/confirm", {\n        ticketCode: ticket.ticketCode,',
    '''const data = await api("/api/worker/scan/confirm", {
        ticketCode: ticket.ticketCode,
        eventType: scanEventType,
        eventId: Number(scanEventId),''',
    1,
)

selector = '''<div style={{ marginTop: 16 }}>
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

      '''
s = re.sub(r'<div\s*\n\s*id=\{id\}', selector + '<div\n        id={id}', s, count=1)

s = s.replace('<p>Activité : {ticket.activityTitle || "—"}</p>', '<p>Événement : {ticket.eventTitle || "—"}</p>', 1)
s = s.replace('<p>Date : {ticket.activityDate || "—"}</p>', '<p>Date : {ticket.eventDate || "—"}</p>', 1)
s = s.replace('<p>Lieu : {ticket.activityLieu || "—"}</p>', '<p>Lieu : {ticket.eventLieu || "—"}</p>', 1)
p.write_text(s)

p = Path('server/routes.ts')
s = p.read_text()

if '/api/worker/scan/events' not in s:
    events = '''  // Liste des événements disponibles pour le scan.
  app.get("/api/worker/scan/events", requireWorker, async (_req, res) => {
    const announcements = (await storage.listAnnouncements(true)).filter((a: any) => a.registrationOpen);
    const activities = await storage.listActivities(true);

    res.json({
      announcements: announcements.map((a: any) => ({ id: a.id, title: a.title, date: a.date, lieu: a.lieu })),
      activities: activities.map((a: any) => ({ id: a.id, title: a.title, date: a.date, lieu: a.lieu })),
    });
  });

'''
    s = s.replace("  // Aperçu du billet : aucune présence n'est enregistrée.", events + "  // Aperçu du billet : aucune présence n'est enregistrée.", 1)

start = s.index('app.get("/api/worker/scan/preview"')
end = s.index("  // Enregistrement uniquement après confirmation de l'ouvrier.", start)
preview = '''app.get("/api/worker/scan/preview", requireWorker, async (req, res) => {
    const value = String(req.query.value || "").trim();
    const eventType = String(req.query.eventType || "").trim();
    const eventId = Number(req.query.eventId);

    if (!value || value.length > 512) {
      return res.status(400).json({ message: "Code de billet ou QR invalide." });
    }

    if ((eventType !== "announcement" && eventType !== "activity") || !Number.isSafeInteger(eventId) || eventId <= 0) {
      return res.status(400).json({ message: "Choisis d’abord l’annonce ou l’activité pour laquelle tu scannes." });
    }

    const ticket = await storage.getScannerTicket(value);

    if (!ticket) {
      return res.status(404).json({ result: "unknown", message: "Billet introuvable." });
    }

    const ok = eventType === "announcement" ? Number(ticket.announcementId) === eventId : Number(ticket.activityId) === eventId;

    if (!ok) {
      return res.status(409).json({ result: "wrong_event", message: "Ce billet ne correspond pas à l’événement sélectionné.", ticket: { ...ticket, qrToken: undefined } });
    }

    const { qrToken, ...details } = ticket;

    return res.json({ result: ticket.status === "valid" ? "valid" : "cancelled", ticket: details });
  });

  '''
s = s[:start] + preview + s[end:]

s = re.sub(
    r'const ticket = await storage\.getScannerTicket\(value\);\s*\n\s*if \(!ticket\) \{.*?if \(ticket\.status !== "valid"\) \{',
    '''const eventType = String(req.body?.eventType || "").trim();
      const eventId = Number(req.body?.eventId);

      if ((eventType !== "announcement" && eventType !== "activity") || !Number.isSafeInteger(eventId) || eventId <= 0) {
        return res.status(400).json({ result: "wrong_event", message: "Choisis d’abord l’annonce ou l’activité pour laquelle tu scannes." });
      }

      const ticket = await storage.getScannerTicket(value);

      if (!ticket) {
        return res.status(404).json({ result: "unknown", message: "Billet introuvable." });
      }

      const ok = eventType === "announcement" ? Number(ticket.announcementId) === eventId : Number(ticket.activityId) === eventId;

      if (!ok) {
        return res.status(409).json({ result: "wrong_event", message: "Ce billet ne correspond pas à l’événement sélectionné." });
      }

      if (ticket.status !== "valid") {''',
    s,
    count=1,
    flags=re.S,
)

p.write_text(s)
print('CONTROLE EVENEMENT SCAN AJOUTE')
