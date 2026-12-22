# The "Result of the day" card: a small ranking

Status: built, 2026-12-22. Changes part 2 of `2026-12-22-overview-and-homepage.md` (the card only).

## Problem

NT, the maintainer, about the card on Home: "it doesn't look that good". It had two or three wide upright bars, a lot of empty space, and five lines of small print. Two of them said only that something is not known ("Language not stated", "Date not recorded").

## Who and where

- Page: Home. Journey: find the best AI (first step).
- Personas: a translator or teacher who wants to know which AI to use; a funder who looks for a minute.

## The card now

1. "Result of the day", and at its right a button with only an icon: "Show another result" (its name is there for screen readers, and on a mouse).
2. The kind of work, the traditions and the language, on one line. A language that is not stated is left out.
3. The best AI: its logo, "Number 1: name", its score in large numbers, and a thick bar. Under it, how far it is ahead of number 2, with "this can be chance" when the difference is that small.
4. The next four AIs: logo, name, score and a thin bar each. All bars start at zero. A full line is 100; for numbers that are not out of 100, it is the best AI.
5. What the numbers are ("Characters right, out of 100") and who graded.
6. An (i) button: how to read the numbers, which differences can be chance, what comparisons do not say, the number of tests in an average, and the date if it is recorded.
7. "See the full ranking".

A mark such as "Early result" or "Still open" stays in sight, not behind the (i).

## Rules

- AIs with the same best number share the first line ("A, B: same result"). Nobody is called number 1 then.
- Each kind of work has one result. The earlier second kind of fact ("X is ahead of Y") is removed: a known assistant in the best five is in the list anyway.
- The card still changes once a day, and never by itself while a person reads. After "Show another result", the new first line is read out.
- Numbers come from the ranking. Where no honest bar can be drawn, there is only the number.
- With no result at all, there is no card, as before.

## Checks

Unit tests (`src/pages/sitePages.test.tsx`), the browser test for Home on computer and phone with the accessibility scan, and pictures in light and dark, English and Tibetan.

## EGM review

Round 1 (a fresh reviewer, as the translator, the funder and an engineer): one Major. "Number 1" stood in large type while only the (i) said that a very small lead can be chance. Fixed: the lead stands under the first bar, always in sight. Minor ones fixed: how to read other numbers, the number of tests in an average, and the maker's name for screen readers and in ties.

Round 2 (another fresh reviewer): no Blocker or Major. Fixed: the lead, with "this can be chance", is read out too after "Show another result". Left as it is: where the size of a chance difference is not known (numbers other than wins and mistakes), only the (i) warns.

Round 3 (another fresh reviewer): no Blocker or Major. Fixed: what the number is, is read out with it. Left for later: many AIs with the same best number make a long first line.
