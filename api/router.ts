import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { CATEGORIES } from "@contracts/types";
import { findRelatedIdeas } from "@contracts/related";
import { createRouter, publicQuery } from "./middleware";
import {
  addTurn,
  createFragment,
  deleteFragment,
  findFragment,
  listFragments,
  listTurns,
  saveConvergence,
  updateCategoryReason,
} from "./queries/fragments";
import {
  aiErrorCopy,
  fallbackConvergence,
  fallbackQuestion,
  generateConvergence,
  generateDivergeQuestion,
} from "./ai/idea-service";

const ownerKey = z.string().min(16).max(80);
const ownedFragment = z.object({ id: z.number().int().positive(), ownerKey });

async function requireFragment(id: number, owner: string) {
  const fragment = await findFragment(id, owner);
  if (!fragment) throw new TRPCError({ code: "NOT_FOUND", message: "This page does not exist or has been deleted." });
  return fragment;
}

const fragmentRouter = createRouter({
  list: publicQuery.input(z.object({ ownerKey })).query(({ input }) => listFragments(input.ownerKey)),

  get: publicQuery.input(ownedFragment).query(async ({ input }) => {
    const fragment = await requireFragment(input.id, input.ownerKey);
    const turns = await listTurns(input.id, input.ownerKey);
    return { fragment, turns };
  }),

  related: publicQuery.input(ownedFragment).query(async ({ input }) => {
    const fragment = await requireFragment(input.id, input.ownerKey);
    const archive = await listFragments(input.ownerKey);
    return findRelatedIdeas(fragment, archive.slice(0, 200));
  }),

  create: publicQuery
    .input(z.object({
      ownerKey,
      content: z.string().trim().min(1, "Write the thought first").max(4000),
      triggerContext: z.string().trim().max(2000),
      significance: z.string().trim().max(2000),
      category: z.enum(CATEGORIES),
    }))
    .mutation(({ input }) => createFragment(input)),

  diverge: publicQuery
    .input(ownedFragment.extend({
      categoryReason: z.string().trim().min(1).max(1200).optional(),
      message: z.string().trim().min(1).max(3000).optional(),
    }))
    .mutation(async ({ input }) => {
      let fragment = await requireFragment(input.id, input.ownerKey);
      if (input.categoryReason) {
        await updateCategoryReason(input.id, input.ownerKey, input.categoryReason);
        fragment = { ...fragment, categoryReason: input.categoryReason };
      }
      if (input.message) {
        await addTurn({ fragmentId: input.id, ownerKey: input.ownerKey, role: "user", content: input.message });
      }
      const turns = await listTurns(input.id, input.ownerKey);
      const related = findRelatedIdeas(fragment, (await listFragments(input.ownerKey)).slice(0, 200));
      let question = "";
      let degraded = false;
      let notice: string | undefined;
      try {
        question = await generateDivergeQuestion(fragment, turns, related);
      } catch (error) {
        question = fallbackQuestion(fragment);
        degraded = true;
        notice = aiErrorCopy(error);
      }
      await addTurn({ fragmentId: input.id, ownerKey: input.ownerKey, role: "assistant", content: question });
      return { question, degraded, notice };
    }),

  converge: publicQuery.input(ownedFragment).mutation(async ({ input }) => {
    const fragment = await requireFragment(input.id, input.ownerKey);
    const turns = await listTurns(input.id, input.ownerKey);
    try {
      const result = await generateConvergence(fragment, turns);
      await saveConvergence(input.id, input.ownerKey, result);
      return { result, degraded: false, notice: undefined as string | undefined };
    } catch (error) {
      return {
        result: fallbackConvergence(fragment, turns),
        degraded: true,
        notice: aiErrorCopy(error),
      };
    }
  }),

  delete: publicQuery.input(ownedFragment).mutation(async ({ input }) => {
    await requireFragment(input.id, input.ownerKey);
    await deleteFragment(input.id, input.ownerKey);
    return { ok: true };
  }),
});

export const appRouter = createRouter({
  ping: publicQuery.query(() => ({ ok: true, ts: Date.now() })),
  fragments: fragmentRouter,
});

export type AppRouter = typeof appRouter;
