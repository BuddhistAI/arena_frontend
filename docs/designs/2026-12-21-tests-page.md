---
title: "Benchmarks becomes Tests, with one card for each exam paper"
date: 2026-12-21
author: Claude, requested by NT (ngawangtrinley)
journeys: [J1-find-ai, J2-evaluate-and-improve, J4-enable-reliable-information]
pages: [/tests, /benchmarks, /resources/test-sets, /studio?action=create, top menu, Home "Learn from the community", Resources, Get help, About ("Exams")]
state: built
---

# Benchmarks becomes Tests, with one card for each exam paper

## Problem

NT, 2026-12-21: "we have buddhistbench which will be gradually built from a selection of questions etc. but we want to start with the exam papers. we want to be able to load them and directly send them to human grading or llm grading". Then, on the proposal to call the page "Tests" with Exam papers, Translation tests and Transcription tests, each with its stage: "ok, let's do this and make each exam paper its on card. I think we should use similar card sizes as the other sections".

Today the page is called Benchmarks. It has 2,300 words and is 20,000 px long on a phone (measured in the browser tests). The 132 exam papers are rows of a wide table. The 29 test sets are long rows with six facts each. BuddhistBench has a large box of its own, although NT decided on 2026-11-17 that it is one Q&A benchmark among others. Nothing on the page lets the team send an exam paper to grading, and "Benchmark" is a word that most Buddhist users (P1, P2, P5) do not use.

## Words

| Word | Meaning |
| --- | --- |
| Test | Material for testing AI and a way to grade it: exam papers, questions, passages to translate, page images or recordings to transcribe. |
| Evaluation | One run of several AI tools on a test, with grading (unchanged). |
| Stage | How far a test is used today. It is the existing `use` field of the knowledge base, with its existing words: Not used yet, Planned, Collected (permission not asked yet), We are building it, Used in a pilot, In BuddhistBench, Has its own leaderboard, On our leaderboard. Nothing is mapped or invented. Cards in a section are sorted from the most used to the least used. |

The 132 exam papers have no stage of their own in the data. Their stage is the stage of their lineage's collection ("Collected, permission not asked yet"). It is shown once, on the collection card, not on 132 cards.

## Change

### Menu and addresses

