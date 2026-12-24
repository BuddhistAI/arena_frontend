import type { GradeNote } from "../../types/papers";
import { csvCell } from "../platform/platformUtils";

/** One row for every note, and one for a grade without notes. */
export function notesCsv(notes: GradeNote[]): string {
  const rows = notes.flatMap((grade) => {
    const about = [grade.input, grade.answer, grade.text, grade.person, grade.verdict, grade.score];
    const words = grade.marks.map((mark) => [...about, mark.quote, mark.note]);
    return grade.note || !words.length ? [[...about, "", grade.note], ...words] : words;
  });
  return [["question", "answer", "answer_text", "graded_by", "verdict", "score", "words", "note"], ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
}

export function download(name: string, csv: string) {
  const url = URL.createObjectURL(new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
