const button =
  "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";

export const platformStyles = {
  card: "rounded-xl border border-neutral-200 bg-white shadow-sm dark:border-neutral-700 dark:bg-neutral-900",
  input:
    "w-full min-w-0 rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 outline-none transition focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 disabled:opacity-60 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100",
  label:
    "mb-2 block text-sm font-medium text-neutral-800 dark:text-neutral-200",
  button,
  primaryButton: `${button} border border-primary-600 bg-primary-600 text-white hover:bg-primary-700 dark:border-primary-400 dark:bg-primary-400 dark:text-neutral-950 dark:hover:bg-primary-300`,
  secondaryButton: `${button} border border-neutral-300 bg-white text-neutral-800 hover:border-primary-300 hover:bg-primary-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:bg-neutral-800`,
  textButton: `${button} text-primary-700 hover:bg-primary-50 dark:text-primary-300 dark:hover:bg-primary-900/40`,
  muted: "text-sm text-neutral-600 dark:text-neutral-400",
  pill: "inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-xs font-medium text-neutral-600 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300",
} as const;
