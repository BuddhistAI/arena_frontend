import type { ItemsResponse } from "../types/contributions";
import type { Paper, PaperChanges, PaperDetail, PaperSetup } from "../types/papers";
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
  replaceQuestions: (id: string, questions: File, media?: File) =>
    upload<Paper>(`${address(id)}/questions`, files(questions, media)),
  remove: (id: string) => json<void>(address(id), "DELETE"),
};
