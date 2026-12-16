import {
  admins, settings, slides, publications, publicationLikes,
  publicationComments, announcements, activities, suggestions,
  workers, contributions, participants, registrations,
  ticketAccounts, attendance, scannerDevices, scanLogs,
} from "@shared/schema";

import type {
  Admin, Slide, Publication, InsertPublication, Announcement,
  InsertAnnouncement, Activity, InsertActivity, Suggestion,
  Worker, InsertWorker, Contribution, InsertContribution,
  SiteSettings, Participant, InsertParticipant, Registration,
  ScannerDevice,
} from "@shared/schema";

import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { eq, desc, asc, sql, and } from "drizzle-orm";
import crypto from "node:crypto";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

export const db = drizzle(pool);

type Row = Record<string, any>;

async function raw(query: any): Promise<Row[]> {
  const result = await db.execute(query);
  return (result as any).rows || [];
}

async function rawRun(query: any): Promise<number> {
  const result = await db.execute(query);
  return (result as any).rowCount || 0;
}

export class DatabaseStorage {
  async getAdminByUsername(username: string): Promise<Admin | undefined> {
    const [admin] = await db.select().from(admins)
      .where(eq(admins.username, username));
    return admin;
  }

  async countAdmins(): Promise<number> {
    const [row] = await db.select({ c: sql<number>`count(*)` })
      .from(admins);
    return Number(row?.c || 0);
  }

  async createAdmin(username: string, passwordHash: string) {
    const [admin] = await db.insert(admins)
      .values({ username, passwordHash })
      .returning();
    return admin;
  }

  async updateAdminPassword(id: number, passwordHash: string) {
    await db.update(admins).set({ passwordHash })
      .where(eq(admins.id, id));
  }

  async getSettings(): Promise<SiteSettings> {
    const rows = await db.select().from(settings);
    const out: Record<string, unknown> = {};
    for (const row of rows) {
      out[row.key] = JSON.parse(row.value);
    }
    return out as SiteSettings;
  }

  async setSettings(patch: Partial<SiteSettings>): Promise<SiteSettings> {
    for (const [key, value] of Object.entries(patch)) {
      await db.insert(settings)
        .values({ key, value: JSON.stringify(value) })
        .onConflictDoUpdate({
          target: settings.key,
          set: { value: JSON.stringify(value) },
        });
    }
    return this.getSettings();
  }

  async listSlides(): Promise<Slide[]> {
    return db.select().from(slides)
      .orderBy(asc(slides.position), asc(slides.id));
  }

  async addSlide(image: string, position: number) {
    await db.update(slides).set({ position: sql`${slides.position} + 1` });
    const [slide] = await db.insert(slides)
      .values({ image, position: 0 })
      .returning();
    return slide;
  }

  async updateSlide(id: number, image: string) {
    const [slide] = await db.update(slides).set({ image })
      .where(eq(slides.id, id)).returning();
    return slide;
  }

  async deleteSlide(id: number) {
    await db.delete(slides).where(eq(slides.id, id));
  }

  async listPublications(includeDrafts = false): Promise<Publication[]> {
    if (includeDrafts) {
      return db.select().from(publications)
        .orderBy(asc(publications.position), desc(publications.id));
    }
    return db.select().from(publications)
      .where(eq(publications.published, true))
      .orderBy(asc(publications.position), desc(publications.id));
  }

  async getPublishedPublication(id: number) {
    const [publication] = await db.select().from(publications)
      .where(and(eq(publications.id, id), eq(publications.published, true)));
    return publication;
  }

  async publicationSocial(id: number, visitorId: string) {
    const likes = await raw(sql`
      SELECT COUNT(*)::int AS total
      FROM publication_likes
      WHERE publication_id = ${id}
    `);
    const comments = await raw(sql`
      SELECT COUNT(*)::int AS total
      FROM publication_comments
      WHERE publication_id = ${id}
    `);
    const liked = await raw(sql`
      SELECT 1
      FROM publication_likes
      WHERE publication_id = ${id} AND visitor_id = ${visitorId}
    `);
    return {
      likes: Number(likes[0]?.total || 0),
      comments: Number(comments[0]?.total || 0),
      liked: liked.length > 0,
    };
  }

  async setPublicationLike(id: number, visitorId: string, liked: boolean) {
    if (liked) {
      await db.insert(publicationLikes)
        .values({ publicationId: id, visitorId, createdAt: Date.now() })
        .onConflictDoNothing();
    } else {
      await db.delete(publicationLikes)
        .where(and(
          eq(publicationLikes.publicationId, id),
          eq(publicationLikes.visitorId, visitorId)
        ));
    }
    return this.publicationSocial(id, visitorId);
  }

  async listPublicationComments(id: number, before?: number) {
    return raw(sql`
      SELECT id, name, content, created_at AS "createdAt"
      FROM publication_comments
      WHERE publication_id = ${id}
        AND id < ${before ?? Number.MAX_SAFE_INTEGER}
      ORDER BY id DESC
      LIMIT 30
    `);
  }

