export * from "./errors";

export const CATEGORIES = ["life", "work", "study", "growth"] as const;
export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_LABELS: Record<Category, string> = {
  life: "Life",
  work: "Work",
  study: "Study",
  growth: "Personal Growth",
};

export type MindMap = {
  center: string;
  branches: Array<{
    title: string;
    leaves: string[];
  }>;
};

export type Convergence = {
  summary: string;
  nextSteps: string[];
  mindMap: MindMap;
};
