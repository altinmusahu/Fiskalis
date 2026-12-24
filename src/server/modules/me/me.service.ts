import "server-only";
import type { Language, Person, SituationCategory } from "@/server/db/schema";
import { normalizeSwissMobile } from "@/server/auth/phone";
import { ConflictError, NotFoundError, ValidationError } from "@/server/lib/errors";
import { dossierPrice } from "@/lib/pricing";
import { requiredItems } from "./checklist";
import { currentTaxYear, documentLabel, FIRST_TAX_YEAR, LEGAL_VERSIONS, selectableTaxYears } from "./labels";
import type { MeRepository } from "./me.repository";
import type { DossierStep, HouseholdStep, SituationStep } from "./me.validation";

export type ChecklistStatus = "missing" | "sent" | "validated" | "redo";

export type ChecklistItemView = {
  id: string;
  code: string;
  label: string;
  status: ChecklistStatus;
  advisorNote: string | null;
  documentCount: number;
  /** null = whole household */
  person: { id: string; firstName: string; relationship: Person["relationship"] } | null;
};

const RECEIVED: ChecklistStatus[] = ["sent", "validated"];

/** Narrows out items the advisor marked "not needed this year". */
const isShown = <T extends { status: ChecklistStatus | "not_needed" }>(r: T): r is T & { status: ChecklistStatus } =>
  r.status !== "not_needed";

/**
 * Business logic for the signed-in client: onboarding, checklist, dossier
 * status, messages and account. Knows nothing about HTTP.
 */
export class MeService {
  constructor(private readonly repo: MeRepository) {}

  // ── Overview ───────────────────────────────────────────────────────────────

  async overview(userId: string, year: number) {
    const taxYear = year;
    const [user, dossier, persons] = await Promise.all([
      this.repo.findUser(userId),
      this.repo.findDossier(userId, taxYear),
      this.repo.listPersons(userId),
    ]);
    if (!user) throw new NotFoundError("User");
    const self = persons.find((p) => p.relationship === "self") ?? null;

    let hasSituations = false;
    let advisor: { id: string; name: string | null } | null = null;
    if (dossier) {
      const [situations, advisorUser] = await Promise.all([
        this.repo.listSituations(dossier.id),
        dossier.advisorId ? this.repo.findUser(dossier.advisorId) : undefined,
      ]);
      hasSituations = situations.some((s) => s.personId === self?.id && s.category === "work");
      if (advisorUser) advisor = { id: advisorUser.id, name: advisorUser.name };
    }
    const consents = await this.repo.listConsents(userId);
    const accepted = (type: string) => consents.some((c) => c.consentType === type && !c.withdrawnAt);

    const steps = {
      dossier: Boolean(dossier),
      household: Boolean(dossier?.civilStatus && self),
      situations: hasSituations,
      consent: accepted("terms") && accepted("privacy"),
    };
    const order = ["dossier", "household", "situations", "consent"] as const;
    const nextStep = order.findIndex((s) => !steps[s]);

    return {
      user: { id: user.id, phone: user.phone, email: user.email, name: user.name, language: user.language, role: user.role, createdAt: user.createdAt },
      self,
      persons,
      dossier: dossier ?? null,
      taxYear,
      advisor,
      onboarding: { steps, complete: nextStep === -1, nextStep: nextStep === -1 ? null : nextStep + 1 },
    };
  }

  /** Years for the switcher: existing dossiers plus the years a new one can be opened for. */
  async taxYears(userId: string, active: number) {
    // Dossiers before the first Fiskalis year (old test data) can't be selected, so they aren't listed.
    // One entry per year: the active dossier comes first (see listDossiers).
    const dossiers = (await this.repo.listDossiers(userId)).filter(
      (d, i, all) => d.taxYear >= FIRST_TAX_YEAR && all.findIndex((x) => x.taxYear === d.taxYear) === i,
    );
    const taken = new Set(dossiers.map((d) => d.taxYear));
    return {
      active,
      current: currentTaxYear(),
      dossiers: dossiers.map((d) => ({ year: d.taxYear, status: d.status })),
      available: selectableTaxYears().filter((y) => !taken.has(y)),
    };
  }

  private async requireDossier(userId: string, year: number) {
    const dossier = await this.repo.findDossier(userId, year);
    if (!dossier) throw new ConflictError("Start with your dossier details first");
    return dossier;
  }

  private assertEditable(status: string) {
    if (status !== "draft") throw new ConflictError("Your dossier was already sent to your advisor");
  }

  // ── Onboarding steps ───────────────────────────────────────────────────────