  async addPublicationComment(
    id: number,
    visitorId: string,
    name: string,
    content: string
  ) {
    const recent = await raw(sql`
      SELECT created_at AS "createdAt"
      FROM publication_comments
      WHERE visitor_id = ${visitorId}
      ORDER BY created_at DESC
      LIMIT 1
    `);

    if (
      recent[0] &&
      Date.now() - Number(recent[0].createdAt) < 30000
    ) {
      return null;
    }

    const [comment] = await db.insert(publicationComments)
      .values({
        publicationId: id,
        visitorId,
        name,
        content,
        createdAt: Date.now(),
      })
      .returning();

    return comment;
  }

  async deletePublicationComment(id: number) {
    const deleted = await db.delete(publicationComments)
      .where(eq(publicationComments.id, id))
      .returning();
    return deleted.length > 0;
  }

  async createPublication(a: InsertPublication) {
    const [publication] = await db.insert(publications)
      .values({ ...a, createdAt: Date.now() })
      .returning();
    return publication;
  }

  async updatePublication(id: number, a: Partial<InsertPublication>) {
    const [publication] = await db.update(publications).set(a)
      .where(eq(publications.id, id)).returning();
    return publication;
  }

  async deletePublication(id: number) {
    await db.delete(publications).where(eq(publications.id, id));
  }

  async listAnnouncements(includeDrafts = false): Promise<Announcement[]> {
    if (includeDrafts) {
      return db.select().from(announcements)
        .orderBy(asc(announcements.date));
    }
    return db.select().from(announcements)
      .where(eq(announcements.published, true))
      .orderBy(asc(announcements.date));
  }

  async createAnnouncement(a: InsertAnnouncement) {
    const data: any = { ...a };
    if (data.activityId === "" || data.activityId === null || data.activityId === undefined || Number.isNaN(Number(data.activityId))) {
      data.activityId = null;
    } else {
      data.activityId = Number(data.activityId);
    }
    for (const k of ["published", "registrationOpen", "isPaid"]) {
      if (data[k] === "" || data[k] === null || data[k] === undefined) delete data[k];
    }
    const [announcement] = await db.insert(announcements).values(data).returning();
    return announcement;
  }

  async updateAnnouncement(id: number, a: Partial<InsertAnnouncement>) {
    const data: any = { ...a };
    if ("activityId" in data) {
      if (data.activityId === "" || data.activityId === null || Number.isNaN(Number(data.activityId))) {
        data.activityId = null;
      } else {
        data.activityId = Number(data.activityId);
      }
    }
    for (const k of ["published", "registrationOpen", "isPaid"]) {
      if (data[k] === "" || data[k] === null || data[k] === undefined) delete data[k];
    }
    const [announcement] = await db.update(announcements).set(data)
      .where(eq(announcements.id, id)).returning();
    return announcement;
  }

  async deleteAnnouncement(id: number) {
    await db.delete(announcements).where(eq(announcements.id, id));
  }

  async listActivities(includeDrafts = false): Promise<Activity[]> {
    if (includeDrafts) {
      return db.select().from(activities)
        .orderBy(desc(activities.upcoming), desc(activities.date));
    }
    return db.select().from(activities)
      .where(eq(activities.published, true))
      .orderBy(desc(activities.upcoming), desc(activities.date));
  }

  async listActivitiesWithRegistrations(): Promise<Activity[]> {
    const rows = await raw(sql`
      SELECT a.id, a.title, a.date, a.lieu FROM activities a
      WHERE EXISTS (
        SELECT 1 FROM registrations r WHERE r.activity_id = a.id
      )
      UNION ALL
      SELECT -an.id AS id, an.title, an.date, an.lieu FROM announcements an
      WHERE EXISTS (
        SELECT 1 FROM registrations r WHERE r.announcement_id = an.id
      )
      ORDER BY id DESC
    `);
    return rows as Activity[];
  }

  async createActivity(a: InsertActivity) {
    const [activity] = await db.insert(activities)
      .values(a).returning();
    return activity;
  }

  async updateActivity(id: number, a: Partial<InsertActivity>) {
    const [activity] = await db.update(activities).set(a)
      .where(eq(activities.id, id)).returning();
    return activity;
  }

  async deleteActivity(id: number) {
    await db.delete(activities).where(eq(activities.id, id));
  }

  async listSuggestions(status?: string): Promise<Suggestion[]> {
    if (status) {
      return db.select().from(suggestions)
        .where(eq(suggestions.status, status))
        .orderBy(desc(suggestions.createdAt));
    }
    return db.select().from(suggestions)
      .orderBy(desc(suggestions.createdAt));
  }

  async createSuggestion(content: string, category: string) {
    const [suggestion] = await db.insert(suggestions)
      .values({
        content,
        category,
        status: "pending",
        likes: 0,
        createdAt: Date.now(),
      })
      .returning();
    return suggestion;
  }

  async setSuggestionStatus(id: number, status: string) {
    const [suggestion] = await db.update(suggestions)
      .set({ status })
      .where(eq(suggestions.id, id)).returning();
    return suggestion;
  }

  async likeSuggestion(id: number, delta: number) {
    const [suggestion] = await db.update(suggestions)
      .set({
        likes: sql`greatest(0, ${suggestions.likes} + ${delta})`,
      })
      .where(eq(suggestions.id, id)).returning();
    return suggestion;
  }

