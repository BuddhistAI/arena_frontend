import { expect, it } from "vitest";
import { shortlist } from "./modelGroups";
import { workload, planCost } from "./planning";

const models = ["qwen/qwen3-8b", "openai/gpt-oss-20b", "unknown/test", "google/gemma-3-4b-it"].map(id => ({
  id, name: id, provider: "OpenRouter", released_at: "", prompt_price_per_million: "1", completion_price_per_million: "2",
}));
const participants = models.slice(0, 2).map(model => ({id: model.id, contextTokens: 0}));

it("distinguishes full coverage, balanced sampling and repeated human generation", () => {
  expect(workload(20, 10, true)).toBe(900);
  expect(workload(20, 10, false)).toBe(100);
  expect(workload(50, 15, false)).toBe(400);
  expect(workload(20, 1, false)).toBe(0);
  expect(workload(1, 2, true, true)).toBe(10);
  expect(workload(1, 3, false, true)).toBe(15);
  expect(workload(1, 2, true, false)).toBe(1);
  expect(workload(0, 2, true, true)).toBe(0);
  const human = planCost(models, participants, [], 20, 20, false, 100, 500, 0);
  expect(human.answers).toBe(40);
  expect(human.cost).toBeCloseTo(0.044);
  const scripted = [participants[0], { ...participants[1], calls: 2 }];
  expect(planCost(models, scripted, [], 20, 20, false, 100, 500, 0).cost).toBeCloseTo(0.066);
  const ai = planCost(models, participants, [models[2].id], 20, 20, true, 100, 500, 600);
  expect(ai.calls).toBe(20);
  expect(ai.cost).toBeCloseTo(0.082);
  expect(planCost([], participants, [], 20, 20, false, 100, 500, 0).cost).toBeNull();
});

it("ranks observed usage and excludes unknown developers and restrictive licenses", () => {
  const counts = { [models[1].id]: 8, [models[0].id]: 3, [models[2].id]: 10 };
  expect(shortlist(models, counts, "outside", "open", true, "")).toEqual([models[1]]);
  expect(shortlist(models, counts, "", "open", true, "")).toEqual([models[1], models[0]]);
  expect(shortlist(models, counts, "China", "", false, "")).toEqual([models[0]]);
  expect(shortlist(models, counts, "outside", "weights", false, "")).toContain(models[3]);
});
