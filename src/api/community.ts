// The community forms of the site: Report an AI mistake, Get help with an
// evaluation, card gifts, and the administrators' Community inbox. The
// server keeps the limits (docs: arena_backend docs/platform.md).
import { arenaRequest } from "./arenaRequest";

export type ReportTask = "knowledge" | "translation" | "transcription" | "other";

export interface MistakeReportRequest {
  task: ReportTask;
  ai_name?: string;
  language?: string;
  question: string;
  answer: string;
  problem: string;
  source?: string;
  conversation_url?: string;
  email?: string;
  may_share: boolean;
  ui_language?: string;
  /** The hidden field people cannot see; it must stay empty. */
  leave_empty?: string;
}

export interface MistakeReportSaved {
  reference: string;
  status: string;
  created_at: string;
  linked_to_account: boolean;
}

export type MaterialKind = "own" | "benchmark" | "none";
export type HasAnswers = "yes" | "some" | "no";
export type Graders = "own" | "need_help" | "unsure";

export interface HelpAnswers {
  goal: string;
  task: string;
  input_language?: string;
  output_language?: string;
  material_kind: MaterialKind;
  material?: string;
  has_answers: HasAnswers;
  graders: Graders;
  limit_usd?: number;
  requirements?: string;
}

export interface HelpRequestRequest extends HelpAnswers {
  plan: string;
  ui_language?: string;
}

export type HelpStatus = "new" | "in_contact" | "plan_agreed" | "closed";

export interface HelpRequestItem {
  reference: string;
  goal: string | null;
  status: HelpStatus;
  team_note: string | null;
  evaluation_id: string | null;
  withdrawn: boolean;
  created_at: string;
  updated_at: string | null;
  email?: string | null;
  /** Administrators only. */
  answers?: HelpAnswers;
  plan?: string;
  ui_language?: string | null;
  user_id?: string;
}

export type GiftPurpose = "general" | "testing" | "graders";

export interface GiftRequest {
  purpose: GiftPurpose;
  show_name: boolean;
  display_name?: string;
  email?: string;
  ui_language?: string;
  leave_empty?: string;
}

export interface GiftStarted {
  reference: string;
  status: string;
  payment_url: string;
}

export type ReportStatus = "new" | "read" | "kept" | "not_usable";
export type GiftStatus = "started" | "received" | "not_received";

export interface MistakeReportItem {
  reference: string;
  task: ReportTask;
  ai_name: string | null;
  language: string | null;
  question: string;
  answer: string;
  problem: string;
  source: string | null;
  conversation_url: string | null;
  email: string | null;
  ui_language: string | null;
  user_id: string | null;
  status: ReportStatus;
  created_at: string;
  updated_at: string | null;
}

export interface GiftItem {
  reference: string;
  purpose: GiftPurpose;
  show_name: boolean;
  display_name: string | null;
  name_approved: boolean;
  email: string | null;
  ui_language: string | null;
  user_id: string | null;
  status: GiftStatus;
  amount_received: string | number | null;
  currency: string;
  created_at: string;
  updated_at: string | null;
}

export interface InboxSummary {
  reports: number;
  help_requests: number;
  gifts: number;
  total: number;
}

export interface Page<T> {
  items: T[];
  total: number;
}

const send = <T>(path: string, method: string, body: unknown, signedIn: boolean) =>
  arenaRequest<T>(`/platform${path}`, { method, body: JSON.stringify(body) }, { signedIn });

const page = (values: Record<string, string | number | boolean | undefined>) => {
  const query = new URLSearchParams();
  Object.entries(values).forEach(([key, value]) => {
    if (value !== undefined && value !== "" && value !== false) query.set(key, String(value));
  });
  return query.size ? `?${query}` : "";
};

export const communityApi = {
  /** No account needed; a signed-in report is linked to the account. */
  reportMistake: (request: MistakeReportRequest, signedIn: boolean) =>
    send<MistakeReportSaved>("/mistake-reports", "POST", request, signedIn),
  requestHelp: (request: HelpRequestRequest) =>
    send<HelpRequestItem>("/help-requests", "POST", request, true),
  myHelpRequests: () =>
    arenaRequest<{ items: HelpRequestItem[] }>("/platform/help-requests/mine", {}, { signedIn: true }),
  withdrawHelpRequest: (reference: string) =>
    send<HelpRequestItem>(`/help-requests/${encodeURIComponent(reference)}/withdraw`, "POST", {}, true),
  startGift: (request: GiftRequest, signedIn: boolean) =>
    send<GiftStarted>("/support/gifts", "POST", request, signedIn),

  inboxSummary: () =>
    arenaRequest<InboxSummary>("/platform/admin/inbox/summary", {}, { signedIn: true }),
  reports: (status?: ReportStatus, offset = 0) =>
    arenaRequest<Page<MistakeReportItem>>(`/platform/admin/mistake-reports${page({ status, offset })}`, {}, { signedIn: true }),
  updateReport: (reference: string, status: ReportStatus) =>
    send<MistakeReportItem>(`/admin/mistake-reports/${encodeURIComponent(reference)}`, "PATCH", { status }, true),
  deleteReport: (reference: string) =>
    arenaRequest<void>(`/platform/admin/mistake-reports/${encodeURIComponent(reference)}`, { method: "DELETE" }, { signedIn: true }),
  helpRequests: (status?: HelpStatus, offset = 0) =>
    arenaRequest<Page<HelpRequestItem>>(`/platform/admin/help-requests${page({ status, offset })}`, {}, { signedIn: true }),
  updateHelpRequest: (reference: string, change: { status?: HelpStatus; team_note?: string; evaluation_id?: string }) =>
    send<HelpRequestItem>(`/admin/help-requests/${encodeURIComponent(reference)}`, "PATCH", change, true),
  gifts: (status?: GiftStatus, old = false, offset = 0) =>
    arenaRequest<Page<GiftItem>>(`/platform/admin/gifts${page({ status, old, offset })}`, {}, { signedIn: true }),
  updateGift: (
    reference: string,
    change: { status?: GiftStatus; amount_received?: number; display_name?: string; name_approved?: boolean; show_name?: boolean },
  ) => send<GiftItem>(`/admin/gifts/${encodeURIComponent(reference)}`, "PATCH", change, true),
};
