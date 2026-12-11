import {
  admins, settings, slides, publications, announcements, activities,
  suggestions, workers, contributions,
  participants, registrations,
  ticketAccounts, attendance,
  scannerDevices, scanLogs,
} from "@shared/schema";

import type {
  Admin, Slide, Publication, InsertPublication, Announcement, InsertAnnouncement,
  Activity, InsertActivity, Suggestion,
  Worker, InsertWorker, Contribution,
  InsertContribution, SiteSettings,
  Participant, InsertParticipant,
  Registration, ScannerDevice,
} from "@shared/schema";

import { drizzle } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";
import { eq, desc, asc, sql, and } from "drizzle-orm";
import crypto from "node:crypto";

const sqlite = new Database(process.env.DB_PATH || "data.db");

sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");

sqlite.exec(`
CREATE TABLE IF NOT EXISTS admins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS publications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL DEFAULT '',
  media_type TEXT NOT NULL DEFAULT 'image',
  media_url TEXT NOT NULL DEFAULT '',
  position INTEGER NOT NULL DEFAULT 0,
  published INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS publication_likes (
  publication_id INTEGER NOT NULL,
  visitor_id TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (publication_id, visitor_id),
  FOREIGN KEY (publication_id) REFERENCES publications(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS publication_comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  publication_id INTEGER NOT NULL,
  visitor_id TEXT NOT NULL,
  name TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  FOREIGN KEY (publication_id) REFERENCES publications(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS publication_comments_post
ON publication_comments(publication_id, id);



CREATE TABLE IF NOT EXISTS slides (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  image TEXT NOT NULL,
  position INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS announcements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  date TEXT NOT NULL,
  lieu TEXT NOT NULL DEFAULT '',
  tag TEXT NOT NULL DEFAULT 'Général',
  description TEXT NOT NULL DEFAULT '',
  image TEXT NOT NULL DEFAULT '',
  published INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS activities (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  date TEXT NOT NULL DEFAULT '',
  lieu TEXT NOT NULL DEFAULT '',
  image TEXT NOT NULL DEFAULT '',
  fb_photos TEXT NOT NULL DEFAULT '',
  fb_videos TEXT NOT NULL DEFAULT '',
  schedule TEXT NOT NULL DEFAULT '',
  theme TEXT NOT NULL DEFAULT '',
  speakers TEXT NOT NULL DEFAULT '',
  program_url TEXT NOT NULL DEFAULT '',
  gallery TEXT NOT NULL DEFAULT '[]',
  upcoming INTEGER NOT NULL DEFAULT 0,
  published INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS suggestions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  content TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Autre',
  status TEXT NOT NULL DEFAULT 'pending',
  likes INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS workers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nom TEXT NOT NULL,
  whatsapp TEXT NOT NULL,
  age TEXT NOT NULL DEFAULT '',
  eglise TEXT NOT NULL DEFAULT '',
  departement TEXT NOT NULL,
  disponibilite TEXT NOT NULL DEFAULT '',
  motivation TEXT NOT NULL DEFAULT '',
  statut TEXT NOT NULL DEFAULT 'nouveau',
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS contributions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nom TEXT NOT NULL,
  whatsapp TEXT NOT NULL,
  type TEXT NOT NULL,
  details TEXT NOT NULL DEFAULT '',
  montant TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS departments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS worker_departments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  worker_id INTEGER NOT NULL,
  department_id INTEGER NOT NULL,
  role TEXT NOT NULL DEFAULT 'ouvrier',
  chief_position TEXT NOT NULL DEFAULT '',
  UNIQUE(worker_id, department_id),
  FOREIGN KEY(worker_id) REFERENCES workers(id) ON DELETE CASCADE,
  FOREIGN KEY(department_id) REFERENCES departments(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS worker_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  worker_id INTEGER NOT NULL,
  content TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'visible',
  created_at INTEGER NOT NULL,
  FOREIGN KEY(worker_id) REFERENCES workers(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS department_announcements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  department_id INTEGER,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  author TEXT NOT NULL,
  published INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS participants (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nom TEXT NOT NULL,
  postnom TEXT NOT NULL,
  prenom TEXT NOT NULL,
  quartier TEXT NOT NULL,
  eglise TEXT NOT NULL DEFAULT '',
  telephone TEXT NOT NULL,
  dedupe_key TEXT NOT NULL UNIQUE,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS ticket_accounts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  telephone TEXT NOT NULL UNIQUE,
  code_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS registrations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  participant_id INTEGER NOT NULL,
  activity_id INTEGER NOT NULL,
  ticket_code TEXT NOT NULL UNIQUE,
  qr_token TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'valid',
  created_at INTEGER NOT NULL,
  UNIQUE(participant_id, activity_id),
  FOREIGN KEY(participant_id) REFERENCES participants(id) ON DELETE CASCADE,
  FOREIGN KEY(activity_id) REFERENCES activities(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS attendance (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  registration_id INTEGER NOT NULL UNIQUE,
  scanned_at INTEGER NOT NULL,
  device_id TEXT NOT NULL,
  sync_id TEXT NOT NULL UNIQUE,
  source TEXT NOT NULL DEFAULT 'online',
  FOREIGN KEY(registration_id) REFERENCES registrations(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS scanner_devices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  device_id TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  department TEXT NOT NULL DEFAULT 'Protocole',
  active INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL,
  last_sync_at INTEGER
);

CREATE TABLE IF NOT EXISTS scan_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  registration_id INTEGER,
  ticket_code TEXT NOT NULL,
  device_id TEXT NOT NULL,
  result TEXT NOT NULL,
  scanned_at INTEGER NOT NULL,
  sync_id TEXT NOT NULL UNIQUE,
  FOREIGN KEY(registration_id) REFERENCES registrations(id) ON DELETE SET NULL
);
`);

