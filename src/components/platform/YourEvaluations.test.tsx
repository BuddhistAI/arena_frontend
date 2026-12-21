import "../../i18n";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import YourEvaluations from "./YourEvaluations";
import { contributionsApi } from "../../api/contributions";
import type { ArenaChallenge } from "../../types/arenaChallenge";
import type { ManagedEvaluation } from "../../types/contributions";

// Auth0 ids, as the server stores them in created_by.
const ME = "auth0|5f1c0de0synthetic";
const auth = vi.hoisted(() => ({ isAuthenticated: true, currentUser: { id: "auth0|5f1c0de0synthetic" } as { id: string } | null }));
const assigned = vi.hoisted(() => ({ known: true, failed: false, isAdmin: false, assignments: [] as unknown[], email: null }));
// The arenas of the person's own evaluations, which the real hook gets from the same list.
const own = vi.hoisted(() => ({ arenas: new Set<string>() }));
vi.mock("../../auth/use-auth-hook", () => ({ useAuth: () => auth }));
vi.mock("../../hooks/useMyAssignments", async (original) => {
  const actual = await original<typeof import("../../hooks/useMyAssignments")>();
  return {
    ...actual,
    useMyAssignments: () => ({ ...assigned, toGrade: actual.leftToGrade(assigned.assignments as ArenaChallenge[], auth.currentUser?.id, own.arenas) }),
  };
});

const challenge = (id: string, extra: Partial<ArenaChallenge> = {}) => ({
  id, name: `Synthetic evaluation ${id}`, type: "translation", source_language: "bo", target_language: "en",
  status: "live", access: "evaluators", can_battle: true, created_by: "google-oauth2|10987synthetic", question_count: 10, questions_done: 0,
  battle_count: 0, created_at: "2026-12-01", closed_at: null, prompt: "", skill: null, description: null, ...extra,
}) as unknown as ArenaChallenge;

const evaluation = (id: string, status: string, extra: Partial<ManagedEvaluation> = {}) =>
  ({ id, name: `My synthetic evaluation ${id}`, status, arena_id: null, ...extra }) as unknown as ManagedEvaluation;

function show() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}><MemoryRouter><YourEvaluations /></MemoryRouter></QueryClientProvider>);
}

beforeEach(() => {
  auth.isAuthenticated = true;
  auth.currentUser = { id: ME };
  assigned.known = true;
  assigned.failed = false;
  assigned.assignments = [];
  own.arenas = new Set();
});

describe("Your evaluations on Browse evaluations", () => {
  it("shows what to grade, without finished ones or the person's own, and what they created", async () => {
    assigned.assignments = [
      challenge("a"),
      challenge("b", { questions_done: 4 }),
      challenge("done", { questions_done: 10 }),
      challenge("own", { created_by: ME }),
      challenge("published-for-me"),
    ];
    own.arenas = new Set(["published-for-me"]);
    const created = vi.spyOn(contributionsApi, "createdByMe").mockResolvedValue({
      items: [
        evaluation("1", "draft", { updated_at: "2026-12-20T10:00:00Z", revision: 2 }),
        evaluation("2", "published", { updated_at: "2026-12-19T10:00:00Z", arena_id: "published-for-me" }),
        evaluation("old", "archived", { updated_at: "2026-12-21T10:00:00Z" }),
        // An older server ignores the order option: the list is sorted here too.
        evaluation("4", "draft", { updated_at: "2026-11-01T10:00:00Z" }),
        evaluation("3", "published", { updated_at: "2026-12-18T10:00:00Z" }),
      ],
      total: 5,
    } as never);
    show();
    const section = await screen.findByRole("region", { name: "Your evaluations" });
    expect(created).toHaveBeenCalled();
    const grade = within(section).getAllByRole("heading", { level: 4 }).map((heading) => heading.textContent);
    expect(grade).toEqual(["Synthetic evaluation a", "Synthetic evaluation b"]);
    expect(within(section).getByRole("link", { name: "Start grading Synthetic evaluation a" })).toHaveAttribute("href", "/arena?arena=a&start=1");
    expect(within(section).queryByRole("link", { name: "See all in Grade responses" })).not.toBeInTheDocument();
    // Three created evaluations, last changed first, without the archived one.
    const mine = within(section).getAllByRole("link", { name: /^My synthetic evaluation/ });
    expect(mine.map((link) => link.textContent)).toEqual(["My synthetic evaluation 1 · v2", "My synthetic evaluation 2", "My synthetic evaluation 3"]);
    expect(mine[0]).toHaveAttribute("href", "/studio?evaluation=1");
    expect(within(section).getAllByText("Draft")).toHaveLength(1);
    expect(within(section).getByRole("link", { name: "See all in Create and manage" })).toHaveAttribute("href", "/studio");
    // A line and a name mark where the public list starts.
    expect(screen.getByText("All evaluations")).toBeInTheDocument();
  });

  it("links to Grade responses when there are more than four to grade", async () => {
    assigned.assignments = ["a", "b", "c", "d", "e"].map((id) => challenge(id));
    vi.spyOn(contributionsApi, "createdByMe").mockResolvedValue({ items: [], total: 0 } as never);
    show();
    const section = await screen.findByRole("region", { name: "Your evaluations" });
    expect(within(section).getAllByRole("heading", { level: 4 })).toHaveLength(4);
    expect(within(section).getByRole("link", { name: "See all in Grade responses" })).toHaveAttribute("href", "/evaluate");
    expect(within(section).queryByText("Created by you")).not.toBeInTheDocument();
  });

  it("shows nothing for visitors, for people with nothing, or before the lists load", async () => {
    const created = vi.spyOn(contributionsApi, "createdByMe").mockResolvedValue({ items: [], total: 0 } as never);
    auth.isAuthenticated = false;
    auth.currentUser = null;
    const visitor = show();
    expect(visitor.container).toBeEmptyDOMElement();
    expect(created).not.toHaveBeenCalled();
    visitor.unmount();

    auth.isAuthenticated = true;
    auth.currentUser = { id: ME };
    assigned.known = false;
    assigned.assignments = [challenge("a")];
    const loading = show();
    await vi.waitFor(() => expect(created).toHaveBeenCalled());
    expect(loading.container).toBeEmptyDOMElement();
    loading.unmount();

    assigned.known = true;
    assigned.assignments = [];
    const none = show();
    await vi.waitFor(() => expect(created).toHaveBeenCalledTimes(2));
    expect(none.container).toBeEmptyDOMElement();
  });

  it("leaves out a list that failed and keeps the other", async () => {
    assigned.assignments = [challenge("a")];
    vi.spyOn(contributionsApi, "createdByMe").mockRejectedValue(new Error("Server error"));
    show();
    // After one retry, about a second later.
    const section = await screen.findByRole("region", { name: "Your evaluations" }, { timeout: 4000 });
    expect(within(section).getByText("To grade")).toBeInTheDocument();
    expect(within(section).queryByText("Created by you")).not.toBeInTheDocument();
  });
});
