import "server-only";
import { and, asc, count, desc, eq, inArray, isNull, notInArray, sql } from "drizzle-orm";
import type { DbExecutor } from "@/server/db/client";
import {
  accessLogs,
  cancellationRequests,
  cantons,
  checklistItems,
  consents,
  documentPages,
  documentRules,
  documents,
  documentTypes,
  dossierPriceItems,
  dossiers,
  files,
  messages,
  payments,
  persons,
  pricePlans,
  refunds,
  signatureRequests,
  situations,
  userSessions,
  users,
  type NewDossier,
  type NewPerson,
  type NewSituation,
} from "@/server/db/schema";

const activeFirst = [sql`(${dossiers.status} = 'cancelled')`, desc(dossiers.createdAt)];

/**
 * Data access for the signed-in client. Every query is scoped by the user's
 * id (or a dossier already loaded for that user), so one client can never
 * read another client's data through these methods.
 */
export class MeRepository {
  constructor(private readonly db: DbExecutor) {}

  withExecutor(db: DbExecutor) {
    return new MeRepository(db);
  }

  // ── Users ──────────────────────────────────────────────────────────────────
  async findUser(userId: string) {
    const [u] = await this.db.select().from(users).where(eq(users.id, userId)).limit(1);
    return u;
  }

  updateUser(userId: string, data: Partial<typeof users.$inferInsert>) {
    return this.db.update(users).set(data).where(eq(users.id, userId));
  }

  /** Advisor with the fewest open dossiers, or undefined if there are none yet. */
  async leastBusyAdvisor() {
    const [a] = await this.db
      .select({ id: users.id })
      .from(users)
      .leftJoin(
        dossiers,
        and(eq(dossiers.advisorId, users.id), notInArray(dossiers.status, ["completed", "cancelled"])),
      )
      .where(eq(users.role, "advisor"))
      .groupBy(users.id)
      .orderBy(asc(count(dossiers.id)), asc(users.createdAt))
      .limit(1);
    return a?.id;
  }

  // ── Dossiers ───────────────────────────────────────────────────────────────
  /** The year's dossier. After a cancellation there can be several: the active one wins, then the latest. */
  /** False if the dossier is no longer a draft. */
  async submitDossier(id: string): Promise<boolean> {
    const rows = await this.db.update(dossiers).set({ status: "submitted", submittedAt: new Date() }).where(and(eq(dossiers.id, id), eq(dossiers.status, "draft"))).returning({ id: dossiers.id });
    return rows.length > 0;
  }

  async findDossier(userId: string, taxYear: number) {
    const [row] = await this.db
      .select({ dossier: dossiers, cantonCode: cantons.code })
      .from(dossiers)
      .innerJoin(cantons, eq(cantons.id, dossiers.cantonId))
      .where(and(eq(dossiers.clientId, userId), eq(dossiers.taxYear, taxYear)))
      .orderBy(...activeFirst)
      .limit(1);
    return row ? { ...row.dossier, cantonCode: row.cantonCode.trim() } : undefined;
  }

  /** Newest year first; within a year the active dossier comes before cancelled ones. */
  async listDossiers(userId: string) {
    return this.db
      .select({ id: dossiers.id, taxYear: dossiers.taxYear, status: dossiers.status, cantonCode: cantons.code })
      .from(dossiers)
      .innerJoin(cantons, eq(cantons.id, dossiers.cantonId))
      .where(eq(dossiers.clientId, userId))
      .orderBy(desc(dossiers.taxYear), ...activeFirst);
  }

  async createDossier(data: NewDossier) {
    const [row] = await this.db.insert(dossiers).values(data).returning();
    return row;
  }

  updateDossier(dossierId: string, data: Partial<NewDossier>) {
    return this.db.update(dossiers).set(data).where(eq(dossiers.id, dossierId));
  }

  async findCantonByCode(code: string) {
    const [c] = await this.db.select().from(cantons).where(eq(cantons.code, code)).limit(1);
    return c;
  }

  listCantons() {
    return this.db.select({ code: cantons.code, nameFr: cantons.nameFr, nameEn: cantons.nameEn }).from(cantons);
  }

  // ── Persons & situations ───────────────────────────────────────────────────
  listPersons(userId: string) {
    return this.db.select().from(persons).where(eq(persons.userId, userId)).orderBy(asc(persons.createdAt));
  }

  async createPerson(data: NewPerson) {
    const [row] = await this.db.insert(persons).values(data).returning();
    return row;
  }