const workerColumns = sqlite
  .prepare("PRAGMA table_info(workers)")
  .all() as Array<{ name: string }>;

if (!workerColumns.some((column) => column.name === "password_hash")) {
  sqlite.exec("ALTER TABLE workers ADD COLUMN password_hash TEXT");
}

if (!workerColumns.some((column) => column.name === "account_enabled")) {
  sqlite.exec(
    "ALTER TABLE workers ADD COLUMN account_enabled INTEGER NOT NULL DEFAULT 0"
  );
}

export const db = drizzle(sqlite);

export class DatabaseStorage {

  getAdminByUsername(username: string): Admin | undefined {
    return db.select().from(admins)
      .where(eq(admins.username, username)).get();
  }

  countAdmins(): number {
    return db.select({ c: sql<number>`count(*)` })
      .from(admins).get()!.c;
  }

  createAdmin(username: string, passwordHash: string) {
    return db.insert(admins)
      .values({ username, passwordHash })
      .returning().get();
  }

  updateAdminPassword(id: number, passwordHash: string) {
    db.update(admins).set({ passwordHash })
      .where(eq(admins.id, id)).run();
  }

  getSettings(): SiteSettings {
    const rows = db.select().from(settings).all();
    const out: Record<string, unknown> = {};

    for (const row of rows) {
      out[row.key] = JSON.parse(row.value);
    }

    return out as SiteSettings;
  }

  setSettings(patch: Partial<SiteSettings>) {
    for (const [key, value] of Object.entries(patch)) {
      db.insert(settings)
        .values({ key, value: JSON.stringify(value) })
        .onConflictDoUpdate({
          target: settings.key,
          set: { value: JSON.stringify(value) },
        })
        .run();
    }

    return this.getSettings();
  }

  listSlides(): Slide[] {
    return db.select().from(slides)
      .orderBy(asc(slides.position), asc(slides.id)).all();
  }

  addSlide(image: string, position: number) {
    sqlite.exec("UPDATE slides SET position = position + 1");
    return db.insert(slides).values({ image, position: 0 })
      .returning().get();
  }

  updateSlide(id: number, image: string) {
    return db.update(slides).set({ image })
      .where(eq(slides.id, id)).returning().get();
  }

  deleteSlide(id: number) {
    db.delete(slides).where(eq(slides.id, id)).run();
  }

  listPublications(includeDrafts = false): Publication[] {
    const query = db.select().from(publications);

    return (includeDrafts
      ? query
      : query.where(eq(publications.published, true)))
      .orderBy(asc(publications.position), desc(publications.id)).all();
  }


