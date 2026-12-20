import { describe, expect, it } from "vitest";
import { missingReferences, parsePastedPairs, parseQuestionFile, rowsToJsonl, sampleFile } from "./questionRows";

describe("reading questions with reference answers", () => {
  it("reads two pasted spreadsheet columns, with quoted line breaks and a header row", () => {
    const rows = parsePastedPairs('Question\tAnswer\nWhat is emptiness?\t"Lack of inherent\nexistence"\nWho wrote it?\t\n');
    expect(rows).toEqual([
      { input: "What is emptiness?", reference: "Lack of inherent\nexistence" },
      { input: "Who wrote it?" },
    ]);
    expect(missingReferences(rows)).toEqual([2]);
  });

  it("reads files by the server's rules, other column names included", () => {
    expect(parseQuestionFile('id,question,expected_answer\nq1,"One, two",Yes\nq2,Three,\n', "q.csv")).toEqual([
      { input: "One, two", reference: "Yes" }, { input: "Three" },
    ]);
    expect(parseQuestionFile('{"input":"A","reference":"B"}\n\n{"text":"C"}\n', "q.jsonl")).toEqual([
      { input: "A", reference: "B" }, { input: "C" },
    ]);
    expect(parseQuestionFile('["Plain", {"input":"X","reference":"Y"}]', "q.json")).toEqual([
      { input: "Plain" }, { input: "X", reference: "Y" },
    ]);
    expect(parseQuestionFile("not json", "q.jsonl")).toBeNull();
  });

  it("writes JSONL for the server and samples that read back the same", () => {
    const rows = [{ input: 'Say "hi", twice', reference: "hi\nhi" }, { input: "No answer" }];
    expect(rowsToJsonl(rows)).toBe('{"input":"Say \\"hi\\", twice","reference":"hi\\nhi"}\n{"input":"No answer"}\n');
    const csv = sampleFile("csv", [rows[0]]);
    expect(parseQuestionFile(csv.content, csv.name)).toEqual([rows[0]]);
    const jsonl = sampleFile("jsonl", [rows[0]]);
    expect(parseQuestionFile(jsonl.content, jsonl.name)).toEqual([rows[0]]);
  });
});
