import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ErrorNotice } from "./ErrorNotice";

describe("ErrorNotice", () => {
  it("says what failed and retries on request", async () => {
    const retry = vi.fn();
    render(<ErrorNotice title="Evaluations could not be loaded" message="The server is not responding." onRetry={retry} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Evaluations could not be loaded");
    expect(screen.getByText("The server is not responding.")).toBeVisible();
    await userEvent.setup().click(screen.getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it("offers no retry when there is nothing to retry", () => {
    render(<ErrorNotice title="Submission not found" />);
    expect(screen.queryByRole("button")).toBeNull();
  });
});
