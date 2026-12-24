---
title: "People correct the drafts of recordings and page images"
date: 2026-12-24
author: Claude, from NT's plan "Creating a benchmark: user flows" (2026-12-23), Part 3
journeys: [share-a-benchmark]
pages: [/tests/paper/:id, /tests/paper/:id/correct]
state: built, not released; no demo was shown before
---

# People correct the drafts

## Problem

AIs have written drafts (Part 2). Nobody can listen to a recording, or see a page image, and correct its text on the site.

**Done when** (NT's plan): a person corrects 10 clips on a phone, closes the page, continues later, and sees which AI made the fewest mistakes. The final text makes a new version of the exam paper with an answer key.

## Rules

1. Only a person makes a correct text. Nothing goes into the exam paper before the owner chooses "Use as correct texts".
2. The names of the AIs stay hidden while a person corrects. The AIs take turns in giving the first draft, so that no AI has the advantage of being the starting point more often.
3. The site keeps the draft, which AI wrote it, the final text, who corrected it and who checked it.
4. Work is saved while the person types. A save from an older open page is refused, never merged silently.
5. A second person checks texts that somebody else finished. If the two differ, the text stays out of the paper until the owner settles it.
6. "Cannot be understood" takes a file out of the count and out of every test. It is not a mistake of the AIs.

## The card on `/tests/paper/:id`, for the owner

- How many files are done, and the button to go on.
- The writing rules: numbers, repeated words, abbreviations, unreadable letters.
- The people who check, by username or email. They get the recordings or images and the texts, and nothing else of the paper.
- "Use as correct texts" makes the next version.
- The early ranking, once all practice files are done, or 10 files when none is for practice.

## The page `/tests/paper/:id/correct`

One file at a time: the player or the image, the text, "Done", "Cannot be understood". On a wide screen the image and the text stand side by side. The drafts can be changed for one another, or for an empty field.

A person who checks sees the same page with the finished texts of others, and no drafts.

## The early ranking

- The number is the average character error rate, from the same scorer as in a test (`cer`).
- AIs are compared only on files that all of them wrote. An AI with fewer than half of the files is named, but not compared.
- An AI is called equal to the first when the difference can be chance: a paired bootstrap over the files includes zero, or there are fewer than 5 files.
- Common mistakes are words, or Tibetan syllables, that an AI wrote wrongly in the same way at least twice.

## Not in this part

- Unreadable letters inside a page are not left out of the score. The scorer (`buddhist-eval`) has no mark for them.
- The site does not choose the 15 test clips that are written without a draft. A person can choose "No draft" for any file, and the site keeps that.
- Instructions made from the common mistakes (flow A, step 5).
