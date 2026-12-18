import "../i18n";
import { MemoryRouter } from "react-router-dom";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import type { ReactNode } from "react";
import About from "./About";
import Partners from "./Partners";
import TestSets from "./TestSets";
import { EXAM_PAPERS, LINEAGES, PARTNERS, TEST_SETS } from "../data/testSets";

const page = (children: ReactNode, route = "/") =>
  render(<MemoryRouter initialEntries={[route]}>{children}</MemoryRouter>);

describe("About page", () => {
  it("leads with the mission and links to the two doors", () => {
    page(<About />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/Make AI more reliable for Buddhists/);
    expect(screen.getAllByRole("link", { name: "Find the best AI" })[0]).toHaveAttribute("href", "/find");
    expect(screen.getByRole("link", { name: "For monasteries and scholars" })).toHaveAttribute("href", "#examiners");
  });
});

describe("Partners page", () => {
  it("lists the partners from the knowledge base, each with its roles", () => {
    page(<Partners />);
    for (const partner of PARTNERS)
      expect(screen.getByRole("heading", { name: partner.name })).toBeInTheDocument();
    expect(screen.queryByText(/OpenPecha/)).not.toBeInTheDocument();
    expect(screen.getAllByText("Funding or compute").length).toBeGreaterThan(0);
  });
});

describe("Test sets page", () => {
  it("shows every test set and filters by kind", async () => {
    page(<TestSets />, "/resources/test-sets");
    expect(screen.getByText(`${TEST_SETS.length} test sets`)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Exam papers", pressed: false }));
    const count = TEST_SETS.filter((set) => set.kind === "exam-papers").length;
    expect(screen.getByText(`${count} test sets`)).toBeInTheDocument();
  });

  it("lists exam papers by lineage", async () => {
    page(<TestSets />, "/resources/test-sets");
    const table = screen.getByRole("table");
    expect(within(table).getAllByRole("row")).toHaveLength(12 + 1);
    expect(screen.getByRole("button", { name: `Show all ${EXAM_PAPERS.length} papers` })).toBeInTheDocument();
    const { lineage, count } = LINEAGES[LINEAGES.length - 1];
    await userEvent.click(screen.getByRole("button", { name: new RegExp(lineage) }));
    expect(within(table).getAllByRole("row")).toHaveLength(Math.min(count, 12) + 1);
  });
});
