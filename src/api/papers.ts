import type { ItemsResponse } from "../types/contributions";
import type { DraftOptions, DraftStart, GradeItem, GradeNote, GradeResults, GradesSave, ChoicesConfirm, ChoicesItem, ChoicesPurpose, JudgePurpose, KeyConfirm, KeyItem, Paper, PaperChanges, PaperDetail, PaperDrafts, PaperChoices, PaperGrades, PaperJudge, PaperKey, PaperQuestion, PaperRanking, PaperSetup, PaperTextItem, PaperTexts, TaskOptions, TextSave, TextStatus } from "../types/papers";
import { API_BASE_URL, ArenaRequestError } from "./arenaRequest";
import { getAuthHeaders } from "../lib/auth";
import { json, upload } from "./contributions";

const address = (id: string) => `/papers/${encodeURIComponent(id)}`;

function files(questions: File, media?: File): FormData {
  const data = new FormData();
  data.set("questions_file", questions);
  if (media) data.set("media_file", media);
  return data;
}

export const papersApi = {
  /** The person's own papers first, then those shared with everyone. */
  list: async (signedIn: boolean) =>
    (await json<ItemsResponse<Paper>>("/papers", "GET", undefined, signedIn)).items,
  paper: (id: string, signedIn: boolean) => json<PaperDetail>(address(id), "GET", undefined, signedIn),
  create: (setup: PaperSetup, questions: File, media?: File) => {
    const data = files(questions, media);
    data.set("setup", JSON.stringify(setup));
    return upload<Paper>("/papers", data);
  },
  change: (id: string, changes: PaperChanges) => json<Paper>(address(id), "PATCH", changes),
  replaceQuestions: (id: string, questions: File, media?: File, note = "") => {
    const data = files(questions, media);
    if (note) data.set("note", note);
    return upload<Paper>(`${address(id)}/questions`, data);
  },
  /** Adds or corrects the texts of recordings or page images; the files stay. */
  addAnswers: (id: string, answers: File, note = "") => {
    const data = new FormData();
    data.set("answers_file", answers);
    if (note) data.set("note", note);
    return upload<Paper>(`${address(id)}/answers`, data);
  },
  /** AIs' drafts of the texts, for the owner; never with the names of the AIs. */
  drafts: (id: string) => json<PaperDrafts>(`${address(id)}/drafts`),
  draftOptions: (id: string) => json<DraftOptions>(`${address(id)}/drafts/options`),
  /** Spends money, at most `max_usd`. */
  startDrafts: (id: string, body: DraftStart) => json<PaperDrafts>(`${address(id)}/drafts`, "POST", body),
  stopDrafts: (id: string) => json<PaperDrafts>(`${address(id)}/drafts/stop`, "POST"),
  addDraftFile: (id: string, name: string, drafts: File) => {
    const data = new FormData();
    data.set("name", name);
    data.set("drafts_file", drafts);
    return upload<PaperDrafts>(`${address(id)}/drafts/file`, data);
  },
  /** How far the texts are, for the owner and the people who check. */
  texts: (id: string) => json<PaperTexts>(`${address(id)}/texts`),
  text: (id: string, file: string) => json<PaperTextItem>(`${address(id)}/texts/item?${new URLSearchParams({ file })}`),
  /** The recording or page image. It is private, so a plain link cannot load it. */
  media: async (id: string, file: string): Promise<Blob> => {
    const response = await fetch(`${API_BASE_URL}/platform${address(id)}/texts/media?${new URLSearchParams({ file })}`, { headers: await getAuthHeaders("none") });
    if (!response.ok) throw new ArenaRequestError(response.status, response.statusText);
    return response.blob();
  },
  saveText: (id: string, body: TextSave) => json<{ revision: number; status: TextStatus }>(`${address(id)}/texts`, "PUT", body),
  checkText: (id: string, body: Omit<TextSave, "draft">) => json<PaperTexts>(`${address(id)}/texts/check`, "POST", body),
  /** The finished texts become the paper's correct texts, as its next version. */
  publishTexts: (id: string) => json<PaperDetail>(`${address(id)}/texts/publish`, "POST"),
  ranking: (id: string) => json<PaperRanking>(`${address(id)}/texts/results`),
  addChecker: (id: string, person: string) => json<PaperTexts>(`${address(id)}/checkers`, "POST", { username_or_email: person }),
  removeChecker: (id: string, user: string) => json<PaperTexts>(`${address(id)}/checkers/${encodeURIComponent(user)}`, "DELETE"),
  /** Every question with this person's progress, for the owner and invited experts. */
  grades: (id: string) => json<PaperGrades>(`${address(id)}/grades`),
  gradeItem: (id: string, question: string) => json<GradeItem>(`${address(id)}/grades/item?${new URLSearchParams({ question })}`),
  saveGrades: (id: string, body: GradesSave) => json<GradeItem>(`${address(id)}/grades`, "PUT", body),
  gradeNotes: async (id: string) => (await json<ItemsResponse<GradeNote>>(`${address(id)}/grades/notes`)).items,
  gradeResults: (id: string) => json<GradeResults>(`${address(id)}/grades/results`),
  addGrader: (id: string, person: string) => json<PaperGrades>(`${address(id)}/graders`, "POST", { username_or_email: person }),
  removeGrader: (id: string, user: string) => json<PaperGrades>(`${address(id)}/graders/${encodeURIComponent(user)}`, "DELETE"),
  /** The correct answers: proposed, confirmed by people, and in the paper. */
  key: (id: string) => json<PaperKey>(`${address(id)}/key`),
  keyOptions: (id: string) => json<TaskOptions>(`${address(id)}/key/options`),
  /** With an AI it spends money, at most `max_usd`. */
  makeKey: (id: string, body: { request_id: string; model_id: string | null; max_usd: number }) => json<PaperKey>(`${address(id)}/key`, "POST", body),
  stopKey: (id: string) => json<PaperKey>(`${address(id)}/key/stop`, "POST"),
  keyItem: (id: string, question: string) => json<KeyItem>(`${address(id)}/key/item?${new URLSearchParams({ question })}`),
  confirmKey: (id: string, body: KeyConfirm) => json<KeyItem>(`${address(id)}/key`, "PUT", body),
  removeKeyAnswer: (id: string, answer: string) => json<void>(`${address(id)}/key/${encodeURIComponent(answer)}`, "DELETE"),
  /** The confirmed answers become the paper's answer key, as its next version. */
  publishKey: (id: string) => json<PaperDetail>(`${address(id)}/key/publish`, "POST"),
  /** Multiple choice made from the graded answers. */
  choices: (id: string) => json<PaperChoices>(`${address(id)}/choices`),
  choicesOptions: (id: string, purpose: ChoicesPurpose) => json<TaskOptions>(`${address(id)}/choices/options?${new URLSearchParams({ purpose })}`),
  /** Spends money, at most `max_usd`. */
  startChoices: (id: string, body: { request_id: string; purpose: ChoicesPurpose; model_id: string | null; max_usd: number }) => json<PaperChoices>(`${address(id)}/choices`, "POST", body),
  stopChoices: (id: string) => json<PaperChoices>(`${address(id)}/choices/stop`, "POST"),
  choicesItem: (id: string, question: string) => json<ChoicesItem>(`${address(id)}/choices/item?${new URLSearchParams({ question })}`),
  confirmChoices: (id: string, body: ChoicesConfirm) => json<ChoicesItem>(`${address(id)}/choices`, "PUT", body),
  removeChoices: (id: string, question: string) => json<void>(`${address(id)}/choices/${encodeURIComponent(question)}`, "DELETE"),
  /** The confirmed questions become an exam paper of their own, or its next version. */
  publishChoices: (id: string) => json<Paper>(`${address(id)}/choices/publish`, "POST"),
  /** An AI judge that grades single answers. */
  judge: (id: string) => json<PaperJudge>(`${address(id)}/judge`),
  judgeOptions: (id: string, purpose: JudgePurpose, withKey = false) => json<TaskOptions>(`${address(id)}/judge/options?${new URLSearchParams({ purpose, with_key: String(withKey) })}`),
  /** Spends money, at most `max_usd`. */
  startJudge: (id: string, body: { request_id: string; purpose: JudgePurpose; model_id: string | null; with_key: boolean; max_usd: number }) => json<PaperJudge>(`${address(id)}/judge`, "POST", body),
  stopJudge: (id: string) => json<PaperJudge>(`${address(id)}/judge/stop`, "POST"),
  /** Turn it on; `seen` is the agreement the person saw. */
  useJudge: (id: string, seen: { same: number; answers: number }) => json<PaperJudge>(`${address(id)}/judge/use`, "POST", seen),
  version: (id: string, version: number) =>
    json<{ version: number; questions: PaperQuestion[] }>(`${address(id)}/versions/${version}`),
  remove: (id: string) => json<void>(address(id), "DELETE"),
};
