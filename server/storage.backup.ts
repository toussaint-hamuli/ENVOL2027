import { admins, settings, slides, announcements, activities, suggestions, workers, contributions } from "@shared/schema";
import type {
  Admin, Slide, Announcement, InsertAnnouncement, Activity, InsertActivity, Suggestion,
  Worker, InsertWorker, Contribution, InsertContribution, SiteSettings,
} from "@shared/schema";
import { drizzle } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";
import { eq, desc, asc, sql } from "drizzle-orm";

const sqlite = new Database(process.env.DB_PATH || "data.db");
sqlite.pragma("journal_mode = WAL");

sqlite.exec(`
CREATE TABLE IF NOT EXISTS admins (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS slides (id INTEGER PRIMARY KEY AUTOINCREMENT, image TEXT NOT NULL, position INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS announcements (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, date TEXT NOT NULL, lieu TEXT NOT NULL DEFAULT '', tag TEXT NOT NULL DEFAULT 'Général', description TEXT NOT NULL DEFAULT '', image TEXT NOT NULL DEFAULT '', published INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS activities (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, category TEXT NOT NULL, description TEXT NOT NULL DEFAULT '', date TEXT NOT NULL DEFAULT '', lieu TEXT NOT NULL DEFAULT '', image TEXT NOT NULL DEFAULT '', fb_photos TEXT NOT NULL DEFAULT '', fb_videos TEXT NOT NULL DEFAULT '', schedule TEXT NOT NULL DEFAULT '', theme TEXT NOT NULL DEFAULT '', speakers TEXT NOT NULL DEFAULT '', program_url TEXT NOT NULL DEFAULT '', gallery TEXT NOT NULL DEFAULT '[]', upcoming INTEGER NOT NULL DEFAULT 0, published INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS suggestions (id INTEGER PRIMARY KEY AUTOINCREMENT, content TEXT NOT NULL, category TEXT NOT NULL DEFAULT 'Autre', status TEXT NOT NULL DEFAULT 'pending', likes INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS workers (id INTEGER PRIMARY KEY AUTOINCREMENT, nom TEXT NOT NULL, whatsapp TEXT NOT NULL, age TEXT NOT NULL DEFAULT '', eglise TEXT NOT NULL DEFAULT '', departement TEXT NOT NULL, disponibilite TEXT NOT NULL DEFAULT '', motivation TEXT NOT NULL DEFAULT '', statut TEXT NOT NULL DEFAULT 'nouveau', created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS contributions (id INTEGER PRIMARY KEY AUTOINCREMENT, nom TEXT NOT NULL, whatsapp TEXT NOT NULL, type TEXT NOT NULL, details TEXT NOT NULL DEFAULT '', montant TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL);
`);

export const db = drizzle(sqlite);

export class DatabaseStorage {
  // Admins
  getAdminByUsername(username: string): Admin | undefined {
    return db.select().from(admins).where(eq(admins.username, username)).get();
  }
  countAdmins(): number {
    return db.select({ c: sql<number>`count(*)` }).from(admins).get()!.c;
  }
  createAdmin(username: string, passwordHash: string) {
    return db.insert(admins).values({ username, passwordHash }).returning().get();
  }
  updateAdminPassword(id: number, passwordHash: string) {
    db.update(admins).set({ passwordHash }).where(eq(admins.id, id)).run();
  }

  // Settings (stored as one JSON blob per key)
  getSettings(): SiteSettings {
    const rows = db.select().from(settings).all();
    const out: Record<string, unknown> = {};
    for (const r of rows) out[r.key] = JSON.parse(r.value);
    return out as SiteSettings;
  }
  setSettings(patch: Partial<SiteSettings>) {
    for (const [key, value] of Object.entries(patch)) {
      db.insert(settings).values({ key, value: JSON.stringify(value) })
        .onConflictDoUpdate({ target: settings.key, set: { value: JSON.stringify(value) } }).run();
    }
    return this.getSettings();
  }

  // Slides
  listSlides(): Slide[] { return db.select().from(slides).orderBy(asc(slides.position), asc(slides.id)).all(); }
  addSlide(image: string, position: number) { return db.insert(slides).values({ image, position }).returning().get(); }
  updateSlide(id: number, image: string) { return db.update(slides).set({ image }).where(eq(slides.id, id)).returning().get(); }
  deleteSlide(id: number) { db.delete(slides).where(eq(slides.id, id)).run(); }

