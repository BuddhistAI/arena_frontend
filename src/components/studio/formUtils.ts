import i18n from "i18next";
import { caseKind as platformCaseKind } from "../platform/platformUtils";

export const formStyles = {
  card: "rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6 dark:border-neutral-700 dark:bg-neutral-900",
  input:
    "w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 shadow-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-200 disabled:cursor-not-allowed disabled:opacity-60 dark:border-neutral-600 dark:bg-neutral-800 dark:text-neutral-100 dark:focus:ring-primary-900",
  label:
    "mb-2 block text-sm font-medium text-neutral-800 dark:text-neutral-200",
  hint: "mt-1.5 text-sm leading-6 text-neutral-500 dark:text-neutral-400",
  primary:
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-primary-600 bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500 disabled:cursor-not-allowed disabled:opacity-50",
  secondary:
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-neutral-300 bg-white px-4 py-2.5 text-sm font-medium text-neutral-700 transition-colors hover:border-primary-400 hover:bg-primary-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500 disabled:cursor-not-allowed disabled:opacity-50 dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800",
  quiet:
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-primary-700 hover:bg-primary-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500 disabled:opacity-50 dark:text-primary-300 dark:hover:bg-neutral-800",
};

export const errorText = (error: unknown) =>
  error instanceof Error
    ? error.message
    : i18n.t("studioSetup.errors.generic");
export const listValues = (value: string) => [
  ...new Set(
    value
      .split(/[,\n]/)
      .map((part) => part.trim())
      .filter(Boolean),
  ),
];
export const money = (value: number) =>
  new Intl.NumberFormat(i18n.language, {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: value < 0.1 ? 4 : 2,
  }).format(value);
export const formatDate = (value?: string | null) => {
  if (!value) return i18n.t("studioSetup.notReported");
  const date = new Date(
    /^\d{4}-\d{2}-\d{2}T/.test(value) && !/(?:Z|[+-]\d{2}:?\d{2})$/.test(value)
      ? `${value}Z`
      : value,
  );
  return Number.isNaN(date.getTime())
    ? i18n.t("studioSetup.notReported")
    : new Intl.DateTimeFormat(i18n.language, { dateStyle: "medium" }).format(date);
};
export const safeExternalUrl = (value?: string | null) => {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    return (url.protocol === "https:" || url.protocol === "http:") &&
      !url.username &&
      !url.password
      ? url.href
      : undefined;
  } catch {
    return undefined;
  }
};

/** What an evaluation's inputs are called, as in caseLabel (platformUtils):
 *  the context of the translated strings that name them. */
export type CaseKind = "questions" | "examples" | "passages";
export const caseKind = (task: string): CaseKind => `${platformCaseKind({ task })}s`;