  /** Step 1: client type, canton and address on 31 December. */
  async saveDossierStep(userId: string, year: number, input: DossierStep) {
    const canton = await this.repo.findCantonByCode(input.cantonCode);
    if (!canton) throw new ValidationError("Unknown canton", { fieldErrors: { cantonCode: ["Unknown canton"] } });
    const data = {
      clientType: input.clientType,
      cantonId: canton.id,
      street: input.street,
      zip: input.zip,
      town: input.town,
      movedDuringYear: input.movedDuringYear,
    };

    const existing = await this.repo.findDossier(userId, year);
    let dossierId: string;
    if (existing) {
      this.assertEditable(existing.status);
      await this.repo.updateDossier(existing.id, data);
      dossierId = existing.id;
    } else {
      const advisorId = await this.repo.leastBusyAdvisor();
      const created = await this.repo.createDossier({ ...data, clientId: userId, taxYear: year, advisorId });
      dossierId = created.id;
      await this.repo.log(userId, dossierId, "dossier.create");
    }
    return { checklistCount: await this.syncChecklist(userId, year) };
  }

  /** Step 2: the client, civil status, spouse and children. */
  async saveHouseholdStep(userId: string, year: number, input: HouseholdStep) {
    const dossier = await this.requireDossier(userId, year);
    this.assertEditable(dossier.status);
    const persons = await this.repo.listPersons(userId);

    // The client
    const self = persons.find((p) => p.relationship === "self");
    const selfData = { firstName: input.self.firstName, lastName: input.self.lastName, dateOfBirth: input.self.dateOfBirth };
    if (self) await this.repo.updatePerson(userId, self.id, selfData);
    else await this.repo.createPerson({ ...selfData, userId, relationship: "self" });
    await this.repo.updateUser(userId, { name: `${input.self.firstName} ${input.self.lastName}` });

    // Civil status
    const married = input.civilStatus === "married";
    await this.repo.updateDossier(dossier.id, {
      civilStatus: input.civilStatus,
      livesAlone: !married && input.children.length > 0 ? (input.livesAlone ?? null) : null,
    });

    // Spouse (only when married / registered partnership)
    let spouse = persons.find((p) => p.relationship === "spouse");
    if (married && input.spouse) {
      const s = { firstName: input.spouse.firstName, lastName: input.spouse.lastName, dateOfBirth: input.spouse.dateOfBirth };
      if (spouse) await this.repo.updatePerson(userId, spouse.id, s);
      else spouse = await this.repo.createPerson({ ...s, userId, relationship: "spouse" });
      await this.repo.replaceSituations(dossier.id, spouse.id, ["work"], [
        { dossierId: dossier.id, personId: spouse.id, category: "work", code: input.spouse.work },
      ]);
    } else if (spouse) {
      await this.repo.deletePersons(userId, [spouse.id]);
    }

    // Children: update listed ones, add new ones, remove the others
    const ownChildIds = new Set(persons.filter((p) => p.relationship === "child").map((p) => p.id));
    const keep: string[] = [];
    for (const c of input.children) {
      const data = { firstName: c.firstName, lastName: input.self.lastName, dateOfBirth: c.dateOfBirth, school: c.school, custody: c.custody };
      if (c.id && ownChildIds.has(c.id)) {
        await this.repo.updatePerson(userId, c.id, data);
        keep.push(c.id);
      } else {
        const created = await this.repo.createPerson({ ...data, userId, relationship: "child" });
        keep.push(created.id);
      }
    }
    await this.repo.deletePersons(userId, await this.repo.personsToRemove(userId, "child", keep));

    return { checklistCount: await this.syncChecklist(userId, year) };
  }

  /** Step 3: activity, commute, housing and finances (stored on the client). */
  async saveSituationStep(userId: string, year: number, input: SituationStep) {
    const dossier = await this.requireDossier(userId, year);
    this.assertEditable(dossier.status);
    const self = (await this.repo.listPersons(userId)).find((p) => p.relationship === "self");
    if (!self) throw new ConflictError("Fill in your household first");

    const row = (category: SituationCategory, code: string) => ({ dossierId: dossier.id, personId: self.id, category, code });
    const rows = [
      ...input.work.map((c) => row("work", c)),
      ...(input.work.includes("employed") && input.commute ? [row("commute", input.commute)] : []),
      row("housing", input.housing),
      ...(input.housing === "owner"
        ? [
            ...(input.owner.rentsOut ? [row("housing", "rents_out")] : []),
            ...(input.owner.renovation ? [row("housing", "renovation")] : []),
            ...(input.owner.boughtSold ? [row("housing", "bought_sold")] : []),
          ]
        : []),
      ...input.finances.map((c) => row("finance", c)),
    ];
    await this.repo.replaceSituations(dossier.id, self.id, ["work", "commute", "housing", "finance"], rows);
    return { checklistCount: await this.syncChecklist(userId, year) };
  }