  async setCreatedAt(id: number, t: number) {
    await db.update(suggestions).set({ createdAt: t })
      .where(eq(suggestions.id, id));
  }

  async deleteSuggestion(id: number) {
    await db.delete(suggestions).where(eq(suggestions.id, id));
  }

  async listWorkers(): Promise<Worker[]> {
    return db.select().from(workers)
      .orderBy(desc(workers.createdAt));
  }

  async createWorker(w: InsertWorker & { passwordHash?: string }) {
    const [worker] = await db.insert(workers)
      .values({
        ...w,
        statut: "nouveau",
        createdAt: Date.now(),
      })
      .returning();
    return worker;
  }

  async setWorkerStatus(id: number, statut: string) {
    const [worker] = await db.update(workers).set({ statut })
      .where(eq(workers.id, id)).returning();
    return worker;
  }

  async deleteWorker(id: number) {
    await db.delete(workers).where(eq(workers.id, id));
  }

  async getWorkerById(id: number): Promise<any> {
    const [worker] = await db.select().from(workers)
      .where(eq(workers.id, id));
    return worker;
  }

  async getWorkerByWhatsapp(whatsapp: string): Promise<any> {
    const rows = await raw(sql`
      SELECT id, nom, whatsapp, password_hash AS "passwordHash",
             account_enabled AS "accountEnabled", statut, departement
      FROM workers
      WHERE whatsapp = ${whatsapp}
      LIMIT 1
    `);
    return rows[0];
  }

  async listChatMessages(): Promise<any[]> {
    return raw(sql`
      SELECT * FROM chat_messages
      ORDER BY id ASC
      LIMIT 200
    `);
  }

  async addChatMessage(workerId: number, nom: string, content: string) {
    await rawRun(sql`
      INSERT INTO chat_messages (worker_id, nom, content, created_at)
      VALUES (${workerId}, ${nom}, ${content}, ${new Date().toISOString()})
    `);
  }

  async getDepartmentByName(name: string): Promise<any> {
    const rows = await raw(sql`
      SELECT id, name FROM departments
      WHERE lower(trim(name)) = lower(trim(${name}))
      LIMIT 1
    `);
    return rows[0];
  }

  async confirmWorker(id: number) {
    return rawRun(sql`
      UPDATE workers
      SET statut = 'confirme', account_enabled = true
      WHERE id = ${id}
    `);
  }

  async createManualWorker(input: {
    nom: string;
    whatsapp: string;
    departement: string;
  }): Promise<any> {
    const rows = await raw(sql`
      INSERT INTO workers
        (nom, whatsapp, departement, statut, password_hash, account_enabled, created_at)
      VALUES (
        ${input.nom}, ${input.whatsapp}, ${input.departement},
        'ajoute_par_chef', '', false, ${Date.now()}
      )
      RETURNING *
    `);
    return rows[0];
  }

  async listDepartmentWorkers(departmentName: string): Promise<any[]> {
    return raw(sql`
      SELECT id, nom, whatsapp, departement, statut
      FROM workers
      WHERE departement = ${departmentName}
      ORDER BY nom
    `);
  }

  async registerWorker(input: {
    nom: string;
    whatsapp: string;
    departement: string;
    passwordHash: string;
  }) {
    return rawRun(sql`
      INSERT INTO workers
        (nom, whatsapp, departement, statut, password_hash, account_enabled, created_at)
      VALUES (
        ${input.nom}, ${input.whatsapp}, ${input.departement},
        'en_attente', ${input.passwordHash}, false, ${Date.now()}
      )
    `);
  }

  async rejectWorker(id: number) {
    await db.update(workers).set({ statut: "refuse" })
      .where(eq(workers.id, id));
  }

  async findWorkerByWhatsappAndDepartment(
    whatsapp: string,
    departement: string
  ): Promise<any> {
    const rows = await raw(sql`
      SELECT * FROM workers
      WHERE whatsapp = ${whatsapp} AND departement = ${departement}
      LIMIT 1
    `);
    return rows[0];
  }

  async findWorkerByLogin(
    nom: string,
    departement: string
  ): Promise<any> {
    const rows = await raw(sql`
      SELECT * FROM workers
      WHERE nom = ${nom} AND departement = ${departement}
      LIMIT 1
    `);
    return rows[0];
  }

  async setWorkerPassword(id: number, passwordHash: string) {
    return rawRun(sql`
      UPDATE workers
      SET password_hash = ${passwordHash}, account_enabled = true
      WHERE id = ${id}
    `);
  }

  async getWorkerDepartments(workerId: number): Promise<any[]> {
    return raw(sql`
      SELECT
        d.id,
        d.name,
        wd.role,
        wd.chief_position AS "chiefPosition"
      FROM worker_departments wd
      INNER JOIN departments d ON d.id = wd.department_id
      WHERE wd.worker_id = ${workerId}
      ORDER BY d.name
    `);
  }

