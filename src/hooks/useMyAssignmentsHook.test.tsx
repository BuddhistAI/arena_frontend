import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import { useMyAssignments } from "./useMyAssignments";
import { contributionsApi } from "../api/contributions";

const ME = "auth0|5f1c0de0synthetic";
const state = vi.hoisted(() => ({ challenges: [] as unknown[] }));
vi.mock("../auth/use-auth-hook", () => ({ useAuth: () => ({ isAuthenticated: true, currentUser: { id: "auth0|5f1c0de0synthetic", email: "reader@example.org" } }) }));
vi.mock("./useUsers", () => ({ useCurrentUser: () => ({ data: { data: { role: "user" } }, isError: false }) }));
vi.mock("./useArenaChallenges", () => ({ useArenaChallenges: () => ({ data: state.challenges, isSuccess: true, isError: false }) }));

const challenge = (id: string, extra: Record<string, unknown> = {}) => ({
  id, status: "live", access: "evaluators", can_battle: true, created_by: "google-oauth2|10987synthetic",
  question_count: 5, questions_done: 0, ...extra,
});

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

beforeEach(() => {
  state.challenges = [challenge("open"), challenge("published-for-me"), challenge("mine", { created_by: ME }), challenge("done", { questions_done: 5 })];
});

describe("useMyAssignments", () => {
  it("counts nothing until the person's own list answers, then leaves their own out", async () => {
    let answer!: (value: unknown) => void;
    vi.spyOn(contributionsApi, "createdByMe").mockReturnValue(new Promise((resolve) => { answer = resolve; }) as never);
    const { result } = renderHook(() => useMyAssignments(), { wrapper });
    expect(result.current.assignments).toHaveLength(4);
    expect(result.current.toGrade).toEqual([]);
    answer({ items: [{ id: "e1", status: "published", arena_id: "published-for-me" }, { id: "e2", status: "draft", arena_id: null }], total: 2 });
    await waitFor(() => expect(result.current.toGrade.map((item) => item.id)).toEqual(["open"]));
  });

  it("still counts when that list fails, without leaving out what it would have shown", async () => {
    vi.spyOn(contributionsApi, "createdByMe").mockRejectedValue(new Error("Server error"));
    const { result } = renderHook(() => useMyAssignments(), { wrapper });
    // One retry, about a second later.
    await waitFor(() => expect(result.current.toGrade.map((item) => item.id)).toEqual(["open", "published-for-me"]), { timeout: 4000 });
  });

  it("does not ask for the person's own list when nothing is assigned", () => {
    state.challenges = [];
    const created = vi.spyOn(contributionsApi, "createdByMe");
    const { result } = renderHook(() => useMyAssignments(), { wrapper });
    expect(result.current.toGrade).toEqual([]);
    expect(created).not.toHaveBeenCalled();
  });
});
