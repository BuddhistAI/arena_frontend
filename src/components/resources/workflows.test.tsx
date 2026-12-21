import "../../i18n";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Resources from "../../pages/Resources";
import WorkflowDetails from "./WorkflowDetails";
import { workflowFromForm, workflowMarkdown } from "./workflowUtils";
import { contributionsApi } from "../../api/contributions";
import type { ResourceEntry } from "../../types/contributions";

const auth = vi.hoisted(() => ({
  isAuthenticated: true,
  currentUser: { id: "test-user" },
  login: vi.fn(),
}));
vi.mock("../../auth/use-auth-hook", () => ({ useAuth: () => auth }));
vi.mock("../../hooks/useUsers", () => ({
  useCurrentUser: () => ({
    data: { data: { role: "user" } },
    isLoading: false,
  }),
}));

const workflow: ResourceEntry = {
  id: "shared-workflow",
  name: "Review a Tibetan translation",
  category: "workflows",
  description:
    "Translate a passage and check the terminology against a glossary.",
  languages: ["Tibetan", "English"],
  tags: ["translation"],
  license: "CC BY 4.0",
  workflow: {
    task: "translation",
    input_language: "bo",
    output_language: "en",
    model_ids: ["test/alpha"],
    prompt: "Translate {passage}.\nPreserve the glossary terms.",
    skill_urls: ["https://example.org/skill"],
    steps: [
      "Prepare a glossary from the source text.",
      "Run the translation, then have a human check the terms.",
    ],
    notes: "A specialist still needs to review the final translation.",
    evaluation_id: "private-evaluation",
  },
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
  auth.isAuthenticated = true;
  vi.spyOn(contributionsApi, "resources").mockResolvedValue({
    items: [workflow],
  });
  vi.spyOn(contributionsApi, "resourceSuggestions").mockResolvedValue([]);
});