  getPublishedPublication(id: number) {
    return db.select().from(publications)
      .where(and(eq(publications.id, id), eq(publications.published, true)))
      .get();
  }

  publicationSocial(id: number, visitorId: string) {
    const likes = sqlite.prepare(
      "SELECT COUNT(*) AS total FROM publication_likes WHERE publication_id = ?"
    ).get(id) as { total: number };

    const comments = sqlite.prepare(
      "SELECT COUNT(*) AS total FROM publication_comments WHERE publication_id = ?"
    ).get(id) as { total: number };

    const liked = Boolean(sqlite.prepare(
      "SELECT 1 FROM publication_likes WHERE publication_id = ? AND visitor_id = ?"
    ).get(id, visitorId));

    return {
      likes: likes.total,
      comments: comments.total,
      liked,
    };
  }

  setPublicationLike(id: number, visitorId: string, liked: boolean) {
    if (liked) {
      sqlite.prepare(
        "INSERT OR IGNORE INTO publication_likes (publication_id, visitor_id, created_at) VALUES (?, ?, ?)"
      ).run(id, visitorId, Date.now());
    } else {
      sqlite.prepare(
        "DELETE FROM publication_likes WHERE publication_id = ? AND visitor_id = ?"
      ).run(id, visitorId);
    }
    return this.publicationSocial(id, visitorId);
  }

  listPublicationComments(id: number, before?: number) {
    return sqlite.prepare(`
      SELECT id, name, content, created_at AS createdAt
      FROM publication_comments
      WHERE publication_id = ? AND id < ?
      ORDER BY id DESC
      LIMIT 30
    `).all(id, before ?? Number.MAX_SAFE_INTEGER) as {
      id: number;
      name: string;
      content: string;
      createdAt: number;
    }[];
  }

  addPublicationComment(
    id: number,
    visitorId: string,
    name: string,
    content: string
  ) {
    return sqlite.transaction(() => {
      const recent = sqlite.prepare(`
        SELECT created_at AS createdAt
        FROM publication_comments
        WHERE visitor_id = ?
        ORDER BY created_at DESC
        LIMIT 1
      `).get(visitorId) as { createdAt: number } | undefined;

      if (recent && Date.now() - recent.createdAt < 30000) {
        return null;
      }

      const result = sqlite.prepare(`
        INSERT INTO publication_comments
          (publication_id, visitor_id, name, content, created_at)
        VALUES (?, ?, ?, ?, ?)
      `).run(id, visitorId, name, content, Date.now());

      return sqlite.prepare(`
        SELECT id, name, content, created_at AS createdAt
        FROM publication_comments
        WHERE id = ?
      `).get(result.lastInsertRowid);
    })();
  }

  deletePublicationComment(id: number) {
    return sqlite.prepare(
      "DELETE FROM publication_comments WHERE id = ?"
    ).run(id).changes > 0;
  }

  createPublication(a: InsertPublication) {
    return db.insert(publications).values({
      ...a,
      createdAt: Date.now(),
    }).returning().get();
  }

  updatePublication(id: number, a: Partial<InsertPublication>) {
    return db.update(publications).set(a)
      .where(eq(publications.id, id)).returning().get();
  }

  deletePublication(id: number) {
    db.delete(publications).where(eq(publications.id, id)).run();
  }

  listAnnouncements(includeDrafts = false): Announcement[] {
    const query = db.select().from(announcements);

    return (includeDrafts
      ? query
      : query.where(eq(announcements.published, true)))
      .orderBy(asc(announcements.date)).all();
  }

  createAnnouncement(a: InsertAnnouncement) {
    return db.insert(announcements).values(a).returning().get();
  }

  updateAnnouncement(id: number, a: Partial<InsertAnnouncement>) {
    return db.update(announcements).set(a)
      .where(eq(announcements.id, id)).returning().get();
  }

  deleteAnnouncement(id: number) {
    db.delete(announcements).where(eq(announcements.id, id)).run();
  }

  listActivities(includeDrafts = false): Activity[] {
    const query = db.select().from(activities);

    return (includeDrafts
      ? query
      : query.where(eq(activities.published, true)))
      .orderBy(desc(activities.upcoming), desc(activities.date)).all();
  }

  createActivity(a: InsertActivity) {
    return db.insert(activities).values(a).returning().get();
  }

