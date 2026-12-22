---
title: "Three steps: Exam papers for AI, Test AIs, Best AI for your work"
date: 2026-12-22
author: Claude, requested by NT (ngawangtrinley)
journeys: [find-and-use-a-skill, get-measured, share-a-benchmark, understand-the-field]
pages: [top menu and phone menu (all pages), Home (/), /find, /evaluations, /evaluate, /studio, /evaluations/help, /tests, /submit, /what-works, footer, /docs]
state: reviewed
---

> Changes on 2026-12-23 (NT): the step bar on the three pages is removed. It repeated the menu in the opposite order and looked like a form to finish. "How it works" on Home stays, and /find links to it as "How we test". The title of /find is "Best AI for your Buddhist work"; the menu keeps "Best AI for your work".

# Three steps: Exam papers for AI, Test AIs, Best AI for your work

## Problem

The menu got new names on 2026-12-22 (Home, Find AI, Rank AI, AI test papers, What works; design `2026-12-22-clearer-menu-names.md`). NT, the same day: "This is still not clear enough." NT describes the whole site as three steps and asks "How to make that very clear for users?":

1. Create an exam paper for AI (a benchmark, or just questions).
2. Test AIs with it.
3. The results show which AI is best.

Nothing on the site says this today. Each menu page stands alone. Home explains "How an evaluation helps" in four sentences with no links to the pages. The word "evaluation" is the name of the thing in the middle, and a new visitor does not know it.

## Decided by NT (2026-12-22)

- Menu words: **Best AI for your work**, **Test AIs** (with the three types of grading), **Exam papers for AI** (two sections: question papers, and question papers with an answer key, which is a benchmark). Home is the logo.
- The mock https://claude.ai/artifact/EbWhirKU7DyQFrojqtu5tF, with "With answer key", through a decision card. The card also says: "What works" moves to the footer, and "evaluation" becomes "test".
- Later the same day: "Make sure that we use each model's logo in the leaderboards on 'Best AI for your work' like here https://arena.ai/leaderboard" (section 7).
- Earlier rules that stay: a person gets something first and refines later; on a phone no screens of menus; on the testing page a person first sees the tests assigned to them or created by them; every exam paper shows "Permission: not started".

## Change

### 1. Menu

| Address | Before | After (en) | bo | zh-Hans | zh-Hant |
| --- | --- | --- | --- | --- | --- |
| `/` | Home | (the logo only) | | | |
| `/find` | Find AI | **Best AI for your work** | ལས་ཀར་འཚམ་པའི་རིག་ནུས་ཡག་ཤོས། | 最适合你工作的 AI | 最適合你工作的 AI |
| `/evaluations` | Rank AI | **Test AIs** | རིག་ནུས་ཚོད་ལྟ། | 测试 AI | 測試 AI |
| `/tests` | AI test papers | **Exam papers for AI** | རིག་ནུས་ཀྱི་རྒྱུགས་ཤོག | AI 试卷 | AI 試卷 |
| `/what-works` | What works | (footer, Home, and a link on Best AI for your work) | | | |

The order is NT's: most visitors want to choose an AI, so that comes first. The steps are numbered on Home and on the pages, not in the menu. A menu that starts with "1. Exam papers" would tell a translator to do work before getting an answer.

The phone menu shows one short line under each of the three names: "See which AI did best for your task and language.", "Three types of grading: human, AI, rule-based.", "Exam papers, with or without an answer key."

Addresses, translation keys and code names stay. Old links keep working.

### 2. Home

- Top: the headline and the line about Buddhist communities stay. The two door cards become two buttons: **Find the best AI** → `/find`, **Help test AIs** → `/evaluations`. A text link "Support the mission" stays under them.
- **How it works: three steps** replaces "How an evaluation helps". An ordered list of three cards with a number, the menu name, one or two sentences and one link:
  1. *Exam papers for AI.* "Someone shares an exam paper from real Buddhist work: only the questions, or questions with an answer key (a benchmark)." → "Choose or create an exam paper" (`/tests`)
  2. *Test AIs.* "AIs answer the exam paper. Then people, an AI judge or a computer program grade the answers. You can help grade." → "Help test AIs" (`/evaluations`)
  3. *Best AI for your work.* "The results show which AI did best in each test, and who graded it. Many kinds of work and languages have no test yet." → "See the results" (`/find`)
  Steps 1 and 2 (taking part) are saffron; step 3 (using the results) is blue. The number and the words carry the meaning, not the color.
  The count of tests with results today stays under the cards, from the server, only when it is more than zero.
