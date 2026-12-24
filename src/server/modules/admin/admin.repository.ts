import "server-only";
import { aliasedTable, and, asc, count, desc, eq, getTableColumns, gte, ilike, inArray, isNull, ne, notInArray, or, sql, type SQL } from "drizzle-orm";
import type { DbExecutor } from "@/server/db/client";
import { PAID_STATUSES } from "@/lib/payment-status";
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
  type ChecklistCondition,
  type NewDossier,
  type NewDossierPriceItem,
  type NewPricePlan,
} from "@/server/db/schema";

/** Who is asking. `ownOnly`: advisors (and admins in advisor view) only reach dossiers assigned to them. */
export type Scope = { viewerId: string; ownOnly: boolean };

export type DossierFilters = {
  q?: string;
  year?: number;
  canton?: string;
  /** advisor id, or "none" for unassigned */
  advisor?: string;
  clientType?: "new" | "returning";
  status?: (typeof dossiers.$inferSelect)["status"];
};

const OPEN_STATUSES = ["draft", "submitted", "in_progress"] as const;
const client = aliasedTable(users, "client");

// Correlated subqueries name the outer table explicitly ("users"."id"): in a
// single-table query Drizzle leaves columns unqualified, and an unqualified
// name inside the subquery would bind to the subquery's own table.
const clientName = sql<string>`coalesce(${client.name}, ${client.email}, 'Client')`;
/** Subquery rather than a second alias of `users` (two aliases of one table confuse Drizzle's result types). */
const advisorNameSql = sql<string | null>`(select coalesce(u.name, u.email) from users u where u.id = ${dossiers.advisorId})`;

export type PaymentFilter = "paid" | "failed" | "refunded" | "attention";
/** Access-log action; its detail is the payment id. */
export const PAYMENT_HANDLED = "payment.marked_handled";

/** Staff marked it as handled and nothing about the payment changed since. */
const handled = sql`exists (
  select 1 from access_logs l
  where l.dossier_id = payments.dossier_id and l.action = ${PAYMENT_HANDLED} and l.detail = payments.id::text
    and l.created_at >= greatest(
      payments.updated_at,
      (select max(r.updated_at) from refunds r where r.payment_id = payments.id),
      (select max(c.updated_at) from cancellation_requests c where c.dossier_id = payments.dossier_id),
      (select max(e.created_at) from payment_events e where e.payment_id = payments.id and e.error is not null),
      (select max(p.paid_at) from payments p where p.dossier_id = payments.dossier_id)
    )
)`;

/** Why a payment needs staff. Used in queries on payments joined with dossiers. */
const attentionReasons = sql<string[]>`array_remove(array[
  case when payments.status = 'disputed' and not ${handled} then 'Disputed' end,
  case when payments.status = 'charged_back' and not ${handled} then 'Charged back' end,
  case when payments.status in ('paid', 'partially_refunded') and not ${handled} and (
    select r.status::text from refunds r where r.payment_id = payments.id order by r.created_at desc limit 1
  ) = 'failed' then 'Refund failed' end,
  case when exists (
    select 1 from refunds r where r.payment_id = payments.id and r.status = 'pending' and r.created_at < now() - interval '1 hour'
  ) then 'Refund not confirmed' end,
  case when payments.status in ('paid', 'partially_refunded', 'disputed') and not ${handled} and exists (
    select 1 from payments p where p.dossier_id = payments.dossier_id and p.id <> payments.id and p.status in ('paid', 'partially_refunded', 'disputed')
  ) then 'Paid twice' end,
  case when payments.status = 'paid' and dossiers.status = 'cancelled' and not ${handled}
    and not exists (select 1 from refunds r where r.payment_id = payments.id)
    and exists (
      select 1 from cancellation_requests c left join users u on u.id = c.decided_by
      where c.dossier_id = payments.dossier_id and c.status = 'approved'
        and (c.decided_at < payments.paid_at or u.role is distinct from 'admin')
  ) then 'Cancelled: decide on a refund' end,
  case when payments.status in ('pending', 'failed', 'cancelled', 'expired') and not ${handled} and exists (
    select 1 from payment_events e where e.payment_id = payments.id and e.error is not null and e.processed_at is not null
  ) then 'Doesn''t match Payrexx' end
]::text[], null)`;
const needsAttention = sql`cardinality(${attentionReasons}) > 0`;

/**
 * Read/write access for the admin panel. Every dossier-related query is
 * filtered by `Scope`, so an advisor can never load another advisor's
 * dossier, document or file through these methods.
 */
export class AdminRepository {
  constructor(private readonly db: DbExecutor) {}

