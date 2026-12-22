---
title: "Exam papers and tests: two separate pages, less text, people and AI grade the same answers"
date: 2026-12-22
author: Claude, requested by NT (ngawangtrinley)
journeys: [share-a-benchmark, get-measured]
pages: [/evaluations, /evaluations/new (new), /evaluate, /studio, /tests, /tests/new (new), /tests/paper/:id (new), /arena]
state: shipped
---

# Exam papers and tests: two separate pages, less text, people and AI grade the same answers

## Problem

NT, 2026-12-22: "a lot of the features for exam paper creation are mixed up in the 'test ais' page. the test ais page should be strictly about testing and the exam paper creation is strictly about creating test papers. (the same test can be evaluated both by humans and by ai. the rule-based grading should only be available for rule based processes.) … we can simplify the UI/UX a lot. also … way too much text on screen, maybe use more icons? maybe hide text in tooltips of (i) buttons?"

A review of the live site the same day (phone width, signed out) found:

- "Create an exam paper" opens a form called "Create a test", under Test AIs. The questions are step 4 of 5. The form has 676 words.
- A test allows exactly one type of grading. For people and AI you need two tests, and the AIs write new answers each time.
- Rule-based grading is offered for translation and written answers. One of its programs, GEMBA, asks an AI judge.
- `/tests` has 1,175 words and 16.6 phone screens. The first papers are ones nobody can use yet. The box to create a paper is at the bottom.
- "Studio", "Create and manage" and "Your tests" name one place. Graders are also "voters"; grading is also "judging" and "voting".