  async assignWorkerToDepartment(
    workerId: number,
    departmentId: number,
    role: string,
    chiefPosition: string
  ) {
    const department = await this.getDepartmentById(departmentId);
    if (!department) {
      throw new Error("Département introuvable.");
    }

    await rawRun(sql`
      UPDATE worker_departments
      SET role = ${role}, chief_position = ${chiefPosition}
      WHERE worker_id = ${workerId} AND department_id = ${departmentId}
    `);

    return rawRun(sql`
      INSERT INTO worker_departments
        (worker_id, department_id, role, chief_position)
      SELECT ${workerId}::int, ${departmentId}::int, ${role}::text, ${chiefPosition}::text
      WHERE NOT EXISTS (
        SELECT 1 FROM worker_departments
        WHERE worker_id = ${workerId} AND department_id = ${departmentId}
      )
    `);
  }

  async getDepartmentById(id: number): Promise<any> {
    const rows = await raw(sql`
      SELECT id, name FROM departments WHERE id = ${id} LIMIT 1
    `);
    return rows[0];
  }

  async removeWorkerFromDepartment(workerId: number, departmentId: number) {
    return rawRun(sql`
      DELETE FROM worker_departments
      WHERE worker_id = ${workerId} AND department_id = ${departmentId}
    `);
  }

  async addWorkerMessage(workerId: number, message: string) {
    await rawRun(sql`
      INSERT INTO worker_messages (worker_id, content, created_at)
      VALUES (${workerId}, ${message}, ${Date.now()})
    `);
  }

  async listWorkerMessages(limit = 100): Promise<any[]> {
    const safeLimit = Math.min(Math.max(limit, 1), 200);
    return raw(sql`
      SELECT
        m.id,
        m.content,
        m.created_at AS "createdAt",
        w.nom AS "workerName"
      FROM worker_messages m
      INNER JOIN workers w ON w.id = m.worker_id
      ORDER BY m.created_at DESC
      LIMIT ${safeLimit}
    `);
  }

  async listContributions(): Promise<Contribution[]> {
    return db.select().from(contributions)
      .orderBy(desc(contributions.createdAt));
  }

  async createContribution(c: InsertContribution) {
    const [contribution] = await db.insert(contributions)
      .values({ ...c, createdAt: Date.now() })
      .returning();
    return contribution;
  }

  async deleteContribution(id: number) {
    await db.delete(contributions).where(eq(contributions.id, id));
  }


  async listChoraleSongs(activityId?: number): Promise<any[]> {
    if (activityId) {
      return raw(sql`SELECT cs.*, a.title AS activity_titre FROM chorale_songs cs LEFT JOIN activities a ON a.id = cs.activity_id WHERE cs.activity_id = ${activityId} ORDER BY cs.id DESC`);
    }
    return raw(sql`SELECT cs.*, a.title AS activity_titre FROM chorale_songs cs LEFT JOIN activities a ON a.id = cs.activity_id ORDER BY cs.id DESC`);
  }

  async createChoraleSong(data: Row) {
    const rows = await raw(sql`
      INSERT INTO chorale_songs
        (activity_id, titre, artiste, tonalite, audio_url, paroles_url, intervenants, notes, cree_par, cree_le)
      VALUES
        (${data.activityId ?? null}, ${data.titre}, ${data.artiste ?? null}, ${data.tonalite ?? null}, ${data.audioUrl ?? null}, ${data.parolesUrl ?? null}, ${data.intervenants ?? null}, ${data.notes ?? null}, ${data.creePar ?? null}, ${new Date().toISOString()})
      RETURNING *
    `);
    return rows[0];
  }

  async deleteChoraleSong(id: number) {
    await raw(sql`DELETE FROM chorale_songs WHERE id = ${id}`);
  }

  async listChoraleRepetitions(): Promise<any[]> {
    return raw(sql`SELECT * FROM chorale_repetitions ORDER BY date DESC, id DESC`);
  }

  async createChoraleRepetition(data: Row) {
    const rows = await raw(sql`
      INSERT INTO chorale_repetitions
        (titre, date, heure, lieu, notes, cree_par, cree_le)
      VALUES
        (${data.titre}, ${data.date}, ${data.heure ?? null}, ${data.lieu ?? null}, ${data.notes ?? null}, ${data.creePar ?? null}, ${new Date().toISOString()})
      RETURNING *
    `);
    return rows[0];
  }

  async setChoralePresence(repetitionId: number, workerId: number, statut: string) {
    await raw(sql`DELETE FROM chorale_presences WHERE repetition_id = ${repetitionId} AND worker_id = ${workerId}`);
    const rows = await raw(sql`
      INSERT INTO chorale_presences (repetition_id, worker_id, statut, confirme_le)
      VALUES (${repetitionId}, ${workerId}, ${statut}, ${new Date().toISOString()})
      RETURNING *
    `);
    return rows[0];
  }

  async listChoralePresences(repetitionId: number): Promise<any[]> {
    return raw(sql`SELECT * FROM chorale_presences WHERE repetition_id = ${repetitionId}`);
  }

  async listChoraleAcces(): Promise<any[]> {
    return raw(sql`
      SELECT ca.*, w.nom, w.whatsapp
      FROM chorale_acces ca
      LEFT JOIN workers w ON w.id = ca.worker_id
      ORDER BY ca.id DESC
    `);
  }