  /** Step 4: terms + privacy (required), SMS reminders (optional). */
  async saveConsentStep(userId: string, smsReminders: boolean) {
    const now = new Date();
    const existing = await this.repo.listConsents(userId);
    const has = (type: string, version: string) =>
      existing.some((c) => c.consentType === type && c.policyVersion === version && !c.withdrawnAt);
    const rows = [
      ...(has("terms", LEGAL_VERSIONS.terms) ? [] : [{ userId, consentType: "terms", policyVersion: LEGAL_VERSIONS.terms, grantedAt: now }]),
      ...(has("privacy", LEGAL_VERSIONS.privacy) ? [] : [{ userId, consentType: "privacy", policyVersion: LEGAL_VERSIONS.privacy, grantedAt: now }]),
    ];
    if (rows.length) await this.repo.insertConsents(rows);
    await this.setSmsReminders(userId, smsReminders);
    return { ok: true };
  }

  async setSmsReminders(userId: string, on: boolean) {
    const active = (await this.repo.listConsents(userId)).some((c) => c.consentType === "sms_reminders" && !c.withdrawnAt);
    if (on && !active) {
      await this.repo.insertConsents([{ userId, consentType: "sms_reminders", policyVersion: "1", grantedAt: new Date() }]);
    } else if (!on && active) {
      await this.repo.withdrawConsent(userId, "sms_reminders");
    }
  }

  // ── Checklist ──────────────────────────────────────────────────────────────

  /**
   * Recomputes the checklist from the rules. Adds newly required items and
   * removes items that no longer apply, but never removes an item that
   * already has documents or advisor feedback. Returns the number of items.
   */
  async syncChecklist(userId: string, year: number): Promise<number> {
    const dossier = await this.repo.findDossier(userId, year);
    if (!dossier) return 0;
    if (dossier.status === "cancelled") return (await this.repo.listChecklist(dossier.id)).length; // read-only
    const [persons, situations, rules, current] = await Promise.all([
      this.repo.listPersons(userId),
      this.repo.listSituations(dossier.id),
      this.repo.listRules(),
      this.repo.listChecklist(dossier.id),
    ]);
    const required = requiredItems(rules, { dossier, cantonCode: dossier.cantonCode, persons, situations });
    const key = (t: string, p: string | null) => `${t}:${p ?? "-"}`;
    const requiredKeys = new Set(required.map((r) => key(r.documentTypeId, r.personId)));
    const currentKeys = new Set(current.map((c) => key(c.documentTypeId, c.personId)));

    await this.repo.insertChecklistItems(
      required
        .filter((r) => !currentKeys.has(key(r.documentTypeId, r.personId)))
        .map((r) => ({ dossierId: dossier.id, documentTypeId: r.documentTypeId, personId: r.personId })),
    );
    const stale = current.filter(
      (c) =>
        !requiredKeys.has(key(c.documentTypeId, c.personId)) &&
        c.status === "missing" &&
        !c.isManual &&
        c.documentCount === 0 &&
        !c.advisorNote,
    );
    await this.repo.deleteChecklistItems(stale.map((c) => c.id));
    return current.length - stale.length + required.filter((r) => !currentKeys.has(key(r.documentTypeId, r.personId))).length;
  }

  async checklist(userId: string, year: number, language: Language) {
    const dossier = await this.repo.findDossier(userId, year);
    if (!dossier) return { items: [] as ChecklistItemView[], counts: { total: 0, todo: 0, received: 0, validated: 0 } };
    const [rows, persons] = await Promise.all([this.repo.listChecklist(dossier.id), this.repo.listPersons(userId)]);
    const byId = new Map(persons.map((p) => [p.id, p]));
    const order: Record<string, number> = { self: 0, spouse: 1, registered_partner: 1, child: 2, other_dependent: 3 };

    // Items the advisor marked "not needed this year" are hidden from the client.
    const items: ChecklistItemView[] = rows.filter(isShown).map((r) => {
      const p = r.personId ? byId.get(r.personId) : undefined;
      return {
        id: r.id,
        code: r.code,
        label: documentLabel(r, language, p?.firstName),
        status: r.status,
        advisorNote: r.advisorNote,
        documentCount: r.documentCount,
        person: p ? { id: p.id, firstName: p.firstName, relationship: p.relationship } : null,
      };
    });
    // Group order: client, spouse, children, then the whole household
    items.sort((a, b) => (a.person ? order[a.person.relationship] : 9) - (b.person ? order[b.person.relationship] : 9));
    const counts = {
      total: items.length,
      todo: items.filter((i) => !RECEIVED.includes(i.status)).length,
      received: items.filter((i) => RECEIVED.includes(i.status)).length,
      validated: items.filter((i) => i.status === "validated").length,
    };
    return { items, counts };
  }

