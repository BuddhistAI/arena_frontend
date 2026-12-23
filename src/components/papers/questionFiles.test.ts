import { describe, expect, it } from "vitest";
import { exampleFile, joinAnswers, passagesFile, readQuestionFile, readTyped, rowProblem, rowsToFile } from "./questionFiles";

describe("the questions of a paper", () => {
  it("reads typed lines, and two pasted columns with or without their names", () => {
    expect(readTyped("One?\n\n Two? ", false)).toEqual([{ question: "One?" }, { question: "Two?" }]);
    const rows = [{ question: "One?", answer: "1" }, { question: "Two?" }];
    expect(readTyped("One?\t1\nTwo?", true)).toEqual(rows);
    expect(readTyped("Question\tAnswer\nOne?\t1\nTwo?", true)).toEqual(rows);
  });

  it("reads each file type, whatever name the columns have", () => {
    const rows = [{ question: "One, or two?", answer: "1" }];
    expect(readQuestionFile('\uFEFFInput,Correct answer\n"One, or two?",1\n', "a.CSV", "written")).toEqual(rows);
    expect(readQuestionFile("text\treference\nOne, or two?\t1\n", "a.tsv", "written")).toEqual(rows);
    expect(readQuestionFile('[{"question":"One, or two?","expected_answer":"1"}]', "a.json", "written")).toEqual(rows);
    expect(readQuestionFile('{"question":"One, or two?","answer":"1"}\n', "a.jsonl", "written")).toEqual(rows);
    expect(readQuestionFile("One?\nTwo?\n", "a.txt", "written")).toEqual([{ question: "One?" }, { question: "Two?" }]);
  });

  it("leaves a file it cannot read to the server", () => {
    expect(readQuestionFile("{not json}", "a.jsonl", "written")).toBeNull();
    expect(readQuestionFile("One?", "a.docx", "written")).toBeNull();
  });

  it("puts the choices under a question, and reads the file name of a page", () => {
    expect(readQuestionFile("question,A,B,answer\nWhich?,One,Two,B\n", "a.csv", "letters")).toEqual([{ question: "Which?\nA. One\nB. Two", answer: "B" }]);
    expect(readQuestionFile("file,answer\n1.jpg,Text\n", "a.csv", "pages")).toEqual([{ question: "1.jpg", answer: "Text", file: "1.jpg" }]);
  });

  it("names the first problem and the number of its question", () => {
    const written = (rows: Parameters<typeof rowProblem>[0], withKey = false) => rowProblem(rows, "written", "question_answer", withKey);
    expect(written([{ question: "One?" }, { question: "Two?" }])).toBeNull();
    expect(written([{ question: "One?" }, { question: "" }])).toEqual({ key: "noQuestion", number: 2 });
    expect(written([{ question: "One?", answer: "1" }, { question: "Two?" }], true)).toEqual({ key: "noAnswer", number: 2 });
    expect(written([{ question: "One?" }, { question: "Two?" }, { question: "One?" }])).toEqual({ key: "copy", number: 3, first: 1 });
    expect(written([{ question: "x".repeat(2001) }])).toEqual({ key: "tooLong", number: 1 });
    expect(written(Array.from({ length: 1001 }, (_, i) => ({ question: `${i}` })))).toEqual({ key: "tooMany", max: 1000 });
    expect(rowProblem([{ question: "Which?" }], "letters", "question_answer", false)).toEqual({ key: "noAnswer", number: 1 });
    expect(rowProblem([{ question: "", answer: "Text" }], "pages", "ocr", false)).toEqual({ key: "noFile", number: 1 });
  });

  it("offers an example of each kind that it reads without a problem", () => {
    for (const [kind, task] of [["written", "question_answer"], ["translations", "translation"], ["letters", "question_answer"], ["pages", "ocr"], ["recordings", "transcription"], ["other", "summarization"]] as const) {
      const { name, content } = exampleFile(kind);
      const rows = readQuestionFile(content, name, kind)!;
      expect(rows, kind).toHaveLength(1);
      expect(rows[0].answer, kind).toBeTruthy();
      expect(rowProblem(rows, kind, task, true), kind).toBeNull();
    }
  });

  it("sends typed questions as one JSON line each", () => {
    expect(rowsToFile([{ question: "One?", answer: "1" }]).name).toBe("questions.jsonl");
  });

  it("reads text files as passages with their line breaks, divided by ---", async () => {
    const made = await passagesFile([new File(["ཀ།\nཁ།\n---\nག།\n"], "a.txt"), new File(["ང།"], "b.md")]);
    expect((await made!.text()).trim().split("\n").map((line) => JSON.parse(line))).toEqual([{ question: "ཀ།\nཁ།" }, { question: "ག།" }, { question: "ང།" }]);
    expect(made!.name).toBe("passages.jsonl");
    expect((await passagesFile([new File(["x"], "verse.txt")]))!.name).toBe("verse.jsonl");
    expect(await passagesFile([new File([new Uint8Array([0xff, 0xfe, 0])], "word.txt")])).toBeNull();
  });

  it("joins the answers of a second file by id, and refuses two files that do not fit", () => {
    const questions = '{"id":1,"question":"A","tags":["x"]}\n{"id":"b","question":"B"}\n';
    const rows = (text: string | null) => text!.trim().split("\n").map((line) => JSON.parse(line));
    expect(rows(joinAnswers(questions, '{"id":"b","reference":["C"]}\n{"id":"1","answer":"yes"}'))).toEqual([
      { id: 1, question: "A", tags: ["x"], answer: "yes" }, { id: "b", question: "B", answer: ["C"] },
    ]);
    // A question may lack an answer; an answer may not lack its question.
    expect(rows(joinAnswers(questions, '{"id":"1","answer":"yes"}'))).toHaveLength(2);
    for (const wrong of ['{"id":"zz","answer":"?"}', '{"answer":"no id"}', '{"id":"1"}', '{"id":"1","answer":"a"}\n{"id":"1","answer":"b"}', "not json"])
      expect(joinAnswers(questions, wrong)).toBeNull();
  });
});