  updateActivity(id: number, a: Partial<InsertActivity>) {
    return db.update(activities).set(a)
      .where(eq(activities.id, id)).returning().get();
  }

  deleteActivity(id: number) {
    db.delete(activities).where(eq(activities.id, id)).run();
  }

  listSuggestions(status?: string): Suggestion[] {
    const query = db.select().from(suggestions);

    return (status
      ? query.where(eq(suggestions.status, status))
      : query)
      .orderBy(desc(suggestions.createdAt)).all();
  }

  createSuggestion(content: string, category: string) {
    return db.insert(suggestions).values({
      content,
      category,
      status: "pending",
      likes: 0,
      createdAt: Date.now(),
    }).returning().get();
  }

  setSuggestionStatus(id: number, status: string) {
    return db.update(suggestions).set({ status })
      .where(eq(suggestions.id, id)).returning().get();
  }

  likeSuggestion(id: number, delta: number) {
    return db.update(suggestions)
      .set({
        likes: sql`max(0, ${suggestions.likes} + ${delta})`,
      })
      .where(eq(suggestions.id, id)).returning().get();
  }

  setCreatedAt(id: number, t: number) {
    db.update(suggestions).set({ createdAt: t })
      .where(eq(suggestions.id, id)).run();
  }

  deleteSuggestion(id: number) {
    db.delete(suggestions).where(eq(suggestions.id, id)).run();
  }

  listWorkers(): Worker[] {
    return db.select().from(workers)
      .orderBy(desc(workers.createdAt)).all();
  }

  createWorker(w: InsertWorker & { passwordHash?: string }) {
    return db.insert(workers).values({
      ...w,
      statut: "nouveau",
      createdAt: Date.now(),
    }).returning().get();
  }

  setWorkerStatus(id: number, statut: string) {
    return db.update(workers).set({ statut })
      .where(eq(workers.id, id)).returning().get();
  }

  deleteWorker(id: number) {
    db.delete(workers).where(eq(workers.id, id)).run();
  }

  getWorkerById(id: number): any {
    return db.select().from(workers)
      .where(eq(workers.id, id)).get();
  }

  getWorkerByWhatsapp(whatsapp: string): any {
    return sqlite.prepare(`
      SELECT id, nom, whatsapp, password_hash, account_enabled,
             statut, departement
      FROM workers
      WHERE whatsapp = ?
      LIMIT 1
    `).get(whatsapp);
  }

  ensureChatTable() {
    sqlite.exec(`
      CREATE TABLE IF NOT EXISTS chat_messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        worker_id INTEGER NOT NULL,
        nom TEXT NOT NULL,
        content TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )
    `);
  }

  listChatMessages(): any[] {
    this.ensureChatTable();
    return sqlite.prepare(
      "SELECT * FROM chat_messages ORDER BY id ASC LIMIT 200"
    ).all() as any[];
  }

  addChatMessage(workerId: number, nom: string, content: string) {
    this.ensureChatTable();
    return sqlite.prepare(
      "INSERT INTO chat_messages (worker_id, nom, content) VALUES (?, ?, ?)"
    ).run(workerId, nom, content);
  }
  getDepartmentByName(name: string): any {
    return sqlite.prepare(
      "SELECT id, name FROM departments WHERE name = ? LIMIT 1"
    ).get(name) as any;
  }

  confirmWorker(id: number) {
    return sqlite.prepare(
      "UPDATE workers SET statut = 'confirme', account_enabled = 1 WHERE id = ?"
    ).run(id);
  }

  createManualWorker(input: { nom: string; whatsapp: string; departement: string }) {
    const result = sqlite.prepare(`
      INSERT INTO workers
        (nom, whatsapp, departement, statut, password_hash, account_enabled, created_at)
      VALUES (?, ?, ?, 'ajoute_par_chef', '', 0, ?)
    `).run(
      input.nom,
      input.whatsapp,
      input.departement,
      Date.now()
    );

    return sqlite.prepare(`
      SELECT *
      FROM workers
      WHERE id = ?
    `).get(Number(result.lastInsertRowid));
  }

  listDepartmentWorkers(departmentName: string): any[] {
    return sqlite.prepare(
      "SELECT id, nom, whatsapp, departement, statut FROM workers WHERE departement = ? ORDER BY nom"
    ).all(departmentName) as any[];
  }

