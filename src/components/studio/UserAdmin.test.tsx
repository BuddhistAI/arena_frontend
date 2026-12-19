import "../../i18n";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { arenaRequest } from "../../api/arenaRequest";
import { UserAdmin } from "./UserAdmin";

vi.mock("../../auth/use-auth-hook", () => ({
  useAuth: () => ({ currentUser: { id: "staff" } }),
}));
vi.mock("../../api/arenaRequest", () => ({ arenaRequest: vi.fn() }));

it("confirms budget access separately from staff rights and protects the signed-in admin", async () => {
  const user = userEvent.setup();
  const account = {
    id: "member",
    email: "member@example.org",
    username: "member",
    role: "user",
    in_house: false,
    is_self: false,
  };
  const staff = {
    ...account,
    id: "staff",
    email: "staff@example.org",
    username: "staff",
    role: "admin",
    is_self: true,
  };
  const api = vi.mocked(arenaRequest);
  api.mockResolvedValue({
    items: [account, staff],
    total: 2,
    member_count: 0,
    usd: 100,
    credits: 3,
  });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <UserAdmin />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  await screen.findByText("staff (you)");
  expect(screen.queryByText("Remove admin")).toBeNull();
  expect(screen.getAllByText("Block account")).toHaveLength(1);
  await user.click(screen.getByText("Make admin"));
  await user.click(screen.getByText("Cancel"));
  expect(api).toHaveBeenCalledTimes(1);
  await user.click(screen.getAllByText("Grant budget access")[0]);
  // The confirming button names the change it makes.
  await user.click(within(screen.getByRole("group", { name: "Confirm access change" })).getByRole("button", { name: "Grant budget access" }));
  await waitFor(() =>
    expect(api).toHaveBeenCalledWith("/platform/funding/admin/users", {
      method: "POST",
      body: JSON.stringify({ user_id: "member", action: "grant" }),
    }),
  );
});
