import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import "../../i18n";
import type { BattleAdminView } from "../../types/battle";
import BattleDetail from "./BattleDetail";

const side = (harness: string, script_calls?: number) => ({
  id: harness, display_name: harness,
  configuration: { model_id: "test/one", harness, skill_name: null, package_hash: null, script_calls },
});
const battle: BattleAdminView = {
  id: "battle", arena_challenge_id: "arena", question_id: null, question_number: null, input_text: "Text", source_text: null,
  status: "ready", output_a: "Answer A", output_b: "Answer B", output_translation: null, output_a_translated: null,
  output_b_translated: null, model_a: side("scripts-v1", 1), model_b: side("direct-v1"), result: null, note: null,
  created_at: "2026-12-16T08:00:00", voted_at: null, user_id: "user", evaluator_name: null, error_message: null,
  output_translation_error: null, usage_a: null, usage_b: null, script_runs_b: [],
  script_runs_a: [{ script: "scripts/check.py", input: "my draft", stdout: "RESULT: PASS", stderr: "", exit_code: 0,
    timed_out: false, truncated: false, refused: null }],
};

it("shows admins what the side with scripts ran, and nothing for the raw model", () => {
  render(<BattleDetail battle={battle} evaluator="Tenzin" position={1} count={1} onPrevious={null} onNext={null} onBack={vi.fn()} />);
  expect(screen.getByText("Ran 1 script")).toBeTruthy();
  expect(screen.getByText("scripts/check.py").parentElement?.textContent).toContain("exit code 0");
  expect(screen.getByText("my draft")).toBeTruthy();
  expect(screen.getByText("RESULT: PASS")).toBeTruthy();
  expect(screen.queryByText("Ran no scripts")).toBeNull();
});

it("shows admins the evaluator's notes to read, with what a later edit replaced", async () => {
  const note = {
    id: "n1", side: "b" as const, version: "original" as const, start_offset: 0, end_offset: 6, quote: "Answer",
    comment: "Second thought.", comment_before_edit: "Blind opinion.", edited_after_battle: true,
    created_at: "2026-12-16T08:00:00", updated_at: "2026-12-16T09:00:00",
  };
  const { container } = render(<BattleDetail battle={{ ...battle, response_notes: [note] }} evaluator="Tenzin" position={1} count={1} onPrevious={null} onNext={null} onBack={vi.fn()} />);
  expect([...container.querySelectorAll("mark")].map((mark) => mark.textContent)).toEqual(["Answer"]);
  const notes = screen.getByRole("list", { name: "Notes on Response B (1)" });
  expect(notes.textContent).toContain("Second thought.");
  expect(notes.textContent).toContain("Blind opinion.");
  fireEvent.click(container.querySelector("mark")!);
  expect(screen.getByRole("dialog", { name: "Note on Response B" })).toBeTruthy();
  expect(screen.queryByRole("textbox")).toBeNull();
});
