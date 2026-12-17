import type { Category, MindMap } from "@contracts/types";
import {
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";

export const archiveOwners = pgTable("archive_owners", {
  ownerKey: varchar("owner_key", { length: 80 }).primaryKey(),
  seededAt: timestamp("seeded_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const fragments = pgTable(
  "fragments",
  {
    id: serial("id").primaryKey(),
    ownerKey: varchar("owner_key", { length: 80 }).notNull(),
    content: text("content").notNull(),
    triggerContext: text("trigger_context").notNull(),
    significance: text("significance").notNull(),
    category: text("category").$type<Category>().notNull(),
    categoryReason: varchar("category_reason", { length: 1200 }).notNull().default(""),
    summary: text("summary"),
    nextSteps: jsonb("next_steps").$type<string[]>(),
    mindMap: jsonb("mind_map").$type<MindMap>(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index("fragments_owner_idx").on(table.ownerKey)],
);

export const divergenceTurns = pgTable(
  "divergence_turns",
  {
    id: serial("id").primaryKey(),
    fragmentId: integer("fragment_id").notNull(),
    ownerKey: varchar("owner_key", { length: 80 }).notNull(),
    role: text("role").$type<"user" | "assistant">().notNull(),
    content: text("content").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("turns_fragment_idx").on(table.fragmentId),
    index("turns_owner_idx").on(table.ownerKey),
  ],
);

export type Fragment = typeof fragments.$inferSelect;
export type DivergenceTurn = typeof divergenceTurns.$inferSelect;