  registerWorker(input: { nom: string; whatsapp: string; departement: string; passwordHash: string }) {
    return sqlite
      .prepare(
        "INSERT INTO workers (nom, whatsapp, departement, statut, password_hash, account_enabled, created_at) VALUES (?, ?, ?, 'en_attente', ?, 0, ?)"
      )
      .run(input.nom, input.whatsapp, input.departement, input.passwordHash, Date.now());
  }

  rejectWorker(id: number) {
    db.update(workers).set({ statut: "refuse" }).where(eq(workers.id, id)).run();
  }

  findWorkerByWhatsappAndDepartment(whatsapp: string, departement: string) {
    return sqlite
      .prepare("SELECT * FROM workers WHERE whatsapp = ? AND departement = ?")
      .get(whatsapp, departement) as any;
  }

  findWorkerByLogin(nom: string, departement: string) {
    return sqlite
      .prepare("SELECT * FROM workers WHERE nom = ? AND departement = ?")
      .get(nom, departement) as any;
  }

  setWorkerPassword(id: number, passwordHash: string) {
    return sqlite.prepare(`
      UPDATE workers
      SET password_hash = ?, account_enabled = 1
      WHERE id = ?
    `).run(passwordHash, id);
  }

  getWorkerDepartments(workerId: number): any[] {
    return sqlite.prepare(`
      SELECT
        d.id,
        d.name,
        wd.role,
        wd.chief_position
      FROM worker_departments wd
      INNER JOIN departments d ON d.id = wd.department_id
      WHERE wd.worker_id = ?
      ORDER BY d.name
    `).all(workerId) as any[];
  }

  assignWorkerToDepartment(
    workerId: number,
    departmentId: number,
    role: string,
    chiefPosition: string
  ) {
    const department = sqlite.prepare(`
      SELECT id FROM departments WHERE id = ?
    `).get(departmentId);

    if (!department) {
      throw new Error("Département introuvable.");
    }

    return sqlite.prepare(`
      INSERT INTO worker_departments
        (worker_id, department_id, role, chief_position)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(worker_id, department_id)
      DO UPDATE SET
        role = excluded.role,
        chief_position = excluded.chief_position
    `).run(workerId, departmentId, role, chiefPosition);
  }

  removeWorkerFromDepartment(workerId: number, departmentId: number) {
    return sqlite.prepare(`
      DELETE FROM worker_departments
      WHERE worker_id = ? AND department_id = ?
    `).run(workerId, departmentId);
  }

  addWorkerMessage(workerId: number, message: string) {
    return sqlite.prepare(`
      INSERT INTO worker_messages (worker_id, content, created_at)
      VALUES (?, ?, ?)
    `).run(workerId, message, Date.now());
  }

  listWorkerMessages(limit = 100): any[] {
    return sqlite.prepare(`
      SELECT
        m.id,
        m.content,
        m.created_at,
        w.nom AS worker_name
      FROM worker_messages m
      INNER JOIN workers w ON w.id = m.worker_id
      ORDER BY m.created_at DESC
      LIMIT ?
    `).all(Math.min(Math.max(limit, 1), 200)) as any[];
  }

  listContributions(): Contribution[] {
    return db.select().from(contributions)
      .orderBy(desc(contributions.createdAt)).all();
  }

  createContribution(c: InsertContribution) {
    return db.insert(contributions).values({
      ...c,
      createdAt: Date.now(),
    }).returning().get();
  }

  deleteContribution(id: number) {
    db.delete(contributions).where(eq(contributions.id, id)).run();
  }

  listDepartments() {
    return sqlite.prepare(`
      SELECT id, name, description
      FROM departments
      ORDER BY name ASC
    `).all();
  }

  createDepartment(name: string, description: string) {
    return sqlite.prepare(`
      INSERT INTO departments (name, description, created_at)
      VALUES (?, ?, ?)
    `).run(name, description, Date.now());
  }