- The rest of Home stays: kinds of work, support, learn, contribute, report.

### 3. The step line and the next step

- **Step line** at the top of the three menu pages: "1 Exam papers for AI → 2 Test AIs → 3 Best AI for your work". The current step is marked (`aria-current="step"`), the others are links. Below 640px the line stands at the end of the page, above the next-step box, one step on each row: at the top it would push the first result off a small screen (measured in review round 1: 628px → 675px of 640px on `/find`). There the top of the page has only the small words "Step 3 of 3".
- **Next step** box at the end of the three pages:
  - Exam papers for AI → "Next: step 2, Test AIs". "Test AIs with an exam paper."
  - Test AIs → "Next: step 3, Best AI for your work". "When a public test has enough grades, its results appear in Best AI for your work."
  - Best AI for your work → "Your work is not here yet?" with "Create an exam paper", "Help test AIs" and "Get help with a test". The step line stands above the box on phones. It replaces the box "Need a different answer?" and the end link "Explore evaluations".
  - When a search finds nothing, there is one box, not two: "Get help with a test" first, then "Create a test" with the person's task and languages filled in, "See what works" and "Show all tasks". The box at the end of the page is left out.

### 4. Test AIs (`/evaluations`)

- Heading **Test AIs** (was Browse evaluations), the line "AIs answer an exam paper. Then the answers are graded in one of three ways.", and the button **Create a test** → `/studio?action=create`. When one test is open (`?evaluation=`), the button stays what it is today, **Grade answers** for that test.
- Signed in: "Your tests" first (as decided 2026-12-21).
- **Three types of grading**, three cards:

| | Who grades | What happens | Works with | Button |
| --- | --- | --- | --- | --- |
| Human grading | People grade | People read two answers and say which is better. The maker of a test invites graders, or lets anyone who is signed in grade. | Exam papers in text, not page images or recordings | Grade answers → `/evaluate` |
| AI grading | An AI judge grades | An AI judge compares two answers. You write what a good answer needs. | Exam papers in text, not page images or recordings | Set up AI grading → `/studio?action=create&method=ai` |
| Rule-based grading | A computer program grades | A program compares each answer with the answer key. AI builders can submit the answers of their own AI. | Exam papers with an answer key, also page images and recordings | Submit your AI's answers → `/evaluate?method=script` |

  NT did not name the three types. These are the three the site has (`src/content/docs/evaluation-guide.md`), and NT approved them in the mock. On phones a card is short: the name, who grades, what it works with, and the button. Only Rule-based grading keeps its second line there, for AI builders. On the first phone screen the grading cards take the place of the first test in the list: they are the way to take part, not a menu of filters.
  With `method=script`, `/evaluate` gets its own heading, "Submit your AI's answers", and the line "Download the questions, run your model or skill, then upload its answers." The person signs in with "Sign in to submit answers". The form no longer asks a person's own model to be on our list of models (the server never needed it); for a prompt or a skill it still asks which model ran it.
- **All tests**: the list that is there today, with its filter by type of grading, task and language.
- "Get help with a test" → `/evaluations/help` stands beside the list heading.
- The tab row does not show on this page (`/evaluations` and `/leaderboards` without `?evaluation=`): the cards and links do its work. It stays on the pages inside (Grade answers, Create and manage, Get help) and on the page of one test, with the names **All tests, Grade answers, Create and manage, Get help with a test**.
- One open test shows no grading cards. A link that opens a card or a task (`?card=`, `?task=`) shows the list first and the grading cards after it. Filters used on the page itself move nothing.

### 5. Exam papers for AI (`/tests`)

- Heading **Exam papers for AI**, line "Questions to answer, texts to translate or pages to transcribe. Choose an exam paper to test AIs, or create your own.", buttons **Create an exam paper** (to the box below) and **Share exam papers** (Partners).
- Two sections, with two links to them at the top:
  - **Question papers**: "Only the questions. People or an AI judge grade the answers." The monastic exam papers, with the lineage buttons, 6 first, then "Show more". Then the collections they come from. "Not public. Permission: not started." stays.
  - **With answer key** (label "Benchmark"): "Made with correct answers. Each card says what is ready and what is missing." All other sets, under Knowledge, Translation, Transcription and Other tasks. The status, the access label and "What is missing" stay on every card.