describe("community workflows", () => {
  it("times out a clipboard write that never settles and exposes a selectable workflow URL", async () => {
    userEvent.setup();
    vi.useFakeTimers();
    try {
      const write = vi
        .spyOn(navigator.clipboard, "writeText")
        .mockImplementation(() => new Promise<void>(() => {}));
      render(
        <MemoryRouter>
          <WorkflowDetails resource={workflow} shareable expanded />
        </MemoryRouter>,
      );
      fireEvent.click(screen.getByRole("button", { name: "Copy link" }));
      expect(screen.getByRole("status")).toHaveTextContent(
        "Copying workflow link…",
      );
      expect(screen.getByRole("button", { name: "Copying…" })).toBeDisabled();
      expect(screen.getByRole("button", { name: "Copy setup" })).toBeDisabled();
      expect(screen.getByRole("button", { name: "Download .md" })).toBeEnabled();
      await act(async () => {
        await vi.advanceTimersByTimeAsync(2000);
      });
      expect(screen.getByRole("alert")).toHaveTextContent("Copying is unavailable");
      expect(screen.getByRole("button", { name: "Copy link" })).toBeEnabled();
      expect(screen.getByRole("button", { name: "Copy setup" })).toBeEnabled();
      const link = screen.getByRole("textbox", {
        name: "Workflow link",
      }) as HTMLInputElement;
      expect(link).toHaveValue(write.mock.calls[0][0]);
      expect(link).toHaveAttribute("readonly");
      act(() => link.focus());
      expect(link.selectionStart).toBe(0);
      expect(link.selectionEnd).toBe(link.value.length);
      const url = new URL(link.value);
      expect(
        screen.getByRole("link", { name: "Open this workflow" }),
      ).toHaveAttribute("href", `${url.pathname}${url.search}`);
      expect(
        screen.queryByText("Workflow link copied."),
      ).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("opens a shared public workflow directly and copies a link without requiring sign-in", async () => {
    auth.isAuthenticated = false;
    vi.mocked(contributionsApi.resources).mockResolvedValue({
      items: [workflow, { ...workflow, id: "another-workflow", name: "Another workflow" }],
    });
    const user = userEvent.setup();
    const write = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    show("/what-works?type=workflows&resource=shared-workflow");
    await screen.findByRole("heading", { name: workflow.name });
    expect(screen.queryByRole("heading", { name: "Another workflow" })).not.toBeInTheDocument();
    expect(screen.getByText("View workflow").closest("details")).toHaveAttribute("open");
    await user.click(screen.getByRole("button", { name: "Copy link" }));
    expect(await screen.findByText("Workflow link copied.")).toBeInTheDocument();
    const link = new URL(write.mock.calls[0][0]);
    expect(link.origin).toBe(window.location.origin);
    expect(link.pathname).toBe("/what-works");
    expect(link.searchParams.get("resource")).toBe(workflow.id);
    expect(link.href).not.toContain("private-evaluation");
    await user.click(screen.getByRole("button", { name: "Show all posts" }));
    expect(await screen.findByRole("heading", { name: "Another workflow" })).toBeInTheDocument();
  });

  it("explains unavailable shared links without inventing or exposing a resource", async () => {
    const user = userEvent.setup();
    show("/what-works?type=workflows&resource=not-public");
    expect(await screen.findByText("This resource is not available")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: workflow.name })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Show all posts" }));
    expect(await screen.findByRole("heading", { name: workflow.name })).toBeInTheDocument();
  });

  it("does not offer public links for a workflow shown only in a contribution review", () => {
    render(<MemoryRouter><WorkflowDetails resource={workflow} expanded /></MemoryRouter>);
    expect(screen.queryByRole("button", { name: "Copy link" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Copy setup" })).toBeInTheDocument();
  });

  it("labels starter templates truthfully in the page and copied Markdown", async () => {
    const starter = {
      ...workflow,
      source: "BuddhistAI starter template",
      evidence: null,
    };
    const user = userEvent.setup();
    const write = vi
      .spyOn(navigator.clipboard, "writeText")
      .mockResolvedValue();
    render(
      <MemoryRouter>
        <WorkflowDetails resource={starter} />
      </MemoryRouter>,
    );
    expect(screen.getByText("Starter workflow")).toBeInTheDocument();
    expect(screen.queryByText("Community workflow")).not.toBeInTheDocument();
    await user.click(screen.getByText("View workflow"));
    expect(
      screen.getByText(/BuddhistAI starter template; not evaluated/),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/Shared by a contributor/),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Copy setup" }));
    await screen.findByText("Complete workflow copied.");
    expect(write.mock.calls[0][0]).toContain(
      "BuddhistAI starter template; not evaluated.",
    );
    expect(write.mock.calls[0][0]).not.toContain("Shared community workflow");
  });
  it("lets a contributor share self-contained steps without an external website", async () => {
    const create = vi
      .spyOn(contributionsApi, "suggestResource")
      .mockResolvedValue({ ...workflow, status: "pending" });
    const user = userEvent.setup();
    show();
    await user.click(screen.getByRole("button", { name: "Share a workflow" }));
    await user.type(
      screen.getByLabelText("Name"),
      "A useful translation workflow",
    );
    await user.type(
      screen.getByLabelText("What does it help people do?"),
      "Translate a passage and review its terms.",
    );
    await user.type(screen.getByLabelText("Task"), "translation");
    await user.type(screen.getByLabelText("Input language"), "Tibetan");
    await user.type(screen.getByLabelText("Output language"), "English");
    await user.type(
      screen.getByLabelText("Step 1"),
      "Prepare the source.\nKeep the source intact.",
    );
    await user.click(screen.getByRole("button", { name: "Add a step" }));
    await user.type(
      screen.getByLabelText("Step 2"),
      "Compare the translation against the glossary.",
    );
    await user.click(screen.getByRole("button", { name: "Submit for review" }));
    await waitFor(() => expect(create).toHaveBeenCalledOnce());
    expect(create.mock.calls[0][0]).toEqual(
      expect.objectContaining({
        category: "workflows",
        url: undefined,
        languages: ["Tibetan", "English"],
        workflow: expect.objectContaining({
          steps: [
            "Prepare the source.\nKeep the source intact.",
            "Compare the translation against the glossary.",
          ],
          model_ids: [],
        }),
      }),
    );
    expect(
      await screen.findByText(/Your workflow has been submitted for review/),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "A useful translation workflow" }),
    ).not.toBeInTheDocument();
  });

  it("searches shared model and step details and copies a complete setup without leaking a private evidence ID", async () => {
    const user = userEvent.setup();
    const write = vi
      .spyOn(navigator.clipboard, "writeText")
      .mockResolvedValue();
    show("/what-works?type=workflows");
    await screen.findByRole("heading", { name: workflow.name });
    await user.type(
      screen.getByRole("searchbox", { name: "Search posts" }),
      "test/alpha glossary",
    );
    expect(
      screen.getByRole("heading", { name: workflow.name }),
    ).toBeInTheDocument();
    await user.click(screen.getByText("View workflow"));
    await user.click(screen.getByRole("button", { name: "Copy setup" }));
    expect(
      await screen.findByText("Complete workflow copied."),
    ).toBeInTheDocument();
    expect(write).toHaveBeenCalledOnce();
    const markdown = write.mock.calls[0][0];
    expect(markdown).toContain("# Review a Tibetan translation");
    expect(markdown).toContain("Models: test/alpha");
    expect(markdown).toContain(workflow.workflow!.prompt!);
    expect(markdown).toContain("https://example.org/skill");
    expect(markdown).toContain("CC BY 4.0");
    expect(markdown).not.toContain("private-evaluation");
    expect(
      screen.queryByRole("link", {
        name: /Evaluation details|View available results/,
      }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Download .md" }),
    ).toBeInTheDocument();
  });

  it.each(["setup", "link"] as const)(
    "explains clipboard denial for %s and keeps the download available",
    async (kind) => {
      const user = userEvent.setup();
      vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(
        new Error("Denied"),
      );
      render(
        <MemoryRouter>
          <WorkflowDetails resource={workflow} shareable />
        </MemoryRouter>,
      );
      await user.click(screen.getByText("View workflow"));
      await user.click(
        screen.getByRole("button", {
          name: kind === "link" ? "Copy link" : "Copy setup",
        }),
      );
      const alert = await screen.findByRole("alert");
      if (kind === "setup") expect(alert).toHaveTextContent("Use Download .md");
      else {
        expect(alert).toHaveTextContent("Open the workflow link below");
        expect(screen.getByRole("textbox", { name: "Workflow link" })).toBeVisible();
        expect(
          screen.getByRole("link", { name: "Open this workflow" }),
        ).toBeVisible();
      }
      expect(screen.getByRole("button", { name: "Download .md" })).toBeEnabled();
    },
  );

  it("rejects blank steps and credential-bearing skill URLs before submission", () => {
    const data = new FormData();
    data.set("workflow-task", "translation");
    data.set("workflow-input-language", "Tibetan");
    data.set("workflow-output-language", "English");
    data.set("workflow-step", "   ");
    expect(() => workflowFromForm(data)).toThrow(
      "Each step needs instructions",
    );
    data.set("workflow-step", "Review a translation.");
    data.set("workflow-skills", "https://username:password@example.org/skill");
    expect(() => workflowFromForm(data)).toThrow(
      "Links must not contain passwords",
    );
    data.set("workflow-skills", "https://example.org/skill");
    data.set(
      "workflow-evaluation",
      "https://buddhistai.org/leaderboards?evaluation=example-evaluation&method=ai",
    );
    expect(workflowFromForm(data).evaluation_id).toBe("example-evaluation");
  });

  it("keeps evaluated links explicitly author-supplied and strips unsafe export links", () => {
    const markdown = workflowMarkdown({
      ...workflow,
      url: "javascript:alert(1)",
      evidence: {
        evaluation_id: "public-evaluation",
        name: "Translation evaluation",
        has_results: true,
        relationship: "author_supplied_link",
      },
    });
    expect(markdown).toContain(
      "https://buddhistai.org/leaderboards?evaluation=public-evaluation",
    );
    expect(markdown).toContain("The author supplied this link");
    expect(markdown).not.toContain("javascript:");
    expect(markdown).not.toContain("private-evaluation");
  });
});
