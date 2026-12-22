---
title: "Best AI for your work: a ranking for each task, in your language"
date: 2026-12-22
author: Claude, requested by NT (ngawangtrinley)
journeys: [find-and-use-a-skill, understand-the-field]
pages: [/find, /evaluations?evaluation=…]
state: draft
---

# Best AI for your work: a ranking for each task, in your language

## Problem

NT, 2026-12-22: "check out AI Arena's UI https://arena.ai/leaderboard ranking the models for different tasks. I think we should have something similar", "the different tabs for most important tasks is great too", and "I guess we can still put the language filters and by default show stuff for the locale you picked? let's say if a user selects the site in chinese they will want to see the performance into chinese".

Today the page opens with four large task buttons, filters, and cards with much small text. A person reads several lines before seeing which AI is best, and sees only one or two AIs in each card, never the ranking. The page starts with all languages.

## Decided by NT

- A layout like arena.ai/leaderboard: tabs for the most important tasks, the top picks, a bar chart, rankings with logos.
- Language filters stay. The start value is the language of the site.
- Earlier the same day: someone asked if the site is turning into an AI arena. So the colors, words and steps stay ours.
- From before: results first, refine later; Knowledge, Translation and Transcription first, other tasks under "More tasks"; Best value only where the costs are confirmed.

## Change

### 1. Tabs

One row under the heading: **Overview**, **Buddhist Knowledge**, **Buddhist Translation**, **Transcription**, then **More tasks** (the list that is there today). They replace the four large buttons. The addresses stay (`?task=…`), so links from Home keep working. On phones the row scrolls sideways; the tab in use is always in view. Each tab is a link, so Back returns to the tab before.

### 2. The language starts at the language of the site

- One field, **Language**, in every tab but Translation. For transcription it is the language of the pages or recordings; for every other task it is the language of the AI's answer. Translation has two: **From** and **Into**. "Into" starts at the language of the site. "From" starts at all languages.
- English → English, བོད་ཡིག → Tibetan, 简体中文 and 繁體中文 → Chinese (tests have one code for Chinese today).
- What the person chooses wins over the start value and is remembered on this page. "All languages" is a choice too. A link with a language in its address wins over both. When the person changes the language of the site, the page starts at the new language again.
- **Nothing is hidden by the start value.** Results in the language come first. Under them, "Results in other languages" shows the rest, each with its language.
- When there is no result in the language, one line says so: "No results into Chinese yet. These are the closest results we have." Then come the results in other languages. The line has a link to create a test for that language.
- Two old tests have no language recorded. They stand under the other languages with "Language not recorded". The owner can add the language in Studio.
- The two languages chosen for a translation still go along to the filters of Test AIs, as today. A language chosen in the other tabs does not, because there it would hide tests.
- Transcription keeps the choice between both kinds, scanned pages and recordings, with shorter names so the row fits a phone.

### 3. A task tab

- **The main ranking.** One test in a large panel: the test that compares the most AIs in the language. Who graded, when and how many items stand under the picks, so that a phone's first screen shows the best AI.
- **Two picks** side by side: *Top performance* and *Best value*, with logo, name and result in plain words. Without confirmed costs, one line says why there is no Best value.
- **Bar chart** of all AIs in that test, best first, at most 10, with logo, name and number.
  - Computer: upright bars with the logo and name under each. A chart of five AIs or fewer stands beside the picks. Phone and tablet: lying bars, one line each, so long names stay readable.
  - Error rates are shown as mistakes in 100 characters, as the cards say today, from zero, with "Fewer is better, so a shorter bar is better."
  - Elo ratings have no natural zero. The chart then starts at a round number under the lowest rating, and says so.
  - The best AI has the strong blue, the others a lighter blue. So the best one stands out where a shorter bar is better. The names and numbers are text, so nothing depends on color.
  - Pointing at a bar shows votes, cost and skill. The full table has the same numbers.
- A button **See the full results** opens the page of the test.
- Other tests of the task follow as small rankings (section 4).

### 4. Overview, and small rankings

Overview shows small rankings side by side, one for each test, in the order Knowledge, Translation, Transcription, other tasks. Each card has the task and language, the name of the test, the best three AIs with logo and number, the Best value where there is one, and who graded. A thin bar stands under each name where bars start at zero (error rates). A small card has no room to say where Elo bars start, so there the numbers stand alone. The whole card opens the full results.

There is **no overall ranking of all tasks**, unlike arena.ai: each test has its own questions and its own scale, so one number for all would be invented. The line under the results says that Top performance is the best AI in one test.

### 5. What moves

- The switch "Top performance / Best value" goes: both stand side by side now. Old links with `prefer=value` still open the page.
- Search, context, type of grading and, in Overview and the other tasks, the language of the material stay under "More filters", closed at first at every width.
- Page numbers go: the page asks for all tests at once (100 at most) and shows the first twelve small rankings of each part, with a button for the rest.
- "How to read these results" stands under the results as one line and a button, at every width.
- The empty states, "My work is not in this list", and the boxes at the end of the page stay.

### 6. The page of one test (left over from the reviews of the three steps)

- With one test open, the filter row for the list is hidden on computers too. The ranking moves up. The filters come back when they are the reason why a linked test does not show.
- On phones, votes and cost stand under the name of each AI, and the link to get a skill too. Today they are off the screen.
- "Top performing" becomes "Top performance", the word used everywhere else.
- A rule-based test that is scored with an AI model (GEMBA) says "Graded by an AI judge", not "by a computer program".

## What does not change

Scores, ranks, who may see what, the server. No number is made up: the page shows only what the server sends. No confidence ranges, because the server has none.

## Journeys

- **find-and-use-a-skill:** step 2 becomes: opens Best AI for your work, sees rankings in their own language, opens the tab of their task.
- **understand-the-field:** a funder sees in Overview which tasks have results and in which languages.

## Tests

- Start language for the four site languages; a remembered choice and an address win; "All languages" is kept.
- Nothing is lost: every ranked test the server sends is on the page, in one place.
- No result in the language: the line and the closest results.
- The main ranking is the test with the most AIs in the language.
- Chart: order, numbers, start of the axis for Elo and for error rates, at most 10.
- Best value never shows without confirmed costs.
- First phone screen (360 × 640, en and bo) shows the first ranked AI.
- Accessibility check, light and dark; Tibetan names do not overflow.

## Reviews

Goldfish rounds and what they changed are listed here.