  private scoped(scope: Scope): SQL | undefined {
    return scope.ownOnly ? eq(dossiers.advisorId, scope.viewerId) : undefined;
  }

  // ── Dashboard ──────────────────────────────────────────────────────────────

  statusCounts(scope: Scope, extra?: SQL) {
    return this.db
      .select({ status: dossiers.status, n: count() })
      .from(dossiers)
      .where(and(this.scoped(scope), extra))
      .groupBy(dossiers.status);
  }

  /** Checklist items the client sent and nobody reviewed yet, newest upload first. */
  reviewQueue(scope: Scope, limit: number) {
    const latestAt = sql<Date>`(select max(${documents.createdAt}) from ${documents} where ${documents.checklistItemId} = ${checklistItems.id})`;
    return this.db
      .select({
        itemId: checklistItems.id,
        dossierId: dossiers.id,
        taxYear: dossiers.taxYear,
        cantonCode: cantons.code,
        clientName,
        advisorName: advisorNameSql,
        personFirstName: persons.firstName,
        labelEn: documentTypes.labelEn,
        labelFr: documentTypes.labelFr,
        labelDe: documentTypes.labelDe,
        labelIt: documentTypes.labelIt,
        sentAt: latestAt.mapWith((v) => (v ? new Date(v) : null)),
        scanStatus: sql<string | null>`(select ${documents.scanStatus} from ${documents} where ${documents.checklistItemId} = ${checklistItems.id} order by ${documents.createdAt} desc limit 1)`,
      })
      .from(checklistItems)
      .innerJoin(dossiers, eq(dossiers.id, checklistItems.dossierId))
      .innerJoin(cantons, eq(cantons.id, dossiers.cantonId))
      .innerJoin(client, eq(client.id, dossiers.clientId))
      .leftJoin(persons, eq(persons.id, checklistItems.personId))
      .innerJoin(documentTypes, eq(documentTypes.id, checklistItems.documentTypeId))
      .where(and(eq(checklistItems.status, "sent"), this.scoped(scope)))
      .orderBy(sql`${latestAt} desc nulls last`)
      .limit(limit);
  }

  /** Messages from clients that no staff member has read yet. */
  unreadFromClients(scope: Scope, limit: number) {
    return this.db
      .select({
        id: messages.id,
        dossierId: dossiers.id,
        body: messages.body,
        createdAt: messages.createdAt,
        clientName,
        language: client.language,
      })
      .from(messages)
      .innerJoin(dossiers, eq(dossiers.id, messages.dossierId))
      .innerJoin(client, eq(client.id, dossiers.clientId))
      .where(and(eq(messages.senderId, dossiers.clientId), isNull(messages.readAt), this.scoped(scope)))
      .orderBy(desc(messages.createdAt))
      .limit(limit);
  }

  waitingSignatures(scope: Scope, limit: number) {
    return this.db
      .select({
        id: signatureRequests.id,
        dossierId: dossiers.id,
        purpose: signatureRequests.purpose,
        status: signatureRequests.status,
        firstName: persons.firstName,
        lastName: persons.lastName,
      })
      .from(signatureRequests)
      .innerJoin(dossiers, eq(dossiers.id, signatureRequests.dossierId))
      .innerJoin(persons, eq(persons.id, signatureRequests.personId))
      .where(and(inArray(signatureRequests.status, ["sent", "expired"]), this.scoped(scope)))
      .orderBy(desc(signatureRequests.createdAt))
      .limit(limit);
  }

  /** Open dossiers per staff member, plus the unassigned ones. */
  async workload() {
    const rows = await this.db
      .select({ id: users.id, name: users.name, email: users.email, role: users.role, open: count(dossiers.id) })
      .from(users)
      .leftJoin(dossiers, and(eq(dossiers.advisorId, users.id), inArray(dossiers.status, [...OPEN_STATUSES])))
      .where(inArray(users.role, ["advisor", "admin"]))
      .groupBy(users.id)
      .orderBy(desc(count(dossiers.id)));
    const [{ n }] = await this.db
      .select({ n: count() })
      .from(dossiers)
      .where(and(isNull(dossiers.advisorId), inArray(dossiers.status, [...OPEN_STATUSES])));
    return { staff: rows.filter((r) => r.role === "advisor" || r.open > 0), unassigned: n };
  }

  unassignedOpenDossiers() {
    return this.db
      .select({ id: dossiers.id })
      .from(dossiers)
      .where(and(isNull(dossiers.advisorId), inArray(dossiers.status, [...OPEN_STATUSES])))
      .orderBy(asc(dossiers.createdAt));
  }

  // ── Dossier list ───────────────────────────────────────────────────────────