- Which section: an exam collection of a Tibetan lineage has no checked answer key today (the catalog says so under "What is missing"), so it is a question paper. The rule: `kind` is "exam-papers" and the tradition is Tibetan. The Thai and Sri Lankan exams are multiple choice with answers, so they move to With answer key → Knowledge. One rule in `sections.ts`; no data changes. Search (`?q=`), lineage links, "Show these papers", Get help, the partners box, and the source links stay.
- **Test AIs with this paper** on a card:
  - Exam papers are not public, so only the team can start a test with one (the two buttons that are there today). For everyone else the section has one line: "Not public and not open for tests yet. Permission: not started." and then "Does your institution have exam papers?" with the link "Share exam papers" → `/partners#join`. This differs from the mock, which had the link on every card: a public link would lead to a form the visitor cannot fill in.
  - A set with an answer key gets the link when its license is open (or open, non-commercial) and Studio has its task. A small table in `sections.ts` gives the task, languages and type of grading in Studio's own codes; no entry, no link. Five sets have one today: Thai Nak Tham, Daham Danuma, the BDRC Tibetan OCR benchmark, the Tibetan OCR diagnostic and Tibetan speech-to-text. It opens Studio with these filled in and access "Assigned graders only". Under it: "Get the file from the paper's page, then add it in Studio." Sets marked "Free to read" have no stated license, so they get no link.
- **Create an exam paper. What do you have?** Two boxes; every link opens Studio with access "Assigned graders only", so nothing is open by accident:
  - "Only the questions": "People or an AI judge grade the answers." → `method=human`
  - "Questions and an answer key" (Benchmark), one link for each kind of answer: "Written answers" and "Translations" → `method=ai&reference_mode=reference`; "Letter choices", "Text of page images" and "Text of recordings" → `method=script`. Each link fills in the task it knows. "The AIs being tested never see the answer key."
  - Under the boxes: "You make the paper and its test in one form. You find both under Test AIs, Your tests. Only people you invite can take part, unless you open the test to everyone." and the links "Get help with a test" and "List your paper on this page" → `/partners#join`.

### 6. "Evaluation" becomes "test"

In every text of the app and its own help pages, in four languages: an evaluation is a **test**, evaluation method is **type of grading**, evaluators, reviewers and judges who are people are **graders**, "Grade responses" is **Grade answers**. zh 评估/評估 → 测试/測試. bo དཔྱད་ཞིབ → ཚོད་ལྟ. Two other Tibetan words (དཀའ་ངལ, བསྡུར་ཞིབ) change only in the texts whose English says "evaluation": བསྡུར་ཞིབ is also the word for one comparison.
Who judged a result becomes who graded it ("Graded by invited people"). "AI judge" stays the name of the AI that grades. On `/tests`, "test set" and "test" for the material become "exam paper". Old page names inside sentences (Find AI, Rank AI, AI test papers) get the new names.

So there is one word family: an *exam paper* is the questions, a *test* is AIs answering one exam paper, a *grade* or *result* is what comes out.

Not changed: addresses, translation keys, API names, code, quoted names (BudHistBenchmark), file names and commands in docs, and the copied knowledge base pages (`src/content/docs/reference/`).

### 7. The logo of each model's maker

- Every place that ranks models shows a small logo (20px) before the model's name, as on arena.ai: the cards of Best AI for your work (Top performance and Best value), the cards and the full table under Test AIs, and the results page of one test set.
- It is the logo of the company or group that made the model: Google for Gemini, Anthropic for Claude. For models the site runs itself, the model ID says who that is. For uploaded answers only the name counts, because the ID can be another model's (today "OP-Monlam-Whisper-small" carries the ID of another model). A name gives a logo only for services that no other team can train further (GPT, Claude, Gemini, Google Vision and a few more).
- We never guess. "Mitra-Qwen" does not get Qwen's logo, and "Gemma-SEA-LION" does not get Google's: other teams trained them. Without a logo we know of, the first letter of the name stands in a gray square, so names stay in line. Today that is the case for Yigzin and PechaBridge. The team gave us the logos of Monlam and MITRA (2026-12-22); for MITRA we show the bear's head only, because the full logo cannot be read at this size, on a white tile on a dark page. A new logo is one file in `public/model-logos/` and one line in `src/data/modelMakers.ts`.
- The files come from Lobe Icons (MIT), copied into the site, so no other server sees the visitor. OpenPecha's comes from the BuddhistAI homepage. `public/model-logos/LICENSE.txt` has the license and says that a logo names the maker and does not mean support for BuddhistAI.
- One-color logos turn white on a dark page. The name stands next to the logo, so screen readers skip the logo.
- The older ranking pages (`/leaderboards/legacy`, one test set, the embed) show the logos too.
- Not in the voting pages: a logo there would tell voters which AI wrote an answer.

### 8. What does not change