  listDepartmentAnnouncements(workerId: number) {
    return sqlite.prepare(`
      SELECT
        a.id,
        a.department_id AS departmentId,
        a.title,
        a.content,
        a.author,
        a.created_at AS createdAt,
        d.name AS departmentName
      FROM department_announcements a
      LEFT JOIN departments d
        ON d.id = a.department_id
      WHERE
        a.department_id IS NULL
        OR a.department_id IN (
          SELECT department_id
          FROM worker_departments
          WHERE worker_id = ?
        )
      ORDER BY a.created_at DESC
    `).all(workerId);
  }

  listAllDepartmentAnnouncements() {
    return sqlite.prepare(`
      SELECT
        a.id,
        a.department_id AS departmentId,
        a.title,
        a.content,
        a.author,
        a.created_at AS createdAt,
        d.name AS departmentName
      FROM department_announcements a
      LEFT JOIN departments d
        ON d.id = a.department_id
      ORDER BY a.created_at DESC
    `).all();
  }

  createDepartmentAnnouncement(
    departmentId: number | null,
    title: string,
    content: string,
    author: string
  ) {
    if (departmentId !== null) {
      const department = sqlite.prepare(`
        SELECT id FROM departments WHERE id = ?
      `).get(departmentId);

      if (!department) {
        throw new Error("Département introuvable.");
      }
    }

    return sqlite.prepare(`
      INSERT INTO department_announcements
        (department_id, title, content, author, created_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(departmentId, title, content, author, Date.now());
  }

  // ---------- Billetterie ----------

  normalizePhoneNumber(telephone: string) {
    const digits = telephone.replace(/[^0-9]/g, "");
    if (digits.length === 10 && digits.startsWith("0")) {
      return `243${digits.slice(1)}`;
    }
    return digits;
  }

  ensureTicketAccount(telephone: string, codeHash: string) {
    const normalized = this.normalizePhoneNumber(telephone);
    const existing = db.select().from(ticketAccounts)
      .where(eq(ticketAccounts.telephone, normalized))
      .get();

    if (existing) return existing;

    return db.insert(ticketAccounts)
      .values({
        telephone: normalized,
        codeHash,
        createdAt: Date.now(),
      })
      .returning()
      .get();
  }

  getTicketAccount(telephone: string) {
    return db.select().from(ticketAccounts)
      .where(eq(ticketAccounts.telephone, this.normalizePhoneNumber(telephone)))
      .get();
  }

  createParticipant(data: InsertParticipant): {
    participant: Participant;
    created: boolean;
  } {
    const dedupeKey = crypto
      .createHash("sha256")
      .update([
        data.nom,
        data.postnom,
        data.prenom,
        data.telephone,
      ].map((v) => v.trim().toLowerCase()).join("|"))
      .digest("hex");

    const existing = db.select().from(participants)
      .where(eq(participants.dedupeKey, dedupeKey))
      .get();

    if (existing) {
      return { participant: existing, created: false };
    }

    const participant = db.insert(participants)
      .values({
        ...data,
        dedupeKey,
        createdAt: Date.now(),
      })
      .returning().get();

    return { participant, created: true };
  }

  listParticipants(search = ""): Participant[] {
    const term = `%${search.trim().toLowerCase()}%`;

    if (!search.trim()) {
      return db.select().from(participants)
        .orderBy(desc(participants.createdAt)).all();
    }

    return sqlite.prepare(`
      SELECT * FROM participants
      WHERE lower(nom) LIKE ?
         OR lower(postnom) LIKE ?
         OR lower(prenom) LIKE ?
         OR telephone LIKE ?
      ORDER BY created_at DESC
    `).all(term, term, term, term) as Participant[];
  }

  createRegistration(
    participantId: number,
    activityId: number
  ): {
    registration: Registration;
    created: boolean;
  } {
    const existing = db.select().from(registrations)
      .where(
        and(
          eq(registrations.participantId, participantId),
          eq(registrations.activityId, activityId)
        )
      )
      .get();

    if (existing) {
      return { registration: existing, created: false };
    }

    const registration = db.insert(registrations)
      .values({
        participantId,
        activityId,
        ticketCode: `ENV-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
        qrToken: crypto.randomBytes(16).toString("hex"),
        status: "valid",
        createdAt: Date.now(),
      })
      .returning().get();

