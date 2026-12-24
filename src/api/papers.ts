import type { ItemsResponse } from "../types/contributions";
import type { Paper, PaperChanges, PaperDetail, PaperQuestion, PaperSetup } from "../types/papers";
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
  version: (id: string, version: number) =>
    json<{ version: number; questions: PaperQuestion[] }>(`${address(id)}/versions/${version}`),
  remove: (id: string) => json<void>(address(id), "DELETE"),
};
