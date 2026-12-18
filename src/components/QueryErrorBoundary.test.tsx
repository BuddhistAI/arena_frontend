import "../i18n";
import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { QueryErrorBoundary } from "./QueryErrorBoundary";

function Page({ broken }: { broken: boolean }) {
  if (broken) throw new Error("Broken page");
  return <p>Working page</p>;
}

it("contains a crash and recovers when the reset key changes", () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const view = (path: string, broken: boolean) => <>
    <nav>Navigation</nav>
    <QueryErrorBoundary resetKey={path}><Page broken={broken} /></QueryErrorBoundary>
  </>;
  const { rerender } = render(view("/broken", true));
  expect(screen.getByText("Navigation")).toBeVisible();
  expect(screen.getByText("Something went wrong")).toBeVisible();

  rerender(view("/working", false));
  expect(screen.getByText("Working page")).toBeVisible();
  expect(screen.queryByText("Something went wrong")).not.toBeInTheDocument();
});
