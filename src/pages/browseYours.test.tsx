import "../i18n";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import PlatformLeaderboards from "./PlatformLeaderboards";
import { platformApi } from "../api/platform";
import { evaluationFixture, leaderboardFixture, optionsFixture } from "../test/platformFixtures";
import { LANGUAGE_PREFERENCES_KEY } from "../components/platform/platformUtils";

const auth = vi.hoisted(() => ({ isAuthenticated: false, isLoading: false, currentUser: null, getToken: vi.fn().mockResolvedValue(null), login: vi.fn(), logout: vi.fn(), error: null }));
vi.mock("../auth/use-auth-hook", () => ({ useAuth: () => auth }));
// The section itself is tested in YourEvaluations.test.tsx; here only where it shows.
vi.mock("../components/platform/YourEvaluations", () => ({ default: () => <p>Your evaluations section</p> }));

function browse(route: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}><MemoryRouter initialEntries={[route]}><PlatformLeaderboards /></MemoryRouter></QueryClientProvider>);
}

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Unexpected network call in test")));
  vi.spyOn(platformApi, "options").mockResolvedValue(optionsFixture);
  vi.spyOn(platformApi, "evaluations").mockResolvedValue({ items: [evaluationFixture], total: 1 });
  vi.spyOn(platformApi, "discovery").mockResolvedValue({ items: [evaluationFixture], total: 1 });
  vi.spyOn(platformApi, "evaluation").mockResolvedValue(evaluationFixture);
  vi.spyOn(platformApi, "leaderboard").mockResolvedValue(leaderboardFixture);
});

describe("Browse evaluations: your evaluations first", () => {
  it("comes first while nothing is chosen or filtered", async () => {
    browse("/evaluations");
    expect(await screen.findByText("Your evaluations section")).toBeInTheDocument();
  });

  it.each(["/evaluations?method=all", "/evaluations"])("also shows on %s with a language remembered from an earlier visit", async (route) => {
    window.localStorage.setItem(LANGUAGE_PREFERENCES_KEY, JSON.stringify({ input_language: "bo", output_language: "en" }));
    browse(route);
    expect(await screen.findByText("Your evaluations section")).toBeInTheDocument();
    window.localStorage.clear();
  });

  it.each([
    "/evaluations?evaluation=test-evaluation",
    "/evaluations?task=translation",
    "/evaluations?input_language=bo",
    "/evaluations?method=human",
    "/evaluations?search=alpha",
    "/evaluations?card=test-evaluation",
    "/evaluations?page=2",
    "/leaderboards",
  ])("is hidden on %s", async (route) => {
    browse(route);
    await screen.findByRole("heading", { level: 1 });
    expect(screen.queryByText("Your evaluations section")).not.toBeInTheDocument();
  });
});
