import "../../i18n";
import i18n from "i18next";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ScholarBackgroundForm from "./ScholarBackgroundForm";
import { scholarSummary } from "./scholarSummary";
import { rememberTerms } from "../platform/termNames";
import { userApi } from "../../api/user";
import { platformApi } from "../../api/platform";
import { optionsFixture } from "../../test/platformFixtures";
import { EMPTY_BACKGROUND, type ScholarBackground } from "../../types/scholar";

const auth = vi.hoisted(() => ({
  isAuthenticated: true, isLoading: false,
  currentUser: { id: "test-scholar", email: "scholar@example.org" },
  login: vi.fn(), getToken: vi.fn(), logout: vi.fn(), error: null,
}));
vi.mock("../../auth/use-auth-hook", () => ({ useAuth: () => auth }));

function show() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(<QueryClientProvider client={client}><ScholarBackgroundForm /></QueryClientProvider>);
}

beforeEach(() => {
  auth.getToken.mockResolvedValue("synthetic-test-token");
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Unexpected network call in test")));
  vi.spyOn(platformApi, "options").mockResolvedValue(optionsFixture);
});
afterEach(async () => {
  vi.restoreAllMocks();
  await i18n.changeLanguage("en");
});

describe("scholarly background", () => {
  it("adds a school, a language and sharing, and saves them", async () => {
    const user = userEvent.setup();
    vi.spyOn(userApi, "getMyBackground").mockResolvedValue(EMPTY_BACKGROUND);
    const save = vi.spyOn(userApi, "saveMyBackground").mockImplementation(async (value) => value);
    show();

    const button = await screen.findByRole("button", { name: "Save background" });
    expect(button).toBeDisabled();
    await user.selectOptions(screen.getByLabelText("Background"), "monastic");
    await user.type(screen.getByLabelText("Title"), "Geshe");

    // A school left wholly empty is dropped; one with only its name missing blocks saving.
    await user.click(screen.getByRole("button", { name: "Add a school" }));
    await user.selectOptions(screen.getByLabelText("Tradition"), "geluk");
    await user.click(button);
    expect(screen.getByRole("alert")).toHaveTextContent("Add the name of each school, or remove it.");
    expect(save).not.toHaveBeenCalled();
    await user.type(screen.getByLabelText("Name"), "Drepung Gomang");
    await user.selectOptions(screen.getByLabelText("Type of institution"), "monastic_college");
    await user.type(screen.getByLabelText("Programme or degree"), "Geshe Lharampa");

    await user.click(screen.getByRole("button", { name: "Add a language" }));
    await user.selectOptions(screen.getByLabelText("Language"), "pali");
    await user.selectOptions(screen.getByLabelText("Level in Pāli"), "translate");
    await user.click(screen.getByLabelText("Show my background to the managers of evaluations I review"));
    expect(screen.getByText("Unsaved changes")).toBeInTheDocument();
    await user.click(button);

    await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(save.mock.calls[0][0]).toEqual({
      background: "monastic",
      title: "Geshe",
      education: [{ institution_type: "monastic_college", name: "Drepung Gomang", tradition: "geluk", degree: "Geshe Lharampa" }],
      languages: [{ language: "pali", level: "translate" }],
      expertise: [],
      public: true,
    });
    expect(await screen.findByText("Saved.")).toBeInTheDocument();
    expect(button).toBeDisabled();
  });

  it("shows the saved background and offers each language once", async () => {
    const user = userEvent.setup();
    const saved: ScholarBackground = {
      ...EMPTY_BACKGROUND,
      education: [{ institution_type: "university", name: "Sarnath CIHTS", tradition: null, degree: "Acharya" }],
      languages: [{ language: "classical_tibetan", level: "native" }],
    };
    vi.spyOn(userApi, "getMyBackground").mockResolvedValue(saved);
    show();
    expect(await screen.findByDisplayValue("Sarnath CIHTS")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Add a language" }));
    const [, second] = screen.getAllByLabelText("Language");
    expect(Array.from((second as HTMLSelectElement).options).map((option) => option.value)).not.toContain("classical_tibetan");
    await user.click(screen.getByRole("button", { name: "Remove Sarnath CIHTS" }));
    expect(screen.queryByDisplayValue("Sarnath CIHTS")).not.toBeInTheDocument();
  });

  it("is shown in the reader's language, with names as written", async () => {
    await i18n.changeLanguage("bo");
    rememberTerms({ ...optionsFixture, tag_terms: { Madhyamaka: { names: { en: "Madhyamaka", bo: "དབུ་མ།" }, can_edit: false } } });
    const lines = scholarSummary(i18n.t, {
      background: "monastic", title: "Geshe", public: true, expertise: ["Madhyamaka"],
      education: [{ institution_type: "monastic_college", name: "Drepung Gomang", tradition: "geluk", degree: "Geshe Lharampa" }],
      languages: [{ language: "sanskrit", level: "read" }],
    });
    expect(lines).toEqual([
      "Geshe · རབ་བྱུང་བ། (གྲྭ་པའམ་ཨ་ནི།)",
      "Drepung Gomang (Geshe Lharampa, དགེ་ལུགས།)",
      "སྐད་ཡིག ལེགས་སྦྱར། (ཀློག་ཐུབ།)",
      "མཁས་ཁོངས། དབུ་མ།",
    ]);
  });
});
