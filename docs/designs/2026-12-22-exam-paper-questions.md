---
title: "Add the questions of exam papers in Tests, and create an evaluation from a collection"
date: 2026-12-22
author: Claude, requested by NT (ngawangtrinley)
journeys: [share-a-benchmark, get-measured]
pages: [/tests, /tests/papers/<id> (new), /studio?action=create, /docs]
state: built
---

# Add the questions of exam papers in Tests, and create an evaluation from a collection

## Problem

NT, 2026-12-22: "the first step is to add the exam paper questions in the benchmark section. If we don't have an easy way to add them we should do that first. Once an exam paper collection is in the system we should be able to create an evaluation with that in the evaluate section."

Today the Tests page lists 132 exam papers but holds none of their questions. Its buttons **Test AI, graded by people** and **Test AI, graded by an AI** open Studio with an empty question list. The team must find the typed text in the Drive, cut it into questions, and do this again for every evaluation. An evaluation of all nine Dzongsar papers needs nine such steps.

The typed papers have a regular form. A Dzongsar paper (checked on two of the nine) has a header, 12 questions that start with a Tibetan number and a bracket (༡༽ ༢༽), sometimes short section titles between them (རྒྱུད་བླ་མ།, བརྡ་སྤྲོད།), and a last line that says how many questions to answer.

This is part 1 of the method in "From exam papers to an AI benchmark" (steps 2 to 4). It needs no answer key, because NT decided that correct answers will be written later by several AI models from the experts' corrections.

## Who

The BuddhistAI team: administrators, the only people who hold the papers. Other visitors see no change on Tests, except the new Docs section.

## Change

### 1. A page for the questions of one paper: `/tests/papers/BB-089`

A paper card on Tests has a button **Add questions** (team only). It opens a page with:

1. The paper's title, college, year and ID, "Permission: not started", and a link **Back to Tests**.
2. A box: **Paste the typed paper**. Hint: "Paste the whole text. A new question starts at each line that begins with a number and a mark, such as ༡༽, ༼༡༽, 1) or 1. Typed papers are in the team's Drive, in the "Text File" folder of each lineage. Nothing is saved yet."
3. Button **Find the questions**. If the page already has questions, it asks before replacing them. It then shows:
   - **"12 questions found"** and each question in its own text box, numbered 1, 2, 3. The paper's number is removed; the rest is not changed. Buttons under each question: **Split at the cursor**, **Join with the question before**, **Take out the last line** (only when the question has more than one line, with the note "Check the last line. It can be the title of the next section, or an instruction.") and **Remove**. A short last line that is taken out becomes the section of the questions that follow. **Add a question** adds an empty box at the end.
   - **Section** (optional) on each question, filled with the section title found above it, such as བརྡ་སྤྲོད།. It also goes to the questions that follow, until the next title. Hint: "People who grade see the section. The AI models and AI judges do not. If a question is not clear without it, write it in the question."
   - **"Lines left out"**: every line that is not in a question (the header, the last instruction). Each has **Add as a question**. Nothing disappears without being shown.
   - If the numbers in the paper jump or repeat (1, 2, 4): "The numbers in the paper are 1, 2, 4. Check that no question is missing."
   - If no numbered line is found, each line becomes a question, and the page says so.
4. A checkbox: **I compared these questions with the original paper.** It is cleared when a text changes.
5. **Save questions**. Without the checkbox it still saves, and the paper is marked "Not checked". A question over 2,000 characters cannot be saved; the page says which one.
6. After saving: **Next paper of this college**, **Test AI, graded by people**, **Back to Tests**.

A saved paper opens with its questions, ready to edit. Each save makes a new version; old versions stay. If someone else saved in the meantime, the page says so and keeps the text on the screen. Leaving with unsaved changes asks first.

**Line rules.** A numbered line is: up to three digits (Tibetan or 0-9), with or without an opening bracket, then ༽ ) . or, after Tibetan digits, །. The year ༢༠༢༣ in a header is therefore not a question number. A line directly under a question, with no blank line between, stays in that question, so a quoted verse is never cut. After a blank line, a short line (at most 40 characters) directly before the next numbered line is a section title. Every other line is left out and listed.

### 2. Paper cards on Tests (team only)

- Without questions: one button, **Add questions**. The Test AI buttons are not shown, because there is nothing to test yet. Papers with a note, such as "22 photos, not yet sorted into papers", keep having no button.
- With questions: "12 questions" and, when needed, "Not checked", then **Test AI, graded by people**, **Test AI, graded by an AI** and **Edit questions**.
- The line for the team becomes: "For the team: add the questions of a paper once, then use them in any evaluation. The team and invited graders can read the questions. The AI companies that translate, answer and grade receive them."

### 3. Collections (team only)

Above the papers, **Collections**: one card for each college, for example "Dzongsar Shedra Chökyi Lodrö", "9 papers · 4 with questions · 48 questions". Collections with the most questions come first. **Show papers** lists the papers of the college below. **Test AI, graded by people** and **Test AI, graded by an AI** open Studio with all papers of the college that have questions; without questions they are not shown. Papers without a known college have no collection; choose them one by one in Studio.

### 4. Studio

