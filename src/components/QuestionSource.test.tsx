import { useState } from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it } from "vitest";
import i18n from "../i18n";
import { QuestionDetailsChips, SourceDetailsSummary } from "./QuestionSource";
import SourceDetailsFields from "./studio/SourceDetailsFields";
import QuestionDetailsFields from "./studio/QuestionDetailsFields";
import { compactQuestionDetails, compactSourceDetails, type QuestionDetailsInput } from "./studio/questionSource";
import type { SourceDetails } from "../types/platform";

beforeEach(async () => {
  await i18n.changeLanguage("en");
});

it("summarizes the filled-in source fields and the notes for voters, as typed", () => {
  render(<SourceDetailsSummary details={{ tradition: "དགེ་ལུགས།", college: "སྒོ་མང་།", voter_notes: "Follow Gomang's textbooks." }} />);
  const summary = within(screen.getByRole("region", { name: "About these questions" }));
  expect(summary.getByText("Tradition")).toBeVisible();
  expect(summary.getByText("དགེ་ལུགས།")).toBeVisible();
  expect(summary.getByText("College")).toBeVisible();
  expect(summary.queryByText("Monastery")).not.toBeInTheDocument();
  expect(summary.getByText("Follow Gomang's textbooks.")).toBeVisible();
});

it("shows nothing without source details", () => {
  const { container } = render(<SourceDetailsSummary details={null} />);
  expect(container).toBeEmptyDOMElement();
});

it("labels source fields in the UI language", async () => {
  await i18n.changeLanguage("bo");
  render(<SourceDetailsSummary details={{ monastery: "འབྲས་སྤུངས།" }} />);
  expect(screen.getByText("དགོན་པ།")).toBeVisible();
});

it("keeps difficulty and marks for managers only", () => {
  const details = { topic: "Two truths", difficulty: "hard" as const, marks: 10 };
  const { rerender } = render(<QuestionDetailsChips details={details} />);
  expect(screen.getByText("Two truths")).toBeVisible();
  expect(screen.queryByText("Hard")).not.toBeInTheDocument();
  rerender(<QuestionDetailsChips details={details} showPrivate />);
  expect(screen.getByText("Hard")).toBeVisible();
  expect(screen.getByText("10")).toBeVisible();
});

it("sends only the filled-in, trimmed source fields, or null", () => {
  expect(compactSourceDetails({ tradition: " Geluk ", college: "  ", monastery: "" })).toEqual({ tradition: "Geluk" });
  expect(compactSourceDetails({ college: " " })).toBeNull();
});

it("sends only the filled-in question details, with marks as a number", () => {
  expect(compactQuestionDetails({ topic: " Emptiness ", marks: "7.5", text_reference: "" })).toEqual({ topic: "Emptiness", marks: 7.5 });
  expect(compactQuestionDetails({ marks: "" })).toBeUndefined();
});

function SourceForm({ onValue }: { onValue: (value: SourceDetails) => void }) {
  const [value, setValue] = useState<SourceDetails>({});
  return <SourceDetailsFields value={value} onChange={(next) => { setValue(next); onValue(next); }} />;
}

it("edits every source field by its label", async () => {
  let latest: SourceDetails = {};
  render(<SourceForm onValue={(value) => { latest = value; }} />);
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Monastery"), "Drepung");
  await user.type(screen.getByLabelText("Notes for graders"), "Follow Gomang.");
  expect(latest).toEqual({ monastery: "Drepung", voter_notes: "Follow Gomang." });
  // The exam's details wait behind one button.
  expect(screen.getByLabelText("Permission")).not.toBeVisible();
  await user.click(screen.getByRole("button", { name: "More source details" }));
  for (const label of ["Tradition", "College", "Textbook tradition", "Subject", "Class or year", "Texts covered",
    "Exam type", "Compiled by", "Year", "Permission"]) {
    expect(screen.getByLabelText(label)).toBeVisible();
  }
});

function DetailsForm({ onValue }: { onValue: (value: QuestionDetailsInput) => void }) {
  const [value, setValue] = useState<QuestionDetailsInput>({});
  return <QuestionDetailsFields value={value} onChange={(next) => { setValue(next); onValue(next); }} />;
}

it("picks a question type and difficulty from translated choices", async () => {
  let latest: QuestionDetailsInput = {};
  render(<DetailsForm onValue={(value) => { latest = value; }} />);
  const user = userEvent.setup();
  await user.click(screen.getByText("Question details (optional)"));
  await user.selectOptions(screen.getByLabelText("Question type"), "Debate");
  await user.selectOptions(screen.getByLabelText("Difficulty"), "Hard");
  await user.type(screen.getByLabelText("Marks"), "10");
  expect(compactQuestionDetails(latest)).toEqual({ question_type: "debate", difficulty: "hard", marks: 10 });
});