- The top menu item "Benchmarks" becomes **Tests** (NT's word), at `/tests`. `/tests` is a public page and marks Tests in the menu.
- `/benchmarks` opens `/tests` with its query kept, except a link with a key of the old grading page, which still opens Grade responses (existing rule, checked first). `/resources/test-sets` opens `/tests` too.
- `q` and `lineage` keep working. `kind=exam-papers` opens the page at Exam papers; `kind=expert-questions` and `kind=combined` at Knowledge questions; any other `kind` at the top.
- Home "Learn from the community", Resources, Get help and About ("Exams") say "Tests" and link to `/tests`.

### The Tests page, top

1. Heading **Tests**. One line: "Exam papers, questions, passages, page images and recordings for testing AI."
2. Buttons and links as today: **Create an evaluation with your own material**, **Get help with an evaluation**, **Share exam papers**, the Projects and tools link and the line for old bookmarks of the grading page.
3. A row of section links with the same words as the section headings: Exam papers · Knowledge questions · Translation tests · Transcription tests · Other tasks. They replace the four big numbers. Each section heading gives its count with its unit ("8 test sets · 132 papers", "8 test sets").
4. A search box "Search tests". It reads the name, details, level, makers, format, languages and traditions of a test set, and the ID, Tibetan title, subject, monastery or college (both scripts), lineage and years of a paper. A section with no match is hidden. While a search is active, every matching paper of every lineage shows, and the section links show only the sections with a match. With no match at all: "No test matches your search." and **Clear**.

### Cards

Every section is a grid of cards of one size: one column on a phone, two from 640 px, three from 1024 px, the grid of the Partners and About pages.

A **test set card** shows: the name (a link when there is one); the languages; the stage and the access as two badges; the size; "What is missing" when there is one (visible, because it is the gap a partner or funder can fill); and a fold **Details** with kind ("Task benchmarks" and the other kinds of the knowledge base stay here, out of the card's first lines), format, level, made by, license, tradition, the full access text ("Free to read: no license stated, ask before reuse") and a link "Where it is used" when the data has one (`where`, for example the leaderboard or the BuddhistBench track). BuddhistBench is one card among the others; its Details list its parts with their state, as today.

A **paper card** shows: the English subject as its title and the Tibetan title under it (the Tibetan title alone when there is no subject; "No title yet" when there is neither); the lineage and the ID ("Kagyu · BB-014"); the monastery or college when it is known (nothing when it is not); year of study and exam year when known; The format and the `note` of the paper (for example "22 photos, not yet sorted into papers") show only to the team.

### Sections

1. **Exam papers** ("8 test sets · 132 papers").
   - First the 8 exam sets as cards: the 6 Tibetan lineage collections, the Thai Dhamma Studies exams and the Sri Lankan school exams. A lineage collection card has a button **Show these papers** that selects the lineage below and moves there. (It has no number: the sizes written by the knowledge base, such as "49 scanned papers and 2 photos" for Kagyu, do not match the 59 entries of the paper list yet; the lineage buttons below give the list's counts.)
   - Then **Papers we hold**, with the line "Not public. We have not asked the institutions for permission yet.", the lineage buttons with counts (as today), the first 12 paper cards, and **Show more papers** (12 more each time).
   - For the BuddhistAI team (administrators) only, on papers without a note: two buttons, **Test AI, graded by people** (first, because Studio recommends human grading for this task) and **Test AI, graded by an AI**. One line for the team above the papers: "For the team: Studio needs the questions as text, one per line. If the paper is a scan, type its questions first. Keep "Assigned reviewers only". The AI companies that answer and grade receive the questions." The data does not say which paper is typed: the knowledge base says most Kagyu papers and many Nyingma papers are typed, 3 Sakya and 1 Geluk paper are, and the paper list marks 10 as typed text. So the buttons are on every paper without a note, and the line says what to do with a scan.
   - Each button opens Studio to create an evaluation, with this address: `/studio?action=create&task=question_answer&input_language=bo&method=human|ai&access=team&reference_mode=blind&name=…` and, for AI grading, a starting `rubric`. The name is "Exam paper BB-001: Bodhicaryāvatāra"; without a subject it uses the Tibetan title ("Exam paper BB-002: <title>"), and without either the lineage ("Exam paper BB-0xx (Kagyu)"). The starting rubric is: "You are an examiner at a Tibetan Buddhist monastic college. Prefer the answer that is correct in doctrine, answers the whole question, and explains and quotes as the tradition teaches." The team can change everything in Studio. Studio reads `name` and `rubric` from the address, like the other settings. A test checks that the link always has `access=team`, because Studio starts with open access when the key is missing.
   - Other visitors see the cards without the buttons: only the team holds the files.
   - NT decided this on 2026-12-21: "we want to be able to load them and directly send them to human grading or llm grading". Sending a paper to the AI companies is part of that request. Results of a published evaluation are public, as for every evaluation; the questions stay with invited graders and the team.
2. **Knowledge questions** ("8 test sets"). Sections follow the `task` of each set: this one has the sets of the task Buddhist knowledge Q&A that are not exam sets.
3. **Translation tests** ("4 test sets").
4. **Transcription tests** ("3 test sets"): the OCR sets and the set whose task title is "Speech to text" (the knowledge base has no task ID for it yet).
5. **Other tasks** ("6 test sets"): tables of contents, segmentation, names and dates, citations, and any set with a task the page does not know.
6. The partners block (with the count of partners) and the source line stay at the end, as today.

## Journeys and pages

- J2 (P3, P4 and the team): before, the team opens Studio, creates an evaluation and types every setting. After, the team opens Tests, finds the paper by lineage or search, presses **Test AI, graded by people** or **Test AI, graded by an AI**, and Studio starts with the right task, language, grading, privacy and name. The team uploads the typed questions (a scan is typed first) and goes on as in any evaluation.
- J1 (P1, P2): Tests shows what each test is and how far it is used. Fewer words: the section links and the cards replace the long rows.
- J4 (P5, funders): the counts, the stages and "What is missing" on each card show what exists, what is used and what is missing.

## Files

- `src/pages/TestSets.tsx`: the new page.
- `src/components/navigation.ts`, `src/app.tsx`: menu item and addresses.
- `src/components/studio/EvaluationSetupForm.tsx`: reads `name` and `rubric` from the address, like task and method.
- `src/pages/Landing.tsx`, `src/pages/Resources.tsx`: links.
- `src/locales/<code>/site.json`, `src/locales/<code>/testSets.json`: words in four languages.
- Tests: `navigation.test.ts`, page tests, the Playwright run.

## Not in scope

- Storing the typed questions of a paper on the site, so that Studio loads them without a file. The files are in the team's Drive and no institution has given permission yet.
- A stage for each paper, and a link from a paper to its results. The knowledge base gets a field for this later; the paper ID in the evaluation name lets the team find them until then.
- Changes to the knowledge base data.

## Goldfish review

- **Round 1** (2026-12-21): reviewers P1 and P2 together, P3, P4 and the team together, P5 with the EGM design critic. One reviewer called the missing typed questions a Blocker; it is answered in round 2. Majors fixed above: the stage is now the knowledge base's own `use` words instead of a mapping that said more than the data (for example "Scored automatically" for a set that is only in BuddhistBench); no per-paper stage badge; the 8 exam sets are in Exam papers and carry "What is missing" in view; the privacy line no longer promises that the AI companies do not see the questions; the buttons say "Test AI" so nobody reads them as grading students; human grading is first and AI grading starts with an examiner rubric; papers with a note get no buttons; the name has a fallback. Kept: the word "Tests", which NT chose, instead of "AI tests".
- **Round 2** (2026-12-21): two reviewers (P1, P2 and P5; P3, P4, the team and the design critic). Majors fixed above: the typed-text question (the knowledge base says which lineages are mostly typed, not which paper, so the team line says to type a scan first, and the buttons stay on papers without a note); the "Not public" line now stands under "Papers we hold" only, not above the open Thai set; the collection button has no number, because the knowledge base sizes and the paper list do not match yet (to fix in the knowledge base). Minors fixed: notes only for the team, "Where it is used" link, same words in section links and headings, `kind` values, About in the pages list, "Keep Assigned reviewers only" in the team line. Not taken: sending lineage, institution and years to Studio's source fields (the ID in the name is enough for now); removing the old-bookmark line (a plain old bookmark of the grading page now opens Tests).
- **Round 3** (2026-12-21, on the built page): clean, no Blocker or Major. Minors fixed: the kind moved into Details (the cards no longer say "Task benchmarks"); a search ignores the chosen lineage; the team line says "one per line", as Studio does; paper titles are level 4 headings under "Papers we hold"; section links hide while their section has no match; no "0 test sets".
- **Round 4** (2026-12-21): clean, no Blocker or Major. Two clean rounds in a row, so the review ends. Minors fixed: **Show these papers** ends a search; one live region reads the number of results instead of every section count.
