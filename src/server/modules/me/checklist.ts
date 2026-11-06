import type { ChecklistCondition, ChecklistPredicate, Dossier, Person, Situation } from "@/server/db/schema";

/**
 * Pure checklist evaluation: which document types a dossier needs, and for
 * whom. Implements the condition format documented on ChecklistCondition
 * (src/server/db/schema/checklist.ts). No database access here.
 */

export type RuleInput = { documentTypeId: string; cantonCode: string | null; condition: ChecklistCondition };

export type ChecklistContext = {
  dossier: Pick<Dossier, "taxYear" | "clientType" | "civilStatus" | "livesAlone">;
  cantonCode: string;
  persons: Pick<Person, "id" | "relationship" | "dateOfBirth" | "school" | "custody">[];
  situations: Pick<Situation, "personId" | "category" | "code">[];
};

/** One required document: a type, for one person or (null) the whole household. */
export type RequiredItem = { documentTypeId: string; personId: string | null };

type P = ChecklistContext["persons"][number];

function ageOnDec31(dob: string | null, taxYear: number): number | null {
  if (!dob) return null;
  return taxYear - Number(dob.slice(0, 4));
}

function evaluate(pred: ChecklistPredicate, subject: P | undefined, ctx: ChecklistContext): boolean {
  if ("dossier" in pred) {
    const value = ctx.dossier[pred.dossier];
    return value != null && pred.in.includes(value);
  }
  if ("situation" in pred) {
    if (!subject) return false;
    return ctx.situations.some(
      (s) => s.personId === subject.id && s.category === pred.situation && pred.in.includes(s.code),
    );
  }
  if ("anyChild" in pred) {
    return ctx.persons
      .filter((p) => p.relationship === "child")
      .some((child) => pred.anyChild.every((q) => evaluate(q, child, ctx)));
  }
  if (!subject) return false;
  if (pred.person === "ageBelow") {
    const age = ageOnDec31(subject.dateOfBirth, ctx.dossier.taxYear);
    return age === null ? pred.ifUnknown : age < pred.value;
  }
  const value = subject[pred.person];
  return value != null && pred.in.includes(value);
}

function matches(cond: ChecklistCondition, subject: P | undefined, ctx: ChecklistContext) {
  const all = (cond.all ?? []).every((p) => evaluate(p, subject, ctx));
  const any = !cond.any || cond.any.some((p) => evaluate(p, subject, ctx));
  return all && any;
}

export function requiredItems(rules: RuleInput[], ctx: ChecklistContext): RequiredItem[] {
  const self = ctx.persons.find((p) => p.relationship === "self");
  const spouse =
    ctx.dossier.civilStatus === "married"
      ? ctx.persons.find((p) => p.relationship === "spouse" || p.relationship === "registered_partner")
      : undefined;
  const children = ctx.persons.filter((p) => p.relationship === "child");

  const out = new Map<string, RequiredItem>();
  const add = (documentTypeId: string, personId: string | null) =>
    out.set(`${documentTypeId}:${personId ?? "-"}`, { documentTypeId, personId });

  for (const rule of rules) {
    if (rule.cantonCode && rule.cantonCode.trim() !== ctx.cantonCode) continue;
    const c = rule.condition;
    switch (c.scope) {
      case "dossier":
        // Household-level answers (housing, finances) are stored on the client.
        if (matches(c, self, ctx)) add(rule.documentTypeId, null);
        break;
      case "client":
        if (self && matches(c, self, ctx)) add(rule.documentTypeId, self.id);
        break;
      case "spouse":
        if (spouse && matches(c, spouse, ctx)) add(rule.documentTypeId, spouse.id);
        break;
      case "child":
        for (const child of children) if (matches(c, child, ctx)) add(rule.documentTypeId, child.id);
        break;
    }
  }
  return [...out.values()];
}
