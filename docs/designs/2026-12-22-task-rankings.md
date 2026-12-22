---
title: "Best AI for your work: a ranking for each task, in your language"
date: 2026-12-22
author: Claude, requested by NT (ngawangtrinley)
journeys: [find-and-use-a-skill, understand-the-field]
pages: [/find, /evaluations?evaluation=…]
state: reviewed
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

- One field, **Language**, in every tab but Translation: the language of the AI's answer. For transcription it is **Language of the material**, the pages or recordings. Translation has two: **From** and **Into**. "Into" starts at the language of the site. "From" starts at all languages.
- English → English, བོད་ཡིག → Tibetan, 简体中文 and 繁體中文 → Chinese (tests have one code for Chinese today).
- What the person chooses wins over the start value and is remembered on this page. The language of recordings and pages is a choice of its own: Tibetan recordings do not ask for translations into Tibetan. "All languages" is a choice too. A link with a language in its address wins over both. When the person changes the language of the site, the page starts at the new language again.
- **Nothing is hidden by the start value.** Results in the language come first. Under them, "Other results" shows the rest, each with its language.
- When there is no result in the language, one line says so: "No results for translation into Chinese yet. Here are the other results we have." Then come the other results; the one in the large panel is among those that share the most with the choice. The line links to help. When a filter is on, it speaks of the filters and offers to clear them, because there may be results without them.
- Two old tests have no language recorded. They stand under "Other results" with "Language not stated". The owner can add the language in Studio.
- The languages a person chose for a translation still go along to the filters of Test AIs, as today; the start value does not. A language chosen in the other tabs does not, because there it would hide tests.
- Transcription keeps the choice between both kinds, scanned pages and recordings, with shorter names so the row fits a phone. With both kinds, each has its own large ranking.

### 3. A task tab

- **The main ranking.** One test in a large panel: the test that compares the most AIs in the language. Who graded, when and how many items stand under the picks, so that a phone's first screen shows the best AI.
- **Two picks** side by side: *Top performance* and *Best value*, with logo, name and result in plain words. One line under Best value says what it is: "The cheapest of the AIs close to the top." Without confirmed costs, one line says why there is no Best value.
- **Bar chart** of all AIs in that test, best first, at most 10, with logo, name and number.
  - Computer: upright bars with the logo and name under each. A chart of five AIs or fewer stands beside the picks. Phone and tablet: lying bars, one line each, so long names stay readable.
  - Error rates are shown as mistakes in 100 characters, as the cards say today, from zero, with "Fewer is better, so a shorter bar is better."
  - Elo ratings have no natural zero. The chart then starts at a round number under the lowest rating, and says so. No bar is less than half of the longest, so that a small lead does not look like a large one. It also says what the number means. So the rating stands at the bars only, and a pick shows its votes.
  - The skill an AI worked with stands under its name: one model can be in a ranking with and without a skill.
  - The best AI has the strong blue, the others a lighter blue. So the best one stands out where a shorter bar is better. The names and numbers are text, so nothing depends on color.
  - Pointing at a bar shows comparisons and cost. The full table has the same numbers.
- A button **See the full results** opens the page of the test. A link beside it goes to what works for other people in this task.
- A ranking that can still change says so: "Voting open", "Partial results" or "Early result".
- Other tests of the task follow as small rankings (section 4).

### 4. Overview, and small rankings

Overview shows small rankings side by side, one for each test, in the order Knowledge, Translation, Transcription, other tasks. Each card has the task and language, the name of the test, the best three AIs with logo and number, the Best value where there is one, and who graded. The numbers stand without bars: bars of two tests side by side would look like one scale. The whole card opens the full results. One line under the cards names the main tasks that have no results yet in the chosen language, each with a link to its tab.

There is **no overall ranking of all tasks**, unlike arena.ai: each test has its own questions and its own scale, so one number for all would be invented. The line under the results says so: "Do not compare numbers between tests."

### 5. What moves

- The switch "Top performance / Best value" goes: both stand side by side now. Old links with `prefer=value` still open the page.
- At the end of the page, AI builders have a link to submit answers, where a test in the list is graded by a computer program.
- Search, context, type of grading and, in Overview and the other tasks, the language of the material stay under "More filters", closed at first at every width.
- Page numbers go: the page asks for all tests at once (100 at most) and shows the first twelve small rankings of each part, with a button for the rest.
- "How to read these results" stands under the results as one line and a button, at every width.
- The empty states, "My work is not in this list", and the boxes at the end of the page stay.

### 6. The page of one test (left over from the reviews of the three steps)