  async grantChoraleAcces(data: Row) {
    await raw(sql`DELETE FROM chorale_acces WHERE worker_id = ${data.workerId}`);
    const rows = await raw(sql`
      INSERT INTO chorale_acces
        (worker_id, peut_annoncer, peut_repertoire, peut_appel, accorde_par, cree_le)
      VALUES
        (${data.workerId}, ${data.peutAnnoncer ? 1 : 0}, ${data.peutRepertoire ? 1 : 0}, ${data.peutAppel ? 1 : 0}, ${data.accordePar ?? null}, ${new Date().toISOString()})
      RETURNING *
    `);
    return rows[0];
  }

  async choraleCan(workerId: number, droit: string): Promise<boolean> {
    const rows = await raw(sql`SELECT * FROM chorale_acces WHERE worker_id = ${workerId} LIMIT 1`);
    const a = rows[0];
    if (!a) return false;
    if (droit === "annoncer") return !!a.peut_annoncer;
    if (droit === "repertoire") return !!a.peut_repertoire;
    if (droit === "appel") return !!a.peut_appel;
    return false;
  }

  async isChoraleChef(workerId: number): Promise<boolean> {
    const rows = await raw(sql`
      SELECT 1
      FROM worker_departments wd
      JOIN departments d ON d.id = wd.department_id
      WHERE wd.worker_id = ${workerId}
        AND d.name = 'Chorale'
        AND wd.chief_position = 'Chef principal'
      LIMIT 1
    `);
    return rows.length > 0;
  }

  async listDepartments(): Promise<any[]> {
    return raw(sql`
      SELECT
        d.id,
        d.name,
        d.description,
        d.active,
        COUNT(wd.id)::int AS "workerCount"
      FROM departments d
      LEFT JOIN worker_departments wd ON wd.department_id = d.id
      GROUP BY d.id, d.name, d.description, d.active
      ORDER BY d.name ASC
    `);
  }

  async listActiveDepartments(): Promise<any[]> {
    return raw(sql`
      SELECT id, name, description
      FROM departments
      WHERE active = true
      ORDER BY name ASC
    `);
  }

  async createDepartment(name: string, description: string) {
    return rawRun(sql`
      INSERT INTO departments (name, description, active, created_at)
      VALUES (${name.trim()}, ${description.trim()}, true, ${Date.now()})
    `);
  }

  async updateDepartment(id: number, name: string, description: string) {
    return rawRun(sql`
      UPDATE departments
      SET name = ${name.trim()}, description = ${description.trim()}
      WHERE id = ${id}
    `);
  }

  async setDepartmentActive(id: number, active: boolean) {
    return rawRun(sql`
      UPDATE departments
      SET active = ${active}
      WHERE id = ${id}
    `);
  }

  async deleteDepartment(id: number) {
    const [row] = await raw(sql`
      SELECT COUNT(*)::int AS total
      FROM worker_departments
      WHERE department_id = ${id}
    `);

    if (Number(row?.total || 0) > 0) {
      throw new Error("Ce département possède des ouvriers et ne peut pas être supprimé.");
    }

    return rawRun(sql`
      DELETE FROM departments
      WHERE id = ${id}
    `);
  }

  async listDepartmentAnnouncements(workerId: number): Promise<any[]> {
    return raw(sql`
      SELECT
        a.id,
        a.department_id AS "departmentId",
        a.title,
        a.content,
        a.author,
        a.created_at AS "createdAt",
        d.name AS "departmentName"
      FROM department_announcements a
      LEFT JOIN departments d ON d.id = a.department_id
      WHERE
        a.department_id IS NULL
        OR a.department_id IN (
          SELECT department_id
          FROM worker_departments
          WHERE worker_id = ${workerId}
        )
      ORDER BY a.created_at DESC
    `);
  }

  async listAllDepartmentAnnouncements(): Promise<any[]> {
    return raw(sql`
      SELECT
        a.id,
        a.department_id AS "departmentId",
        a.title,
        a.content,
        a.author,
        a.created_at AS "createdAt",
        d.name AS "departmentName"
      FROM department_announcements a
      LEFT JOIN departments d ON d.id = a.department_id
      ORDER BY a.created_at DESC
    `);
  }

  async createDepartmentAnnouncement(
    departmentId: number | null,
    title: string,
    content: string,
    author: string
  ) {
    if (departmentId !== null) {
      const department = await this.getDepartmentById(departmentId);
      if (!department) {
        throw new Error("Département introuvable.");
      }
    }

    return rawRun(sql`
      INSERT INTO department_announcements
        (department_id, title, content, author, created_at)
      VALUES (${departmentId}, ${title}, ${content}, ${author}, ${Date.now()})
    `);
  }

  normalizePhoneNumber(telephone: string) {
    const digits = telephone.replace(/[^0-9]/g, "");
    if (digits.length === 10 && digits.startsWith("0")) {
      return `243${digits.slice(1)}`;
    }
    return digits;
  }

  async ensureTicketAccount(telephone: string, codeHash: string) {
    const normalized = this.normalizePhoneNumber(telephone);
    const existing = await this.getTicketAccount(normalized);
    if (existing) return existing;

    const [account] = await db.insert(ticketAccounts)
      .values({
        telephone: normalized,
        codeHash,
        createdAt: Date.now(),
      })
      .returning();
    return account;
  }