  private dossierWhere(f: DossierFilters, scope: Scope, withStatus: boolean) {
    const q = f.q?.trim();
    const like = q ? `%${q.replace(/[%_\\]/g, (c) => `\\${c}`)}%` : undefined;
    return and(
      this.scoped(scope),
      f.year ? eq(dossiers.taxYear, f.year) : undefined,
      f.canton ? eq(cantons.code, f.canton) : undefined,
      f.advisor === "none" ? isNull(dossiers.advisorId) : f.advisor ? eq(dossiers.advisorId, f.advisor) : undefined,
      f.clientType ? eq(dossiers.clientType, f.clientType) : undefined,
      withStatus && f.status ? eq(dossiers.status, f.status) : undefined,
      like
        ? or(
            ilike(client.name, like),
            ilike(client.email, like),
            ilike(client.phone, like),
            ilike(sql`replace(${client.phone}, ' ', '')`, like.replace(/\s+/g, "")),
          )
        : undefined,
    );
  }

  listDossiers(f: DossierFilters, scope: Scope, limit: number, offset: number) {
    const shown = sql`${checklistItems.status} <> 'not_needed'`;
    return this.db
      .select({
        id: dossiers.id,
        taxYear: dossiers.taxYear,
        status: dossiers.status,
        clientType: dossiers.clientType,
        updatedAt: dossiers.updatedAt,
        agreedPriceChf: dossiers.agreedPriceChf,
        planPriceChf: pricePlans.priceChf,
        cantonCode: cantons.code,
        clientId: client.id,
        clientName,
        clientPhone: client.phone,
        clientEmail: client.email,
        clientLanguage: client.language,
        advisorId: dossiers.advisorId,
        advisorName: advisorNameSql,
        total: sql<number>`(select count(*)::int from ${checklistItems} where ${checklistItems.dossierId} = ${dossiers.id} and ${shown})`,
        received: sql<number>`(select count(*)::int from ${checklistItems} where ${checklistItems.dossierId} = ${dossiers.id} and ${checklistItems.status} in ('sent', 'validated'))`,
        paid: sql<boolean>`exists(select 1 from ${payments} where ${payments.dossierId} = ${dossiers.id} and ${inArray(payments.status, [...PAID_STATUSES])})`,
      })
      .from(dossiers)
      .innerJoin(cantons, eq(cantons.id, dossiers.cantonId))
      .innerJoin(client, eq(client.id, dossiers.clientId))
      .leftJoin(pricePlans, eq(pricePlans.id, dossiers.pricePlanId))
      .where(this.dossierWhere(f, scope, true))
      .orderBy(desc(dossiers.updatedAt))
      .limit(limit)
      .offset(offset);
  }

  listStatusCounts(f: DossierFilters, scope: Scope) {
    return this.db
      .select({ status: dossiers.status, n: count() })
      .from(dossiers)
      .innerJoin(cantons, eq(cantons.id, dossiers.cantonId))
      .innerJoin(client, eq(client.id, dossiers.clientId))
      .where(this.dossierWhere(f, scope, false))
      .groupBy(dossiers.status);
  }

  async dossierYears() {
    const rows = await this.db.selectDistinct({ y: dossiers.taxYear }).from(dossiers).orderBy(desc(dossiers.taxYear));
    return rows.map((r) => r.y);
  }

  // ── One dossier ────────────────────────────────────────────────────────────

  async findDossier(id: string, scope: Scope, lock = false) {
    const query = this.db
      .select({
        ...getTableColumns(dossiers),
        cantonCode: cantons.code,
        cantonName: cantons.nameEn,
        clientName: client.name,
        clientEmail: client.email,
        clientPhone: client.phone,
        clientLanguage: client.language,
        advisorName: advisorNameSql,
      })
      .from(dossiers)
      .innerJoin(cantons, eq(cantons.id, dossiers.cantonId))
      .innerJoin(client, eq(client.id, dossiers.clientId))
      .where(and(eq(dossiers.id, id), this.scoped(scope)))
      .limit(1);
    const [row] = await (lock ? query.for("update", { of: dossiers }) : query);
    if (!row) return undefined;
    const { cantonCode, cantonName, clientName: name, clientEmail: email, clientPhone: phone, clientLanguage: language, advisorName, ...dossier } = row;
    return {
      dossier,
      cantonCode: cantonCode.trim(),
      cantonName,
      advisorName,
      client: { id: dossier.clientId, name, email, phone, language },
    };
  }

  updateDossier(id: string, data: Partial<NewDossier>) {
    return this.db.update(dossiers).set(data).where(eq(dossiers.id, id));
  }