- With one test open, the filter row for the list is hidden on computers too. The ranking moves up. The filters come back when they are the reason why a linked test does not show.
- On phones, comparisons and cost stand under the name of each AI, and the link to get a skill too. Today they are off the screen.
- "Top performing" becomes "Top performance", the word used everywhere else.
- A rule-based test that is scored with an AI model (GEMBA) says "Graded by an AI", not "Rule-based grading".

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

Goldfish rounds with fresh reviewers: the personas translator, project lead, funder and skill builder with pictures of the built page (4 tabs, 3 languages, phone and computer), and one reviewer for the code against this design.

**Round 1: 0 Blocker, 15 Major, 21 Minor.** Changed:

- Elo ratings are explained, and say that a small difference can be chance.
- Small cards show numbers without bars. They say "Best 3 of 5 AIs".
- Rankings that can still change say so. The skill stands under the name of the AI.
- Overview names the tasks without results. AI builders have a link to submit answers.
- "We have no cost data for this kind of test" in place of "no costs", which reads as free.
- The large panel takes its test from the closest results only. Transcription uses the words of its buttons, Scanned pages and Recordings.
- No Best value and no cost when the full ranking says that the costs are not complete.
- Back leaves "My task is not here". A change of the site's language on the open page starts at the new language. Old links keep both languages. Tests without a language cannot break the page. Failed requests say so.
- Tibetan: "source text" and "translation" for the two languages, one kind of digit, dates in numbers. All of it still needs a native reader.

**Round 2: 0 Blocker, 5 Major, 22 Minor.** Changed:

- The line about missing results is for the chosen language, not for all languages together.
- The note says how an AI gets into a ranking: submit answers where a computer program grades; elsewhere the owner of the test chooses the AIs. The link keeps the task.
- The link from the large panel to what works uses the task of that test, so recordings do not lead to scanned pages.
- A test whose results only the team may see is no longer called "still collecting results". The button to unfinished tests opens a list that has them.
- "These are the closest results" became "Here are the other results we have": nothing measures closeness outside translation.
- The bars of an Elo rating start lower. The line under the results says that a small difference can be chance. BLEU has one sentence.
- The large panel says when the number of items is not recorded. Votes by an AI say so.
- Screen readers and keyboard: one status at a time; the focus goes on when a button removes itself.
- Tibetan and Chinese words. All of it still needs a native reader.

**Round 3: 0 Blocker, 2 Major (both from the code check; the four personas found none), 13 Minor.** Changed:

- The reason for a missing Best value is now true in every case: it also needs two AIs close to the top.
- With a filter on, a task whose tests are all unfinished no longer says "No test yet".
- A task with a test without a stated language is not called a gap. Links from that line keep the language.
- "Do not compare numbers between tests" shows on every tab with more than one test. The Elo rating left the picks: its meaning stands at the chart.
- Less at the end of the page: one link to what works, and the link to submit answers only where that is possible.
- Old links with the language under the other name open at that language.

**Round 4: 0 Blocker, 3 Major, 13 Minor.** Changed:

- Transcription with both kinds leads with two large rankings, one for scanned pages and one for recordings. One of the two alone sent people to an AI for the other kind of work.
- The page no longer says "No results in Tibetan yet" when a listed test has no stated language: it says that no result is marked as Tibetan.
- The links to tasks without results start at the top of the tab, with the keyboard focus there.
- "120 comparisons" in place of "120 votes": under the name of the winner, votes read as votes won.
- A task with no result has four different boxes: no test yet, no results yet, still collecting results, results for the team only. Without any test, the language fields are not shown. With a filter on, each box offers to clear it, if that would show something.
- A skill with the same name as its row is not named twice. The search field keeps the letters typed while the list changes.
- "Early result" and "Best value" in Chinese and Tibetan. All of it still needs a native reader.

**Round 5, the last one: 0 Blocker, 1 Major, 10 Minor.** The Major was the round 4 fix for Transcription: it did not work when only one kind has a result in the language, as in Tibetan today. Changed:

- Each kind of transcription always has its large ranking with its name above it, under "Other results" when it has none in the language.
- The choice between scanned pages and recordings stays when one of them has no test. Open filters stay while a person types.
- "Comparisons" also in the reason for a missing Best value and in the note about early results. "A small difference can be chance" stands beside every Elo rating.
- A test that stopped is no longer called "still collecting results". The button to unfinished tests of two kinds opens both.
- The tab in use keeps both languages of a shared link. "Show more" does not stay on in the next tab.

The limit is five rounds, so no sixth round checked these last changes; tests and pictures of all tabs did.

Not changed: "Step 3 of 3" on phones stays, because the three steps are NT's decision for every page. The two old tests without a language need their owner in Studio. "Create a test" and "Create an exam paper" stay two names, because they are two steps.
