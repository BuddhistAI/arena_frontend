import "../i18n";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Submission from "./Submission";
import { contributionsApi } from "../api/contributions";

const submit = vi.hoisted(() => vi.fn());
const challenge = vi.hoisted((): Record<string, unknown> => ({ id: "ocr-test", title: "Synthetic OCR test", description: "", status: "active", dataset_download_url: "/challenges/ocr-test/download/dataset" }));
const request = vi.hoisted(() => vi.fn());
vi.mock("../api/arenaRequest", async (original) => ({ ...await original<object>(), arenaRequest: request }));
vi.mock("../auth/use-auth-hook", () => ({ useAuth: () => ({ isAuthenticated: true, login: vi.fn() }) }));
vi.mock("../hooks/useUsers", () => ({ useCurrentUser: () => ({ data: { data: { username: "builder" } } }) }));
vi.mock("../components/use-toast", () => ({ useToast: () => ({ success: vi.fn() }) }));
vi.mock("../hooks/useChallenges", () => ({
  useChallenge: () => ({ data: { data: challenge }, isLoading: false, error: null, refetch: vi.fn() }),
  useSubmitToChallenge: () => ({ mutateAsync: submit, isPending: false }),
  useUserSubmissions: () => ({ data: { data: [] } }),
}));

beforeEach(() => {
  submit.mockReset().mockResolvedValue({});
  request.mockReset();
  delete challenge.evaluation_id;
  vi.spyOn(contributionsApi, "availableModels").mockResolvedValue({ models: [{ id: "test/listed", name: "Listed model", provider: "OpenRouter", released_at: "2026-01-01T00:00:00", prompt_price_per_million: "1", completion_price_per_million: "1" }] } as never);
});

function page() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={["/submit/ocr-test"]}>
        <Routes><Route path="/submit/:challengeId" element={<Submission />} /></Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("Send answers", () => {
  it("takes the answers of a person's own model, which is not in the list of models", async () => {
    const user = userEvent.setup();
    const { container } = page();
    await user.type(screen.getByLabelText(/^Model name/), "My own OCR model");
    await user.type(screen.getByLabelText(/^Description/), "Trained on woodblock prints.");
    const file = new File(['{"id":"1","prediction":"ka"}'], "answers.jsonl");
    fireEvent.change(container.querySelector<HTMLInputElement>('input[type="file"][accept*="jsonl"]')!, { target: { files: [file] } });
    const button = container.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    await waitFor(() => expect(button).toBeEnabled());
    await user.click(button);
    expect(submit).toHaveBeenCalledWith(expect.objectContaining({ type: "model", name: "My own OCR model", execution_model: undefined }));
  });

  it("sends the listed model that made the answers, when one is chosen", async () => {
    const user = userEvent.setup();
    const { container } = page();
    await user.type(screen.getByLabelText(/^Model name/), "A model");
    await user.type(screen.getByLabelText(/^Description/), "Text.");
    fireEvent.change(container.querySelector<HTMLInputElement>('input[type="file"][accept*="jsonl"]')!, { target: { files: [new File(["{}"], "answers.jsonl")] } });
    await user.type(container.querySelector<HTMLInputElement>("#execution-model")!, "listed");
    await user.click(await screen.findByRole("option", { name: /Listed model/ }));
    await user.click(container.querySelector<HTMLButtonElement>('button[type="submit"]')!);
    expect(submit).toHaveBeenCalledWith(expect.objectContaining({ name: "A model", execution_model: "test/listed" }));
  });

  it("downloads the files with the person's sign-in, and says when that fails", async () => {
    const user = userEvent.setup();
    request.mockRejectedValue(new Error("Evaluation not found or not shared with you."));
    page();
    await user.click(screen.getByRole("button", { name: "Download dataset" }));
    expect(request).toHaveBeenCalledWith("/challenges/ocr-test/download/dataset/link", {}, { signedIn: true });
    expect(await screen.findByRole("alert")).toHaveTextContent("Evaluation not found or not shared with you.");
  });

  it("promises a public repo only where there is one", () => {
    const { unmount } = page();
    expect(screen.getByText(/public Test Repo/)).toBeVisible();
    unmount();
    challenge.evaluation_id = "test-1";
    page();
    expect(screen.queryByText(/public Test Repo/)).toBeNull();
    expect(screen.getByText(/Your answers appear in the results as @builder/)).toBeVisible();
  });
});
