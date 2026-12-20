import "../../i18n";
import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { contributionsApi } from "../../api/contributions";
import type { HumanConfiguration, PackageVersion } from "../../types/contributions";
import { baseline } from "./baseline";
import Configurations from "./Configurations";

vi.mock("../../auth/use-auth-hook", () => ({ useAuth: () => ({ currentUser: { id: "me" } }) }));
vi.mock("../../api/contributions", () => ({
  contributionsApi: { packages: vi.fn(), harnesses: vi.fn(), downloadPackage: vi.fn(), publicModelUsage: vi.fn() },
}));

const api = vi.mocked(contributionsApi);
const pack = (id: string, path: string, role: string): PackageVersion => ({
  id, name: id, shared: false, digest: "0123456789", provenance: {}, manifest: [{ path, role, size: 10 }],
});
const models = [["test/tools", true], ["test/plain", false]].map(([id, tools]) => ({
  id: String(id), name: String(id), provider: "Test", released_at: "2026-01-01T00:00:00",
  prompt_price_per_million: "1", completion_price_per_million: "1", supports_tools: Boolean(tools),
}));

function show(harnesses: string[]) {
  api.packages.mockResolvedValue([pack("checker", "scripts/check.py", "script"), pack("glossary", "SKILL.md", "instructions")]);
  api.harnesses.mockResolvedValue(harnesses);
  api.publicModelUsage.mockResolvedValue({});
  let latest: HumanConfiguration[] = [];
  function Form() {
    const [cards, setCards] = useState(models.map(model => ({ ...baseline(model.id), name: model.id })));
    latest = cards;
    return <Configurations cards={cards} setCards={setCards} models={models} locked={false} />;
  }
  render(<QueryClientProvider client={new QueryClient()}><Form /></QueryClientProvider>);
  return () => latest;
}
const option = (card: string, name: RegExp) =>
  within(screen.getByRole("article", { name: card })).findByRole<HTMLOptionElement>("option", { name });

it("runs scripts for the model that can, and goes back when another skill is chosen", async () => {
  const user = userEvent.setup();
  const cards = show(["direct-v1", "scripts-v1"]);
  const checker = await option("test/tools", /^checker/);
  await waitFor(() => expect(checker.disabled).toBe(false));
  const select = within(screen.getByRole("article", { name: "test/tools" })).getByRole("combobox");
  await user.selectOptions(select, "checker");
  expect(cards()[0]).toMatchObject({ package_id: "checker", harness: "scripts-v1" });
  expect(screen.getByText(/up to 5 times per answer/)).toBeTruthy();
  await user.selectOptions(select, "glossary");
  expect(cards()[0]).toMatchObject({ package_id: "glossary", harness: "direct-v1" });
  const plain = await option("test/plain", /^checker.*this model can’t run scripts/);
  expect(plain.disabled).toBe(true);
});

it("does not offer skills with scripts to someone who can’t run them", async () => {
  show(["direct-v1"]);
  expect((await option("test/tools", /^checker.*your account can’t run here/)).disabled).toBe(true);
  expect((await option("test/tools", /^glossary/)).disabled).toBe(false);
});

it("gives every model a skill at once, keeping a copy without it to compare", async () => {
  const user = userEvent.setup();
  const cards = show(["direct-v1", "scripts-v1"]);
  await user.click(await screen.findByText("Give all AIs a skill"));
  const bulk = screen.getByRole("group", { name: "Give all AIs a skill" });
  await waitFor(() => expect(within(bulk).getByRole("option", { name: /^checker/ })).toBeTruthy());
  await user.selectOptions(within(bulk).getByRole("combobox"), "checker");
  expect(within(bulk).getByRole("checkbox", { name: /keep each AI without it/ })).toBeChecked();
  await user.click(within(bulk).getByRole("button", { name: "Apply to all" }));
  expect(cards().map(card => [card.model_id, card.package_id, card.harness])).toEqual([
    ["test/tools", null, "direct-v1"], ["test/tools", "checker", "scripts-v1"], ["test/plain", null, "direct-v1"],
  ]);
  expect(screen.getByText(/now uses checker/)).toHaveTextContent("1 AI now uses checker. Kept without it, because they can’t run its programs: test/plain.");
});

it("gives every model the skill in place of no skill", async () => {
  const user = userEvent.setup();
  const cards = show(["direct-v1"]);
  await user.click(await screen.findByText("Give all AIs a skill"));
  const bulk = screen.getByRole("group", { name: "Give all AIs a skill" });
  await user.click(within(bulk).getByRole("checkbox"));
  await user.click(within(bulk).getByRole("button", { name: "Apply to all" }));
  expect(cards().map(card => [card.model_id, card.package_id, card.name])).toEqual([
    ["test/tools", "glossary", "test/tools + glossary"], ["test/plain", "glossary", "test/plain + glossary"],
  ]);
});
