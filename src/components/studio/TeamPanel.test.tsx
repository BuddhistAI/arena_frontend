import "../../i18n";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { contributionsApi } from "../../api/contributions";
import type { ManagedEvaluation } from "../../types/contributions";
import TeamPanel from "./TeamPanel";

vi.mock("../../auth/use-auth-hook", () => ({
  useAuth: () => ({ currentUser: { id: "owner" } }),
}));
vi.mock("../../api/contributions", () => ({
  contributionsApi: {
    members: vi.fn(),
    addMember: vi.fn(),
    removeMember: vi.fn(),
    uploadMemberPhoto: vi.fn(),
    removeMemberPhoto: vi.fn(),
  },
}));

const evaluation = {
  id: "eval-1",
  methods: ["human"],
  participant_access: "team",
  status: "published",
  result_visibility: "public",
} as unknown as ManagedEvaluation;

const api = vi.mocked(contributionsApi);

const renderPanel = (test = evaluation) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <TeamPanel evaluation={test} />
    </QueryClientProvider>,
  );

const row = (name: string) => screen.getByText(name).closest("li") as HTMLElement;

beforeEach(() => vi.resetAllMocks());

it("shows an uploaded photo and offers to add one only where it is missing", async () => {
  api.members.mockResolvedValue([
    { user_id: "auth0|a", username: "tenzin", photo_url: "https://cdn.example/a.webp", can_change_photo: true },
    { user_id: "auth0|b", username: "dolma", photo_url: null, can_change_photo: true },
    { user_id: "auth0|c", username: "pema", photo_url: "https://cdn.example/c.webp", can_change_photo: false },
  ]);
  renderPanel();
  await screen.findByText("tenzin");

  expect(row("tenzin").querySelector("img")?.getAttribute("src")).toBe("https://cdn.example/a.webp");
  expect(within(row("tenzin")).getByText("Change photo")).toBeTruthy();
  expect(within(row("dolma")).getByText("Add photo")).toBeTruthy();
  expect(row("dolma").querySelector("img")).toBeNull();
  // Someone else set pema's photo: shown, but not changeable here.
  expect(row("pema").querySelector("img")).not.toBeNull();
  expect(within(row("pema")).queryByText(/photo/i)).toBeNull();
});

it("uploads a chosen image for the reviewer and refuses other file types", async () => {
  const user = userEvent.setup({ applyAccept: false });
  api.members.mockResolvedValue([
    { user_id: "auth0|b", username: "dolma", photo_url: null, can_change_photo: true },
  ]);
  api.uploadMemberPhoto.mockResolvedValue({ photo_url: "https://cdn.example/b.webp" });
  renderPanel();
  await screen.findByText("dolma");
  const input = row("dolma").querySelector('input[type="file"]') as HTMLInputElement;

  await user.upload(input, new File(["gif"], "x.gif", { type: "image/gif" }));
  expect(await screen.findByText("Use a JPEG, PNG or WebP image.")).toBeTruthy();
  expect(api.uploadMemberPhoto).not.toHaveBeenCalled();

  const photo = new File(["png"], "dolma.png", { type: "image/png" });
  await user.upload(input, photo);
  await waitFor(() =>
    expect(api.uploadMemberPhoto).toHaveBeenCalledWith("eval-1", "auth0|b", photo),
  );
  await waitFor(() => expect(api.members).toHaveBeenCalledTimes(2));
});

it("points out a missing photo right after assigning a reviewer", async () => {
  const user = userEvent.setup();
  const added = { user_id: "auth0|n", username: "norbu", photo_url: null, can_change_photo: true };
  api.members.mockResolvedValueOnce([]).mockResolvedValue([added]);
  api.addMember.mockResolvedValue({ items: [added] });
  renderPanel();
  await screen.findByText("No graders assigned yet");

  await user.type(screen.getByLabelText("Username or email"), "norbu");
  await user.click(screen.getByText("Assign grader"));

  expect(await screen.findByText(/No photo yet/)).toBeTruthy();
  expect(within(row("norbu")).getByText("Add photo")).toBeTruthy();
});

it("invites people to send answers, not to grade, when a program grades", async () => {
  api.members.mockResolvedValue([]);
  renderPanel({ ...evaluation, methods: ["script"] });
  expect(await screen.findByText("Nobody is invited yet")).toBeVisible();
  expect(screen.getByRole("heading", { name: "Invite people to send answers" })).toBeVisible();
  expect(screen.getByRole("button", { name: "Invite" })).toBeVisible();
  expect(document.body).not.toHaveTextContent(/grader/i);
});
