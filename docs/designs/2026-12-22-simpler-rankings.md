---
title: "Simpler rankings, and one tab for each task"
date: 2026-12-22
state: built
journeys: [find-and-use-a-skill, understand-the-field]
pages: [/find, /evaluations]
---

# Simpler rankings, and one tab for each task

## Why

NT compared our page for Buddhist Knowledge with arena.ai (2026-12-22): "can you see a difference in clarity of information?" Arena shows a label, the name of the best AI, one short line, and the chart. We show about nine lines of text before the chart, and say some things twice: that a small difference can be chance, "estimate", "wins in 100". NT also asked for more tasks in the row of tabs, "like they do": "speech transcription (STT), image transcription (OCR), etc". And: "I think we should have at least Best Performance and Most Efficient. the model can be tbd if cost is missing".

This replaces parts of [the language in the title](2026-12-22-language-in-the-title.md), sections 3 and 4, and the choice of three tabs with a "More tasks" list (2026-12-20).

## 1. The ranking of one kind of work

From top to bottom:

1. The title of the page with the language: "Buddhist Knowledge in English". As today.
2. One line about the test: "50 questions in English, about Tibetan Buddhism (Geluk) · Graded by an AI". A school stands in brackets after its tradition.
3. Two picks side by side, on a phone one under the other:
   - **Best performance**, with an (i). The name of the best AI, large, and one line: "81 wins in 100 comparisons, 6 more than number 2". For error rates: "97.9 characters right, out of 100, 3.0 more than number 2". The marks "Early result" and "Voting open" stay beside it. All cases in the table of section 5 of the earlier design stay, here and on the page of a test, in these shorter words: AIs with the same number, one AI only, other scores, too few votes. A confirmed cost of one answer stands in the line.
   - **Most efficient**, with an (i): the cheapest of the AIs close to the top. The name and one line: "3 fewer wins in 100 than number 1, $0.002 for one answer". When it is the same AI, its name stands there again. **When costs are missing: "To be decided", and a short reason.** We never pick an AI from costs that are not confirmed. On a phone this pick is one or two small lines, so that the bars stay near the first screen. While results load, neither text shows.

     | Case | Reason |
     | --- | --- |
     | Costs of the test not confirmed | "Costs not confirmed yet" |
     | OCR, speech: people send in answers | "No cost data for this kind of test" |
     | Confirmed, but not two AIs close to the top with enough comparisons | "Needs two AIs close to the top, with enough comparisons and known costs" |
     | Average of several tests | "See each test below" |
     | An older run, or a ranking newer than the pick | Only "To be decided" |
4. The chart. Numbers and bars as today, from 0 to 100, or from a higher number when the chart says so. **Each bar has a thin line: the range in which the number can move by chance.** The number stands above the line. A short key names it: "Thin line: how far a number can move by chance".
5. "See the full results" and "See what works for other people". As today.

Above the chart only what a person needs to not read the bars wrongly, when it is true: "Bars start at 70, not at zero", "Lower is better", "Best 15 of 18 AIs", the name of a number that is not out of 100, and, for a test without ranges, "A small difference can be chance".

**The (i) of Best performance** opens a short list, in this order: for comparisons, that the number shows which answers were preferred, not how many are correct, and what the thin lines are (other scores have their own caution); who graded, and what the AI that graded had; how the number is made, with the word "estimate"; the name of the test, the date and how many AIs. **The (i) of Most efficient** says how it is picked, and, without one, what is missing. For an average of several tests: the tests with links, and how the average is made.

**The names are new on the whole site**: "Best performance" in place of "Top performance", "Most efficient" in place of "Best value" (NT, 2026-12-22). The rule behind each stays the same.

## 2. The range

The server gives no ranges, but it gives the number of comparisons of each AI. From that we calculate the range (95%): 1.96 × √(2500 / comparisons) wins in 100, never less than 1.96 × √7.2, because the last comparisons always move an Elo rating a little. With 50 comparisons this is 14 wins up and down. It is the same rule that gives "A difference of less than about 20 can be chance" today. A range ends at 0 and at 100. For an average, the range of each AI is 1.96 × √(sum of weight² × variance of the test). It ends at 0 and 100 only at the very end. Without a number of comparisons, and for every score that does not come from comparisons (OCR, speech, BLEU), no range is shown, and the note about chance stays. The (i) says that two lines can overlap a little and the difference can still be real. Overview and Home have no ranges and keep their words about chance.

Someone who cannot see the chart gets the range in words at each bar: "between 67 and 95".

## 3. The page of one test

The same short line, and the same ranges, in "Which AI did best?". The cautions stand in "What the score tells you" on that page.

## 4. Overview

Each column has less text under the bars: what the number is, how far the best is ahead (with "this can be chance", because these small charts have no ranges), "Graded by an AI · Dec 15, 2026", and "Most efficient: To be decided" (or the name of the AI).

## 5. The tabs

One row that moves sideways, with an arrow at its end when there is more: Overview, Buddhist Knowledge, Speech transcription (STT), Image transcription (OCR), Buddhist Translation, then the other tasks that can be tested here (Summarization, Text correction, Text segmentation, Search & retrieval), and "My task is not here".

- Tasks with a public result come first, in the order above. A task with results on the open page counts too. After them stands "No results yet:", and those tabs are grey, also for a screen reader ("no results yet"). This shows only when the list of tasks with results has loaded. The pages keep their messages of today: still collecting, only the team can see it, no result, or no test yet.
- The task in the address always has a tab.
- "Transcription" is two tabs now. The buttons "Both, Scanned pages, Recordings" go away. Old links to both tasks still open one page with both, and both tabs are marked. The card "Transcription" on Home, and the links on the Gaps page, open that page.
- "More tasks" goes away. A task with a name of its own is in the row only when it has a public result.
- The names "Speech transcription (STT)" and "Image transcription (OCR)" are the same in the tabs, in Overview and in the rest of the site.

## Tests

- On `/find`, on a 360 × 640 screen, the first bar of a ranking is on the first screen in English.
- No page moves sideways; the tab in use is in sight.
- A range never leaves the chart, and the number stands above it.
- A confirmed cost is always on the page. Without confirmed costs, "To be decided" stands there, never the name of an AI.

## Goldfish review

| Round | Reviewers | Blocker | Major | Minor | What changed |
| --- | --- | --- | --- | --- | --- |
| 1 | translator, project-lead, funder, egm-design | 0 | 11 | 8 | Reasons for "To be decided" for each case; the range of an average; a key for the thin line; "comparisons" and "characters" in the short line; grey tabs; today's messages stay; states from the earlier design named |
| 2 (built pages) | translator, project-lead, egm-codebase-details | 0 | 3 | 13 | Clearer key for the thin lines; small cards never name an AI or a cost that the full ranking does not confirm, and say "Most efficient" first; Overview in the order of the tabs; the note about chance stays when one AI has no count |
| 3 (built pages) | translator, funder | 0 | 0 | 4 | Nothing: small points on older words |
| 4 (code) | egm-codebase-details | 0 | 1 | 1 | A small card names no efficient AI when the full ranking does not load, or is newer than the list |

Accepted: the date of the result is behind the (i) on this page, because NT asked for less text; Overview and the full results show it. "(this can be chance)" does not stand beside the lead here: the thin lines show it, and the (i) explains them. The Chinese and Tibetan names of the two picks stay until a native reader checks them.