  async getTicketAccount(telephone: string) {
    const [account] = await db.select().from(ticketAccounts)
      .where(eq(
        ticketAccounts.telephone,
        this.normalizePhoneNumber(telephone)
      ));
    return account;
  }

  async createParticipant(data: InsertParticipant): Promise<{
    participant: Participant;
    created: boolean;
  }> {
    const dedupeKey = crypto
      .createHash("sha256")
      .update([
        data.nom,
        data.postnom,
        data.prenom,
        data.telephone,
      ].map((v) => v.trim().toLowerCase()).join("|"))
      .digest("hex");

    const [existing] = await db.select().from(participants)
      .where(eq(participants.dedupeKey, dedupeKey));

    if (existing) {
      return { participant: existing, created: false };
    }

    const [participant] = await db.insert(participants)
      .values({
        ...data,
        dedupeKey,
        createdAt: Date.now(),
      })
      .returning();

    return { participant, created: true };
  }

  async listParticipants(search = ""): Promise<Participant[]> {
    if (!search.trim()) {
      return db.select().from(participants)
return db.select().from(participants)
        .orderBy(desc(participants.createdAt));
    }

    const term = `%${search.trim().toLowerCase()}%`;
    return raw(sql`
      SELECT * FROM participants
      WHERE lower(nom) LIKE ${term}
         OR lower(postnom) LIKE ${term}
         OR lower(prenom) LIKE ${term}
         OR telephone LIKE ${term}
      ORDER BY created_at DESC
    `) as Promise<Participant[]>;
  }