    return { registration, created: true };
  }


  canReadAttendance(workerId: number): boolean {
    const row = sqlite.prepare(`
      SELECT w.id
      FROM workers w
      WHERE w.id = ?
        AND w.account_enabled = 1
        AND (
          lower(trim(w.departement)) = 'protocole'
          OR EXISTS (
            SELECT 1
            FROM worker_departments wd
            INNER JOIN departments d ON d.id = wd.department_id
            WHERE wd.worker_id = w.id
              AND lower(trim(d.name)) = 'protocole'
          )
        )
      LIMIT 1
    `).get(workerId);
    return Boolean(row);
  }

  listActivityAttendance(activityId: number): any[] {
    return sqlite.prepare(`
      SELECT
        at.id AS attendanceId,
        r.ticket_code AS ticketCode,
        p.nom,
        p.postnom,
        p.prenom,
        p.telephone,
        p.quartier,
        p.eglise,
        a.id AS activityId,
        a.title AS activityTitle,
        a.date AS activityDate,
        a.lieu AS activityLieu,
        at.scanned_at AS scannedAt,
        at.device_id AS deviceId,
        COALESCE(w.nom, 'Non renseigné') AS scannedBy
      FROM attendance at
      INNER JOIN registrations r ON r.id = at.registration_id
      INNER JOIN participants p ON p.id = r.participant_id
      INNER JOIN activities a ON a.id = r.activity_id
      LEFT JOIN workers w ON at.source = ('worker:' || w.id)
      WHERE a.id = ?
      ORDER BY at.scanned_at DESC, at.id DESC
    `).all(activityId) as any[];
  }

  listTicketsByPhone(telephone: string) {
    const normalized = this.normalizePhoneNumber(telephone);
    if (!normalized) return [];

    return sqlite.prepare(`
      SELECT
        r.ticket_code AS ticketCode,
        r.status,
        a.title AS activityTitle,
        a.date AS activityDate,
        a.lieu AS activityLieu,
        a.theme AS activityTheme
      FROM participants p
      JOIN registrations r ON r.participant_id = p.id
      JOIN activities a ON a.id = r.activity_id
      WHERE REPLACE(REPLACE(REPLACE(REPLACE(p.telephone, '+', ''), ' ', ''), '-', ''), '(', '') = ?
      ORDER BY r.created_at DESC
    `).all(normalized) as any[];
  }

  getTicketByCode(ticketCode: string) {
    return sqlite.prepare(`
      SELECT
        r.id AS registrationId,
        r.ticket_code AS ticketCode,
        r.qr_token AS qrToken,
        r.status,
        r.created_at AS createdAt,
        p.id AS participantId,
        p.nom,
        p.postnom,
        p.prenom,
        p.quartier,
        p.eglise,
        p.telephone,
        a.id AS activityId,
        a.title AS activityTitle,
        a.date AS activityDate,
        a.lieu AS activityLieu
      FROM registrations r
      INNER JOIN participants p ON p.id = r.participant_id
      INNER JOIN activities a ON a.id = r.activity_id
      WHERE r.ticket_code = ?
      LIMIT 1
    `).get(ticketCode) as any;
  }

  getScannerTicket(value: string) {
    return sqlite.prepare(`
      SELECT
        r.id AS registrationId,
        r.ticket_code AS ticketCode,
        r.qr_token AS qrToken,
        r.status,
        r.created_at AS createdAt,
        p.id AS participantId,
        p.nom,
        p.postnom,
        p.prenom,
        p.quartier,
        p.eglise,
        p.telephone,
        a.id AS activityId,
        a.title AS activityTitle,
        a.date AS activityDate,
        a.lieu AS activityLieu
      FROM registrations r
      INNER JOIN participants p ON p.id = r.participant_id
      INNER JOIN activities a ON a.id = r.activity_id
      WHERE r.ticket_code = ? OR r.qr_token = ?
      LIMIT 1
    `).get(value, value) as any;
  }

  listScanLogs() {
    return db.select().from(scanLogs);
  }

  recordScan(input: {
    ticketCode: string;
    deviceId: string;
    syncId: string;
    scannedAt?: number;
    source?: string;
  }) {
    const scannedAt = input.scannedAt || Date.now();
    const source = input.source || "online";

    const ticket = this.getTicketByCode(input.ticketCode);

    let result = "valid";
    let registrationId: number | null = null;

    if (!ticket) {
      result = "unknown";
    } else if (ticket.status !== "valid") {
      result = "cancelled";
    } else {
      registrationId = Number(ticket.registrationId);

      const inserted = db.insert(attendance)
        .values({
          registrationId,
          scannedAt,
          deviceId: input.deviceId,
          syncId: input.syncId,
          source,
        })
        .onConflictDoNothing()
        .run();

      result = inserted.changes > 0
        ? "valid"
        : "already_scanned";
    }

    if (registrationId !== null) {
      db.insert(scanLogs)
        .values({
          registrationId,
          ticketCode: input.ticketCode,
          deviceId: input.deviceId,
          result,
          scannedAt,
          syncId: input.syncId,
        })
        .onConflictDoNothing()
        .run();
    }

    return {
      result,
      ticket: result === "unknown" ? null : ticket,
    };
  }

  syncOfflineScans(deviceId: string, scans: Array<{
    ticketCode: string;
    scannedAt: number;
    syncId: string;
  }>) {
    const results = scans.map((scan) => ({
      ...this.recordScan({
        ticketCode: scan.ticketCode,
        deviceId,
        syncId: scan.syncId,
        scannedAt: scan.scannedAt,
        source: "offline_synced",
      }),
      syncId: scan.syncId,
    }));

    db.update(scannerDevices)
      .set({ lastSyncAt: Date.now() })
      .where(eq(scannerDevices.deviceId, deviceId))
      .run();

    return results;
  }

  registerScannerDevice(data: {
    deviceId: string;
    name: string;
    department?: string;
  }) {
    return db.insert(scannerDevices)
      .values({
        deviceId: data.deviceId,
        name: data.name,
        department: data.department || "Protocole",
        createdAt: Date.now(),
      })
      .onConflictDoUpdate({
        target: scannerDevices.deviceId,
        set: { name: data.name },
      })
      .returning().get();
  }

  listScannerDevices(): ScannerDevice[] {
    return db.select().from(scannerDevices)
      .orderBy(asc(scannerDevices.name)).all();
  }

  ticketStats() {
    const participantsCount = db.select({
      c: sql<number>`count(*)`,
    }).from(participants).get()!.c;

    const ticketsCount = db.select({
      c: sql<number>`count(*)`,
    }).from(registrations).get()!.c;

    const attendanceCount = db.select({
      c: sql<number>`count(*)`,
    }).from(attendance).get()!.c;

    const activitiesCount = db.select({
      c: sql<number>`count(*)`,
    }).from(activities).get()!.c;

    return {
      participants: participantsCount,
      tickets: ticketsCount,
      attendance: attendanceCount,
      activities: activitiesCount,
    };
  }

  attendanceByActivity() {
    return sqlite.prepare(`
      SELECT
        a.id AS activityId,
        a.title AS activityTitle,
        COUNT(att.id) AS attendance
      FROM activities a
      LEFT JOIN registrations r ON r.activity_id = a.id
      LEFT JOIN attendance att ON att.registration_id = r.id
      GROUP BY a.id, a.title
      ORDER BY a.date ASC
    `).all();
  }

  stats() {
    const count = (table: any, condition?: any) =>
      (condition
        ? db.select({ c: sql<number>`count(*)` })
            .from(table).where(condition)
        : db.select({ c: sql<number>`count(*)` }).from(table)
      ).get()!.c;

    return {
      workers: count(workers),
      contributions: count(contributions),
      announcements: count(announcements),
      activities: count(activities),
      participants: count(participants),
      tickets: count(registrations),
      attendance: count(attendance),
      suggestionsPending: count(
        suggestions,
        eq(suggestions.status, "pending")
      ),
      suggestionsApproved: count(
        suggestions,
        eq(suggestions.status, "approved")
      ),
      workersConfirmed: count(
        workers,
        eq(workers.statut, "confirme")
      ),
      workersPending:
        count(workers) -
        count(workers, eq(workers.statut, "confirme")),
      byDepartement: db.select({
        departement: workers.departement,
        c: sql<number>`count(*)`,
      }).from(workers)
        .groupBy(workers.departement).all(),
      departments: this.listDepartments(),
    };
  }

  isEmpty() {
    return db.select({ c: sql<number>`count(*)` })
      .from(settings).get()!.c === 0;
  }
}

export const storage = new DatabaseStorage();
