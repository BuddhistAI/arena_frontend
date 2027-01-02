---
title: "Experts grade each answer of the AIs"
date: 2026-12-24
author: Claude, from NT's plan "Creating a benchmark: user flows" (2026-12-23), Part 4
journeys: [share-a-benchmark]
pages: [/tests/paper/:id, /tests/paper/:id/grade]
state: built; no demo was shown before
---

# Experts grade each answer

## Problem

On the site people choose the better of two answers. That does not show whether an answer is correct, or which words are wrong.

**Done when** (NT's plan): an expert grades 4 answers to one question on one screen, and the owner reads and downloads every note with the words it is about.

**Changed on 2 January 2027.** The page of an exam paper no longer asks AIs for answers to written questions and translations: making a paper and testing AIs are separate jobs, and "Test AIs with it" starts a test. So rule 1 no longer starts from this page. Papers that already have AI answers keep their grading. New papers get no single answers to grade, because a test compares two answers.

## Rules

1. Every AI answers every question once, and the answers are saved. The highest cost is in sight before the start, and the AIs stop at it. This is the same machine that writes drafts (Part 2).
2. The names of the AIs stay hidden from everybody who grades. The owner sees them in the scores, once 10 questions are graded (all, if the paper has fewer).
3. A grade has a verdict (correct, partly correct, wrong) **and** a score from 0 to 100. Without both it does not count. Notes are optional.
4. A note points at selected words. The site keeps the words and their place, so a note never moves.
5. Experts do not see each other's grades, or the correct answers. The page tells them that the owner sees their grades with their name.
6. Work is saved while the person types. A save from an older open page is refused.
7. Invited experts have no daily limit here. The limit of 10 comparisons a day in the arena protects the money for new AI answers; these answers are paid once, at the start.

## The scores

- The number is the average score, on the questions where every compared AI has a grade. A question that two people graded counts once.
- An AI is called equal to the first when the difference can be chance (a paired bootstrap, or fewer than 5 questions).
- The page says "Graded by people".

## Not in this part

- Traditions: when experts differ because of their tradition, the owner sees that the verdicts differ. Several correct answers, each with its tradition, come with the answer key (Part 5).
- Showing the questions first where the AIs disagree.
