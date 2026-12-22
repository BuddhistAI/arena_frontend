// The three choices that Buddhists care most about (NT, 2026-12-20), shown
// first on Home and on Best AI for your work. Every other task is under "More tasks".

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

/** Task ids that belong to a preset; "qa" is the old name of question_answer. */
const PRESET_TASKS = new Set(["question_answer", "qa", "translation", "ocr", "transcription"]);
export const isPresetTask = (task: string) => PRESET_TASKS.has(task);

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