  updatePerson(userId: string, personId: string, data: Partial<NewPerson>) {
    return this.db
      .update(persons)
      .set(data)
      .where(and(eq(persons.id, personId), eq(persons.userId, userId)));
  }

  deletePersons(userId: string, personIds: string[]) {
    if (personIds.length === 0) return Promise.resolve();
    return this.db.delete(persons).where(and(eq(persons.userId, userId), inArray(persons.id, personIds)));
  }

  listSituations(dossierId: string) {
    return this.db.select().from(situations).where(eq(situations.dossierId, dossierId));
  }

  async replaceSituations(
    dossierId: string,
    personId: string,
    categories: (typeof situations.$inferSelect)["category"][],
    rows: NewSituation[],
  ) {
    await this.db
      .delete(situations)
      .where(
        and(
          eq(situations.dossierId, dossierId),
          eq(situations.personId, personId),
          inArray(situations.category, categories),
        ),
      );
    if (rows.length) await this.db.insert(situations).values(rows);
  }

  // ── Checklist ──────────────────────────────────────────────────────────────
  listRules() {
    return this.db
      .select({
        documentTypeId: documentRules.documentTypeId,
        cantonCode: cantons.code,
        condition: documentRules.condition,
      })
      .from(documentRules)
      .leftJoin(cantons, eq(cantons.id, documentRules.cantonId));
  }

  /** Checklist items with their type labels and number of uploaded documents. */
  listChecklist(dossierId: string) {
    return this.db
      .select({
        id: checklistItems.id,
        status: checklistItems.status,
        advisorNote: checklistItems.advisorNote,
        isManual: checklistItems.isManual,
        personId: checklistItems.personId,
        documentTypeId: checklistItems.documentTypeId,
        code: documentTypes.code,
        labelFr: documentTypes.labelFr,
        labelEn: documentTypes.labelEn,
        labelDe: documentTypes.labelDe,
        labelIt: documentTypes.labelIt,
        updatedAt: checklistItems.updatedAt,
        documentCount: sql<number>`(select count(*)::int from ${documents} where ${documents.checklistItemId} = ${checklistItems.id})`,
      })
      .from(checklistItems)
      .innerJoin(documentTypes, eq(documentTypes.id, checklistItems.documentTypeId))
      .where(eq(checklistItems.dossierId, dossierId))
      .orderBy(asc(checklistItems.createdAt));
  }

  insertChecklistItems(rows: (typeof checklistItems.$inferInsert)[]) {
    if (!rows.length) return Promise.resolve();
    return this.db.insert(checklistItems).values(rows).onConflictDoNothing();
  }

  deleteChecklistItems(ids: string[]) {
    if (!ids.length) return Promise.resolve();
    return this.db.delete(checklistItems).where(inArray(checklistItems.id, ids));
  }

  /** A checklist item, only if it belongs to one of this user's dossiers. */
  async findOwnChecklistItem(userId: string, itemId: string) {
    const [row] = await this.db
      .select({ item: checklistItems, dossierStatus: dossiers.status, dossierId: dossiers.id })
      .from(checklistItems)
      .innerJoin(dossiers, eq(dossiers.id, checklistItems.dossierId))
      .where(and(eq(checklistItems.id, itemId), eq(dossiers.clientId, userId)))
      .limit(1);
    return row;
  }

  setChecklistStatus(itemId: string, status: (typeof checklistItems.$inferSelect)["status"]) {
    return this.db.update(checklistItems).set({ status }).where(eq(checklistItems.id, itemId));
  }

  // ── Documents & files ──────────────────────────────────────────────────────
  async createDocument(userId: string, checklistItemId: string, fileIds: string[]) {
    const [doc] = await this.db.insert(documents).values({ userId, checklistItemId }).returning();
    await this.db
      .insert(documentPages)
      .values(fileIds.map((fileId, i) => ({ documentId: doc.id, fileId, pageNo: i + 1 })));
    return doc;
  }

  async findOwnDocument(userId: string, documentId: string) {
    const [doc] = await this.db
      .select()
      .from(documents)
      .where(and(eq(documents.id, documentId), eq(documents.userId, userId)))
      .limit(1);
    return doc;
  }

  listPageFileIds(documentId: string) {
    return this.db
      .select({ fileId: documentPages.fileId })
      .from(documentPages)
      .where(eq(documentPages.documentId, documentId))
      .orderBy(asc(documentPages.pageNo));
  }

  deleteDocument(documentId: string) {
    return this.db.delete(documents).where(eq(documents.id, documentId));
  }