  // Announcements
  listAnnouncements(includeDrafts = false): Announcement[] {
    const q = db.select().from(announcements);
    return (includeDrafts ? q : q.where(eq(announcements.published, true))).orderBy(asc(announcements.date)).all();
  }
  createAnnouncement(a: InsertAnnouncement) { return db.insert(announcements).values(a).returning().get(); }
  updateAnnouncement(id: number, a: Partial<InsertAnnouncement>) { return db.update(announcements).set(a).where(eq(announcements.id, id)).returning().get(); }
  deleteAnnouncement(id: number) { db.delete(announcements).where(eq(announcements.id, id)).run(); }

  // Activities
  listActivities(includeDrafts = false): Activity[] {
    const q = db.select().from(activities);
    return (includeDrafts ? q : q.where(eq(activities.published, true))).orderBy(desc(activities.upcoming), desc(activities.date)).all();
  }
  createActivity(a: InsertActivity) { return db.insert(activities).values(a).returning().get(); }
  updateActivity(id: number, a: Partial<InsertActivity>) { return db.update(activities).set(a).where(eq(activities.id, id)).returning().get(); }
  deleteActivity(id: number) { db.delete(activities).where(eq(activities.id, id)).run(); }

  // Suggestions
  listSuggestions(status?: string): Suggestion[] {
    const q = db.select().from(suggestions);
    return (status ? q.where(eq(suggestions.status, status)) : q).orderBy(desc(suggestions.createdAt)).all();
  }
  createSuggestion(content: string, category: string) {
    return db.insert(suggestions).values({ content, category, status: "pending", likes: 0, createdAt: Date.now() }).returning().get();
  }
  setSuggestionStatus(id: number, status: string) { return db.update(suggestions).set({ status }).where(eq(suggestions.id, id)).returning().get(); }
  likeSuggestion(id: number, delta: number) {
    return db.update(suggestions).set({ likes: sql`max(0, ${suggestions.likes} + ${delta})` })
      .where(eq(suggestions.id, id)).returning().get();
  }
  setCreatedAt(id: number, t: number) { db.update(suggestions).set({ createdAt: t }).where(eq(suggestions.id, id)).run(); }
  deleteSuggestion(id: number) { db.delete(suggestions).where(eq(suggestions.id, id)).run(); }

  // Workers
  listWorkers(): Worker[] { return db.select().from(workers).orderBy(desc(workers.createdAt)).all(); }
  createWorker(w: InsertWorker) { return db.insert(workers).values({ ...w, statut: "nouveau", createdAt: Date.now() }).returning().get(); }
  setWorkerStatus(id: number, statut: string) { return db.update(workers).set({ statut }).where(eq(workers.id, id)).returning().get(); }
  deleteWorker(id: number) { db.delete(workers).where(eq(workers.id, id)).run(); }

  // Contributions
  listContributions(): Contribution[] { return db.select().from(contributions).orderBy(desc(contributions.createdAt)).all(); }
  createContribution(c: InsertContribution) { return db.insert(contributions).values({ ...c, createdAt: Date.now() }).returning().get(); }
  deleteContribution(id: number) { db.delete(contributions).where(eq(contributions.id, id)).run(); }

  stats() {
    const c = (t: any, where?: any) => (where ? db.select({ c: sql<number>`count(*)` }).from(t).where(where) : db.select({ c: sql<number>`count(*)` }).from(t)).get()!.c;
    return {
      workers: c(workers),
      contributions: c(contributions),
      announcements: c(announcements),
      activities: c(activities),
      suggestionsPending: c(suggestions, eq(suggestions.status, "pending")),
      suggestionsApproved: c(suggestions, eq(suggestions.status, "approved")),
      byDepartement: db.select({ departement: workers.departement, c: sql<number>`count(*)` }).from(workers).groupBy(workers.departement).all(),
    };
  }

  isEmpty() { return db.select({ c: sql<number>`count(*)` }).from(settings).get()!.c === 0; }
}

export const storage = new DatabaseStorage();
