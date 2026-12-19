// The one set of control and surface styles for the whole app. Every page
// uses these, through formStyles (Studio), platformStyles (Find, Evaluate,
// Leaderboards), aboutStyles (About, Partners) or directly; the brand colours
// follow the design tokens in index.css: lapis-600 in light mode, lapis-400
// with dark text in dark mode.

/** Shared by every button: a 44 px touch target, the keyboard focus ring. */
const button =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500 disabled:cursor-not-allowed disabled:opacity-50";

export const ui = {
  button,
  /** The one main action of a view. */
  primary: `${button} border border-primary-600 bg-primary-600 font-semibold text-white hover:border-primary-700 hover:bg-primary-700 dark:border-primary-400 dark:bg-primary-400 dark:text-neutral-950 dark:hover:border-primary-300 dark:hover:bg-primary-300`,
  /** Other actions beside it. */
  secondary: `${button} border border-neutral-300 bg-white font-medium text-neutral-800 hover:border-primary-400 hover:bg-primary-50 dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:bg-neutral-800`,
  /** Low-emphasis actions and links that act like buttons. */
  quiet: `${button} px-3 font-medium text-primary-700 hover:bg-primary-50 dark:text-primary-300 dark:hover:bg-neutral-800`,
  /** Destructive actions: delete, sign out, block. */
  danger: `${button} border border-red-300 bg-white font-medium text-red-700 hover:bg-red-50 dark:border-red-800 dark:bg-neutral-900 dark:text-red-300 dark:hover:bg-red-950/40`,
  /** A surface holding one group of content; add padding where used. */
  card: "rounded-xl border border-neutral-200 bg-white shadow-sm dark:border-neutral-700 dark:bg-neutral-900",
  /** Text fields, selects and text areas. The "field" class (index.css) sets
   *  their height so stacked Tibetan letters are never cut off. */
  input:
    "field w-full min-w-0 rounded-lg border border-neutral-300 bg-white px-3 text-base text-neutral-900 outline-none transition focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 disabled:cursor-not-allowed disabled:opacity-60 dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-100",
  label: "mb-2 block text-sm font-medium text-neutral-800 dark:text-neutral-200",
  hint: "mt-1.5 text-sm leading-6 text-neutral-500 dark:text-neutral-400",
  muted: "text-sm text-neutral-600 dark:text-neutral-400",
  pill: "inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-xs font-medium text-neutral-600 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300",
  /** A page's main heading. */
  h1: "text-2xl font-semibold tracking-tight text-neutral-900 sm:text-3xl dark:text-neutral-50",
  /** A section heading inside a page. */
  h2: "text-lg font-semibold text-neutral-900 dark:text-neutral-100",
} as const;
