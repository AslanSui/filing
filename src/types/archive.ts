import type { RouterOutputs } from "@/providers/trpc";

export type ArchiveFragment = RouterOutputs["fragments"]["list"][number];
export type ArchiveTurn = RouterOutputs["fragments"]["get"]["turns"][number];
