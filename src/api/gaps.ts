// Gaps: things that all or most AI models get wrong, written by the team,
// and offers to help write about them (design:
// docs/designs/2026-12-23-improve-ai-together.md). The server decides what
// is public: no drafts, no report text, names and links only when agreed
// and checked, translations only when a native reader checked them.
import { arenaRequest } from "./arenaRequest";
import type { ReportTask } from "./community";

export type GapStatus = "draft" | "confirmed" | "writing" | "retested";
export type PublicGapStatus = Exclude<GapStatus, "draft">;
export type GapLanguage = "bo" | "zh-Hans" | "zh-Hant";
export const GAP_LANGUAGES: GapLanguage[] = ["bo", "zh-Hans", "zh-Hant"];

export interface GapLink { label: string; url: string }
export interface GapText { title: string; description: string; note?: string | null }
export interface GapTranslation extends GapText { checked: boolean }

export interface PublicGap {
  reference: string;
  title: string;
  description: string;
  task: ReportTask;
  language: string | null;
  tradition: string | null;
  status: PublicGapStatus;
  filled_by: string | null;
  links: GapLink[];
  note: string | null;
  test_id: string | null;
  retest_id: string | null;
  source: "test" | "reports";
  report_count: number | null;
  translations: Partial<Record<GapLanguage, GapText>>;
  updated_at: string;
}

export interface GapList {
  items: PublicGap[];
  counts: Record<PublicGapStatus, number>;
  total: number;
}

export interface AdminGap {
  reference: string;
  title: string;
  description: string;
  task: ReportTask;
  language: string | null;
  tradition: string | null;
  status: GapStatus;
  filled_by: string | null;
  filled_by_agreed: boolean;
  filled_by_consent: string | null;
  links: GapLink[];
  links_checked: boolean;
  note: string | null;
  test_id: string | null;
  retest_id: string | null;
  translations: Partial<Record<GapLanguage, GapTranslation>>;
  report_refs: string[];
  created_at: string;
  updated_at: string | null;
  offers: number;
}

export type GapChange = Partial<Omit<AdminGap, "reference" | "created_at" | "updated_at" | "offers">>;

export interface GapOfferRequest {
  message: string;
  contact?: string;
  keep_contact: boolean;
  ui_language?: string;
  leave_empty?: string;
}

export interface GapOffer {
  reference: string;
  gap: string;
  message: string;
  contact: string | null;
  ui_language: string | null;
  user_id: string | null;
  created_at: string;
}

const enc = encodeURIComponent;
const json = (method: string, body: unknown) => ({ method, body: JSON.stringify(body) });

export const gapsApi = {
  list: () => arenaRequest<GapList>("/platform/gaps", {}, { signedIn: false }),
  offer: (reference: string, request: GapOfferRequest, signedIn: boolean) =>
    arenaRequest<{ reference: string; gap: string }>(`/platform/gaps/${enc(reference)}/offers`, json("POST", request), { signedIn }),

  adminList: () => arenaRequest<{ items: AdminGap[]; total: number }>("/platform/admin/gaps", {}, { signedIn: true }),
  create: (change: GapChange & Pick<AdminGap, "title" | "description" | "task">) =>
    arenaRequest<AdminGap>("/platform/admin/gaps", json("POST", change), { signedIn: true }),
  update: (reference: string, change: GapChange) =>
    arenaRequest<AdminGap>(`/platform/admin/gaps/${enc(reference)}`, json("PATCH", change), { signedIn: true }),
  remove: (reference: string) =>
    arenaRequest<void>(`/platform/admin/gaps/${enc(reference)}`, { method: "DELETE" }, { signedIn: true }),
  offers: (reference: string) =>
    arenaRequest<{ items: GapOffer[]; total: number }>(`/platform/admin/gaps/${enc(reference)}/offers`, {}, { signedIn: true }),
  removeOffer: (reference: string) =>
    arenaRequest<void>(`/platform/admin/gap-offers/${enc(reference)}`, { method: "DELETE" }, { signedIn: true }),
};

/** The text of a gap in the site's language: a checked translation, else the
 *  team's English (``english`` true). */
export function gapText(gap: PublicGap, language: string): GapText & { english: boolean } {
  const match = GAP_LANGUAGES.find((code) => code === language || (code === "bo" && language.startsWith("bo")));
  const translated = match ? gap.translations[match] : undefined;
  if (translated) return { ...translated, english: false };
  return { title: gap.title, description: gap.description, note: gap.note, english: !language.startsWith("en") };
}

/** The public statuses, in the order of the Gaps page. */
export const GROUPS: PublicGapStatus[] = ["retested", "writing", "confirmed"];
