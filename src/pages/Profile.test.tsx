import "../i18n";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Profile from "./Profile";
import { userApi } from "../api/user";
import { platformApi } from "../api/platform";
import { optionsFixture } from "../test/platformFixtures";
import { EMPTY_BACKGROUND } from "../types/scholar";
import type { User } from "../types/user";

const auth0 = vi.hoisted(() => ({
  isAuthenticated: true, isLoading: false, loginWithRedirect: vi.fn(),
  user: { name: "Test Scholar", email: "scholar@example.org", email_verified: false, updated_at: "2026-12-18T00:00:00Z" },
}));
vi.mock("../hooks/useAuth0", () => ({ useAuth0: () => auth0 }));
const auth = vi.hoisted(() => ({
  isAuthenticated: true, isLoading: false,
  currentUser: { id: "test-scholar", email: "scholar@example.org" },
  login: vi.fn(), getToken: vi.fn(), logout: vi.fn(), error: null,
}));
vi.mock("../auth/use-auth-hook", () => ({ useAuth: () => auth }));

function show() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}><Profile /></QueryClientProvider>);
}

beforeEach(() => {
  auth.getToken.mockResolvedValue("synthetic-test-token");
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Unexpected network call in test")));
  vi.spyOn(platformApi, "options").mockResolvedValue(optionsFixture);
  vi.spyOn(userApi, "getMyBackground").mockResolvedValue(EMPTY_BACKGROUND);
  vi.spyOn(userApi, "getCurrentUser").mockResolvedValue({
    success: true, message: "", data: { id: "test-scholar", created_at: "2025-03-04T10:00:00Z" } as User,
  });
});

describe("profile", () => {
  it("shows the person's real activity and when they joined", async () => {
    vi.spyOn(userApi, "getMyActivity").mockResolvedValue({
      votes: 1234, challenges_voted_in: 3, questions_accepted: 7, evaluations_created: 0,
    });
    show();
    const votes = (await screen.findByText("Votes cast")).closest("div")!;
    expect(within(votes).getByText("1,234")).toBeInTheDocument();
    expect(within(screen.getByText("Evaluations you voted in").closest("div")!).getByText("3")).toBeInTheDocument();
    expect(within(screen.getByText("Your questions accepted").closest("div")!).getByText("7")).toBeInTheDocument();
    expect(screen.queryByText("Best Ranking")).not.toBeInTheDocument();
    expect(await screen.findByText("Joined March 4, 2025")).toBeInTheDocument();
    expect(screen.getByText("Unverified").className).toContain("amber");
  });

  it("says when the activity cannot be loaded, with a retry", async () => {
    vi.spyOn(userApi, "getMyActivity").mockRejectedValue(new Error("HTTP error 500"));
    show();
    expect(await screen.findByText("Your activity could not be loaded.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });
});
