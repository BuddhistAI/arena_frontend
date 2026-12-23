import "../../i18n";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { contributionsApi } from "../../api/contributions";
import type { OfficialPackage, PackageVersion, SkillCollection } from "../../types/contributions";
import { SkillsAdmin } from "./SkillsAdmin";
import { groupSkills, sharedBy } from "./skillGroups";

const skill = (over: Partial<OfficialPackage> = {}): OfficialPackage => ({
  id: "glossary-id", name: "glossary", shared: true, official: true, owned: true, owner: "test-admin",
  created_at: "2026-12-20T10:00:00Z", digest: "abcdef0123456789", provenance: {},
  manifest: [{ path: "SKILL.md", role: "instructions", size: 10 }], used_in: 2, ...over,
});

function view() {
  return render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><SkillsAdmin /></QueryClientProvider>);
}

const zip = (name: string) => new File(["zip"], name, { type: "application/zip" });

describe("Skills administration", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(contributionsApi, "skillCollections").mockResolvedValue([]);
  });

  it("lists official skills with their use, and switches one to admins only", async () => {
    vi.spyOn(contributionsApi, "officialPackages").mockResolvedValue([skill(), skill({ id: "draft-id", name: "draft", shared: false, used_in: 0 })]);
    const toggle = vi.spyOn(contributionsApi, "setOfficialVisibility").mockResolvedValue(skill({ shared: false }));
    const user = userEvent.setup();
    view();

    const shown = await screen.findByRole("switch", { name: "Who can use glossary" });
    expect(shown).toHaveAttribute("aria-checked", "true");
    expect(shown).toHaveTextContent("All users");
    expect(screen.getByRole("switch", { name: "Who can use draft" })).toHaveTextContent("Admins only");
    expect(screen.getByText("2 tests")).toBeVisible();
    expect(screen.getByText("Not used")).toBeVisible();

    await user.click(shown);
    expect(toggle).toHaveBeenCalledWith("glossary-id", false);
    await waitFor(() => expect(screen.getByRole("switch", { name: "Who can use glossary" })).toHaveAttribute("aria-checked", "false"));
  });

  it("uploads several ZIP files at once, named from their files, and lists the ones refused", async () => {
    vi.spyOn(contributionsApi, "officialPackages").mockResolvedValue([skill()]);
    const upload = vi.spyOn(contributionsApi, "uploadOfficialPackages").mockResolvedValue({
      created: [skill({ id: "commentary-id", name: "commentary", used_in: 0 })],
      failed: [{ name: "glossary-v2", error: "Invalid ZIP or metadata." }],
    });
    const user = userEvent.setup();
    view();
    await screen.findByRole("switch", { name: "Who can use glossary" });

    await user.upload(screen.getByLabelText("choose files"), [zip("glossary.zip"), zip("commentary.zip")]);
    // An official skill is already called glossary, so the new one is not.
    expect(screen.getByRole("textbox", { name: "Name for glossary.zip" })).toHaveValue("glossary-v2");
    expect(screen.getByRole("textbox", { name: "Name for commentary.zip" })).toHaveValue("commentary");
    await user.click(screen.getByRole("switch", { name: "Who can use new uploads" }));
    expect(screen.getByText("New uploads are visible to admins only until you switch them on.")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Upload 2 skills" }));

    const data = upload.mock.calls[0][0];
    expect(data.getAll("names")).toEqual(["glossary-v2", "commentary"]);
    expect(data.getAll("files")).toHaveLength(2);
    expect(data.get("shared")).toBe("false");
    expect(await screen.findByText("1 skill uploaded.")).toBeVisible();
    const refused = screen.getByRole("alert");
    expect(within(refused).getByText(/Invalid ZIP or metadata/)).toBeVisible();
    // The refused file stays chosen, so it can be fixed and sent again.
    expect(screen.getByRole("textbox", { name: "Name for glossary.zip" })).toBeVisible();
    expect(screen.queryByRole("textbox", { name: "Name for commentary.zip" })).not.toBeInTheDocument();
    expect(screen.getByRole("switch", { name: "Who can use commentary" })).toBeVisible();
  });

  it("does not upload when two chosen files share a name", async () => {
    vi.spyOn(contributionsApi, "officialPackages").mockResolvedValue([]);
    const user = userEvent.setup();
    view();
    await screen.findByText("No official skills yet. Add some above.");
    await user.upload(screen.getByLabelText("choose files"), [zip("a.zip"), zip("b.zip")]);
    const second = screen.getByRole("textbox", { name: "Name for b.zip" });
    await user.clear(second);
    await user.type(second, "a");
    expect(screen.getByRole("button", { name: "Upload 2 skills" })).toBeDisabled();
  });
});

