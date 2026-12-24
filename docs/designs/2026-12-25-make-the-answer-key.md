---
title: "Make the answer key from graded answers"
date: 2026-12-25
author: Claude, from NT's plan "Creating a benchmark: user flows" (2026-12-23), Part 5
journeys: [share-a-benchmark]
pages: [/tests/paper/:id, /tests/paper/:id/key]
state: built; no demo was shown before
---

# Make the answer key

## Problem

Experts have graded the answers of the AIs and noted what is wrong. The exam paper still has no correct answers, so it is not a benchmark.

**Done when** (NT's plan): a paper with only questions becomes a benchmark on the site, and an answer that nobody confirmed can never be in it.

## Rules

1. The site proposes one answer for each graded question: the best one. When every expert called it correct, its words do not change. Otherwise an AI corrects it with the experts' notes.
2. The AI returns only its changes, not a new text. The site applies them to the answer, so nothing changes that is not listed. The page shows each change with the note that caused it.
3. The owner can also do it without an AI and without cost: the best answer and the notes as they are.
4. Only a person makes an answer correct, with "Yes, correct" or "Fix it". The page says who confirmed it and when.
5. An expert sees the correct answer to a question only after they graded all its answers. Otherwise they would grade with it in mind. An invited expert can confirm answers; only the owner puts them into the exam paper.
6. A question can have several correct answers, each with the name of its tradition.
7. Each answer has help for grading: the points it must say, the mistakes that make it wrong, and the sources. An AI may name a source only from a note or from the answer.
8. "Put into the exam paper" makes the next version of the paper. Tests that exist keep their version. When the owner lets an AI judge read the correct answers, it gets all accepted answers and the help for grading.

## Not in this part

- Multiple choice (Part 6) and an AI judge that grades single answers (Part 7).
