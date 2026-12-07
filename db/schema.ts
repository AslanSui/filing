import type { MindMap } from "@contracts/types";
import {
  bigint,
  index,
  json,
  mysqlEnum,
  mysqlTable,
  serial,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/mysql-core";
import { CATEGORIES } from "@contracts/types";

export const archiveOwners = mysqlTable("archive_owners", {
  ownerKey: varchar("owner_key", { length: 80 }).primaryKey(),
  seededAt: timestamp("seeded_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const fragments = mysqlTable(
  "fragments",
  {
    id: serial("id").primaryKey(),
    ownerKey: varchar("owner_key", { length: 80 }).notNull(),
    content: text("content").notNull(),
    triggerContext: text("trigger_context").notNull(),
    significance: text("significance").notNull(),
    category: mysqlEnum("category", CATEGORIES).notNull(),
    categoryReason: varchar("category_reason", { length: 1200 }).notNull().default(""),
    summary: text("summary"),
    nextSteps: json("next_steps").$type<string[]>(),
    mindMap: json("mind_map").$type<MindMap>(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    ownerIdx: index("fragments_owner_idx").on(table.ownerKey),
  }),
);

export const divergenceTurns = mysqlTable(
  "divergence_turns",
  {
    id: serial("id").primaryKey(),
    fragmentId: bigint("fragment_id", { mode: "number", unsigned: true }).notNull(),
    ownerKey: varchar("owner_key", { length: 80 }).notNull(),
    role: mysqlEnum("role", ["user", "assistant"]).notNull(),
    content: text("content").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    fragmentIdx: index("turns_fragment_idx").on(table.fragmentId),
    ownerIdx: index("turns_owner_idx").on(table.ownerKey),
  }),
);

export type Fragment = typeof fragments.$inferSelect;
export type DivergenceTurn = typeof divergenceTurns.$inferSelect;
