import { and, asc, desc, eq } from "drizzle-orm";
import { archiveOwners, divergenceTurns, fragments } from "@db/schema";
import type { Category, Convergence } from "@contracts/types";
import { getDb } from "./connection";

export const seedEntries: Array<{
  content: string;
  triggerContext: string;
  significance: string;
  category: Category;
}> = [
  {
    content: "The voices in “Louder” fade and return, much like the heart of my research: giving volume to voices that get silenced. Perhaps my SOP should say not only what I study, but why I care.",
    triggerContext: "Listening to “Louder” on a night flight. The cabin lights were low and the engine wrapped everything in sound.",
    significance: "It felt less like an argument than a sudden recognition. It showed me the personal weight behind my research thread.",
    category: "study",
  },
  {
    content: "Change the weekly review from “What did I finish?” to three questions: What was easier than expected? What kept draining me? What am I willing to do less of next week?",
    triggerContext: "Sorting my Sunday to-do list, I saw many completed items but could not say what the week had truly moved forward.",
    significance: "I do not want to prove effort through quantity. I want to stay aware of pace and energy.",
    category: "work",
  },
  {
    content: "Create an unproductive evening at home: no learning, optimizing, or documenting. Just do one small thing with no output, like slowly peeling an orange.",
    triggerContext: "After dinner, I caught myself searching for a film that would be “worth watching,” even when I only wanted to rest.",
    significance: "I want to know whether I feel more at ease when an experience does not have to become valuable.",
    category: "life",
  },
  {
    content: "Practice saying no in one complete sentence, without adding a paragraph of excuses. Leave the silence with the other person, and with myself.",
    triggerContext: "Replying to a collaboration invitation, I wrote four paragraphs before realizing I only needed to say, “I will pass this time.”",
    significance: "Overexplaining can feel like asking for permission. This practice might help me trust that my choice already stands.",
    category: "growth",
  },
  {
    content: "Could phototropism become a metaphor for reading? Instead of absorbing everything equally, notice the direction you need now and grow toward it slowly.",
    triggerContext: "Turning the mint plant by my window, I noticed how much more open the leaves on the other side had become.",
    significance: "It made me question the pressure to read widely. A directed preference may be more alive than complete coverage.",
    category: "study",
  },
];

export async function ensureArchive(ownerKey: string) {
  const db = getDb();
  await db.insert(archiveOwners).values({ ownerKey }).onDuplicateKeyUpdate({
    set: { ownerKey },
  });
  const [owner] = await db.select().from(archiveOwners).where(eq(archiveOwners.ownerKey, ownerKey)).limit(1);
  if (owner && !owner.seededAt) {
    const now = Date.now();
    await db.insert(fragments).values(
      seedEntries.map((entry, index) => ({
        ...entry,
        ownerKey,
        createdAt: new Date(now - (index + 1) * 86_400_000),
      })),
    );
    await db.update(archiveOwners).set({ seededAt: new Date() }).where(eq(archiveOwners.ownerKey, ownerKey));
  }
}

export async function listFragments(ownerKey: string) {
  await ensureArchive(ownerKey);
  return getDb().select().from(fragments).where(eq(fragments.ownerKey, ownerKey)).orderBy(desc(fragments.createdAt));
}

export async function findFragment(id: number, ownerKey: string) {
  const [fragment] = await getDb()
    .select()
    .from(fragments)
    .where(and(eq(fragments.id, id), eq(fragments.ownerKey, ownerKey)))
    .limit(1);
  return fragment;
}

export async function createFragment(input: {
  ownerKey: string;
  content: string;
  triggerContext: string;
  significance: string;
  category: Category;
}) {
  await ensureArchive(input.ownerKey);
  const [{ id }] = await getDb().insert(fragments).values(input).$returningId();
  return findFragment(id, input.ownerKey);
}

export async function updateCategoryReason(id: number, ownerKey: string, categoryReason: string) {
  await getDb().update(fragments).set({ categoryReason }).where(and(eq(fragments.id, id), eq(fragments.ownerKey, ownerKey)));
}

export async function listTurns(fragmentId: number, ownerKey: string) {
  return getDb()
    .select()
    .from(divergenceTurns)
    .where(and(eq(divergenceTurns.fragmentId, fragmentId), eq(divergenceTurns.ownerKey, ownerKey)))
    .orderBy(asc(divergenceTurns.createdAt), asc(divergenceTurns.id));
}

export async function addTurn(input: {
  fragmentId: number;
  ownerKey: string;
  role: "user" | "assistant";
  content: string;
}) {
  await getDb().insert(divergenceTurns).values(input);
}

export async function saveConvergence(id: number, ownerKey: string, result: Convergence) {
  await getDb()
    .update(fragments)
    .set({ summary: result.summary, nextSteps: result.nextSteps, mindMap: result.mindMap })
    .where(and(eq(fragments.id, id), eq(fragments.ownerKey, ownerKey)));
}

export async function deleteFragment(id: number, ownerKey: string) {
  await getDb().transaction(async (tx) => {
    await tx.delete(divergenceTurns).where(and(eq(divergenceTurns.fragmentId, id), eq(divergenceTurns.ownerKey, ownerKey)));
    await tx.delete(fragments).where(and(eq(fragments.id, id), eq(fragments.ownerKey, ownerKey)));
  });
}
