from pathlib import Path

p = Path('server/storage.ts')
s = p.read_text()

old = '''        an.id AS "announcementId",
        COALESCE(a.title, an.title) AS "eventTitle",
        COALESCE(a.date::text, an.date::text) AS "eventDate",
        COALESCE(a.lieu, an.lieu) AS "eventLieu"
      FROM registrations r
      INNER JOIN participants p ON p.id = r.participant_id
      LEFT JOIN activities a ON a.id = r.activity_id
      LEFT JOIN announcements an ON an.id = r.announcement_id
      WHERE r.ticket_code = ${value} OR r.qr_token = ${value}'''
new = '''        an.id AS "announcementId",
        an.date AS "announcementStartDate",
        an.end_date AS "announcementEndDate",
        COALESCE(a.title, an.title) AS "eventTitle",
        COALESCE(a.date::text, an.date::text) AS "eventDate",
        COALESCE(a.lieu, an.lieu) AS "eventLieu"
      FROM registrations r
      INNER JOIN participants p ON p.id = r.participant_id
      LEFT JOIN activities a ON a.id = r.activity_id
      LEFT JOIN announcements an ON an.id = r.announcement_id
      WHERE r.ticket_code = ${value} OR r.qr_token = ${value}'''
if old not in s:
    raise SystemExit('BLOC SCANNER TICKET INTROUVABLE')
s = s.replace(old, new, 1)
p.write_text(s)
print('ETAPE 1 OK')

p = Path('server/storage.ts')
s = p.read_text()

old = '''      const inserted = await db.insert(attendance)
        .values({
          registrationId,
          scannedAt,
          deviceId: input.deviceId,
          syncId: input.syncId,
          source,
        })
        .onConflictDoNothing()
        .returning();'''
new = '''      const scanDate = new Date(scannedAt).toLocaleDateString("en-CA", {
        timeZone: "Africa/Lubumbashi",
      });
      const startDate = ticket.announcementStartDate
        ? new Date(`${ticket.announcementStartDate}T00:00:00Z`)
        : null;
      const endDate = ticket.announcementEndDate
        ? new Date(`${ticket.announcementEndDate}T00:00:00Z`)
        : null;
      const scanTime = new Date(`${scanDate}T00:00:00Z`);

      let dayNumber = 1;
      if (startDate && endDate && scanTime >= startDate && scanTime <= endDate) {
        dayNumber = Math.floor((scanTime.getTime() - startDate.getTime()) / 86400000) + 1;
      }

      const inserted = await db.insert(attendance)
        .values({
          registrationId,
          scannedAt,
          deviceId: input.deviceId,
          syncId: input.syncId,
          source,
          dayNumber,
        })
        .onConflictDoNothing()
        .returning();'''
if old not in s:
    raise SystemExit('BLOC INSERT ATTENDANCE INTROUVABLE')
s = s.replace(old, new, 1)
p.write_text(s)
print('ETAPE 2 OK')

p = Path('server/storage.ts')
s = p.read_text()

old = '''        at.scanned_at AS "scannedAt",
        at.device_id AS "deviceId",'''
new = '''        at.scanned_at AS "scannedAt",
        at.day_number AS "dayNumber",
        at.device_id AS "deviceId",'''
if old not in s:
    raise SystemExit('BLOC LIST ATTENDANCE INTROUVABLE')
s = s.replace(old, new, 1)
p.write_text(s)

p = Path('server/routes.ts')
s = p.read_text()

old = '''          { width: 28 },
        ];
        const headings = ['''
new = '''          { width: 28 },
          { width: 10 },
        ];
        const headings = ['''
if old not in s:
    raise SystemExit('BLOC COLONNES INTROUVABLE')
s = s.replace(old, new, 1)

old = '''          "N°", "Code du billet", "Nom", "Postnom", "Prénom",
          "Téléphone", "Quartier", "Église",
          "Date / heure du scan — CAT", "Scanné par",
        ];'''
new = '''          "N°", "Code du billet", "Jour", "Nom", "Postnom", "Prénom",
          "Téléphone", "Quartier", "Église",
          "Date / heure du scan — CAT", "Scanné par",
        ];'''
if old not in s:
    raise SystemExit('BLOC ENTETES EXCEL INTROUVABLE')
s = s.replace(old, new, 1)

old = '''            String(r.ticketCode || ""),
            String(r.nom || ""),'''
new = '''            String(r.ticketCode || ""),
            "Jour " + Number(r.dayNumber || 1),
            String(r.nom || ""),'''
if old not in s:
    raise SystemExit('BLOC LIGNES EXCEL INTROUVABLE')
s = s.replace(old, new, 1)

old = '''            from: { row: 10, column: 1 },
            to: { row: Math.max(10, ws.rowCount), column: 10 },'''
new = '''            from: { row: 10, column: 1 },
            to: { row: Math.max(10, ws.rowCount), column: 11 },'''
if old not in s:
    raise SystemExit('BLOC AUTOFILTER INTROUVABLE')
s = s.replace(old, new, 1)
p.write_text(s)
print('ETAPE 3 OK')

p = Path('client/src/pages/admin.tsx')
s = p.read_text()

old = '''  activityId: null,
  registrationOpen: false,'''
new = '''  activityId: null,
  endDate: "",
  registrationOpen: false,'''
if old not in s:
    raise SystemExit('BLOC EMPTY ANNONCE INTROUVABLE')
s = s.replace(old, new, 1)

old = '''              <Field label="Date *"><Input type="date" value={edit.date} onChange={(e) => setEdit({ ...edit, date: e.target.value })} className="h-11 rounded-xl" data-testid="input-ann-date" /></Field>'''
new = '''              <Field label="Date de début *"><Input type="date" value={edit.date} onChange={(e) => setEdit({ ...edit, date: e.target.value })} className="h-11 rounded-xl" data-testid="input-ann-date" /></Field>
              <Field label="Date de fin (multi-jours)" hint="Laisse vide pour une activité d’un seul jour."><Input type="date" value={edit.endDate || ""} onChange={(e) => setEdit({ ...edit, endDate: e.target.value })} className="h-11 rounded-xl" data-testid="input-ann-end-date" /></Field>'''
if old not in s:
    raise SystemExit('BLOC DATE ANNONCE INTROUVABLE')
s = s.replace(old, new, 1)
p.write_text(s)
print('MULTI-JOURS AJOUTE')