- The links carry `papers=BB-089,BB-090` and the settings they carry today (task, team access, blind comparison, grading criteria). The name is "Dzongsar Shedra Chökyi Lodrö: 4 exam papers". The questions step is already filled: "48 questions from 4 exam papers", the first three questions, and **Clear**.
- In the questions step an administrator also sees **Use exam papers**: the papers that have questions, grouped by college, with a checkbox for each college and paper. This is how an evaluation starts from Evaluations or Studio. It is shown only for Buddhist Knowledge questions, graded by people or by an AI in blind comparison, because the papers have no correct answers yet. It is shown while the step is empty, so choosing papers never replaces a pasted text or file.
- "Where the questions come from" is filled in when a field is empty and all chosen papers agree: tradition, monastery or college, subject, year.
- When needed: "Not checked against the original paper: BB-090." and "3 repeated questions are used only once." The case keeps every paper it comes from.
- An evaluation with exam papers is for **the team and assigned reviewers only**, for every method. Studio sets this and says: "The questions stay with the team and your reviewers. The name, the description, "Where the questions come from" and the results are public after you publish." A person who is not an administrator and opens such a link sees the normal empty step.
- In human grading, Studio translates Tibetan questions into English for the models, as for every evaluation today. The team sees both versions.

### 5. Server

All routes need the administrator role and answer with `Cache-Control: private, no-store`.

| Route | Does |
| --- | --- |
| `GET /platform/exam-papers` | for each paper with questions: ID, version, number of questions, checked, date |
| `GET /platform/exam-papers/questions?papers=` | the questions of several papers, as Studio will use them, with the number of repeated questions |
| `GET /platform/exam-papers/{id}` | the newest version of one paper (version 0 and no questions when there is none) |
| `PUT /platform/exam-papers/{id}` | saves a new version; needs `base_version`, answers 409 when a newer one exists |

Table `platform_exam_paper_version`: paper ID, version, questions, checked, who, when; paper ID and version are unique. The server checks the form of the ID (`BB-089`), not the list, which lives in the knowledge base.

`POST /platform/evaluations/with-inputs` accepts `exam_papers` (IDs) in place of the file, from administrators only. The server reads the questions itself and writes the paper IDs and versions to a new column `platform_evaluation.exam_papers`, which clients can read but not set. The next version of an evaluation copies it. While it is set, the server refuses `participant_access: public` when the evaluation is created, changed or published.

### 6. Docs

A new section **From exam papers to a benchmark** describes the full method, independent of the platform, with its sources. It ends with a short table: which steps the site can do today, which only the team can do, and which are planned.

## Journeys and pages

- share-a-benchmark: before, an exam paper was only a line in a list. After, the team adds its questions once and uses them in any evaluation.
- get-measured: before, the team prepared a file for each evaluation. After, it chooses a collection, then the models.

The journey file `ux/journeys/share-a-benchmark.md` in the knowledge base gets the team steps.

## Files

- Backend: table `platform_exam_paper_version`; `routers/exam_papers.py`, `service/exam_papers.py`; the paper questions and the access check in `service/platform_evaluations.py`; migration; tests.
- Frontend: `src/pages/PaperQuestions.tsx`, `src/data/testSets/splitPaper.ts`, `src/pages/TestSets.tsx`, `src/components/studio/PaperPicker.tsx`, `CreationInputs.tsx`, `EvaluationSetupForm.tsx`, Docs, words in four languages; tests.

## Permission

NT asked for the questions to be stored on the site and used by the team. This is internal use: only administrators and invited reviewers can read them, and the site shows "Permission: not started" for every paper. If a college says no, saving the paper with no questions removes it from new evaluations. Its older versions stay in the database until a developer deletes them.

## Not in scope

- Reading the questions from a scan with AI. The nine Dzongsar papers are already typed. Papers that are only scans still need typing first.
- Marks for each question.
- Finding paper questions that a team member uploads by hand to an open evaluation. The rule covers questions added through this feature.
- Three answers side by side with correct, partly correct and wrong; correct answers written by AI models from corrections; multiple choice. These are the next parts of the method.
- Publishing the questions. Permission is "not started" for every paper.

## Goldfish review

- **Round 1** (2026-12-22): benchmark publisher, skill builder and team member together; EGM design critic with a check against the code. 2 Blockers and 13 Majors, fixed above: the access rule holds for every method and is enforced by the server, which writes the paper IDs itself; a line under a question stays in it; exact number forms; split, join and take-out buttons; who sees the section title; API and save rules; what comes after saving; when the picker is shown; what becomes public; the English translation for models is stated.
- **Round 2** (2026-12-22): the same reviewers, fresh. No Blocker or Major, 9 Minors: exact words on who sees the section and on what becomes public, the note on the last line, the permission section. Fixed above.
- **Round 3** (2026-12-22, on the built pages): no Blocker, 4 Majors, 4 Minors. Fixed: clearing or changing papers also clears the source details and the name that came from them; the browser's Back button asks too; nothing can be edited while saving; a section that is already right stays; papers leave a form that cannot use them, with the reason; a number alone on its line; no empty question is saved; **Show papers** scrolls to the list, which has **Show all papers**.
- **Round 4** (2026-12-22): no Blocker, 1 Major (the name and source also had to go when the task or method removes the papers), 4 Minors. All fixed.
