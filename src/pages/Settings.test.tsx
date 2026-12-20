import "../i18n";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import Settings from "./Settings";

const users = vi.hoisted(() => ({
  webSearch: true as boolean | undefined,
  mutate: vi.fn(),
}));
vi.mock("../hooks/useUsers", () => ({
  useCurrentUser: () => ({
    data: { data: { username: "tenzin", web_search: users.webSearch } },
    isLoading: false,
  }),
  useUpdateUserProfile: () => ({ mutate: users.mutate, reset: vi.fn(), isPending: false, error: null }),
}));
vi.mock("../hooks/useAuth0", () => ({
  useAuth0: () => ({ user: { name: "Tenzin", email: "tenzin@example.org" }, logout: vi.fn() }),
}));
vi.mock("../components/ProtectedRoute", () => ({
  default: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

function settingsPage() {
  const client = new QueryClient();
  return render(
    <QueryClientProvider client={client}>
      <Settings />
    </QueryClientProvider>
  );
}

describe("Settings: web search", () => {
  beforeEach(() => {
    users.webSearch = true;
    users.mutate.mockReset();
  });

  it("shows web search on by default", () => {
    settingsPage();
    expect(screen.getByRole("switch", { name: "Web search" })).toHaveAttribute("aria-checked", "true");
  });

  it("turns web search off when the switch is pressed", async () => {
    const user = userEvent.setup();
    settingsPage();

    await user.click(screen.getByRole("switch", { name: "Web search" }));

    expect(users.mutate).toHaveBeenCalledWith({ web_search: false }, expect.anything());
  });

  it("turns web search back on for a user who turned it off", async () => {
    users.webSearch = false;
    const user = userEvent.setup();
    settingsPage();

    const toggle = screen.getByRole("switch", { name: "Web search" });
    expect(toggle).toHaveAttribute("aria-checked", "false");
    await user.click(toggle);

    expect(users.mutate).toHaveBeenCalledWith({ web_search: true }, expect.anything());
  });

  it("shows no switch until the profile has loaded", () => {
    users.webSearch = undefined;
    settingsPage();
    expect(screen.queryByRole("switch", { name: "Web search" })).toBeNull();
  });
});
