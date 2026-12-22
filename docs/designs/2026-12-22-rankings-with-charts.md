---
title: "Best AI for your work: a large bar chart in every main ranking"
date: 2026-12-22
author: Claude, requested by NT (ngawangtrinley)
journeys: [find-and-use-a-skill, understand-the-field]
pages: [/find, /evaluations?evaluation=…]
state: draft
---

# Best AI for your work: a large bar chart in every main ranking

## Problem

NT, 2026-12-22, after the rankings of [the earlier design](2026-12-22-task-rankings.md) went live: "I want the leaderboard to look like the leaderboard of AI arena https://arena.ai/leaderboard with the bar charts".

What differs from arena.ai today:

- **Overview has no chart.** It is the page people land on. The charts are only in the tabs.
- The chart is small and stands beside the text. On a phone it is below the first screen.
- Mistakes are drawn, so the best AI has the shortest bar. On arena.ai the best AI has the tallest bar.
- The tabs are plain words with a line under them. On arena.ai each has an icon, and the tab in use is a filled box.

## Decided by NT

- The look of arena.ai's leaderboard, with the bar charts.
- From before: our colors, words and logo stay; results first; language filters stay and start at the language of the site; Best value only where costs are confirmed; numbers are never made up.

## Change

### 1. Tabs

Each tab has an icon. The tab in use is a filled box. Names, order and addresses stay.

### 2. The large ranking

One wide white panel, in this order at every width:

1. **What it is:** the task and the language in large words, the name of the test under it.
2. **The picks**, side by side on a computer with thin lines between them: *Top performance*, *Best value* where there is one, and *About this test* (who graded, when, how many items and AIs, and why there is no Best value). The names of the AIs are large. One line says how far the best AI is ahead of number 2.
3. **The chart** over the full width: upright bars, best first, at most 15, with the number above each bar and the logo and name under it. Thin lines with numbers at the left show the scale.
4. The button to the full results.

On a phone *Best value* and *About this test* come after the chart, so that the bars are on the first screen or near it. The bars stand upright on phones too. When there are many, the row moves sideways; the best AIs are at the left, and a cut-off bar shows that the row goes on.

Colors: strong blue for the best AI, orange for the Best value, light blue for the others. They are the colors of the two picks above. The names and numbers are text, so nothing depends on color.

### 3. The best AI has the tallest bar

Error rates are shown as **characters right, out of 100**: 100 minus the mistakes per 100 characters. This is how accuracy is usually given for scanned pages. The same for words and syllables. A line under the chart says how the number is made. The picks, the small rankings and the chart use the same number. If an AI in the chart made more than 100 mistakes per 100 characters, the number would be under zero; then the ranking shows mistakes, as before, and says that a shorter bar is better.

An axis that starts at zero hides the difference between 97 and 88: the bars look the same. So for accuracy the bars start at a round number, by the rule we already use for Elo ratings: no bar is less than half of the longest. The numbers at the left and a line under the chart say where the bars start.

arena.ai draws a margin of error on each bar. We have none from the server, so we draw none.

### 4. Overview

Overview starts with the large rankings too: one for Buddhist Knowledge, one for Buddhist Translation, one for scanned pages and one for recordings, where there are results. The other tests follow as small rankings. There is still no overall ranking of all tasks: that number would be made up.

### 5. The page of one test

The tab "Leaderboard" of a test has the same chart above its table.

### 6. Less text above the results

The box "No results are marked as English yet. Here are the other results we have." becomes one plain line.

## What does not change

The server, the scores, the ranks, who may see what, the filters, the empty states, the small rankings (apart from the number for error rates).

## Tests

- Overview shows a chart for each main kind of work that has results, and every test once.
- Error rates: numbers, direction, where the bars start; more than 100 mistakes; Elo as before.
- At most 15 bars. The Best value has its own color only when it is shown as a pick.
- First phone screen at 360 × 640 in English and Tibetan. No page wider than the screen.
- Accessibility check, light and dark, four languages.