  // ── Submit ─────────────────────────────────────────────────────────────────

  async submit(userId: string, year: number) {
    const dossier = await this.requireDossier(userId, year);
    if (dossier.status !== "draft") throw new ConflictError("Already sent to your advisor");
    const rows = await this.repo.listChecklist(dossier.id);
    const shown = rows.filter(isShown);
    if (shown.length === 0 || shown.some((r) => !RECEIVED.includes(r.status))) {
      throw new ConflictError("Some documents are still missing");
    }
    // It may have been cancelled in the meantime.
    if (!(await this.repo.submitDossier(dossier.id))) throw new ConflictError("This dossier can't be submitted any more");
    await this.repo.log(userId, dossier.id, "dossier.submit");
    return { status: "submitted" as const };
  }

  // ── Messages ───────────────────────────────────────────────────────────────

  async messages(userId: string, year: number) {
    const dossier = await this.repo.findDossier(userId, year);
    if (!dossier) return [];
    const rows = await this.repo.listMessages(dossier.id);
    await this.repo.markRead(dossier.id, userId);
    return rows.map((m) => ({
      id: m.id,
      body: m.body,
      createdAt: m.createdAt.toISOString(),
      mine: m.senderId === userId,
      senderName: m.senderName,
      readAt: m.readAt?.toISOString() ?? null,
    }));
  }

  async sendMessage(userId: string, year: number, body: string) {
    const dossier = await this.requireDossier(userId, year);
    const m = await this.repo.createMessage(dossier.id, userId, body);
    return { id: m.id, body: m.body, createdAt: m.createdAt.toISOString(), mine: true, senderName: null, readAt: null };
  }

  async unreadCount(userId: string, year: number) {
    const dossier = await this.repo.findDossier(userId, year);
    return dossier ? this.repo.countUnread(dossier.id, userId) : 0;
  }

  // ── Sign & pay ─────────────────────────────────────────────────────────────

  async signAndPay(userId: string, year: number) {
    const dossier = await this.repo.findDossier(userId, year);
    if (!dossier) return null;
    const [signatures, plan, persons, situations] = await Promise.all([
      this.repo.listSignatureRequests(dossier.id),
      dossier.pricePlanId ? this.repo.findPricePlan(dossier.pricePlanId) : undefined,
      this.repo.listPersons(userId),
      this.repo.listSituations(dossier.id),
    ]);
    return {
      dossierStatus: dossier.status,
      signatures,
      price: dossierPrice({ agreedPriceChf: dossier.agreedPriceChf, planPriceChf: plan?.priceChf ?? null, civilStatus: dossier.civilStatus, persons, situations }),
    };
  }

  // ── Account ────────────────────────────────────────────────────────────────

  async account(userId: string, currentSessionId: string) {
    const [sessions, consents, dossiers] = await Promise.all([
      this.repo.listSessions(userId),
      this.repo.listConsents(userId),
      this.repo.listDossiers(userId),
    ]);
    const latest = (type: string) => consents.find((c) => c.consentType === type) ?? null;
    return {
      sessions: sessions.map((s) => ({ ...s, current: s.id === currentSessionId })),
      consents: { terms: latest("terms"), privacy: latest("privacy"), smsReminders: Boolean(latest("sms_reminders") && !latest("sms_reminders")!.withdrawnAt) },
      dossiers,
    };
  }

  /** Language and the optional contact number (the login e-mail can't be changed here). */
  async updateProfile(userId: string, input: { phone?: string | null; language?: Language }) {
    const data: { phone?: string | null; language?: Language } = {};
    if (input.language) data.language = input.language;
    if (input.phone !== undefined) {
      if (!input.phone) data.phone = null;
      else {
        const phone = normalizeSwissMobile(input.phone);
        if (!phone) throw new ValidationError("Enter a Swiss mobile number", { fieldErrors: { phone: ["Swiss mobile number"] } });
        data.phone = phone;
      }
    }
    await this.repo.updateUser(userId, data);
    return { ok: true };
  }

  async exportData(userId: string) {
    const user = await this.repo.findUser(userId);
    return { exportedAt: new Date().toISOString(), user, ...(await this.repo.exportRows(userId)) };
  }
}
