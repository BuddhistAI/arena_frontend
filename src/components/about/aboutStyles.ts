// Links and class names shared by the About, Partners and Test sets pages.
import { ui } from "../ui/styles";

export const DISCUSSIONS_URL = "https://github.com/orgs/BuddhistAI/discussions";
export const GITHUB_URL = "https://github.com/BuddhistAI";
export const KNOWLEDGE_BASE_TEST_SETS_URL =
  "https://github.com/BuddhistAI/knowledge-base/tree/main/test-sets";

export const card = `flex flex-col gap-2 p-5 ${ui.card}`;
export const softCard =
  "flex flex-col gap-2 rounded-xl bg-neutral-100 p-5 dark:bg-neutral-800/70";
export const muted = "text-sm leading-6 text-neutral-600 dark:text-neutral-400";
export const body = "max-w-3xl text-base leading-7 text-neutral-800 dark:text-neutral-200";
export const h2 =
  "font-display text-2xl font-extrabold leading-tight tracking-tight text-neutral-900 sm:text-3xl dark:text-neutral-50";
export const h3 =
  "font-display text-lg font-bold leading-snug text-neutral-900 dark:text-neutral-50";
export const link =
  "inline-flex items-baseline gap-1 font-medium text-primary-700 underline-offset-2 hover:underline dark:text-primary-300";

export const buttons = {
  primary: ui.primary,
  outline: ui.secondary,
  quiet: ui.secondary,
};
