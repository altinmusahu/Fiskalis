import { date, index, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { baseColumns } from "./_columns";
import { custody, personRelationship, school } from "./enums";
import { users } from "./users";

/**
 * A member of the client's household: the client (self), spouse and children.
 * No AVS/AHV number is stored anywhere; the advisor reads it from documents.
 */
export const persons = pgTable(
  "persons",
  {
    ...baseColumns,
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    relationship: personRelationship().notNull().default("self"),
    firstName: text().notNull(),
    lastName: text().notNull(),
    dateOfBirth: date(),
    /** Children only. */
    school: school(),
    /** Children only: who the child lives with. */
    custody: custody(),
  },
  (t) => [index("persons_user_id_idx").on(t.userId)],
);

export type Person = typeof persons.$inferSelect;
export type NewPerson = typeof persons.$inferInsert;
