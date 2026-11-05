
import {
  admins, settings, slides, announcements, activities,
  suggestions, workers, contributions,
} from "@shared/schema";

import type {
  Admin, Slide, Announcement, InsertAnnouncement,
  Activity, InsertActivity, Suggestion,
  Worker, InsertWorker, Contribution,
  InsertContribution, SiteSettings,
} from "@shared/schema";

import { drizzle } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";
import { eq, desc, asc, sql } from "drizzle-orm";

const sqlite = new Database(process.env.DB_PATH || "data.db");

sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");

// ---------- Tables et mises à jour de la base ----------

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
  message TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  FOREIGN KEY(worker_id) REFERENCES workers(id) ON DELETE CASCADE
);
`);

// Ajout des colonnes de compte sans supprimer les anciens ouvriers.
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


sqlite.exec(`
  CREATE TABLE IF NOT EXISTS department_announcements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    department_id INTEGER,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    author TEXT NOT NULL,
    created_at INTEGER NOT NULL
  )
`);


// ---------- Stockage ----------

export class DatabaseStorage {

  // ---------- Administrateurs ----------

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

  // ---------- Paramètres du site ----------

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

  // ---------- Images du site ----------

  listSlides(): Slide[] {
    return db.select().from(slides)
      .orderBy(asc(slides.position), asc(slides.id)).all();
  }

  addSlide(image: string, position: number) {
    return db.insert(slides).values({ image, position })
      .returning().get();
  }

  updateSlide(id: number, image: string) {
    return db.update(slides).set({ image })
      .where(eq(slides.id, id)).returning().get();
  }

  deleteSlide(id: number) {
    db.delete(slides).where(eq(slides.id, id)).run();
  }

  // ---------- Annonces ----------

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

  // ---------- Activités ----------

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

  // ---------- Suggestions ----------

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

  // ---------- Ouvriers ----------

  listWorkers(): Worker[] {
    return db.select().from(workers)
      .orderBy(desc(workers.createdAt)).all();
  }

  createWorker(w: InsertWorker) {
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

  // ---------- Comptes ouvriers ----------

  getWorkerByWhatsapp(whatsapp: string): any {
    return sqlite.prepare(`
      SELECT id, nom, whatsapp, password_hash, account_enabled,
             statut, departement
      FROM workers
      WHERE whatsapp = ?
      LIMIT 1
    `).get(whatsapp);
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

        }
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
    });
  
    return assign();
  }

  removeWorkerFromDepartment(workerId: number, departmentId: number) {
    return sqlite.prepare(`
      DELETE FROM worker_departments
      WHERE worker_id = ? AND department_id = ?
    `).run(workerId, departmentId);
  }

  // ---------- Discussions générales ----------

  addWorkerMessage(workerId: number, message: string) {
    return sqlite.prepare(`
      INSERT INTO worker_messages (worker_id, message, created_at)
      VALUES (?, ?, ?)
    `).run(workerId, message, Date.now());
  }

  listWorkerMessages(limit = 100): any[] {
    return sqlite.prepare(`
      SELECT
        m.id,
        m.message,
        m.created_at,
        w.nom AS worker_name
      FROM worker_messages m
      INNER JOIN workers w ON w.id = m.worker_id
      ORDER BY m.created_at DESC
      LIMIT ?
    `).all(Math.min(Math.max(limit, 1), 200)) as any[];
  }

  // ---------- Contributions ----------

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
  
  // ---------- Départements ----------

  listDepartments() {
    return sqlite.prepare(`
      SELECT id, name, description
      FROM departments
      ORDER BY name ASC
    `).all();
  }
  
  // ---------- Annonces départementales ----------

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
    `).run(
      departmentId,
      title,
      content,
      author,
      Date.now()
    );
  }worker_messages

  // ---------- Statistiques ----------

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
      suggestionsPending: count(
        suggestions,
        eq(suggestions.status, "pending")
      ),
      suggestionsApproved: count(
        suggestions,
        eq(suggestions.status, "approved")
      ),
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
