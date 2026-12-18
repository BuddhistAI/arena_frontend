import "../../i18n";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { contributionsApi } from "../../api/contributions";
import type { PackageVersion } from "../../types/contributions";
import SkillLibrary from "./SkillLibrary";
import { nextVersionName, suggestedName } from "./skillNames";

vi.mock("../../auth/use-auth-hook", () => ({
  useAuth: () => ({ currentUser: { id: "me" } }),
}));
vi.mock("../../api/contributions", () => ({
  contributionsApi: { packages: vi.fn(), uploadPackage: vi.fn(), deletePackage: vi.fn() },
}));

const api = vi.mocked(contributionsApi);
const skill = (name: string, role = "instructions"): PackageVersion => ({
  id: name, name, shared: false, owned: true, created_at: "2026-12-16T08:00:00", digest: "abc",
  provenance: {}, manifest: [{ path: "SKILL.md", role, size: 10 }],
});
const zip = (name = "translation.zip") => new File(["zip"], name, { type: "application/zip" });

function show(saved: PackageVersion[], submit = vi.fn(), onDeleted = vi.fn(), canRunScripts = false) {
  api.packages.mockResolvedValue(saved);
  render(
    <QueryClientProvider client={new QueryClient()}>
      <form onSubmit={submit}><SkillLibrary onDeleted={onDeleted} canRunScripts={canRunScripts} /></form>
    </QueryClientProvider>,
  );
  return submit;
}

beforeEach(() => {
  vi.clearAllMocks();
  api.uploadPackage.mockImplementation(async data => skill(String(data.get("name"))));
});

it("adds version 2 beside version 1, then starts version 3 with an empty form", async () => {
  const user = userEvent.setup();
  show([skill("translation-v1")]);
  await user.click(await screen.findByRole("button", { name: "Add a new version of translation-v1" }));
  expect(screen.getByText("translation-v1 stays saved.")).toBeTruthy();
  expect(screen.getByLabelText<HTMLInputElement>("Skill name").value).toBe("translation-v2");
  await user.upload(screen.getByLabelText("ZIP file"), zip());
  await user.click(screen.getByRole("button", { name: "Save new version" }));

  expect(await screen.findByText(/Saved translation-v2\./)).toBeTruthy();
  const sent = api.uploadPackage.mock.calls[0][0];
  expect(sent.get("name")).toBe("translation-v2");
  expect((sent.get("file") as File).name).toBe("translation.zip");
  expect(sent.has("github")).toBe(false);
  const rows = within(screen.getByRole("list")).getAllByRole("listitem");
  expect(rows.map(row => row.querySelector("p")?.textContent)).toEqual(["translation-v2", "translation-v1"]);

  await user.click(screen.getByRole("button", { name: "Add a new version of translation-v2" }));
  expect(screen.getByLabelText<HTMLInputElement>("Skill name").value).toBe("translation-v3");
  expect(screen.queryByText("translation.zip")).toBeNull();
});

it("names a first skill after its file, and lets the user change it", async () => {
  const user = userEvent.setup();
  show([]);
  await user.click(await screen.findByRole("button", { name: "Add a skill" }));
  await user.upload(screen.getByLabelText("ZIP file"), zip());
  const name = screen.getByLabelText<HTMLInputElement>("Skill name");
  expect(name.value).toBe("translation");
  await user.clear(name);
  expect(screen.getByRole<HTMLButtonElement>("button", { name: "Save skill" }).disabled).toBe(true);
  await user.type(name, "My skill");
  await user.click(screen.getByRole("button", { name: "Save skill" }));
  await waitFor(() => expect(api.uploadPackage.mock.calls[0][0].get("name")).toBe("My skill"));
});

it("sends only the chosen source, and Enter saves the skill rather than the evaluation", async () => {
  const user = userEvent.setup();
  const submit = show([]);
  await user.click(await screen.findByRole("button", { name: "Add a skill" }));
  await user.upload(screen.getByLabelText("ZIP file"), zip());
  await user.click(screen.getByRole("button", { name: "GitHub folder" }));
  await user.type(screen.getByLabelText("Public GitHub folder"), "https://github.com/o/r/tree/main/skills/verse{Enter}");
  await screen.findByText(/Saved verse\./);
  const sent = api.uploadPackage.mock.calls[0][0];
  expect(sent.get("github")).toBe("https://github.com/o/r/tree/main/skills/verse");
  expect(sent.has("file")).toBe(false);
  expect(submit).not.toHaveBeenCalled();
});

