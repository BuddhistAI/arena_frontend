import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import "../../i18n";
import { InfoTip } from "./InfoTip";

const show = () => {
  render(<><InfoTip about="Top performance">The most right answers.</InfoTip><p>Elsewhere</p></>);
  return { button: screen.getByRole("button", { name: "More about: Top performance" }), text: screen.getByText("The most right answers.") };
};

it("opens on hover, stays while the pointer is on its text, and closes after", async () => {
  const { button, text } = show();
  expect(text).not.toBeVisible();
  await userEvent.hover(button);
  expect(text).toBeVisible();
  await userEvent.hover(text);
  await new Promise((resolve) => setTimeout(resolve, 250));
  expect(text).toBeVisible();
  await userEvent.unhover(text);
  await waitFor(() => expect(text).not.toBeVisible());
});

it("opens and closes by tap, and closes with a tap elsewhere", async () => {
  const { button, text } = show();
  const user = userEvent.setup();
  const tap = (target: Element) => user.pointer({ keys: "[TouchA]", target });
  await tap(button);
  expect(button).toHaveAttribute("aria-expanded", "true");
  expect(text).toBeVisible();
  await tap(button);
  expect(text).not.toBeVisible();
  await tap(button);
  await tap(screen.getByText("Elsewhere"));
  expect(text).not.toBeVisible();
});

it("is read out with its button, and closes with Escape", async () => {
  const { button, text } = show();
  expect(button).toHaveAccessibleDescription("The most right answers.");
  await userEvent.click(button);
  expect(text).toBeVisible();
  await userEvent.keyboard("{Escape}");
  expect(text).not.toBeVisible();
});
