import "../i18n";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { userApi } from "../api/user";
import ProfilePhoto from "./ProfilePhoto";

vi.mock("../api/user", () => ({
  userApi: { uploadMyPhoto: vi.fn(), removeMyPhoto: vi.fn() },
}));

const api = vi.mocked(userApi);

const renderPhoto = (photoUrl?: string | null) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ProfilePhoto photoUrl={photoUrl} name="Dolma" />
    </QueryClientProvider>,
  );

beforeEach(() => vi.resetAllMocks());

it("offers to add a photo when there is none, never showing another picture", async () => {
  const user = userEvent.setup({ applyAccept: false });
  api.uploadMyPhoto.mockResolvedValue({ photo_url: "https://cdn.example/me.webp" });
  const { container } = renderPhoto(null);
  expect(container.querySelector("img")).toBeNull();
  expect(screen.queryByText("Remove photo")).toBeNull();

  const input = container.querySelector('input[type="file"]') as HTMLInputElement;
  await user.upload(input, new File(["x".repeat(10)], "big.gif", { type: "image/gif" }));
  expect(await screen.findByText("Use a JPEG, PNG or WebP image.")).toBeTruthy();

  const photo = new File(["png"], "me.png", { type: "image/png" });
  await user.click(screen.getByText("Add photo"));
  await user.upload(input, photo);
  await waitFor(() => expect(api.uploadMyPhoto).toHaveBeenCalledWith(photo));
});

it("shows the uploaded photo and lets the person remove it", async () => {
  const user = userEvent.setup();
  api.removeMyPhoto.mockResolvedValue(undefined);
  const { container } = renderPhoto("https://cdn.example/me.webp");
  expect(container.querySelector("img")?.getAttribute("src")).toBe("https://cdn.example/me.webp");
  expect(screen.getByText("Change photo")).toBeTruthy();
  await user.click(screen.getByText("Remove photo"));
  await waitFor(() => expect(api.removeMyPhoto).toHaveBeenCalled());
});
