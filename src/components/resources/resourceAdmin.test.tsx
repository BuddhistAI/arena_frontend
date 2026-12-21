import "../../i18n";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Resources from "../../pages/Resources";
import { contributionsApi } from "../../api/contributions";
import type {
  ManagedResource,
  ResourceSuggestion,
} from "../../types/contributions";

const account = vi.hoisted(() => ({ role: "admin" }));
vi.mock("../../auth/use-auth-hook", () => ({
  useAuth: () => ({
    isAuthenticated: true,
    currentUser: { id: "test-user" },
    login: vi.fn(),
  }),
}));
vi.mock("../../hooks/useUsers", () => ({
  useCurrentUser: () => ({
    data: { data: { role: account.role } },
    isLoading: false,
  }),
}));

const project: ManagedResource = {
  id: "84000",
  name: "84000",
  category: "projects",
  description: "Translations of the Kangyur and Tengyur.",
  url: "https://84000.co/",
  languages: ["Tibetan", "English"],
  tags: ["Tibetan Buddhism"],
  links: [{ label: "Contact", url: "https://84000.co/contact" }],
  status: "accepted",
  updated_at: "2026-12-15T10:00:00",
  updated_by: "Test Editor",
};
const starter: ManagedResource = {
  id: "starter",
  name: "Starter workflow example",
  category: "workflows",
  description: "Review a translation with a glossary.",
  languages: ["English"],
  tags: ["Translation"],
  status: "accepted",
  workflow: {
    task: "translation",
    input_language: "bo",
    output_language: "en",
    model_ids: [],
    skill_urls: [],
    steps: ["Prepare a glossary.", "Review the result."],
    prompt: "Translate {passage}.",
    evaluation_id: null,
    notes: null,
  },
};
const archived: ManagedResource = {
  ...project,
  id: "old",
  name: "An old project",
  url: "https://example.org/old",
  status: "archived",
};

function show(route = "/resources") {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  // Workflows and guides are listed under What works; Resources keeps the rest.
  const mode = route.startsWith("/what-works") ? "whatWorks" : "all";
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[route]}>
        <Resources mode={mode} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  account.role = "admin";
  vi.spyOn(contributionsApi, "resources").mockResolvedValue({
    items: [project, starter],
  });
  vi.spyOn(contributionsApi, "managedResources").mockResolvedValue([
    project,
    starter,
    archived,
  ]);
  vi.spyOn(contributionsApi, "resourceSuggestions").mockResolvedValue([]);
});

