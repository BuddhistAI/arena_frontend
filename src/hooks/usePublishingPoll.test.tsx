import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { useUserSubmissions } from "./useChallenges";

const list = vi.hoisted(() => vi.fn());
vi.mock("../api/challenge", async (original) => ({
  ...await original<object>(), challengeApi: { getUserSubmissions: list },
}));

afterEach(() => vi.useRealTimers());

it.each([[null, true], ["test-1", false]])("waits for GitHub only where a repo exists (test: %s)", async (evaluation_id, polls) => {
  vi.useFakeTimers();
  list.mockReset().mockResolvedValue({ data: [{ id: "s", status: "completed", sync_status: "pending", evaluation_id }] });
  const client = new QueryClient();
  renderHook(() => useUserSubmissions(), {
    wrapper: ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
  });
  await act(() => vi.advanceTimersByTimeAsync(20_000));
  expect(list.mock.calls.length > 1).toBe(polls);
});
