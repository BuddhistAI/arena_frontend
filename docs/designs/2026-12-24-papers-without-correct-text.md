---
title: "Exam papers of recordings and page images, before their correct texts exist"
date: 2026-12-24
author: Claude, from NT's plan "Creating a benchmark: user flows" (2026-12-23), Part 1
journeys: [share-a-benchmark]
pages: [/tests, /tests/new, /tests/paper/:id, /evaluations/new, /docs#create-a-benchmark]
state: demo approved 2026-12-24; built, not released
---

# Exam papers of recordings and page images, before their correct texts exist

## Problem

A person collects 20 clips of a teacher. Nobody has written the correct texts yet: that is the work they want help with. The site refuses the clips until every one has its correct text, so they cannot start.

**Done when** (NT's plan): a person uploads 20 clips without text, sees "0 of 20 have a correct text", and nobody can start a scored test with them.

## What the code does today

Checked on `main`, 24 December 2026 (backend `2ed3cba`, frontend `e4bcd0a`). NT's plan is right that `service/papers.py` refuses these papers, in `parse` and in `_check_files`. It does not mention:

1. **The browser refuses them too:** `rowProblem` in `components/papers/questionFiles.ts`.
2. **The zip file is checked only together with the answer key.** `_check_files` returns before `validate_challenge_data` when no program can grade. Without the refusal, a broken zip or a missing clip would be saved.
3. **New questions without a new zip would remove the stored zip.** `_store` sets `media_key` to None and `replace_questions` deletes the old file. Today the zip check prevents this for recordings.
4. **The owner would read a wrong sentence.** A paper that cannot be tested says "Only its maker can start a test", also to its maker.

The server already refuses a scored test when a correct answer is missing (`_program`, `grading`, `check_methods`). That rule stays as the only gate.

## Rules of this design

1. A paper of recordings or page images can be saved with none, some or all of its correct texts.
2. It is **ready** when it has at least one **test** example and every test example has its correct text. Until then nobody can start a new test with it. Tests and drafts made before keep their own copy.
3. Practice examples are never in a scored test.
4. Files are checked when they are uploaded, with or without texts.
5. Adding texts never removes a recording, an image or another text.

Letter choices (A, B, C) still need every answer: a letter question has its answer when it is written.

## Change

### 1. Create an exam paper, `/tests/new`

For Recordings and Page images only:

- The table has the columns `file`, `answer` and `set`. Only `file` is required.
- `set` is `practice` or `test`, in small or capital letters. An empty cell, or no such column, means `test`. Another word is refused with its row number.
- An `answer` with only spaces counts as empty.
- The zip file stays required.
- The text over the buttons becomes: "A CSV or JSONL file with the column file (the name of the recording). If you have them, add answer (the correct text) and set (practice or test). A spreadsheet can save a CSV file." The same for images.
- The button for the table is named "The table".
- An (i) beside `set`: "Practice examples are for improving AIs and instructions. They never count in a score."
- After the file is read: "20 recordings, 0 with the correct text", and, if there are any, "10 for practice, 10 for the test".
- The example file gets the `set` column, and one row without an answer.
- Beside **Everyone**, in sight: "Others see the names of the files, not the files. People who take part in a test get the files of its test examples."

"Only me" stays the default.

### 2. The paper's page, `/tests/paper/:id`

- The line of facts counts the test examples: **"0 of 20 have a correct text"**. With practice examples: "0 of 10 test examples have a correct text · 10 for practice". When all test examples have one: "with answer key", as today.
- In place of **Test AIs with it**, the owner gets the button **Add correct texts**. It opens the form below. Other people read "Correct texts are missing". When the paper is ready, "Correct the texts" beside the examples opens the same form.
- If every example is for practice, the owner reads "Mark at least one example as test" above the same button.
- In the list of questions, a practice example has the label "Practice". For the owner, an example without a text says "No correct text yet".

**New form, "Add correct texts"** (owner only, these two kinds only). It takes one table with `file`, `answer` and, if wanted, `set`. No zip file.

- Each row is matched by `file`. A row with a text adds it, or replaces the text that is there.
- **An empty cell changes nothing. Recordings that are not in the table stay as they are.** So a person can send 8 texts today and 12 next week, in the same table or in two.
- A `file` that the paper does not have is refused with its row, and nothing is saved.
- Before saving: "8 texts are new, 1 changes." In sight: "All recordings stay."
- Saving makes a new version of the paper, like every change of its questions.

**Replace the questions** stays as it is, with table and zip file together, for a person who wants other recordings. For these kinds it is named "Replace the recordings" or "Replace the images".

The list of versions shows the same count for each version.

**Changed after the demo of 24 December.** The owner sees a card under the facts: the count, a bar, how many are for practice, "Add correct texts", and "Test AIs with it", which is off until the paper is ready, with the reason in words. The line of facts then gives only the number of recordings or images. Each one in the list says "Practice" or "Test". The form for a new paper shows a small example table, and says in sight what practice means.

### 3. Lists and choosing a paper

- On `/tests` the line of an unfinished paper shows the same count, and "Correct texts are missing" where **Test** would be. The filter "Questions only" shows it, "Benchmarks" does not.
- `/evaluations/new` does not list it. A link with its id says "Correct texts are missing", not "Only its maker can start a test". So does the longer form in Studio.

### 4. Server, `arena_backend`

**`service/papers.py`**

- `parse`: only `letters` requires an answer. For the two media kinds it reads `set` and stores `"set": "practice"` on the case. A test example stores nothing, so papers saved before mean the same as now. `parse_cases` drops unknown keys, so `set` is put back after it, like `media`.
- `facts`: adds `answered` (test examples with a text) and `practice`. For the media kinds `has_key` follows rule 2. The other kinds do not change.
- `_check_files`: for the media kinds, first check the zip and the file of **every** case. Then run the scorer's check on **every case that has a text**, practice too, and on those only. With no texts, skip it. A row without a text must not be sent: the scorer refuses it.
- `replace_questions`: no change. Because the zip is now always checked, a table without a zip is still refused.
- New `add_answers`: changes `cases` as described in 2, checks the texts, and keeps the old and the new version. It never touches `media_key` or the storage. If nothing changes it answers 409.
- `create_test`: copies the test examples only. If the paper has practice examples, the test gets a new zip with only the files of its test examples, written through a temporary file, because a zip can have 2 GB. Without practice examples the zip is copied as today.
- `read`, `listing` and `versions`: add `answered_count` and `practice_count`. `_questions` adds `set`.

**`routers/platform.py`**: `POST /platform/papers/{id}/answers` with `answers_file` and an optional `note`, for the owner and administrators.

**`service/challenge_data.py`**: the check of the zip gets a public function that needs no correct answers.

**`service/platform_evaluations.py`**, `_check_paper`: a draft that has its own benchmark, and whose way of grading does not change, is not checked against the paper again. Otherwise a finished draft could not even be renamed after its paper got recordings without texts.

**`ports/object_storage.py`** (found while building): the S3 upload closed the file it was given, and starting a test reads the zip again after storing it. So a test from a paper with a small zip failed on the real storage, though not in the tests, which use a stand-in. The upload now leaves the file open.

**No migration.** `cases` and `facts` are JSON. Papers and versions saved before have no `answered`: it is then the number of questions if `has_key`, else 0. The pages show the count for the media kinds only, and every old paper of these kinds is complete.

### 5. Documentation

When it is live, in the frontend: `src/content/docs/create-a-benchmark.md` (the first row of the table, and the paragraph that tells people to keep their files and contact us), and steps 5 and 6 of `create-a-benchmark-ai.md` (one table with `set`, one zip, no separate `-to-check` files). In the backend: `docs/platform.md`.

New words come in `en`, `bo`, `zh-Hans` and `zh-Hant` in the same pull request.

## Not in this part

- Running AIs on the clips (Part 2). The page does not promise it.
- Listening, looking and correcting on the site (Part 3). Its screen can save through the same `add_answers`.
- The length of a clip. It matters for Part 2. The guide already advises 10 to 30 seconds.
- `set` for written questions and translations. It is ignored there, as today.

## Tests

Backend:

- 20 recordings without texts are saved: 0 of 20, every way to grade is false, and starting a test is refused for the owner and for others.
- Some texts: still refused. All test examples: allowed, also when practice examples have no text. Only practice examples: never ready.
- The test holds no practice example, neither in its questions nor in its zip.
- Without texts, a missing file, a broken zip and no zip are refused, with the file named.
- `add_answers` with 8 of 20 rows: 20 recordings, 8 texts, the zip is still there. Then a table of 20 rows with 8 empty cells: 20 texts. An unknown file changes nothing. Other people cannot use it. The zip is still there when saving fails.
- A bad text is refused, also on a practice example. An unknown word in `set` is refused with its row. An answer of spaces is no answer.
- Letter choices without an answer are still refused.
- A draft made from a ready paper can be renamed after the paper becomes unfinished.
- A paper saved before this change reads and starts a test as before.

Frontend: `questionFiles` reads `set` and accepts missing texts for the two kinds only; the page, the list, `/evaluations/new` and Studio show the right sentence to the owner and to others; the form says how many texts are new.

## Order

1. Backend. The present site keeps working: its form still asks for the texts.
2. Frontend, with the documentation.

**To go back:** the frontend can be reverted alone. The backend cannot, once a paper has practice examples: the old code would put them into a scored test. Then repair it forward, or first set those papers aside.

## Open questions

| # | Question | This design assumes |
|---|---|---|
| 1 | **Do people upload the practice examples too?** NT's plan says yes. The present guide says "only the test table". | Yes: one paper with both, marked in `set`. If no, `set`, rule 3 and the smaller zip go. |
| 2 | Must every example name its source and permission on the site? NT's plan has it as a rule. Today the site asks once for each paper, when it is shared with everyone. | No: the person keeps `sources.csv`, as the guide says. |
| 3 | May an unfinished paper be shared with everyone? | Yes, as for written questions. Others see the file names, not the files. |

## Review

`CLAUDE.md` is not in either repository, so this followed the way of the designs of 23 December: fresh readers who had not seen the work.

| Round | Readers | Found | Done |
|---|---|---|---|
| 1 | Benchmark publisher; a check of each claim against the code | 1 Blocker, 9 Major (one point found by both), 7 Minor | A form that only adds texts, in place of a replacement that could drop recordings; one count that agrees with "ready"; a button that opens the form; who gets the files; old drafts stay editable; the way back is corrected |

The new form came after round 1 and has not been read by a fresh reviewer.
