import "../../i18n";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { ReadMoreText } from "./ReadMoreText";

// jsdom has no layout, so the tests say how tall the text and its box are.
function layout(textHeight: number, boxHeight: number) {
  vi.spyOn(Element.prototype, "scrollHeight", "get").mockReturnValue(textHeight);
  vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(boxHeight);
}

afterEach(() => vi.restoreAllMocks());

it("cuts a long description to two lines and opens and closes it", async () => {
  layout(110, 44);
  const user = userEvent.setup();
  render(<ReadMoreText text="A long description." />);
  const text = screen.getByText("A long description.");
  expect(text).toHaveClass("line-clamp-2");

  await user.click(screen.getByRole("button", { name: "Read more" }));
  expect(text).not.toHaveClass("line-clamp-2");

  await user.click(screen.getByRole("button", { name: "Read less" }));
  expect(text).toHaveClass("line-clamp-2");
  expect(screen.getByRole("button", { name: "Read more" })).toHaveAttribute("aria-expanded", "false");
});

it("offers no Read more when the whole description fits", () => {
  layout(44, 44);
  render(<ReadMoreText text="Short." />);
  expect(screen.getByText("Short.")).toBeVisible();
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
});
