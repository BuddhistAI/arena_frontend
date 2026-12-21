import "../i18n";
import i18n from "i18next";
import { MemoryRouter } from "react-router-dom";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import TopNav from "./TopNav";

const auth0 = vi.hoisted(() => ({
  isAuthenticated: false,
  isLoading: false,
  user: undefined as { name?: string; email?: string } | undefined,
  loginWithRedirect: vi.fn(),
  logout: vi.fn(),
}));
const me = vi.hoisted(() => ({ data: undefined as { data: Record<string, string> } | undefined }));
vi.mock("../hooks/useAuth0", () => ({ useAuth0: () => auth0 }));
vi.mock("../hooks/useUsers", () => ({ useCurrentUser: () => me }));
vi.mock("../hooks/useMyAssignments", () => ({ useMyAssignments: () => ({ known: true, failed: false, isAdmin: false, assignments: [], toGrade: [], email: null }) }));
vi.mock("../hooks/useCommunity", () => ({ useInboxSummary: () => ({ data: undefined }) }));

const header = () => render(<MemoryRouter initialEntries={["/"]}><TopNav /></MemoryRouter>);

beforeEach(() => {
  auth0.isAuthenticated = false;
  auth0.user = undefined;
  me.data = undefined;
  localStorage.removeItem("app-theme");
});
afterEach(async () => {
  await i18n.changeLanguage("en");
});

