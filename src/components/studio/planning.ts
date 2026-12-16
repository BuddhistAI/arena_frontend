import type { OpenRouterModel } from "../../types/arenaModel";
import { supportsAiVoting } from "../../utils/openRouterModels";

export const minimumHumanVotes = 10;

export function workload(count: number, participants: number, full: boolean, human = false) {
  if (participants < 2 || count < 1) return 0;
  const planned = count * (full ? participants * (participants - 1) / 2 : Math.ceil(participants / 2));
  // One battle contributes one vote to each of two participants.
  return human ? Math.max(planned, Math.ceil(participants * minimumHumanVotes / 2)) : planned;
}

/** `calls`: model calls per answer; each one reads the whole context again. */
interface Participant { id: string; contextTokens: number | null; calls?: number }

export function planCost(
  models: OpenRouterModel[], participants: Participant[], judges: string[],
  count: number, battles: number, ai: boolean, input: number, output: number, judgeInput: number,
) {
  const catalogue = new Map(models.map(model => [model.id, model]));
  function price(id: string, prompt: number, answer: number) {
    const model = catalogue.get(id);
    if (!model || !supportsAiVoting(model) || !model.prompt_price_per_million?.trim() ||
        !model.completion_price_per_million?.trim()) return NaN;
    return (Number(model.prompt_price_per_million) * prompt +
      Number(model.completion_price_per_million) * answer) / 1_000_000;
  }
  const answers = ai ? count * participants.length : battles * 2;
  const perRound = participants.reduce((sum, p) =>
    sum + (p.calls ?? 1) * price(p.id, input + (p.contextTokens ?? NaN), output), 0);
  const responses = perRound * answers / participants.length;
  const judging = ai ? battles * judges.reduce((sum, id) =>
    sum + price(id, judgeInput + 2 * output, 150), 0) : 0;
  const total = responses + judging;
  return { answers, calls: ai ? battles * judges.length : 0,
    cost: Number.isFinite(total) && (!ai || judges.length) ? total : null };
}