  async countDocumentsForItem(itemId: string) {
    const [{ n }] = await this.db
      .select({ n: count() })
      .from(documents)
      .where(eq(documents.checklistItemId, itemId));
    return n;
  }

  /** All of the user's documents with their checklist item, type and pages. */
  listOwnDocuments(userId: string) {
    return this.db
      .select({
        id: documents.id,
        createdAt: documents.createdAt,
        scanStatus: documents.scanStatus,
        checklistItemId: checklistItems.id,
        itemStatus: checklistItems.status,
        personId: checklistItems.personId,
        taxYear: dossiers.taxYear,
        code: documentTypes.code,
        labelFr: documentTypes.labelFr,
        labelEn: documentTypes.labelEn,
        labelDe: documentTypes.labelDe,
        labelIt: documentTypes.labelIt,
        pageNo: documentPages.pageNo,
        fileId: files.id,
        fileName: files.originalName,
        mimeType: files.mimeType,
        size: files.size,
      })
      .from(documents)
      .innerJoin(checklistItems, eq(checklistItems.id, documents.checklistItemId))
      .innerJoin(dossiers, eq(dossiers.id, checklistItems.dossierId))
      .innerJoin(documentTypes, eq(documentTypes.id, checklistItems.documentTypeId))
      .innerJoin(documentPages, eq(documentPages.documentId, documents.id))
      .innerJoin(files, eq(files.id, documentPages.fileId))
      .where(eq(documents.userId, userId))
      .orderBy(desc(documents.createdAt), asc(documentPages.pageNo));
  }

  /** The file, if it is a page of one of this user's documents, or a signature file of their dossier. */
  async findOwnFile(userId: string, fileId: string) {
    const [page] = await this.db
      .select({ file: files })
      .from(files)
      .innerJoin(documentPages, eq(documentPages.fileId, files.id))
      .innerJoin(documents, eq(documents.id, documentPages.documentId))
      .where(and(eq(files.id, fileId), eq(documents.userId, userId)))
      .limit(1);
    if (page) return page.file;
    const [sig] = await this.db
      .select({ file: files })
      .from(files)
      .innerJoin(
        signatureRequests,
        sql`${signatureRequests.unsignedFileId} = ${files.id} or ${signatureRequests.signedFileId} = ${files.id}`,
      )
      .innerJoin(dossiers, eq(dossiers.id, signatureRequests.dossierId))
      .where(and(eq(files.id, fileId), eq(dossiers.clientId, userId)))
      .limit(1);
    return sig?.file;
  }

  // ── Messages ───────────────────────────────────────────────────────────────
  listMessages(dossierId: string) {
    return this.db
      .select({
        id: messages.id,
        body: messages.body,
        createdAt: messages.createdAt,
        readAt: messages.readAt,
        senderId: messages.senderId,
        senderName: users.name,
        senderRole: users.role,
      })
      .from(messages)
      .leftJoin(users, eq(users.id, messages.senderId))
      .where(eq(messages.dossierId, dossierId))
      .orderBy(asc(messages.createdAt));
  }

  async createMessage(dossierId: string, senderId: string, body: string) {
    const [m] = await this.db.insert(messages).values({ dossierId, senderId, body }).returning();
    return m;
  }

  /** Marks messages written by others (the advisor) as read. */
  markRead(dossierId: string, userId: string) {
    return this.db
      .update(messages)
      .set({ readAt: new Date() })
      .where(
        and(
          eq(messages.dossierId, dossierId),
          isNull(messages.readAt),
          sql`${messages.senderId} is distinct from ${userId}`,
        ),
      );
  }

  async countUnread(dossierId: string, userId: string) {
    const [{ n }] = await this.db
      .select({ n: count() })
      .from(messages)
      .where(
        and(
          eq(messages.dossierId, dossierId),
          isNull(messages.readAt),
          sql`${messages.senderId} is distinct from ${userId}`,
        ),
      );
    return n;
  }

  // ── Signatures & payments ──────────────────────────────────────────────────
  listSignatureRequests(dossierId: string) {
    return this.db
      .select({
        id: signatureRequests.id,
        purpose: signatureRequests.purpose,
        status: signatureRequests.status,
        signedAt: signatureRequests.signedAt,
        unsignedFileId: signatureRequests.unsignedFileId,
        signedFileId: signatureRequests.signedFileId,
        personId: signatureRequests.personId,
        personFirstName: persons.firstName,
      })
      .from(signatureRequests)
      .innerJoin(persons, eq(persons.id, signatureRequests.personId))
      .where(eq(signatureRequests.dossierId, dossierId))
      .orderBy(asc(signatureRequests.createdAt));
  }