  async createRegistration(
    participantId: number,
    target: { activityId?: number; announcementId?: number }
  ): Promise<{
    registration: Registration;
    created: boolean;
  }> {
    const activityId = target.activityId ?? null;
    const announcementId = target.announcementId ?? null;

    if (!activityId && !announcementId) {
      throw new Error("Une inscription doit être liée à une annonce ou une activité.");
    }

    const conditions = [eq(registrations.participantId, participantId)];
    if (activityId) conditions.push(eq(registrations.activityId, activityId));
    if (announcementId) conditions.push(eq(registrations.announcementId, announcementId));

    const [existing] = await db.select().from(registrations)
      .where(and(...conditions));

    if (existing) {
      return { registration: existing, created: false };
    }

    const cleanActivityId = (activityId as any) === "" || activityId === null || activityId === undefined || Number.isNaN(Number(activityId)) ? null : Number(activityId);
    const cleanAnnouncementId = (announcementId as any) === "" || announcementId === null || announcementId === undefined || Number.isNaN(Number(announcementId)) ? null : Number(announcementId);
    const [registration] = await db.insert(registrations)
      .values({
        participantId: Number(participantId),
        activityId: cleanActivityId,
        announcementId: cleanAnnouncementId,
        ticketCode: `ENV-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
        qrToken: crypto.randomBytes(16).toString("hex"),
        status: "valid",
        createdAt: Date.now(),
      })
      .returning();

    return { registration, created: true };
  }

  async canReadAttendance(workerId: number): Promise<boolean> {
    const rows = await raw(sql`
      SELECT w.id
      FROM workers w
      WHERE w.id = ${workerId}
        AND (
          w.account_enabled = true
          OR lower(trim(w.statut)) IN ('confirme', 'confirmé', 'actif')
        )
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
    `);
    return rows.length > 0;
  }

  async listActivityAttendance(activityId: number, day?: number): Promise<any[]> {
    if (activityId < 0) {
      const announcementId = -activityId;
      return raw(sql`
        SELECT
          at.id AS "attendanceId",
          r.ticket_code AS "ticketCode",
          p.nom,
          p.postnom,
          p.prenom,
          p.telephone,
          p.quartier,
          p.eglise,
          an.id AS "activityId",
          an.title AS "activityTitle",
          an.date AS "activityDate",
          an.lieu AS "activityLieu",
          at.scanned_at AS "scannedAt",
          at.day_number AS "dayNumber",
          at.device_id AS "deviceId",
          COALESCE(w.nom, 'Non renseigné') AS "scannedBy"
        FROM attendance at
        INNER JOIN registrations r ON r.id = at.registration_id
        INNER JOIN participants p ON p.id = r.participant_id
        INNER JOIN announcements an ON an.id = r.announcement_id
        LEFT JOIN workers w ON at.source = ('worker:' || w.id::text)
        WHERE an.id = ${announcementId}
          ${day && day > 0 ? sql`AND at.day_number = ${day}` : sql``}
        ORDER BY at.scanned_at DESC, at.id DESC
      `);
    }
    return raw(sql`
      SELECT
        at.id AS "attendanceId",
        r.ticket_code AS "ticketCode",
        p.nom,
        p.postnom,
        p.prenom,
        p.telephone,
        p.quartier,
        p.eglise,
        a.id AS "activityId",
        a.title AS "activityTitle",
        a.date AS "activityDate",
        a.lieu AS "activityLieu",
        at.scanned_at AS "scannedAt",
        at.day_number AS "dayNumber",
        at.device_id AS "deviceId",
        COALESCE(w.nom, 'Non renseigné') AS "scannedBy"
      FROM attendance at
      INNER JOIN registrations r ON r.id = at.registration_id
      INNER JOIN participants p ON p.id = r.participant_id
      INNER JOIN activities a ON a.id = r.activity_id
      LEFT JOIN workers w ON at.source = ('worker:' || w.id::text)
      WHERE a.id = ${activityId}
      ORDER BY at.scanned_at DESC, at.id DESC
    `);
  }

  async listTicketsByPhone(telephone: string) {
    const normalized = this.normalizePhoneNumber(telephone);
    if (!normalized) return [];

    return raw(sql`
      SELECT
        r.ticket_code AS "ticketCode",
        r.status,
        COALESCE(a.title, an.title) AS "eventTitle",
        COALESCE(a.date::text, an.date::text) AS "eventDate",
        COALESCE(a.lieu, an.lieu) AS "eventLieu",
        COALESCE(a.theme, an.tag) AS "eventTheme"
      FROM participants p
      JOIN registrations r ON r.participant_id = p.id
      LEFT JOIN activities a ON a.id = r.activity_id
      LEFT JOIN announcements an ON an.id = r.announcement_id
      WHERE REPLACE(REPLACE(REPLACE(REPLACE(
        p.telephone, '+', ''), ' ', ''), '-', ''), '(', '') = ${normalized}
      ORDER BY r.created_at DESC
    `);
  }

  async getTicketByCode(ticketCode: string): Promise<any> {
    const rows = await raw(sql`
      SELECT
        r.id AS "registrationId",
        r.ticket_code AS "ticketCode",
        r.qr_token AS "qrToken",
        r.status,
        r.created_at AS "createdAt",
        p.id AS "participantId",
        p.nom,
        p.postnom,
        p.prenom,
        p.quartier,
        p.eglise,
        p.telephone,
        a.id AS "activityId",
        a.title AS "activityTitle",
        a.date AS "activityDate",
        a.lieu AS "activityLieu",
        an.id AS "announcementId",
        an.date AS "announcementStartDate",
        an.end_date AS "announcementEndDate",
        COALESCE(a.title, an.title) AS "eventTitle",
        COALESCE(a.date::text, an.date::text) AS "eventDate",
        COALESCE(a.lieu, an.lieu) AS "eventLieu"
      FROM registrations r
      INNER JOIN participants p ON p.id = r.participant_id
      LEFT JOIN activities a ON a.id = r.activity_id
      LEFT JOIN announcements an ON an.id = r.announcement_id
      WHERE r.ticket_code = ${ticketCode}
      LIMIT 1
    `);
    return rows[0];
  }

  async getScannerTicket(value: string): Promise<any> {
    const rows = await raw(sql`
      SELECT
        r.id AS "registrationId",
        r.ticket_code AS "ticketCode",
        r.qr_token AS "qrToken",
        r.status,
        r.created_at AS "createdAt",
        p.id AS "participantId",
        p.nom,
        p.postnom,
        p.prenom,
        p.quartier,
        p.eglise,
        p.telephone,
        a.id AS "activityId",
        a.title AS "activityTitle",
        a.date AS "activityDate",
        a.lieu AS "activityLieu",
        an.id AS "announcementId",
        an.date AS "announcementStartDate",
        an.end_date AS "announcementEndDate",
        COALESCE(a.title, an.title) AS "eventTitle",
        COALESCE(a.date::text, an.date::text) AS "eventDate",
        COALESCE(a.lieu, an.lieu) AS "eventLieu"
      FROM registrations r
      INNER JOIN participants p ON p.id = r.participant_id
      LEFT JOIN activities a ON a.id = r.activity_id
      LEFT JOIN announcements an ON an.id = r.announcement_id
      WHERE r.ticket_code = ${value} OR r.qr_token = ${value}
      LIMIT 1
    `);
    return rows[0];
  }

  async listScanLogs() {
    return db.select().from(scanLogs);
  }

  async recordScan(input: {
    ticketCode: string;
    deviceId: string;
    syncId: string;
    scannedAt?: number;
    source?: string;
  }) {
    const scannedAt = input.scannedAt || Date.now();
    const source = input.source || "online";
    const ticket = await this.getTicketByCode(input.ticketCode);

    let result = "valid";
    let registrationId: number | null = null;

    if (!ticket) {
      result = "unknown";
    } else if (ticket.status !== "valid") {
      result = "cancelled";
    } else {
      registrationId = Number(ticket.registrationId);
      const scanDate = new Date(scannedAt).toLocaleDateString("en-CA", {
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
      if (startDate) {
        if (scanTime < startDate) {
          result = "not_started";
        } else if (endDate && scanTime > endDate) {
          result = "event_closed";
        } else {
          dayNumber = Math.floor((scanTime.getTime() - startDate.getTime()) / 86400000) + 1;
        }
      }

      if (result === "valid") {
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
          .returning();

        result = inserted.length > 0 ? "valid" : "already_scanned";
      }
    }

    if (registrationId !== null) {
      await db.insert(scanLogs)
        .values({
          registrationId,
          ticketCode: input.ticketCode,
          deviceId: input.deviceId,
          result,
          scannedAt,
          syncId: input.syncId,
        })
        .onConflictDoNothing();
    }

    return {
      result,
      ticket: result === "unknown" ? null : ticket,
    };
  }

  async syncOfflineScans(deviceId: string, scans: Array<{
    ticketCode: string;
    scannedAt: number;
    syncId: string;
  }>) {
    const results = [];
    for (const scan of scans) {
      const result = await this.recordScan({
        ticketCode: scan.ticketCode,
        deviceId,
        syncId: scan.syncId,
        scannedAt: scan.scannedAt,
        source: "offline_synced",
      });
      results.push({ ...result, syncId: scan.syncId });
    }

    await db.update(scannerDevices)
      .set({ lastSyncAt: Date.now() })
      .where(eq(scannerDevices.deviceId, deviceId));

    return results;
  }

  async registerScannerDevice(data: {
    deviceId: string;
    name: string;
    department?: string;
  }) {
    const [device] = await db.insert(scannerDevices)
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
      .returning();
    return device;
  }

  async listScannerDevices(): Promise<ScannerDevice[]> {
    return db.select().from(scannerDevices)
      .orderBy(asc(scannerDevices.name));
  }

  async ticketStats() {
    const [participantsCount] = await db.select({
      c: sql<number>`count(*)`,
    }).from(participants);

    const [ticketsCount] = await db.select({
      c: sql<number>`count(*)`,
    }).from(registrations);

    const [attendanceCount] = await db.select({
      c: sql<number>`count(*)`,
    }).from(attendance);

    const [activitiesCount] = await db.select({
      c: sql<number>`count(*)`,
    }).from(activities);

    return {
      participants: Number(participantsCount?.c || 0),
      tickets: Number(ticketsCount?.c || 0),
      attendance: Number(attendanceCount?.c || 0),
      activities: Number(activitiesCount?.c || 0),
    };
  }

  async registrationCounts(): Promise<{
    announcements: Record<string, number>;
    activities: Record<string, number>;
  }> {
    const announcementRows = await db
      .select({
        id: announcements.id,
        total: sql<number>`count(${registrations.id})::int`,
      })
      .from(announcements)
      .leftJoin(registrations, eq(registrations.announcementId, announcements.id))
      .groupBy(announcements.id);

    const activityRows = await db
      .select({
        id: activities.id,
        total: sql<number>`count(${registrations.id})::int`,
      })
      .from(activities)
      .leftJoin(registrations, eq(registrations.activityId, activities.id))
      .groupBy(activities.id);

    return {
      announcements: Object.fromEntries(announcementRows.map((row) => [String(row.id), Number(row.total || 0)])),
      activities: Object.fromEntries(activityRows.map((row) => [String(row.id), Number(row.total || 0)])),
    };
  }

  async attendanceByActivity(): Promise<any[]> {
    return raw(sql`
      SELECT
        a.id AS "activityId",
        a.title AS "activityTitle",
        COUNT(att.id)::int AS attendance
      FROM activities a
      LEFT JOIN registrations r ON r.activity_id = a.id
      LEFT JOIN attendance att ON att.registration_id = r.id
      GROUP BY a.id, a.title
      ORDER BY a.date ASC
    `);
  }

  async stats() {
    const count = async (table: any, condition?: any) => {
      const query = db.select({ c: sql<number>`count(*)` }).from(table);
      const [row] = condition
        ? await query.where(condition)
        : await query;
      return Number(row?.c || 0);
    };

    const workersConfirmed = await count(
      workers,
      eq(workers.statut, "confirme")
    );
    const workersTotal = await count(workers);

    const nowMs = Date.now();
    const todayStr = new Date(nowMs).toLocaleDateString("en-CA", {
      timeZone: "Africa/Lubumbashi",
    });
    const dayStartMs = new Date(`${todayStr}T00:00:00+02:00`).getTime();
    const dayEndMs = dayStartMs + 24 * 60 * 60 * 1000;

    return {
      workers: workersTotal,
      contributions: await count(contributions),
      announcements: await count(announcements),
      activities: await count(activities),
      participants: await count(participants),
      tickets: await count(registrations),
      attendance: await count(
        attendance,
        sql`${attendance.scannedAt} >= ${dayStartMs} AND ${attendance.scannedAt} < ${dayEndMs}`
      ),
      suggestionsPending: await count(
        suggestions,
        eq(suggestions.status, "pending")
      ),
      suggestionsApproved: await count(
        suggestions,
        eq(suggestions.status, "approved")
      ),
      workersConfirmed,
      workersPending: workersTotal - workersConfirmed,
      byDepartement: await db.select({
        departement: workers.departement,
        c: sql<number>`count(*)`,
      }).from(workers).groupBy(workers.departement),
      departments: await this.listDepartments(),
    };
  }

  async isEmpty(): Promise<boolean> {
    const [row] = await db.select({ c: sql<number>`count(*)` })
      .from(settings);
    return Number(row?.c || 0) === 0;
  }
}

export const storage = new DatabaseStorage();

export async function updateWorkerPhoto(workerId: number, photo: string) {
  await db.execute(sql`UPDATE workers SET photo = ${photo} WHERE id = ${workerId}`);
}
