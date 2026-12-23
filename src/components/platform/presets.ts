// The three choices that Buddhists care most about (NT, 2026-12-20), shown
// first on Home. On Best AI for your work, each task has its own tab (TaskTabs).

export type PresetId = "knowledge" | "translation" | "transcription";

export interface Preset {
  id: PresetId;
  /** The task ids it shows; Transcription covers scanned pages and recordings. */
  tasks: string[];
  label: string;
  hint: string;
}

export const PRESETS: Preset[] = [
  { id: "knowledge", tasks: ["question_answer"], label: "site.presets.knowledge", hint: "site.presets.knowledgeHint" },
  { id: "translation", tasks: ["translation"], label: "site.presets.translation", hint: "site.presets.translationHint" },
  { id: "transcription", tasks: ["ocr", "transcription"], label: "site.presets.transcription", hint: "site.presets.transcriptionHint" },
];

/** Best AI for your work's address for a preset. */
export const presetLink = (preset: Preset) =>
  `/find?${preset.tasks.map((task) => `task=${encodeURIComponent(task)}`).join("&")}`;

/** The preset that a list of task ids from the address stands for, if any.
 *  One of Transcription's two tasks still means Transcription (with that
 *  sub-choice). */
export function presetOf(tasks: string[]): Preset | undefined {
  if (!tasks.length) return undefined;
  const set = new Set(tasks.map((task) => (task === "qa" ? "question_answer" : task)));
  return PRESETS.find((preset) =>
    [...set].every((task) => preset.tasks.includes(task)),
  );
}

/** The kinds of work that always have a tab, in this order (NT, 2026-12-22). */
const TABS = ["question_answer", "transcription", "ocr", "translation", "summarization", "text_correction", "segmentation", "search"];

export const sameName = (task: string) => (task === "qa" ? "question_answer" : task);

/** The tabs with public results, then those without. Until ``withResults`` is
 *  known, all stand together: nothing says yet that a task has no results. */
export function tabsOf(withResults: string[] | undefined, chosen: string[]): { first: string[]; empty: string[] } {
  const known = [...new Set((withResults ?? []).map(sameName))];
  // "Other" is no kind of work, so it has a tab only when a link leads to it.
  const own = known.filter((task) => !TABS.includes(task) && task !== "other");
  const all = [...new Set([...TABS, ...own, ...chosen.map(sameName)])];
  if (!withResults) return { first: all, empty: [] };
  return { first: all.filter((task) => known.includes(task)), empty: all.filter((task) => !known.includes(task)) };
}