  async createDossier(data: NewDossier) {
    const [row] = await this.db.insert(dossiers).values(data).returning();
    return row;
  }

  listPersons(userId: string) {
    return this.db.select().from(persons).where(eq(persons.userId, userId)).orderBy(asc(persons.createdAt));
  }

  listSituations(dossierId: string) {
    return this.db.select().from(situations).where(eq(situations.dossierId, dossierId));
  }

  checklist(dossierId: string) {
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
      })
      .from(checklistItems)
      .innerJoin(documentTypes, eq(documentTypes.id, checklistItems.documentTypeId))
      .where(eq(checklistItems.dossierId, dossierId))
      .orderBy(asc(checklistItems.createdAt));
  }

  /** Every uploaded page of the dossier, grouped later by document. */
  documentPages(dossierId: string) {
    return this.db
      .select({
        documentId: documents.id,
        checklistItemId: documents.checklistItemId,
        createdAt: documents.createdAt,
        scanStatus: documents.scanStatus,
        mergedPdfFileId: documents.mergedPdfFileId,
        uploaderRole: users.role,
        pageNo: documentPages.pageNo,
        fileId: files.id,
        fileName: files.originalName,
        mimeType: files.mimeType,
        size: files.size,
      })
      .from(documents)
      .innerJoin(checklistItems, eq(checklistItems.id, documents.checklistItemId))
      .innerJoin(documentPages, eq(documentPages.documentId, documents.id))
      .innerJoin(files, eq(files.id, documentPages.fileId))
      .leftJoin(users, eq(users.id, documents.userId))
      .where(eq(checklistItems.dossierId, dossierId))
      .orderBy(desc(documents.createdAt), asc(documentPages.pageNo));
  }

  async findChecklistItem(itemId: string, scope: Scope) {
    const [row] = await this.db
      .select({ item: checklistItems, dossierId: dossiers.id, dossierStatus: dossiers.status, labelEn: documentTypes.labelEn, personFirstName: persons.firstName })
      .from(checklistItems)
      .innerJoin(dossiers, eq(dossiers.id, checklistItems.dossierId))
      .innerJoin(documentTypes, eq(documentTypes.id, checklistItems.documentTypeId))
      .leftJoin(persons, eq(persons.id, checklistItems.personId))
      .where(and(eq(checklistItems.id, itemId), this.scoped(scope)))
      .limit(1);
    return row;
  }

  updateChecklistItem(itemId: string, data: Partial<typeof checklistItems.$inferInsert>) {
    return this.db.update(checklistItems).set(data).where(eq(checklistItems.id, itemId));
  }

  async insertManualItem(data: typeof checklistItems.$inferInsert) {
    const [row] = await this.db.insert(checklistItems).values({ ...data, isManual: true }).onConflictDoNothing().returning();
    return row;
  }

  /** The file, if it is a document page or signature file of a dossier this viewer may open. */
  async findFile(fileId: string, scope: Scope) {
    const [page] = await this.db
      .select({ file: files, dossierId: dossiers.id, scanStatus: documents.scanStatus, labelEn: documentTypes.labelEn })
      .from(files)
      .innerJoin(documentPages, eq(documentPages.fileId, files.id))
      .innerJoin(documents, eq(documents.id, documentPages.documentId))
      .innerJoin(checklistItems, eq(checklistItems.id, documents.checklistItemId))
      .innerJoin(documentTypes, eq(documentTypes.id, checklistItems.documentTypeId))
      .innerJoin(dossiers, eq(dossiers.id, checklistItems.dossierId))
      .where(and(eq(files.id, fileId), this.scoped(scope)))
      .limit(1);
    if (page) return page;
    const [sig] = await this.db
      .select({ file: files, dossierId: dossiers.id, scanStatus: sql<string>`'clean'`, labelEn: sql<string>`'Signature document'` })
      .from(files)
      .innerJoin(signatureRequests, or(eq(signatureRequests.unsignedFileId, files.id), eq(signatureRequests.signedFileId, files.id)))
      .innerJoin(dossiers, eq(dossiers.id, signatureRequests.dossierId))
      .where(and(eq(files.id, fileId), this.scoped(scope)))
      .limit(1);
    return sig;
  }

  messages(dossierId: string) {
    return this.db
      .select({ id: messages.id, body: messages.body, createdAt: messages.createdAt, readAt: messages.readAt, senderId: messages.senderId, senderName: users.name, senderRole: users.role })
      .from(messages)
      .leftJoin(users, eq(users.id, messages.senderId))
      .where(eq(messages.dossierId, dossierId))
      .orderBy(asc(messages.createdAt));
  }

  async createMessage(dossierId: string, senderId: string, body: string) {
    const [m] = await this.db.insert(messages).values({ dossierId, senderId, body }).returning();
    return m;
  }

  /** Marks the client's messages in this dossier as read by staff. */
  markClientMessagesRead(dossierId: string, clientId: string) {
    return this.db
      .update(messages)
      .set({ readAt: new Date() })
      .where(and(eq(messages.dossierId, dossierId), eq(messages.senderId, clientId), isNull(messages.readAt)));
  }

  signatures(dossierId: string) {
    return this.db
      .select({ request: signatureRequests, firstName: persons.firstName, lastName: persons.lastName })
      .from(signatureRequests)
      .innerJoin(persons, eq(persons.id, signatureRequests.personId))
      .where(eq(signatureRequests.dossierId, dossierId))
      .orderBy(desc(signatureRequests.createdAt));
  }

  insertSignatureRequests(rows: (typeof signatureRequests.$inferInsert)[]) {
    return this.db.insert(signatureRequests).values(rows).returning();
  }

  dossierPayments(dossierId: string) {
    return this.db.select().from(payments).where(eq(payments.dossierId, dossierId)).orderBy(desc(payments.createdAt));
  }

  priceItems(dossierId: string) {
    return this.db.select().from(dossierPriceItems).where(eq(dossierPriceItems.dossierId, dossierId)).orderBy(asc(dossierPriceItems.position));
  }

  async replacePriceItems(dossierId: string, rows: NewDossierPriceItem[]) {
    await this.db.delete(dossierPriceItems).where(eq(dossierPriceItems.dossierId, dossierId));
    if (rows.length) await this.db.insert(dossierPriceItems).values(rows);
  }

  async insertPayment(data: typeof payments.$inferInsert) {
    const [row] = await this.db.insert(payments).values(data).returning();
    return row;
  }

  async findPayment(id: string, scope: Scope, lock = false) {
    const query = this.db
      .select({ payment: payments, dossierId: dossiers.id })
      .from(payments)
      .innerJoin(dossiers, eq(dossiers.id, payments.dossierId))
      .where(and(eq(payments.id, id), this.scoped(scope)))
      .limit(1);
    const [row] = await (lock ? query.for("update", { of: payments }) : query);
    return row;
  }

  refundsOf(paymentIds: string[]) {
    if (!paymentIds.length) return Promise.resolve([]);
    return this.db.select().from(refunds).where(inArray(refunds.paymentId, paymentIds)).orderBy(asc(refunds.createdAt));
  }

  // ── Cancellations ──────────────────────────────────────────────────────────

  dossierCancellations(dossierId: string) {
    return this.db
      .select({ ...getTableColumns(cancellationRequests), decidedByName: sql<string | null>`(select coalesce(u.name, u.email) from users u where u.id = ${cancellationRequests}.decided_by)` })
      .from(cancellationRequests)
      .where(eq(cancellationRequests.dossierId, dossierId))
      .orderBy(desc(cancellationRequests.createdAt));
  }

  async openCancellation(dossierId: string) {
    const [row] = await this.db
      .select({ id: cancellationRequests.id })
      .from(cancellationRequests)
      .where(and(eq(cancellationRequests.dossierId, dossierId), eq(cancellationRequests.status, "requested")));
    return row;
  }

  /** Open requests first (oldest on top), then the latest decisions. */
  cancellations(scope: Scope, limit: number) {
    return this.db
      .select({ request: cancellationRequests, dossierId: dossiers.id, taxYear: dossiers.taxYear, dossierStatus: dossiers.status, clientName, advisorName: advisorNameSql })
      .from(cancellationRequests)
      .innerJoin(dossiers, eq(dossiers.id, cancellationRequests.dossierId))
      .innerJoin(client, eq(client.id, dossiers.clientId))
      .where(this.scoped(scope))
      .orderBy(
        sql`${cancellationRequests.status} = 'requested' desc`,
        sql`case when ${cancellationRequests.status} = 'requested' then ${cancellationRequests.createdAt} end`,
        desc(cancellationRequests.createdAt),
      )
      .limit(limit);
  }

  async openCancellationCount(scope: Scope) {
    const [{ n }] = await this.db
      .select({ n: count() })
      .from(cancellationRequests)
      .innerJoin(dossiers, eq(dossiers.id, cancellationRequests.dossierId))
      .where(and(eq(cancellationRequests.status, "requested"), this.scoped(scope)));
    return n;
  }

  // ── Users & staff ──────────────────────────────────────────────────────────

  listUsers(role: (typeof users.$inferSelect)["role"], q: string | undefined, limit: number) {
    const like = q?.trim() ? `%${q.trim().replace(/[%_\\]/g, (c) => `\\${c}`)}%` : undefined;
    return this.db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        phone: users.phone,
        language: users.language,
        role: users.role,
        lastLoginAt: users.lastLoginAt,
        totpEnabledAt: users.totpEnabledAt,
        latestYear: sql<number | null>`(select d.tax_year from dossiers d where d.client_id = "users"."id" order by d.tax_year desc, (d.status = 'cancelled'), d.created_at desc limit 1)`,
        latestStatus: sql<string | null>`(select d.status::text from dossiers d where d.client_id = "users"."id" order by d.tax_year desc, (d.status = 'cancelled'), d.created_at desc limit 1)`,
      })
      .from(users)
      .where(and(eq(users.role, role), like ? or(ilike(users.name, like), ilike(users.email, like), ilike(users.phone, like)) : undefined))
      .orderBy(sql`${users.lastLoginAt} desc nulls last`, desc(users.createdAt))
      .limit(limit);
  }

  roleCounts() {
    return this.db.select({ role: users.role, n: count() }).from(users).groupBy(users.role);
  }

  async findUser(id: string) {
    const [u] = await this.db.select().from(users).where(eq(users.id, id)).limit(1);
    return u;
  }

  async findUserByEmail(email: string) {
    const [u] = await this.db.select().from(users).where(eq(sql`lower(${users.email})`, email.toLowerCase())).limit(1);
    return u;
  }

  async createUser(data: typeof users.$inferInsert) {
    const [u] = await this.db.insert(users).values(data).returning();
    return u;
  }

  updateUser(id: string, data: Partial<typeof users.$inferInsert>) {
    return this.db.update(users).set(data).where(eq(users.id, id));
  }

  deleteUser(id: string) {
    return this.db.delete(users).where(eq(users.id, id));
  }

  userConsents(userId: string) {
    return this.db.select().from(consents).where(eq(consents.userId, userId)).orderBy(desc(consents.grantedAt));
  }

  activeSessions(userId: string) {
    return this.db
      .select({ id: userSessions.id, scope: userSessions.scope, deviceLabel: userSessions.deviceLabel, lastUsedAt: userSessions.lastUsedAt, expiresAt: userSessions.expiresAt, createdAt: userSessions.createdAt })
      .from(userSessions)
      .where(and(eq(userSessions.userId, userId), isNull(userSessions.revokedAt), gte(userSessions.expiresAt, new Date())))
      .orderBy(desc(userSessions.lastUsedAt));
  }

  revokeSession(userId: string, sessionId: string) {
    return this.db
      .update(userSessions)
      .set({ revokedAt: new Date() })
      .where(and(eq(userSessions.id, sessionId), eq(userSessions.userId, userId)));
  }

  userDossiers(userId: string) {
    return this.db
      .select({ id: dossiers.id, taxYear: dossiers.taxYear, status: dossiers.status })
      .from(dossiers)
      .where(eq(dossiers.clientId, userId))
      .orderBy(desc(dossiers.taxYear));
  }

  /** Every stored object of a user (document pages, signature files), to delete from the bucket. */
  async userFileIds(userId: string) {
    const pages = await this.db
      .select({ id: documentPages.fileId })
      .from(documentPages)
      .innerJoin(documents, eq(documents.id, documentPages.documentId))
      .where(eq(documents.userId, userId));
    const sigs = await this.db
      .select({ a: signatureRequests.unsignedFileId, b: signatureRequests.signedFileId })
      .from(signatureRequests)
      .innerJoin(dossiers, eq(dossiers.id, signatureRequests.dossierId))
      .where(eq(dossiers.clientId, userId));
    return [...new Set([...pages.map((p) => p.id), ...sigs.flatMap((s) => [s.a, s.b]).filter((x): x is string => Boolean(x))])];
  }

  /** Staff for the "Sign-in security" tab. */
  staffAccounts() {
    return this.db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        totpEnabledAt: users.totpEnabledAt,
        lastLoginAt: users.lastLoginAt,
        activeSessions: sql<number>`(select count(*)::int from user_sessions s where s.user_id = "users"."id" and s.scope = 'staff' and s.revoked_at is null and s.expires_at > now())`,
      })
      .from(users)
      .where(inArray(users.role, ["advisor", "admin"]))
      .orderBy(asc(users.name));
  }

  staffOptions() {
    return this.db
      .select({ id: users.id, name: users.name, email: users.email, role: users.role })
      .from(users)
      .where(inArray(users.role, ["advisor", "admin"]))
      .orderBy(asc(users.name));
  }

  /** Clients for the "New dossier" form. */
  clientOptions(q: string | undefined) {
    const like = q?.trim() ? `%${q.trim()}%` : undefined;
    return this.db
      .select({ id: users.id, name: users.name, email: users.email })
      .from(users)
      .where(and(eq(users.role, "client"), like ? or(ilike(users.name, like), ilike(users.email, like)) : undefined))
      .orderBy(asc(users.email))
      .limit(200);
  }

  // ── Checklist rules ────────────────────────────────────────────────────────

  documentTypes() {
    return this.db
      .select({
        id: documentTypes.id,
        code: documentTypes.code,
        labelFr: documentTypes.labelFr,
        labelEn: documentTypes.labelEn,
        labelDe: documentTypes.labelDe,
        labelIt: documentTypes.labelIt,
        rules: sql<number>`(select count(*)::int from document_rules r where r.document_type_id = "document_types"."id")`,
      })
      .from(documentTypes)
      .orderBy(asc(documentTypes.labelEn));
  }

  async findDocumentType(id: string) {
    const [t] = await this.db.select().from(documentTypes).where(eq(documentTypes.id, id)).limit(1);
    return t;
  }

  rulesFor(documentTypeId: string) {
    return this.db
      .select({ id: documentRules.id, cantonCode: cantons.code, condition: documentRules.condition })
      .from(documentRules)
      .leftJoin(cantons, eq(cantons.id, documentRules.cantonId))
      .where(eq(documentRules.documentTypeId, documentTypeId))
      .orderBy(asc(documentRules.createdAt));
  }

  allRules() {
    return this.db
      .select({ documentTypeId: documentRules.documentTypeId, cantonCode: cantons.code, condition: documentRules.condition })
      .from(documentRules)
      .leftJoin(cantons, eq(cantons.id, documentRules.cantonId));
  }

  async createDocumentType(data: typeof documentTypes.$inferInsert) {
    const [t] = await this.db.insert(documentTypes).values(data).returning();
    return t;
  }

  updateDocumentType(id: string, data: Partial<typeof documentTypes.$inferInsert>) {
    return this.db.update(documentTypes).set(data).where(eq(documentTypes.id, id));
  }

  async replaceRules(documentTypeId: string, rules: { cantonId: string | null; condition: ChecklistCondition }[]) {
    await this.db.delete(documentRules).where(eq(documentRules.documentTypeId, documentTypeId));
    if (rules.length) await this.db.insert(documentRules).values(rules.map((r) => ({ ...r, documentTypeId })));
  }

  cantons() {
    return this.db.select({ id: cantons.id, code: cantons.code, nameEn: cantons.nameEn, nameFr: cantons.nameFr }).from(cantons).orderBy(asc(cantons.code));
  }

  openDossiers() {
    return this.db
      .select({ id: dossiers.id, clientId: dossiers.clientId, taxYear: dossiers.taxYear })
      .from(dossiers)
      .where(inArray(dossiers.status, [...OPEN_STATUSES]));
  }

  /** Recent dossiers for "Test on a dossier". */
  recentDossiers(limit: number) {
    return this.db
      .select({ id: dossiers.id, taxYear: dossiers.taxYear, clientName })
      .from(dossiers)
      .innerJoin(client, eq(client.id, dossiers.clientId))
      .orderBy(desc(dossiers.updatedAt))
      .limit(limit);
  }

  // ── Pricing & payments ─────────────────────────────────────────────────────

  pricePlans() {
    return this.db
      .select({
        plan: pricePlans,
        dossiers: sql<number>`(select count(*)::int from dossiers d where d.price_plan_id = "price_plans"."id")`,
      })
      .from(pricePlans)
      .orderBy(asc(pricePlans.createdAt));
  }

  async createPricePlan(data: NewPricePlan) {
    const [p] = await this.db.insert(pricePlans).values(data).returning();
    return p;
  }

  async findPricePlan(id: string) {
    const [p] = await this.db.select().from(pricePlans).where(eq(pricePlans.id, id)).limit(1);
    return p;
  }

  updatePricePlan(id: string, data: Partial<NewPricePlan>) {
    return this.db.update(pricePlans).set(data).where(eq(pricePlans.id, id));
  }

  allPayments(limit: number, filter?: PaymentFilter) {
    const where = {
      paid: inArray(payments.status, [...PAID_STATUSES]),
      failed: eq(payments.status, "failed"),
      refunded: sql`(${payments.status} in ('refunded', 'partially_refunded') or exists (select 1 from refunds r where r.payment_id = payments.id))`,
      attention: needsAttention,
    };
    return this.db
      .select({ payment: payments, dossierId: dossiers.id, taxYear: dossiers.taxYear, clientName, reasons: attentionReasons })
      .from(payments)
      .innerJoin(dossiers, eq(dossiers.id, payments.dossierId))
      .innerJoin(client, eq(client.id, dossiers.clientId))
      .where(filter && where[filter])
      .orderBy(desc(payments.createdAt))
      .limit(limit);
  }

  async attentionCount() {
    const [{ n }] = await this.db.select({ n: count() }).from(payments).innerJoin(dossiers, eq(dossiers.id, payments.dossierId)).where(needsAttention);
    return n;
  }

  unpaidDossiers(limit: number) {
    return this.db
      .select({
        dossierId: dossiers.id,
        taxYear: dossiers.taxYear,
        status: dossiers.status,
        agreedPriceChf: dossiers.agreedPriceChf,
        clientName,
        advisorName: advisorNameSql,
        paymentOpen: sql<boolean>`exists (select 1 from payments p where p.dossier_id = dossiers.id and p.status = 'pending' and (p.expires_at is null or p.expires_at > now()))`,
      })
      .from(dossiers)
      .innerJoin(client, eq(client.id, dossiers.clientId))
      .where(
        and(
          ne(dossiers.status, "cancelled"),
          sql`${dossiers.agreedPriceChf} > 0`,
          sql`not exists (select 1 from payments p where p.dossier_id = dossiers.id and p.status in ('paid', 'partially_refunded', 'refunded', 'disputed', 'charged_back'))`,
        ),
      )
      .orderBy(desc(dossiers.updatedAt))
      .limit(limit);
  }

  // ── Audit ──────────────────────────────────────────────────────────────────

  auditLog(f: { actorId?: string; action?: string; from?: Date; dossierId?: string; actions?: string[] }, limit: number, offset = 0) {
    const lastName = sql<string | null>`(select ${persons.lastName} from ${persons} where ${persons.userId} = ${dossiers.clientId} and ${persons.relationship} = 'self' limit 1)`;
    return this.db
      .select({
        id: accessLogs.id,
        createdAt: accessLogs.createdAt,
        action: accessLogs.action,
        detail: accessLogs.detail,
        ip: accessLogs.ip,
        actorId: accessLogs.actorId,
        actorName: sql<string | null>`(select coalesce(a.name, a.email) from users a where a.id = ${accessLogs.actorId})`,
        actorRole: sql<string | null>`(select a.role::text from users a where a.id = ${accessLogs.actorId})`,
        dossierId: accessLogs.dossierId,
        dossierYear: dossiers.taxYear,
        dossierClient: sql<string | null>`coalesce(${lastName}, ${client.name}, ${client.email})`,
      })
      .from(accessLogs)
      .leftJoin(dossiers, eq(dossiers.id, accessLogs.dossierId))
      .leftJoin(client, eq(client.id, dossiers.clientId))
      .where(
        and(
          f.actorId ? eq(accessLogs.actorId, f.actorId) : undefined,
          f.action ? eq(accessLogs.action, f.action) : undefined,
          f.actions ? inArray(accessLogs.action, f.actions) : undefined,
          f.from ? gte(accessLogs.createdAt, f.from) : undefined,
          f.dossierId ? eq(accessLogs.dossierId, f.dossierId) : undefined,
        ),
      )
      .orderBy(desc(accessLogs.createdAt))
      .limit(limit)
      .offset(offset);
  }

  async auditActions() {
    const rows = await this.db.selectDistinct({ action: accessLogs.action }).from(accessLogs).orderBy(asc(accessLogs.action));
    return rows.map((r) => r.action);
  }

  /** People who appear in the log (for the "Who" filter). */
  auditActors() {
    return this.db
      .selectDistinct({ id: users.id, name: users.name, email: users.email, role: users.role })
      .from(accessLogs)
      .innerJoin(users, eq(users.id, accessLogs.actorId))
      .where(ne(users.role, "client"))
      .orderBy(asc(users.name));
  }

  /** Clients' own open dossiers count, for the sidebar badge (submitted = waiting for the advisor). */
  async submittedCount(scope: Scope) {
    const [{ n }] = await this.db
      .select({ n: count() })
      .from(dossiers)
      .where(and(eq(dossiers.status, "submitted"), this.scoped(scope)));
    return n;
  }

  leastBusyAdvisor() {
    return this.db
      .select({ id: users.id })
      .from(users)
      .leftJoin(dossiers, and(eq(dossiers.advisorId, users.id), notInArray(dossiers.status, ["completed", "cancelled"])))
      .where(eq(users.role, "advisor"))
      .groupBy(users.id)
      .orderBy(asc(count(dossiers.id)), asc(users.createdAt))
      .limit(1)
      .then((r) => r[0]?.id);
  }
}