describe("skill collections", () => {
  const segmentation: SkillCollection = { id: "seg", names: { en: "Segmentation" } };
  const translation: SkillCollection = { id: "tra", names: { en: "Translation" } };
  const collectionOf = (name: string) => screen.getByRole("combobox", { name: `Collection of ${name}` });
  const group = (name: RegExp) => within(screen.getByRole("region", { name }));

  function start(skills: OfficialPackage[], collections: SkillCollection[]) {
    vi.spyOn(contributionsApi, "officialPackages").mockResolvedValue(skills);
    vi.spyOn(contributionsApi, "skillCollections").mockResolvedValue(collections);
    view();
    return userEvent.setup();
  }

  beforeEach(() => vi.restoreAllMocks());

  it("offers to create the first collection, and shows it empty", async () => {
    const user = start([skill()], []);
    const create = vi.spyOn(contributionsApi, "createSkillCollection").mockResolvedValue(segmentation);
    await user.click(await screen.findByRole("button", { name: "Create your first collection" }));
    expect(screen.getByRole("button", { name: "Create collection" })).toBeDisabled();
    await user.type(screen.getByRole("textbox", { name: "English" }), " Segmentation ");
    await user.click(screen.getByRole("button", { name: "Create collection" }));

    expect(create).toHaveBeenCalledWith({ en: "Segmentation" });
    expect(await screen.findByText("Created the collection Segmentation.")).toBeVisible();
    expect(group(/^Segmentation/).getByText(/No skills yet/)).toBeVisible();
    expect(group(/^No collection/).getByText("glossary")).toBeVisible();
    expect(screen.queryByText("No collections yet")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "New collection" })).toBeVisible();
  });

  it("moves a skill to a collection and out of it", async () => {
    const user = start([skill()], [translation, segmentation]);
    const move = vi.spyOn(contributionsApi, "setOfficialCollection")
      .mockImplementation(async (_, id) => skill({ collection: id ? segmentation : null }));
    await screen.findByRole("combobox", { name: "Collection of glossary" });
    await user.selectOptions(collectionOf("glossary"), "Segmentation");
    expect(move).toHaveBeenLastCalledWith("glossary-id", "seg");
    expect(await screen.findByText("Moved glossary to Segmentation.")).toBeVisible();
    expect(group(/^Segmentation/).getByText("glossary")).toBeVisible();

    await user.selectOptions(collectionOf("glossary"), "No collection");
    expect(move).toHaveBeenLastCalledWith("glossary-id", null);
    expect(await screen.findByText("glossary is no longer in a collection.")).toBeVisible();
  });

  it("creates a collection from a skill's row and moves the skill into it", async () => {
    const user = start([skill()], [translation]);
    vi.spyOn(contributionsApi, "createSkillCollection").mockResolvedValue(segmentation);
    const move = vi.spyOn(contributionsApi, "setOfficialCollection").mockResolvedValue(skill({ collection: segmentation }));
    await screen.findByRole("combobox", { name: "Collection of glossary" });
    await user.selectOptions(collectionOf("glossary"), "New collection…");
    expect(screen.getByRole("heading", { name: "New collection for glossary" })).toBeVisible();
    await user.type(screen.getByRole("textbox", { name: "English" }), "Segmentation");
    await user.click(screen.getByRole("button", { name: "Create collection" }));
    expect(await screen.findByText("Moved glossary to Segmentation.")).toBeVisible();
    expect(move).toHaveBeenCalledWith("glossary-id", "seg");
  });

  it("keeps the form open when the name is taken", async () => {
    const user = start([skill()], [segmentation]);
    vi.spyOn(contributionsApi, "createSkillCollection").mockRejectedValue(new Error("A collection already has this name."));
    await user.click(await screen.findByRole("button", { name: "New collection" }));
    await user.type(screen.getByRole("textbox", { name: "English" }), "segmentation");
    await user.click(screen.getByRole("button", { name: "Create collection" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("A collection already has this name.");
    expect(screen.getByRole("textbox", { name: "English" })).toHaveValue("segmentation");
  });

  it("renames a collection, and deletes it without its skills", async () => {
    const user = start([skill({ collection: segmentation })], [segmentation]);
    const rename = vi.spyOn(contributionsApi, "renameSkillCollection").mockResolvedValue({ id: "seg", names: { en: "Splitting" } });
    const remove = vi.spyOn(contributionsApi, "deleteSkillCollection").mockResolvedValue(undefined);
    await user.click(await screen.findByRole("button", { name: "Rename Segmentation" }));
    const name = screen.getByRole("textbox", { name: "English" });
    await user.clear(name);
    await user.type(name, "Splitting");
    await user.click(screen.getByRole("button", { name: "Save names" }));
    expect(rename).toHaveBeenCalledWith("seg", { en: "Splitting" });
    expect(await screen.findByText("Saved the collection Splitting.")).toBeVisible();
    expect(group(/^Splitting/).getByText("glossary")).toBeVisible();

    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    await user.click(screen.getByRole("button", { name: "Delete the collection Splitting" }));
    expect(remove).not.toHaveBeenCalled();
    confirm.mockReturnValue(true);
    await user.click(screen.getByRole("button", { name: "Delete the collection Splitting" }));
    expect(await screen.findByText("Deleted the collection Splitting.")).toBeVisible();
    expect(group(/^No collection/).getByText("glossary")).toBeVisible();
  });

  it("uploads into a new collection, made only once when the upload is tried again", async () => {
    const user = start([], []);
    const create = vi.spyOn(contributionsApi, "createSkillCollection").mockResolvedValue(segmentation);
    const upload = vi.spyOn(contributionsApi, "uploadOfficialPackages").mockRejectedValueOnce(new Error("Try again."))
      .mockResolvedValue({ created: [skill({ collection: segmentation })], failed: [] });
    await screen.findByText("No collections yet");
    await user.upload(screen.getByLabelText("choose files"), [zip("glossary.zip")]);
    await user.selectOptions(screen.getByRole("combobox", { name: "Collection" }), "New collection…");
    expect(screen.getByRole("button", { name: "Upload 1 skill" })).toBeDisabled();
    await user.type(screen.getByRole("textbox", { name: "Collection name" }), "Segmentation");
    await user.click(screen.getByRole("button", { name: "Upload 1 skill" }));
    expect(await screen.findByText("Try again.")).toBeVisible();
    expect(screen.getByRole("combobox", { name: "Collection" })).toHaveValue("seg");
    await user.click(screen.getByRole("button", { name: "Upload 1 skill" }));
    expect(await screen.findByText("1 skill uploaded.")).toBeVisible();
    expect(create).toHaveBeenCalledTimes(1);
    expect(upload.mock.calls.map(([data]) => data.get("collection_id"))).toEqual(["seg", "seg"]);
    expect(group(/^Segmentation/).getByText("glossary")).toBeVisible();
  });
});

describe("skill pickers", () => {
  const item = (over: Partial<PackageVersion>): PackageVersion => ({
    id: "x", name: "x", shared: true, digest: "d", provenance: {}, manifest: [], ...over,
  });

  it("list official skills first, then the user's own, then other users' with who shared them", () => {
    const mine = item({ id: "mine", owned: true });
    const theirs = item({ id: "theirs", owned: false, owner: "test-dolma" });
    const official = item({ id: "official", official: true, owned: false, owner: "test-admin" });
    expect(groupSkills([mine, theirs, official]).map(group => [group.label, group.items.map(p => p.id)])).toEqual([
      ["Official skills", ["official"]],
      ["Your skills", ["mine"]],
      ["Shared by others", ["theirs"]],
    ]);
    const grouped = item({ id: "grouped", official: true, collection: { id: "tra", names: { en: "Translation" } } });
    const first = item({ id: "first", official: true, collection: { id: "seg", names: { bo: "Segmentation" } } });
    expect(groupSkills([mine, official, grouped, first]).map(group => [group.label, group.items.map(p => p.id)])).toEqual([
      ["Segmentation", ["first"]],
      ["Translation", ["grouped"]],
      ["Other official skills", ["official"]],
      ["Your skills", ["mine"]],
    ]);
    expect(groupSkills([mine]).map(group => group.key)).toEqual(["yours"]);
    expect(sharedBy(theirs)).toBe(" · @test-dolma");
    expect(sharedBy(official)).toBe("");
    expect(sharedBy(mine)).toBe("");
  });
});