NT saw a clickable mock (https://claude.ai/artifact/VpB4kRbyNjZgtfVCk22kJf) and chose "Build both parts".

## Rules of this design

1. **Exam papers for AI makes papers. Test AIs tests.** The paper form never asks about AIs, grading or cost. The test form never asks for questions.
2. **The kind of answer decides who can grade** (table in section 3).
3. **People and an AI judge can grade the same answers of the same test.** Their results stay separate, side by side.
4. **Three words: paper, test, grade.** "Studio", "voter", "vote", "judging" and "submission" go from the screen. "AI judge" stays: it is the name of who grades. Old addresses keep working.
5. **Delete text before hiding it.** What is left goes behind an (i) only when it explains how something works, what a word means, or a file format. **Never behind an (i):** cost, who can see the questions, a missing permission, anything that cannot be undone.
6. **An icon always has a word.** Only search, close, menu and (i) stand alone, and they have a name for screen readers.

## Change

### 1. The (i) button

`InfoTip`: a round button with the (i) icon, 44 px to touch, named "More about: <the label next to it>". A tap, a click or Enter opens one or two short sentences **under** the line, in the page, so it covers nothing and works on a phone. A second tap or Escape closes it. It is a disclosure (`aria-expanded`, `aria-controls`), not a hover tooltip.

### 2. Exam papers for AI

**The list, `/tests`**

- Heading, the button **Create a paper** (always at the top), search, and three filters: **All**, **Questions only**, **With answer key** with an (i): "An answer key is the list of correct answers. The AIs being tested never see it."
- One line for each paper: an icon with a word for the kind of answer, the name, the language and how many questions, and one status or button.
- Groups in this order:
  1. **Your papers** (signed in): private and shared ones. Button **Test**.
  2. **Ready to use**: papers that people on the site share with everyone (button **Test**), and sets whose files are open on another site (button **Get the files**, section 2a).
  3. **Other known papers**: exists, but not free to use or not ready. The line says why: "Ask the makers", "Private", "No data yet", "Free to read, no license stated".
  4. **Waiting for permission**: the monastic exam papers. One sentence stays in sight: "We may not use these papers yet. Permission: not started." 5 are shown, then "Show all 132".
- A tap on a line opens its details in place (maker, license, level, what is missing, source). Nothing that the cards show today is lost; it moves into the details.
- The filter "Questions only / With answer key" keeps NT's two kinds. A paper with a key is a benchmark: the word is in the (i).
- The end of the page keeps: "Share exam papers" (Partners), the source of the data, and the next step.

**2a. A set whose files are on another site.** **Get the files** opens `/tests/new` with the name, kind and language filled in, and one line at the top: "1. Download the files from <maker's page>. 2. Add them here." Nothing is copied automatically, because the files need our format.

**Create a paper, `/tests/new`** (one page, no steps)

1. **What do the AIs give back?** Six choices with icon and word: Written answers, Translations, Letter choices (A, B, C), Text from page images, Text from recordings, Something else. "Something else" shows the list of the other tasks (correct a text, find the parts of a text, summarize, search, a new kind of work).
2. **Questions** (the heading follows the kind: Texts, Page images, Recordings).
   - For Written answers, Translations and Something else: a box "One on each line" and **Upload a file**. **Add the answer key** changes the box to two columns, question and correct answer. The (i) holds the file formats and says that a question with several lines goes in a file. After adding, a line says how many were read, for example "12 questions, 12 with the correct answer", with the first ones shown as they were read, and problems are named with their line.
   - For Find the parts of a text, one or more TXT or MD files also work: a file is one passage with its line breaks, and a line of --- starts the next.
   - A JSONL file without answers can take them from a second JSONL file, matched by id.
   - For Letter choices, page images and recordings: one table with the questions and the correct answers. A CSV file (a spreadsheet can save one) or JSONL. For images and recordings the first column is the file name, and a zip file holds the images or recordings. For Letter choices, columns A, B, C hold the choices. The columns are named in sight, and an example file can be downloaded next to the button. "We can prepare it with you" links to Get help.
   - Limits, checked when the paper is saved: 1,000 questions, no question twice. A question of up to 2,000 characters can be graded by people and an AI judge; a longer one is refused with its number. Only "Find the parts of a text" takes longer texts (20,000 characters), and then it needs the correct answers, because only a program can grade them.
3. **Name, language, who can see it.** Name; language (for Translations: from and to). Then the choice **Only me** (default) / **Everyone**.
   - In sight for both: "The companies of the AIs in a test get the questions, never the correct answers. An AI judge gets the correct answers only if you turn that on in a test. The people who run this site can open your paper."
   - With Everyone, three more fields: **Who made this paper?** (shown as credit), **License** ("CC BY: must name you", "CC BY-SA: must name you, same license", "CC0: free for any use, no credit needed", "Other": write it), and the box to tick "I made this paper, or I have permission to share it." All three are required. In sight: "Everyone can see the questions and use them in a test. Other people never see the correct answers. You can go back to Only me later, but copies that people made, and tests that already use the paper, stay."
     For Letter choices, page images and recordings the first sentence is: "Everyone can see this paper. Only you can start a test with it."
   - "Want to share only some of the questions? Make two papers."
4. **Save the paper.** Then the paper's page opens with "Your paper is saved" and **Test AIs with it**.

A shared paper shows "Shared by <name>, not reviewed" until the team reviews it. Reviewing papers is not part of this change.

**The paper's page, `/tests/paper/:id`**: name, kind, language, who can see it; **Test AIs with it**; the questions (and, for its owner, the correct answers); the tests made with it. A signed-in person who is not the owner sees the questions and the credit, never the correct answers; the page says "The correct answers are kept private." Only tests the reader may see are listed. Its owner can change the name and who can see it, replace the questions, and delete the paper. "Tests that already use this paper keep their own copy" stands next to Replace and Delete. Delete asks once more and removes the questions, the correct answers and the files of the paper from the site; it cannot be undone. The page shows the version of the paper; each test made with it says which version it used, and the test's page says "Paper: <name>, version 2". Replacing the questions makes the next version, with an optional note of what changed. Its owner sees the list of versions and can open the questions of an older one; other people cannot, and old zip files are not kept. An owner can go back from Everyone to Only me; the page says that people may already have copied the questions.

### 3. Who can grade

| Kind of answer | People | AI judge | A program with the answer key |
| --- | --- | --- | --- |
| Written answers | yes | yes | no |
| Translations | yes | yes | no |
| Letter choices | no | no | yes: share of correct letters |
| Text from page images | no | no | yes: wrong characters (CER) |
| Text from recordings | no | no | yes: wrong characters (CER) |
| Correct a text | yes | yes | yes, with a key: wrong characters (CER) |
| Find the parts of a text (tables of contents, segments) | yes | yes | yes, with a key: table of contents or segment score |
| Summaries, search, new kinds of work | yes | yes | no |

For tests made from a paper the server checks the same table (with GEMBA as the one exception). Tests that exist today do not change. 

**The correct answers belong to the paper's owner.** Only the owner (or an administrator) can start a test graded by a program, or let an AI judge see the correct answers. Anyone else who uses a shared paper gets the questions only; their test never holds the correct answers. So for Letter choices, page images and recordings, other people see "Only its maker can start a test" in place of **Test**, the paper is not in their list on `/evaluations/new`, a link with its id says the same sentence, and the server refuses it. If a test with this paper is open to them, its **Add your AI** stands there.

**GEMBA** is a program that asks an AI judge for a score from 0 to 100. It is no longer called rule-based. For Translations with an answer key, the owner sees a third choice under "Who grades?": **AI judge with the answer key (GEMBA)**, "AI builders send in their translations. Each one gets a score." It cannot be combined with the others. In sight: "Each entry costs money: this site pays, within a limit. The company of the AI judge receives the correct answers." The server stores it as a program (`script`), as today, and takes the two languages from the paper.

Choices that a paper does not allow are not shown. One line, for the owner only, says why when it matters: "A program can grade this paper if you add the correct answers."

### 4. Test AIs

**The page, `/evaluations`**

- Two large actions: **Grade answers** first, as the main one ("Say which answer is better", with the number of tests waiting for this person), then **Start a test** ("Choose a paper and the AIs"). Order changed after the release (NT, 2026-12-22).
- **Your tests** (signed in): first those to grade, then those the person made. A link "Answers you sent in" opens today's list of the person's own entries and scores. One line each: icon, name, how many AIs and questions, and for each way of grading its own progress: "People: 3 of 10", "AI judge: done". 3 made tests are shown, then "See all your tests".
- **Open tests**: tests that take grades or answers now. One line each with one button: **Grade** (open to everyone signed in), **Add your AI** (a program grades), or the words "Invited people only".
- **Tests with results**: "Best AI for your work" is where results live. Here the list is folded. Opening one test shows its page with all details, as today. The old address `/leaderboards` opens the list at once.
- The filters for task, language and search fold under one button. The three cards "Three types of grading" and the row of method tabs go. An old link with `?method=`, `?task=` or `?card=` still opens the list with that filter, unfolded.
- At the end, two links: **Test a skill** and **Get help with a test**.
- **Add your AI** opens today's page for sending answers (`/evaluate?card=…`). Its steps stay (download the questions, send the file, see the score); only words change: "Send answers", "Answers sent". Only tests graded by a program take answers from outside. Tests graded by people or an AI judge compare the AIs that the owner chose, and their page says so.

**Start a test, `/evaluations/new`** (one page)

1. **Exam paper**: a list of your papers and the ready ones. Under it "Create a paper". With `?paper=<id>` it is already chosen. If the person has no paper and none is ready, the page says so and shows only "Create a paper".
2. **AIs**, (i) "Every AI answers every question. You need at least two." A suggested set is already there (4 models that suit the task, from the server's present suggestions), each can be removed, and **Add an AI** opens the search. If the suggestions do not load, the person adds two or more.
   For a program this step is not shown. The line is: "AI builders send in their answers." There is no cost line, and the button on the next page is **Open for answers**. The owner closes the test under Settings.
3. **Who grades?** Two switches, **People** ("They choose the better answer") and **AI judge** ("Ready in minutes, costs money"). Both can be on: "Both grade the same answers." At least one is on. For kinds with a program only, one line: "A program, with the answer key." For kinds where all three work, the program is a third choice that cannot be combined.
   - **Who can take part?** (for a program: "Who can send in answers?") People I invite (default) / Everyone. With Everyone, in sight: "Everyone can see the questions and the AIs' answers in this test. The correct answers stay private." With a paper that only you can see, that sentence starts with "This paper is private." and is shown as a warning.
   - Always in sight above the button: "The scores are public. Only people who take part see the questions." (With Everyone: "The scores, the questions and the AIs' answers are public." With both ways of grading: "...the AIs' answers when the test closes.")
   - AI judge: the judge model is filled in (one that is not among the AIs), and **What makes a good answer?** has a short example text for the kind of answer, which the person can change.
4. **Cost**, in sight before the button: "About $0.40 for the answers and $0.90 for the AI judge", with what it depends on. If a price is not known: "<model> has no known price. Choose another AI." With an AI judge the person must change it before saving. The form also refuses, with the way out in the sentence, what can never run: more than 2,000 answers (questions times AIs: "Choose fewer AIs or a shorter paper"), or answers that would cost more than the owner may spend at once (today $5 a day, or $10 for one run with an own account: "The answers would cost about $18, and one test may spend $5"). The server checks the same again in **Start the test**, before anything is fixed. "This site pays, within a daily limit." Someone who connected an account also reads that they can choose it under Settings before the start. Nothing is spent by saving.
5. **More settings** (folded): instructions for the AIs (has a default for the kind of answer), let the AI judge see the correct answers (only for your own paper with a key; in sight under it: "The company of the AI judge receives them."), the name of the test. Every pair of answers is compared; the AI runs tab keeps the choice of fewer.
6. **Save and check.** The test's page opens. Nothing has started. It shows one next step at a time, with the present panels: first **Start the test** (free: it fixes the paper, the AIs and who grades), then **Invite people to grade** when that was chosen, and **Let the AIs answer**, which shows the highest possible cost, "At most $1.60", and starts only on a tap. If that is refused (money, daily limit), the reason stands next to the button and the test stays open.

**Test on a paper opens the longer form** (decided 2026-12-22): **Test** in the list and **Test AIs with it** on the paper's page open `/studio?action=create&source=skill&paper=<id>`. The paper already says what is tested and holds the questions, so the form has three steps: who grades, the AIs and their instructions, and who can take part with the name of the test and a review. The name, the instructions and "What makes a good answer?" are filled in, as on Start a test. A paper that only a program can grade opens Start a test. Rule-based grading is a third choice when the paper has the correct answers it needs; the kind of answer decides the program. For translations it is GEMBA, and the second step is Scoring, where the AI that judges can be changed. Other programs have no settings, so that step goes away. When the paper cannot use it, the choice stays in sight, greyed, with the reason. People and an AI judge together are chosen on Start a test.

Skills: "Test a skill" stands next to the AIs step and opens today's longer form ("Test a skill, graded by people"). The AI run cannot use skills, so a test with both ways of grading has none. The form says this under More settings.

**What happens in a test with both ways of grading**

1. The owner taps **Let the AIs answer**. Every AI answers every question once. The AI judge then compares the answers.
2. As soon as **all** answers are saved, people can grade, even while the judge still works or if the judge stops. They see the same saved answers. Until then the grading page says: "The AIs have not answered yet. You can grade when all answers are ready."
3. If the answers stop half way (an error, no money), the owner reads the reason and **Try again** on the test's page. It asks all questions again, so it shows the cost again. Graders keep reading the sentence of point 2.
4. While the test is open, a grader or reader sees the AI judge's ranking but not the saved answers with the names of the AIs, the judge's choice on each question, or the correct answers. Only the owner and administrators do. When the owner closes the test, those who could see the questions see the answers and choices too; the correct answers stay with the owner. If the AI judge had the correct answers, its written reasons can repeat them, so other people see its choices without the reasons, in every test made from a paper.
5. The test's page shows two progress lines and, side by side, two results: "People" and "AI judge". They are never added into one number.
6. An AI that gave an empty answer is not shown to people on that question. The People result counts only pairs with two answers. After grading, a person reads "You see the names of the AIs when the test closes", because the same saved answers come back in other pairs. The AI judge's result counts an empty answer as lost, as today.
7. The questions are fixed when the test starts. To change them, start a new test with the paper.

### 5. The test's page (today "Studio")

The page behind "Your tests" keeps its parts: Overview, the questions, Graders, AI judge runs, Settings. It loses the name Studio and gets one next step at a time. For a test with both ways of grading the next step is first "Let the AIs answer", then two lines of progress.

`/studio` alone becomes the full list **Your tests**. `/studio?action=create…` opens `/evaluations/new`, or `/tests/new` when the link says what kind of paper to make and names no paper (links from Get help and from old pages). `/studio?action=create&source=skill` keeps opening the old form, because testing a skill needs settings the short form does not have; it is linked as "Test a skill" at the end of `/evaluations` and next to the AIs step. It also asks for the exam paper first (one that people can grade), keeps the paper chosen on `/evaluations/new`, and takes the questions, the kind of work and the languages from it. It never asks for questions.

| Old link | Opens |
| --- | --- |
| `/studio` | Your tests |
| `/studio?action=create&source=skill` | the longer form, as today |
| `/studio?action=create` with `paper` or `name` of a paper | `/tests/new` with name, kind and languages filled in |
| any other `/studio?action=create…` | `/evaluations/new` |
| `/studio?action=manage…`, `?action=inbox` | as today |

### 5a. States of each page

| Page | Signed out | Loading / error | Nothing there |
| --- | --- | --- | --- |
| `/tests` | full list; "Your papers" is not shown | skeleton lines / "The papers could not be loaded." and Try again; the known papers still show | "No paper matches." and Clear |
| `/tests/new`, `/evaluations/new` | what the page does, and **Sign in**; after it the person is back on the same address | the button says "Saving…" / the server's reason next to the button, everything typed stays | no paper: only "Create a paper" |
| `/tests/paper/:id` | a shared paper: yes. A private one: "This paper does not exist or is private." and a link to the list | as `/tests` | - |
| `/evaluations` | lists as today; **Grade** asks to sign in | as today | "No open test right now." |
| `/studio` | "Sign in to see your tests." | as today | "You have no tests yet." and Start a test |

The row of tabs above grading pages becomes: All tests, Grade answers, Your tests, Get help.

### 6. Words

| Today | After |
| --- | --- |
| Create a test (when it makes a paper) | Create a paper |
| Create a test | Start a test |
| Studio, Create and manage | Your tests |
| vote, voter, battle | grade, grader, comparison |
| judged by AI, AI voting | graded by an AI judge |
| scorer, script scoring | program, graded by a program |
| submit, submission | send answers, answers sent |

In Tibetan and Chinese the same words are made one. These translations are written by AI and need a native reader (open since 2026-12-20).

## Data and server (arena_backend)

- **New table `platform_paper`**: id, owner, name, description, kind (`written`, `translations`, `letters`, `pages`, `recordings`, `other`), task, input and output language, access (`private`, `public`), maker, license, rights confirmed, version, cases (questions with optional correct answers), keys of private files (inputs, answer key, media) for kinds a program grades, status (`active`, `deleted`), times.
- **`platform_evaluation`**: `paper_id` and `paper_version` (empty for old tests), and `shared_answers` (false for old tests; the server sets it to true for a test with people and an AI judge).
- **`shared_run_id`** on the test: the AI run whose saved answers everyone grades. The server sets it once, when a run of this test has saved all answers.
- **Endpoints**: `GET /platform/papers` (your own and the public ones), `POST /platform/papers`, `GET`, `PATCH`, `DELETE /platform/papers/{id}`, `POST /platform/papers/{id}/questions` (replace, version + 1). `POST /platform/evaluations` accepts `paper_id`; the server copies the questions, the kind of work and the languages from the paper into the test. For a program it builds the scoring files from the paper; the category that old benchmarks need is chosen by the server from the kind (same task first, then the first one).
- **Who sees what**: a private paper answers 404 to everyone but its owner and administrators, also when somebody sends its id to `POST /platform/evaluations`. The correct answers go only to the owner and administrators. A test made from someone else's paper is saved without them. A test shows the id and name of its paper only to those who may open the paper. In a test made from a paper, the evidence page returns the correct answers, and the judge's reasons when it had them, only to the test's owner and administrators (who then also own the paper: a test from someone else's paper holds no correct answers). For `shared_answers`, evidence of the AI judge, the detail of a run and the public sample are for managers only until the test is closed.
- **Access**: the new form sends `participant_access: team` unless the person chooses Everyone.
- **Methods**: `["human"]`, `["ai"]`, `["script"]`, or `["human", "ai"]`. A program is never combined. `["human", "ai"]` cannot use skill configurations.
- **Same answers**: in a test with `shared_answers`, every run makes all answers (`generate_all_answers` is forced), and once `shared_run_id` is set the server makes every later run use it, with new pairs allowed. "Ready" means `answer_count == expected_answers` and `answer_content_hash` is set, whatever the state of the judging. A person's comparison is stored directly as `ready` with the two saved answers: no model call, no charge, no queue. It counts toward the daily limit of comparisons, as today. If the run reused the answers of another run, they are read from that one (`source_run_id`). Reading a graded comparison leaves out the names of the AIs until the test closes, except for those who manage it. Before that point starting one answers 409. Pairs with an empty answer are never drawn. Costs on these comparisons stay empty; the average cost of a model in the People result comes from the run, once per answer. A test that people grade never borrows answers from another test, and never lends its own before it closes, because they could be read there with the names of the AIs.
- **Questions**: a test with `shared_answers` refuses new questions from the moment it starts (409). A question and its saved answers are joined by the text, which is unique in a paper.
- In these tests questions are not translated for the graders (today a Tibetan question is translated into English for the models when people grade). The AI judge and the people must see the same text, so the models get the question as written.
- The migration only adds. Before going back to older code, tests with two ways of grading are closed first; old tests never read the new columns.

## Journeys and pages

- **share-a-benchmark** step 1: sees one line per paper, grouped by what can be used. Step 2: "Create a paper" on `/tests/new`; decides who can see it. New step: the paper's page, "Test AIs with it".
- **get-measured** step 1: two actions and the tests that are open. Step 2a: "Add your AI" on an open test. Step 3: "Start a test" with a paper; both ways of grading. `knowledge-base/ux/journeys/` and `handbook/status.md` change with the release.

## Files

Frontend: `src/app.tsx`, `src/components/navigation.ts`, `EvaluationTabs.tsx`; new `src/components/ui/InfoTip.tsx`, `src/pages/CreatePaper.tsx`, `src/pages/PaperPage.tsx`, `src/pages/StartTest.tsx`, `src/components/papers/*` (kinds, list rows, question inputs), `src/api/papers.ts`; changed `src/components/arena/BattleReveal.tsx`, `src/pages/EvaluateAI.tsx` and `src/components/platform/rankings.ts` (they read one method), `src/data/testSets/sections.ts` and `src/components/help/planRules.ts` (links), `src/pages/TestSets.tsx`, `PlatformLeaderboards.tsx` (first page only), `Studio.tsx`, `Arena.tsx`, `src/components/platform/YourEvaluations.tsx`, `src/components/studio/{nextStep,NextStepPanel,taskGuide,EvaluationSetupForm}`; locales in 4 languages; `GradingCards.tsx` is removed.

Backend: `models/platform.py`, `models/battle.py`, new migration, `schemas/platform.py`, new `service/papers.py`, `service/platform_evaluations.py`, `service/battles.py`, `service/platform_ai.py`, `service/platform_evidence.py`, `service/platform_catalogue.py`, `service/studio_translation.py`, `routers/platform.py`, `routers/battles.py`, `schemas/battles.py`.

Knowledge base: `ux/journeys/share-a-benchmark.md`, `ux/journeys/get-measured.md`, `handbook/status.md`.

## Checks

Unit tests for each new rule on the server and each new page. Browser tests: create a paper, start a test with it, open an (i) by keyboard; every new page at 360 px in light and dark, in English and Tibetan, with no serious accessibility problem and no sideways scrolling; old links open their new page. Word count and length at 390 px are measured again and written here. Goal: `/tests/new` and `/evaluations/new` under 150 words, `/tests` and `/evaluations` under 350.

## Not in scope

- The Overview chart on Best AI for your work and the homepage (released 2026-12-22 in another change), except links whose address changes.
- Turning today's tests into papers. They stay as they are, with their results.
- Copying outside data sets into the site. Inviting people to a paper itself (they are invited to a test).
- One combined score of people and AI judge.

## Goldfish review

Round 1 (2026-12-22; fresh readers: benchmark publisher, skill builder, design critic with implementation readiness, structure): 4 Blockers and about 25 Major findings. Fixed: credit, license and permission for shared papers; who sees the correct answers; the AI judge's choices hidden from graders; empty answers; what "ready" means and which run counts; no charge for saved answers; public scores said in sight; GEMBA's place; tests graded by a program; failed answers; inviting graders; states of each page; old links.
Not taken: a warning when someone sends answers to their own paper (no such mark exists in today's scores, and entries already show who sent them); a rule for repeat runs (today's page keeps its text).

Round 2 (3 fresh readers): 0 Blockers, 8 different Major findings, all fixed: shared papers that only a program can grade, "answers" that could mean the correct answers, licenses in plain words, what Delete removes, the paper's version on tests, tests that could never run, names of the AIs after grading, the judge's reasons.

Round 3 (2 fresh readers; the second one also read the server code): the two personas are clean. The technical reader found 2 Major findings, both fixed with tests: answers borrowed by another test could show the names of the AIs, and a test whose answers cost more than its limit could start. Nits taken: the cost words, the first questions shown after adding, long texts, "when the test closes".
Round 4 (1 fresh reader, design and server code): 1 Major finding, fixed with a test: GEMBA took its languages from the browser, not from the paper. Nits taken: choices in columns, the price check for tests with only an AI judge, the sharing sentence for images and recordings. No data leak and no dead end found.

Round 5 (2 fresh readers, on the built pages and the server code; the last of the 5 rounds, so its fixes have tests but no sixth review): 0 Blockers, 7 Major findings, all fixed. The test's page did not refresh when the AIs were done. "At most" took the whole day's limit, because the server counts every answer at its longest: it now uses a usual length. A test graded by both could not run all its comparisons from the AI judge tab. Two sentences did not name everyone who gets the questions (the translation AI, the companies of the AIs). Test AIs still had links to add questions: they moved to Exam papers for AI. The button on phones said "Create". Minor findings taken: who pays next to the cost, "File formats" and "Results" as words, a link that opened a private page.
Not taken now: one wording for "human grading" and "people" on every page, the language a new paper starts with, and a sign-in sentence that says who can see a paper.

## Measured on the built pages

At 390 px, in English, with synthetic data in place of the live lists. Before: the live site, signed out, 2026-12-22.

| Page | Words before | Words after |
| --- | --- | --- |
| `/tests` | 1,175 | 315 |
| `/evaluations` | 567 | 116 |
| the form that makes a paper | 676 (one form for paper and test) | 129 |
| the form that starts a test, with people and an AI judge | the same form | 142 |