it("offers the next version when a name is taken, and keeps the form after an error", async () => {
  const user = userEvent.setup();
  show([skill("verse-v1")]);
  await user.click(await screen.findByRole("button", { name: "Add a new version of verse-v1" }));
  await user.upload(screen.getByLabelText("ZIP file"), zip());
  const name = screen.getByLabelText<HTMLInputElement>("Skill name");
  await user.clear(name);
  await user.type(name, "Verse-V1");
  const save = screen.getByRole<HTMLButtonElement>("button", { name: "Save new version" });
  expect(save.disabled).toBe(true);
  await user.click(screen.getByRole("button", { name: "Use Verse-V2" }));
  api.uploadPackage.mockRejectedValueOnce(new Error("Invalid ZIP or metadata."));
  await user.click(save);
  expect(await screen.findByText("Invalid ZIP or metadata.")).toBeTruthy();
  expect(name.value).toBe("Verse-V2");
  expect(screen.getByText("translation.zip")).toBeTruthy();
});

it("says when a saved skill has scripts, and returns focus after Cancel", async () => {
  const user = userEvent.setup();
  show([skill("checker", "script")]);
  expect(await screen.findByText(/Can’t be used: contains scripts/)).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Add a skill" }));
  await user.click(screen.getByRole("button", { name: "Cancel" }));
  await waitFor(() => expect(document.activeElement?.textContent).toContain("Add a skill"));
});

it("accepts scripts the sandbox can run where the user may run them", async () => {
  const script = (name: string, path: string) => ({ ...skill(name), manifest: [{ path, role: "script", size: 10 }] });
  show([script("python", "scripts/check.py"), script("typescript", "scripts/check.ts")], vi.fn(), vi.fn(), true);
  expect(await screen.findByText(/· Runs scripts$/)).toBeTruthy();
  expect(screen.getAllByText(/Can’t be used: its scripts can’t run here/)).toHaveLength(1);
});

it("deletes one version after confirmation and keeps the other", async () => {
  const user = userEvent.setup();
  const submit = vi.fn(), onDeleted = vi.fn();
  const confirm = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValueOnce(true);
  api.deletePackage.mockResolvedValue(undefined);
  show([skill("verse-v2"), skill("verse-v1")], submit, onDeleted);
  const button = await screen.findByRole("button", { name: "Delete verse-v1" });
  await user.click(button);
  expect(api.deletePackage).not.toHaveBeenCalled();
  await user.click(button);
  expect(confirm).toHaveBeenLastCalledWith("Delete verse-v1? This can’t be undone.");
  expect(await screen.findByText("Deleted verse-v1.")).toBeTruthy();
  expect(api.deletePackage).toHaveBeenCalledExactlyOnceWith("verse-v1");
  expect(onDeleted).toHaveBeenCalledExactlyOnceWith("verse-v1");
  expect(screen.queryByRole("button", { name: "Delete verse-v1" })).toBeNull();
  expect(screen.getByRole("button", { name: "Delete verse-v2" })).toBeTruthy();
  expect(submit).not.toHaveBeenCalled();
});

it("keeps a skill that is in use and says why, and offers no Delete for other people’s skills", async () => {
  const user = userEvent.setup();
  const onDeleted = vi.fn();
  vi.spyOn(window, "confirm").mockReturnValue(true);
  api.deletePackage.mockRejectedValueOnce(new Error("“Verse test” uses this skill for its results."));
  show([skill("verse-v1"), { ...skill("theirs"), shared: true, owned: false }], vi.fn(), onDeleted);
  await user.click(await screen.findByRole("button", { name: "Delete verse-v1" }));
  expect(await screen.findByText(/“Verse test” uses this skill/)).toBeTruthy();
  expect(screen.getByRole("button", { name: "Delete verse-v1" })).toBeTruthy();
  expect(onDeleted).not.toHaveBeenCalled();
  expect(screen.queryByRole("button", { name: "Delete theirs" })).toBeNull();
});

it("suggests names", () => {
  expect(nextVersionName("translation", [])).toBe("translation-v2");
  expect(nextVersionName("Verse V9", ["verse v10"])).toBe("Verse V11");
  expect(nextVersionName("a".repeat(100), [])).toHaveLength(100);
  expect(suggestedName("https://github.com/o/r/tree/main/skills/verse/", ["Verse"])).toBe("verse-v2");
  expect(suggestedName("https://github.com/o/r/blob/main/verse/SKILL.md", [])).toBe("verse");
});