describe("resource administration", () => {
  it("offers no editing to other users and does not request the managed list", async () => {
    account.role = "user";
    show("/resources?archived=1");
    await screen.findByRole("heading", { name: /84000/ });
    for (const name of [/^Edit/, /^Archive/, /Add a resource/, /View archived/])
      expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
    expect(screen.queryByText("An old project")).not.toBeInTheDocument();
    expect(contributionsApi.managedResources).not.toHaveBeenCalled();
  });

  it("edits an entry in place and shows who last changed it", async () => {
    const edit = vi
      .spyOn(contributionsApi, "editResource")
      .mockResolvedValue({ ...project, name: "84000 translations" });
    const user = userEvent.setup();
    show();
    expect(
      await screen.findByText(/Last edited by Test Editor/),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Edit 84000" }));
    const name = screen.getByLabelText("Name");
    expect(name).toHaveFocus();
    expect(name).toHaveValue("84000");
    await user.type(name, " translations");
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(
      await screen.findByText("Changes to “84000 translations” are saved."),
    ).toBeInTheDocument();
    expect(edit).toHaveBeenCalledWith("84000", {
      name: "84000 translations",
      url: "https://84000.co/",
      category: "projects",
      description: project.description,
      languages: ["Tibetan", "English"],
      tags: ["Tibetan Buddhism"],
      contact: undefined,
      license: undefined,
      links: [{ label: "Contact", url: "https://84000.co/contact" }],
    });
    expect(screen.queryByLabelText("Name")).not.toBeInTheDocument();
  });

  it("saves an untouched workflow without changing its content", async () => {
    const edit = vi
      .spyOn(contributionsApi, "editResource")
      .mockResolvedValue(starter);
    const user = userEvent.setup();
    show("/what-works");
    await user.click(
      await screen.findByRole("button", { name: `Edit ${starter.name}` }),
    );
    expect(screen.getByLabelText("Input language")).toHaveValue("Tibetan");
    expect(screen.getByLabelText("Step 2")).toHaveValue("Review the result.");
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() => expect(edit).toHaveBeenCalledOnce());
    const request = edit.mock.calls[0][1];
    expect(request.languages).toEqual(["English"]);
    expect(request.workflow).toEqual(
      expect.objectContaining({
        input_language: "bo",
        output_language: "en",
        steps: starter.workflow!.steps,
        prompt: "Translate {passage}.",
      }),
    );
  });

  it("warns about a link that is already used, without blocking it", async () => {
    const add = vi
      .spyOn(contributionsApi, "addResource")
      .mockResolvedValue({ ...project, id: "new", name: "84000 again" });
    const user = userEvent.setup();
    show();
    await user.click(
      await screen.findByRole("button", { name: "Add a resource" }),
    );
    await user.type(screen.getByLabelText("Name"), "84000 again");
    const url = screen.getByLabelText("Website or repository");
    await user.type(url, "https://example.org/old/");
    expect(
      screen.getByText("“An old project” already uses this link and is archived."),
    ).toBeInTheDocument();
    await user.clear(url);
    await user.type(url, "http://www.84000.co");
    expect(
      screen.getByText("“84000” already uses this link."),
    ).toBeInTheDocument();
    await user.type(
      screen.getByLabelText("What does it help people do?"),
      "Read translated sutras.",
    );
    await user.click(screen.getByRole("button", { name: "Add a link" }));
    await user.type(screen.getByLabelText("Link 1 label"), "Guide");
    await user.click(screen.getByRole("button", { name: "Add resource" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Give each extra link a label",
    );
    expect(add).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Remove link 1" }));
    await user.click(screen.getByRole("button", { name: "Add resource" }));
    expect(
      await screen.findByText("“84000 again” is now listed."),
    ).toBeInTheDocument();
    expect(add.mock.calls[0][0]).toEqual(
      expect.objectContaining({ url: "http://www.84000.co", links: [] }),
    );
  });

  it("archives with an undo and restores from the archived view", async () => {
    const status = vi
      .spyOn(contributionsApi, "setResourceStatus")
      .mockImplementation(async (id, value) => ({
        ...(id === "old" ? archived : project),
        status: value,
      }));
    const user = userEvent.setup();
    show();
    await user.click(
      await screen.findByRole("button", { name: "Archive 84000" }),
    );
    expect(await screen.findByText(/“84000” is archived/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(
      await screen.findByText("“84000” is listed again."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "View archived" }));
    const view = screen.getByRole("region", { name: "Archived resources" });
    expect(within(view).queryByText("84000")).not.toBeInTheDocument();
    await user.click(
      within(view).getByRole("button", { name: "Restore An old project" }),
    );
    await waitFor(() =>
      expect(status.mock.calls.map((call) => call.slice(0, 2))).toEqual([
        ["84000", "archived"],
        ["84000", "accepted"],
        ["old", "accepted"],
      ]),
    );
  });

  it("keeps the entry and explains a refused change", async () => {
    vi.spyOn(contributionsApi, "editResource").mockRejectedValue(
      new Error("The linked evaluation must have public results."),
    );
    const user = userEvent.setup();
    show();
    await user.click(await screen.findByRole("button", { name: "Edit 84000" }));
    await user.type(screen.getByLabelText("Name"), "!");
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "must have public results",
    );
    expect(screen.getByLabelText("Name")).toHaveValue("84000!");
  });

  it("lets an admin correct a suggestion before accepting it", async () => {
    const suggestion: ResourceSuggestion = {
      id: "suggested",
      name: "Digtal Tengyur",
      category: "datasets",
      description: "A searchable edition.",
      url: "https://84000.co",
      languages: [],
      tags: [],
      status: "pending",
    };
    vi.mocked(contributionsApi.resourceSuggestions).mockResolvedValue([
      suggestion,
    ]);
    const edit = vi
      .spyOn(contributionsApi, "editResource")
      .mockResolvedValue({ ...project, name: "Digital Tengyur" });
    const user = userEvent.setup();
    show("/resources?review=1");
    await user.click(
      await screen.findByRole("button", { name: "Edit Digtal Tengyur" }),
    );
    expect(
      screen.getByText("“84000” already uses this link."),
    ).toBeInTheDocument();
    const name = screen.getByLabelText("Name");
    await user.clear(name);
    await user.type(name, "Digital Tengyur");
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() => expect(edit).toHaveBeenCalledOnce());
    expect(edit.mock.calls[0][0]).toBe("suggested");
    expect(edit.mock.calls[0][1].name).toBe("Digital Tengyur");
    expect(
      await screen.findByRole("button", { name: "Accept resource" }),
    ).toBeInTheDocument();
  });
});
