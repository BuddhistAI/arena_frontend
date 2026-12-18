// Links and class names shared by the About, Partners and Test sets pages.

export const DISCUSSIONS_URL = "https://github.com/orgs/BuddhistAI/discussions";
export const GITHUB_URL = "https://github.com/BuddhistAI";
export const KNOWLEDGE_BASE_TEST_SETS_URL =
  "https://github.com/BuddhistAI/knowledge-base/tree/main/test-sets";

export const card =
  "flex flex-col gap-2 rounded-xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-700 dark:bg-neutral-900";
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

const buttonBase =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-neutral-950";
export const buttons = {
  primary: `${buttonBase} bg-primary-600 text-white hover:bg-primary-700 dark:bg-primary-400 dark:text-neutral-950 dark:hover:bg-primary-300`,
  outline: `${buttonBase} border border-primary-600 text-primary-700 hover:bg-primary-50 dark:border-primary-400 dark:text-primary-300 dark:hover:bg-primary-900/40`,
  quiet: `${buttonBase} border border-neutral-300 text-neutral-800 hover:bg-neutral-100 dark:border-neutral-600 dark:text-neutral-100 dark:hover:bg-neutral-800`,
};
