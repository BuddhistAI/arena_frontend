import i18n from "i18next";
import { ui } from "../ui/styles";
import { caseKind as platformCaseKind } from "../platform/platformUtils";

// The shared styles under the names Studio uses; its cards carry padding.
export const formStyles = {
  card: `${ui.card} p-5 sm:p-6`,
  input: ui.input,
  label: ui.label,
  hint: ui.hint,
  primary: ui.primary,
  secondary: ui.secondary,
  quiet: ui.quiet,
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
    // Browsers have no Tibetan dates and show English ones: a date in numbers instead.
    : i18n.language === "bo" ? new Intl.DateTimeFormat("sv-SE", { dateStyle: "short" }).format(date)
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
