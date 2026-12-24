---
title: "Make multiple choice from graded answers"
date: 2026-12-25
author: Claude, from NT's plan "Creating a benchmark: user flows" (2026-12-23), Part 6
journeys: [share-a-benchmark]
pages: [/tests/paper/:id, /tests/paper/:id/choices]
state: built; no demo was shown before
---

# Make multiple choice

## Problem

Open questions need people to grade every new AI. Multiple choice is a cheaper second test, but wrong choices that somebody invents are often too easy.

**Done when** (NT's plan): one graded question gives one or more confirmed multiple-choice questions, and the score counts them as one group.

## Rules

1. A question tests one point. Its right choice comes from the confirmed answer. Every wrong choice comes from exact words of an AI's answer, and the page shows these words next to it.
2. Only answers that every expert called wrong are used. A partly correct answer never becomes a wrong choice, because parts of it are true. When the grades change later, the question cannot be used any more.
3. An AI words the choices alike, and must not repair a mistake. A question with fewer than two real mistakes is not made.
4. A person confirms every question. They can correct or remove choices, not add their own.
5. Four AIs then see the choices three times each, in another order each time, without the question. When they find the right one much more often than by luck (5%), the question is left out until its choices are written again. Rewritten choices need a new confirmation and a new check.
6. The check is not forced. The owner sees how many questions are not checked.
7. The result is an exam paper of its own. The open questions stay the main test. Questions that every AI answered well stay open questions, and the page says how many.
8. Questions from one open question count as one in the score.
9. The order of the choices is mixed, and does not change between versions.

## Not in this part

- An AI judge that grades single answers (Part 7).
- Showing on the leaderboard how many groups there are. The number is in the details of each score.