  async findPricePlan(id: string) {
    const [p] = await this.db.select().from(pricePlans).where(eq(pricePlans.id, id)).limit(1);
    return p;
  }

  // ── Account ────────────────────────────────────────────────────────────────
  listSessions(userId: string) {
    return this.db
      .select({
        id: userSessions.id,
        deviceLabel: userSessions.deviceLabel,
        createdAt: userSessions.createdAt,
        lastUsedAt: userSessions.lastUsedAt,
      })
      .from(userSessions)
      .where(
        and(
          eq(userSessions.userId, userId),
          isNull(userSessions.revokedAt),
          sql`${userSessions.expiresAt} > now()`,
        ),
      )
      .orderBy(desc(userSessions.lastUsedAt));
  }

  listConsents(userId: string) {
    return this.db.select().from(consents).where(eq(consents.userId, userId)).orderBy(desc(consents.grantedAt));
  }

  insertConsents(rows: (typeof consents.$inferInsert)[]) {
    return this.db.insert(consents).values(rows);
  }

  withdrawConsent(userId: string, consentType: string) {
    return this.db
      .update(consents)
      .set({ withdrawnAt: new Date() })
      .where(and(eq(consents.userId, userId), eq(consents.consentType, consentType), isNull(consents.withdrawnAt)));
  }

  log(actorId: string | null, dossierId: string | null, action: string) {
    return this.db.insert(accessLogs).values({ actorId, dossierId, action });
  }

  // Used by the data export
  async exportRows(userId: string) {
    const ds = await this.db.select().from(dossiers).where(eq(dossiers.clientId, userId));
    const dossierIds = ds.map((d) => d.id);
    const any = dossierIds.length ? dossierIds : ["00000000-0000-0000-0000-000000000000"];
    return {
      dossiers: ds,
      persons: await this.listPersons(userId),
      situations: await this.db.select().from(situations).where(inArray(situations.dossierId, any)),
      checklistItems: await this.db.select().from(checklistItems).where(inArray(checklistItems.dossierId, any)),
      documents: await this.db.select().from(documents).where(eq(documents.userId, userId)),
      messages: await this.db.select().from(messages).where(inArray(messages.dossierId, any)),
      consents: await this.listConsents(userId),
      priceItems: await this.db.select().from(dossierPriceItems).where(inArray(dossierPriceItems.dossierId, any)),
      // Named columns: no payment links, provider ids or staff ids.
      payments: await this.db
        .select({
          id: payments.id,
          dossierId: payments.dossierId,
          amountChf: payments.amountChf,
          method: payments.method,
          status: payments.status,
          receiptNumber: payments.receiptNumber,
          items: payments.itemsSnapshot,
          createdAt: payments.createdAt,
          paidAt: payments.paidAt,
        })
        .from(payments)
        .where(inArray(payments.dossierId, any)),
      refunds: await this.db
        .select({
          id: refunds.id,
          paymentId: refunds.paymentId,
          amountChf: refunds.amountChf,
          status: refunds.status,
          reason: refunds.reason,
          createdAt: refunds.createdAt,
          completedAt: refunds.completedAt,
        })
        .from(refunds)
        .innerJoin(payments, eq(payments.id, refunds.paymentId))
        .where(inArray(payments.dossierId, any)),
      cancellationRequests: await this.db
        .select({
          id: cancellationRequests.id,
          dossierId: cancellationRequests.dossierId,
          reason: cancellationRequests.reason,
          status: cancellationRequests.status,
          createdAt: cancellationRequests.createdAt,
          decidedAt: cancellationRequests.decidedAt,
          decisionNote: cancellationRequests.decisionNote,
        })
        .from(cancellationRequests)
        .where(inArray(cancellationRequests.dossierId, any)),
      signatureRequests: await this.db
        .select()
        .from(signatureRequests)
        .where(inArray(signatureRequests.dossierId, any)),
    };
  }

  /** Persons other than `keepIds` with the given relationship. */
  async personsToRemove(userId: string, relationship: "spouse" | "child", keepIds: string[]) {
    const rows = await this.db
      .select({ id: persons.id })
      .from(persons)
      .where(
        and(
          eq(persons.userId, userId),
          eq(persons.relationship, relationship),
          keepIds.length ? notInArray(persons.id, keepIds) : sql`true`,
        ),
      );
    return rows.map((r) => r.id);
  }

}