Results, scores, filters, Studio, grading, languages, sign-in, donations. No backend change.

## Journeys

- **find-and-use-a-skill** (translator, project lead): step 1 sees the new menu; step 2 is Best AI for your work; the full evidence is a test page under Test AIs.
- **get-measured** (skill builder): the way in is Test AIs → Rule-based grading → Submit answers.
- **share-a-benchmark** (benchmark publisher): the way in is Exam papers for AI → Create an exam paper → Questions and an answer key, or Share exam papers.
- **understand-the-field** (funder): Home says in three steps where every result comes from.

One knowledge-base pull request updates the journeys and `handbook/status.md`.

## Tests

- Menu texts, active item and phone menu lines; the logo opens Home; `/what-works` is reachable from the footer and `/find`.
- Header at 1280px in four languages with the widest account name.
- Step line: current step and links on the three pages; "Step n of 3" on phones.
- Logos: from the ID, from the name, no guess, every file loads, no logo without a maker.
- First phone screen (360 × 640, en and bo): `/find` still shows the first result card; `/tests` shows the title of the first paper; `/evaluations` shows "Grade answers"; an opened test still shows its results.
- Every Studio link in the `sections.ts` table uses a task and languages that Studio knows.
- `/tests`: each set is in exactly one section; no public "Test AIs with this paper" link on a paper that is not public; old anchors and `?kind=` links still land.
- A locale test: no text in en, bo, zh-Hans, zh-Hant still uses the old word.
- Accessibility check on the three pages and Home, light and dark.

## Not in scope

- Addresses with the new words (`/exam-papers`, `/test-ais`).
- A page of its own for making an exam paper without starting a test. Studio makes both in one form today.
- A native reader for the Tibetan and Chinese (open item for NT).

## Goldfish review

2026-12-22. NT: "deploy after reviewing yourself."

- **Round 1**, on this design and the mock. Fresh subagents: translator with project lead, skill builder with benchmark publisher, funder with a first-time non-native reader, EGM design. 0 Blockers; Majors, all fixed above: the step line pushed the first result off a phone screen; "any exam paper" was untrue for scans and recordings; the public link on cards promised more than it gives and covered sets without a license; "Questions and an answer key" opened a form most people cannot fill in; new tests started open to everyone; the button to grade an opened test was lost; Home promised results for every kind of work; the Tibetan word rule would have changed "comparison".
- **Round 2**, on the built pages, with 40 pictures (en and bo, 360px and 1280px), the code and the translations. Fresh subagents: translator with project lead, skill builder with benchmark publisher, funder with a first-time non-native reader, code, translations. 1 Blocker and about 14 Majors, all fixed above. The Blocker: the form to submit answers refused a person's own model. Majors: two boxes after an empty search; "Start a test" and "Create a test" for one thing; "reviewer", "judge" and "grader" for one person; phones had no sign of the step at the top; the Get help form chose the first task by itself; a key was shown instead of words on the 404 page (now a test finds that).
  Not changed: Studio's own default stays public for "Create a test" and "Set up AI grading" (the form asks in its own step, and nothing is public before a person publishes it); the labels "Input language" and "Output language" under Test AIs.
- **Round 3**, on the built pages with new pictures and the logos. Fresh subagents: translator with project lead and a first-time non-native reader; skill builder with benchmark publisher and funder; code. 0 Blockers, 8 Majors. Seven are fixed: a logo by name could show the wrong maker; "Clear filters" sent an AI builder to the human grading page; an own model with instructions could not be submitted; "Share exam papers" led only to a public place (now the private form comes first); the page did not say who can read the answer key after AI grading; the plan for page images and recordings opened Studio with open participation; the grading cards moved while a person used the list. One Major is older than this change and goes to the next design (the results page): on a phone, the download of a winning skill is off the screen.
- **Round 4**, one fresh subagent on the fixes only. 0 Blockers, 1 Major (the note under "Become a partner" named only the public way), fixed, with 6 Minors.
  Left for the next design, which changes Best AI for your work and the results page: the filters above one open test on a computer, votes and cost on phones, one word for "Top performance" and "Top performing".
- **Round 5**, one fresh subagent that walked three jobs through the code. 0 Blockers, 2 Majors, both older than this change. Fixed: a person who is not signed in could think the private request was sent; the button now says "Sign in to ask the team", and the text says to press it again after sign-in. For the next design: a rule-based test scored with GEMBA uses an AI model, and the card says "Graded by a computer program".
  This is the last of the five rounds that the rules allow. The last two rounds had no Blocker, and no Major from this change is open.