describe("Header: language and appearance", () => {
  it("shows a globe button with the language, and one menu for language and appearance", async () => {
    const user = userEvent.setup();
    header();
    const button = screen.getByRole("button", { name: /^Language and appearance/ });
    expect(button).toHaveAccessibleName("Language and appearance: English (EN)");
    expect(button).toHaveAttribute("aria-expanded", "false");
    await user.click(button);
    const menu = screen.getByRole("menu", { name: "Language and appearance" });
    const languages = within(within(menu).getByRole("group", { name: "Language" })).getAllByRole("menuitemradio");
    expect(languages.map((item) => item.textContent)).toEqual([
      "English", "བོད་ཡིགTibetan", "简体中文Chinese (Simplified)", "繁體中文Chinese (Traditional)",
    ]);
    // Each name is marked with its own language, so it gets the right font.
    expect(within(languages[1]).getByText("བོད་ཡིག")).toHaveAttribute("lang", "bo");
    expect(languages[0]).toHaveAttribute("aria-checked", "true");
    expect(languages[0]).toHaveFocus();
    const looks = within(within(menu).getByRole("group", { name: "Appearance" })).getAllByRole("menuitemradio");
    expect(looks.map((item) => item.textContent)).toEqual(["Same as device", "Light", "Dark"]);
    expect(looks[0]).toHaveAttribute("aria-checked", "true");
  });

  it("changes the language with the keyboard, closes, and gives focus back", async () => {
    const user = userEvent.setup();
    header();
    await user.click(screen.getByRole("button", { name: /^Language and appearance/ }));
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("menuitemradio", { name: /Tibetan/ })).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(i18n.language).toBe("bo");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    const button = screen.getByRole("button", { name: /བོད་ཡིག/ });
    expect(button).toHaveFocus();
    expect(button).toHaveAccessibleName("སྐད་ཡིག་དང་ཕྱི་ཚུལ།: བོད་ཡིག (བོད)");
  });

  it("closes when Tab leaves the menu", async () => {
    const user = userEvent.setup();
    header();
    const button = screen.getByRole("button", { name: /^Language and appearance/ });
    await user.click(button);
    expect(screen.getByRole("menuitemradio", { name: "English" })).toHaveFocus();
    await user.tab();
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    // Focus moves on from the globe button to what comes next in the header.
    expect(screen.getByRole("button", { name: "Sign in" })).toHaveFocus();
  });

  it("keeps the header menu, the phone menu and other tabs in step", async () => {
    const user = userEvent.setup();
    header();
    await user.click(screen.getByRole("button", { name: /^Language and appearance/ }));
    await user.click(screen.getByRole("menuitemradio", { name: "Dark" }));
    await user.click(screen.getByRole("button", { name: "Menu" }));
    const looks = within(screen.getByRole("dialog")).getByRole("group", { name: "Appearance" });
    expect(within(looks).getByRole("button", { name: "Dark" })).toHaveAttribute("aria-pressed", "true");
    // Another tab of the site chose Light.
    localStorage.setItem("app-theme", "light");
    act(() => { window.dispatchEvent(new StorageEvent("storage", { key: "app-theme" })); });
    expect(within(looks).getByRole("button", { name: "Light" })).toHaveAttribute("aria-pressed", "true");
    expect(document.documentElement).toHaveClass("light");
    await user.click(within(looks).getByRole("button", { name: "Same as device" }));
  });

  it("changes the appearance, and Escape closes the menu", async () => {
    const user = userEvent.setup();
    header();
    const button = screen.getByRole("button", { name: /^Language and appearance/ });
    await user.click(button);
    await user.click(screen.getByRole("menuitemradio", { name: "Dark" }));
    expect(document.documentElement).toHaveClass("dark");
    expect(localStorage.getItem("app-theme")).toBe("dark");
    await user.click(button);
    expect(screen.getByRole("menuitemradio", { name: "Dark" })).toHaveAttribute("aria-checked", "true");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(button).toHaveFocus();
    await user.click(button);
    await user.click(screen.getByRole("menuitemradio", { name: "Same as device" }));
  });

  it("offers the same choices as buttons in the phone menu", async () => {
    const user = userEvent.setup();
    header();
    await user.click(screen.getByRole("button", { name: "Menu" }));
    const dialog = screen.getByRole("dialog", { name: "Menu" });
    const languages = within(dialog).getByRole("group", { name: "Language" });
    expect(within(languages).getByRole("button", { name: "English" })).toHaveAttribute("aria-pressed", "true");
    // Each button also gives the English name, for a helper who cannot read the script.
    expect(within(languages).getByRole("button", { name: /^བོད་ཡིག/ })).toHaveTextContent("Tibetan");
    await user.click(within(languages).getByRole("button", { name: /^简体中文/ }));
    expect(i18n.language).toBe("zh-Hans");
    const looks = within(dialog).getByRole("group", { name: "外观" });
    expect(within(looks).getByRole("button", { name: "跟随系统" })).toHaveAttribute("aria-pressed", "true");
    await user.click(within(looks).getByRole("button", { name: "深色" }));
    expect(within(looks).getByRole("button", { name: "深色" })).toHaveAttribute("aria-pressed", "true");
    await user.click(within(looks).getByRole("button", { name: "跟随系统" }));
  });
});

describe("Header: account menu", () => {
  it("starts with the name and email, and ends with Sign out", async () => {
    const user = userEvent.setup();
    auth0.isAuthenticated = true;
    auth0.user = { name: "Test Reader", email: "reader@example.org" };
    me.data = { data: { id: "u1", name: "Test Reader", email: "reader@example.org", role: "user" } };
    header();
    await user.click(screen.getByRole("button", { name: "Test Reader" }));
    const links = screen.getAllByRole("link").map((link) => link.textContent);
    // The same names as the Evaluations tabs.
    expect(links).toEqual(expect.arrayContaining(["Profile", "Create and manage", "Grade responses", "Settings"]));
    expect(screen.getByText("reader@example.org")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Sign out" }));
    expect(auth0.logout).toHaveBeenCalled();
  });

  it("shows the email once when the person has no other name", async () => {
    const user = userEvent.setup();
    auth0.isAuthenticated = true;
    auth0.user = { name: "", email: "reader@example.org" };
    me.data = { data: { id: "u1", name: "", email: "reader@example.org", role: "user" } };
    header();
    await user.click(screen.getByRole("button", { name: "reader@example.org" }));
    expect(screen.getAllByText("reader@example.org")).toHaveLength(2); // the button and the menu top
  });
});
