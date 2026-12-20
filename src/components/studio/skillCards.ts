import type { HumanConfiguration, PackageVersion } from "../../types/contributions";
import { baseline, participantName } from "./baseline";
import { DIRECT, SCRIPTS, hasScripts } from "./skillScripts";

export const CARD_LIMIT = 20;

/** Adds a card without a skill for each model, up to the limit. */
export const addModelCards = (cards: HumanConfiguration[], picks: { id: string; name?: string }[]) =>
  [...cards, ...picks.map(model => ({ ...baseline(model.id), name: participantName(model.name || model.id) }))]
    .slice(0, CARD_LIMIT);

/** Skills with scripts need the mode that can run them. Other modes (set through the API) are kept. */
export const harnessFor = (current: string, skill?: PackageVersion) =>
  [DIRECT, SCRIPTS].includes(current) ? (skill && hasScripts(skill) ? SCRIPTS : DIRECT) : current;

export interface SkillResult {
  cards: HumanConfiguration[];
  withSkill: number; // models that now have a card with the skill
  skipped: string[]; // models that can't run the skill's scripts, kept without it
  cut: number; // cards that did not fit in the limit
}

/**
 * Give every model in `cards` the skill. With `keepRaw`, each model keeps its
 * card without a skill too, so the two can be compared; otherwise that card
 * takes the skill. Cards with another skill are kept as they are.
 */
export function giveSkill(
  cards: HumanConfiguration[],
  skill: PackageVersion,
  keepRaw: boolean,
  modelName: (id: string) => string,
  canRunScripts: (id: string) => boolean,
): SkillResult {
  const groups = new Map<string, HumanConfiguration[]>();
  for (const card of cards) groups.set(card.model_id, [...(groups.get(card.model_id) ?? []), card]);
  const withSkill = (from: HumanConfiguration): HumanConfiguration => ({
    ...from, package_id: skill.id, name: participantName(modelName(from.model_id), skill.name),
    harness: harnessFor(from.harness, skill),
  });
  const out: HumanConfiguration[] = [];
  const skipped: string[] = [];
  let room = CARD_LIMIT - cards.length;
  let cut = 0;
  let count = 0;
  const add = (card: HumanConfiguration) => {
    if (room > 0) { out.push(card); room--; count++; } else cut++;
  };
  for (const [id, group] of groups) {
    if (group.some(card => card.package_id === skill.id)) { out.push(...group); count++; continue; }
    if (hasScripts(skill) && !canRunScripts(id)) { out.push(...group); skipped.push(modelName(id)); continue; }
    const raw = group.findIndex(card => !card.package_id);
    if (keepRaw || raw < 0) {
      out.push(...group);
      add(withSkill(raw < 0 ? { ...baseline(id), name: participantName(modelName(id)) } : group[raw]));
    } else {
      out.push(...group.map((card, i) => i === raw ? withSkill(card) : card));
      count++;
    }
  }
  return { cards: out, withSkill: count, skipped, cut };
}

/** What giving models a skill did, in one or two sentences. */
export function skillSummary(t: (key: string, options?: Record<string, unknown>) => string, skill: string, result: SkillResult) {
  return [
    t("studio.configurations.bulkDone", { count: result.withSkill, skill }),
    result.skipped.length > 0 && t("studio.configurations.bulkSkipped", { names: result.skipped.join(", ") }),
    result.cut > 0 && t("studio.configurations.bulkCut", { count: result.cut }),
  ].filter(Boolean).join(" ");
}
