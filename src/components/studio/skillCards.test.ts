import { expect, it } from "vitest";
import type { PackageVersion } from "../../types/contributions";
import { baseline } from "./baseline";
import { giveSkill } from "./skillCards";

const skill: PackageVersion = { id: "tutor", name: "Tutor", shared: false, digest: "0", provenance: {}, manifest: [] };
const name = (id: string) => id;
const all = () => true;

it("keeps cards with another skill and does not add the skill twice", () => {
  const cards = [{ ...baseline("a"), package_id: "other" }, { ...baseline("b"), package_id: "tutor" }];
  const result = giveSkill(cards, skill, true, name, all);
  expect(result.cards.map(card => [card.model_id, card.package_id])).toEqual([["a", "other"], ["a", "tutor"], ["b", "tutor"]]);
  expect(result.withSkill).toBe(2);
});

it("stops at 20 cards and says how many did not fit", () => {
  const cards = Array.from({ length: 12 }, (_, i) => baseline(`m${i}`));
  const result = giveSkill(cards, skill, true, name, all);
  expect(result.cards).toHaveLength(20);
  expect(result.cut).toBe(4);
  expect(result.withSkill).toBe(8);
});
