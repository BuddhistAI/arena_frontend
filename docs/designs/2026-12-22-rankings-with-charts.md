---
title: "Best AI for your work: one large bar chart for each kind of work"
date: 2026-12-22
author: Claude, requested by NT (ngawangtrinley)
journeys: [find-and-use-a-skill, understand-the-field]
pages: [/find, /evaluations?evaluation=…]
state: reviewed
---

# Best AI for your work: one large bar chart for each kind of work

## Problem

NT, 2026-12-22, after the rankings of [the earlier design](2026-12-22-task-rankings.md) went live: "I want the leaderboard to look like the leaderboard of AI arena https://arena.ai/leaderboard with the bar charts". Later the same day: "it's really easy to see who is the best. But that means we need to have a single ranking or maybe put an average of all scores on Buddhist knowledge for example."

What differs from arena.ai today:

- **Overview has no chart.** It is the page people land on. The charts are only in the tabs.
- The chart is small and stands beside the text. On a phone it is below the first screen.
- Mistakes are drawn, so the best AI has the shortest bar. On arena.ai the best AI has the tallest bar.
- The tabs are plain words with a line under them. On arena.ai each has an icon, and the tab in use is a filled box.

## Decided by NT

- The look of arena.ai's leaderboard, with the bar charts.
- One ranking for each kind of work, with the rules in section 4.
- From before: our colors, words and logo stay; results first; language filters stay and start at the language of the site; Best value only where costs are confirmed; numbers are never made up.

## Change

### 1. Tabs

Each tab has an icon. The tab in use is a filled box. Names, order and addresses stay.

### 2. The large ranking

One wide white panel, in this order at every width:

1. **What it is:** the task in large words, and beside it what the ranking covers (traditions, topics, language).
2. **The picks**, side by side on a computer with thin lines between them: *Top performance*, *Best value* where there is one, and *About this test* (its name, who graded, when, how many items and AIs, and why there is no Best value). The names of the AIs are large. One line says how far the best AI is ahead of number 2, and how far the Best value is below number 1.
3. **The chart** over the full width: upright bars, best first, at most 15, with the number above each bar and the logo and name under it. Thin lines with numbers at the left show the scale.
4. The button to the full results.

On a phone *Best value* and *About this test* come after the chart, so that the bars are on the first screen or near it. The title of the page is smaller there, so that it stays on one line, also on phones without our font and in Tibetan. The bars stand upright on phones too. When there are many, the row moves sideways; the best AIs are at the left, and a cut-off bar shows that the row goes on.

Colors: strong blue for the best AI, orange for the Best value, light blue for the others. They are the colors of the two picks above. The names and numbers are text, and the words "Best value" stand under its bar, so nothing depends on color.

For an average, *About this score* says who graded and names each test with its date and a link to its results. How the average is made stands under the chart.

When the full ranking is newer than the list, its best AI is shown, and no Best value.

### 3. The numbers go from 0 to 100, and the best AI has the tallest bar

**Error rates** are shown as **characters right, out of 100**: 100 minus the mistakes per 100 characters. This is how accuracy is usually given for scanned pages. The same for words and syllables. The scorer splits Tibetan into syllables also for a "word error rate", so Tibetan results say syllables. If an AI in the chart made more than 100 mistakes per 100 characters, the number would be under zero; then the ranking shows mistakes, as before, and says that a shorter bar is better. (A small ranking knows only its best three AIs, so it can still show what is right.)

**Results of comparisons** (Elo ratings) are shown as **wins in 100 comparisons (estimate)** with the other AIs of the test. A number like 1,166 has no meaning outside its test, and two reviewers could not tell if 90 points is much. We calculate the wins from the ratings with the Elo formula (400 points = 10 wins to 1), as the average over all the other AIs. The order stays the same, 50 is the average of the test, and the bars can start at zero. It is an estimate, not a count: a tie counts as half a win, and with few comparisons the ratings are close together. When a grader marks both answers as poor, both ratings go down and neither AI wins; the number cannot show how often that happened. The words at the chart say all this, and that the number does not say that the answers are correct.

**How large must a difference be?** With 50 comparisons for each AI, two AIs can be about 20 wins apart by chance (95%: 1.96 × √(2 × 0.25 / 50)). The AI with the fewest comparisons decides, so the number is careful for the others. It is never less than about 7, because the last comparisons always move an Elo rating a little. The chart says so ("A difference of less than about 20 can be chance"), above the bars on a computer and right under them on a phone, and the line of the best AI says "this can be chance" when its lead is smaller. Error rates come without the results of each item, so there the chart only says "A small difference can be chance", and a lead of less than 1 in 100 says "this can be chance". It says the same when an AI has so few comparisons that the difference would be 50 or more.

An axis that starts at zero hides the difference between 97 and 88 characters right: the bars look the same. So these bars start at a round number, by the rule that no bar is less than half of the longest. The line above the bars says so ("Bars start at 70, not at zero"), the numbers at the left show it, and each bar has a cut near its foot.

The page of one test has the same chart above its table. The table keeps the rating or the error rate and adds the number of the chart below it ("81 wins in 100", "97.9 right out of 100"), so that the two do not seem to disagree.

### 4. One ranking for a kind of work

NT asked for a single ranking, "or maybe put an average of all scores on Buddhist knowledge for example", and agreed (2026-12-22, "Yup go ahead") to these rules:

1. **One score from 0 to 100** for each kind of work, in one large chart.
2. **The same scale before averaging.** Elo ratings are never averaged: each test gives wins in 100 comparisons first.
3. **Only AIs that took all the tests that count** are ranked. Wins are calculated again among these AIs, and the page says that the numbers can then differ from those of each test.
4. **Each tradition counts the same**, however many tests it has. The traditions come from the context tags of the tests. A school counts for its tradition: Geluk is Tibetan Buddhism. A test about two traditions counts for both.
5. **Each test stands below the chart** with its own results, and says "Counts in the score for Buddhist Knowledge".
6. **The chart says what it covers:** traditions first, then topics and the language, stand beside its title, for example "Tibetan Buddhism · Geluk · English".

Which tests count together:

- Tests in the same language (translation: the same two languages). A test that does not state its language stays alone, because it may be in another one.
- Tests graded in the same way: people, an AI or a computer program, with the same kind of number. "75 wins in 100" and "97.9 characters right" do not measure the same thing, so their average would mislead.
- An AI that grades without the correct answers does not count when another test is graded by an AI that has them. The two Knowledge tests of today use the same 50 questions, 15 AIs and 400 pairs of answers; only the grading differs. Counting both would count the same questions twice. The card of such a test says why it does not count, when it would stand in the ranking above otherwise.
- Of the versions of one test, only the one that compares the most AIs counts. Two tests that grade the very same answers count once.
- Tests that state their tradition are not mixed with tests that state none: nobody would know how much those should count.
- A test that shares too few AIs with the main test stays out when the ranking would lose more than half of its AIs. The main test is the one that compares the most AIs.
- Tests under "Other" are not one kind of work and are never averaged.

With one test that counts, the ranking is that test. That is the case for every kind of work today. The average starts by itself when a second test fits. An average has no Best value and no cost, because the cost of an answer differs between tests; they stand with each test, or the page says that the costs are not confirmed.

While results are loading, the places of the bars are grey: the scale depends on all of them. If they cannot be loaded, there is no chart, and a button to try again.

### 5. Overview

Overview starts with the large rankings too: one for Buddhist Knowledge, one for Buddhist Translation, one for scanned pages and one for recordings, where there are results. The other tests follow as small rankings. There is still no overall ranking of all tasks: that number would be made up. The main tasks without any results, and those without results in the language, are named in two separate lines above the first chart, not at the end of the page.

### 6. Less text above the results

The box "No results are marked as English yet. Here are the other results we have." becomes one plain line. The heading "Results in English" is only for screen readers: the language field above says the same. Names of AIs drop the name of the maker ("Google: Gemini" is "Gemini"), when the logo of the maker stands beside them. Screen readers still get the name of the maker.

## What does not change

The server, the scores, the ranks, who may see what, the filters, the empty states, the small rankings (apart from the number for error rates).

## Tests

- Overview shows a chart for each main kind of work that has results, and every test once.
- Numbers: error rates, more than 100 mistakes, syllables in Tibetan, wins from Elo ratings, when a lead can be chance.
- The average: only shared AIs, wins calculated again among them, equal traditions, which tests count (versions, same answers, without correct answers), no Best value.
- At most 15 bars. The Best value has its own color only when it is shown as a pick.
- First phone screen at 360 × 640 in English and Tibetan. No page wider than the screen.
- Accessibility check of the ranking and of the page of one test, light and dark, four languages.

## Reviews

- **Round 1** (code, translator, funder and project lead): no Blocker, 9 Major. Fixed: the bars wait for the whole ranking; the best AI comes from the whole ranking; where the bars start stands above them; the lead has a unit; plain name for Elo ratings; the table shows the number of the chart; "Best value" stands under its bar.
- **Round 2** (the same three views, new reviewers): no Blocker, 2 Major. Fixed: Elo ratings became wins in 100 (section 3); Tibetan says syllables. Also the main tasks without results moved to the top.
- **Round 3** (the same three views, new reviewers): no Blocker, 5 different Major. Fixed: "wins" are called an estimate and ties are explained; two versions of a test are no longer averaged; an average says who graded, when, and names its tests; it says why its numbers differ from those of each test; tasks without any results are named apart from tasks without results in the language. Also fixed: the test that does not count says why, the difference that can be chance stands beside the chart, "Comparisons" in the table, no wrong "right out of 100" under zero, traditions in other languages.
- **Round 4** (the same three views, new reviewers): the translator, the funder and the project lead found no Blocker and no Major. The code check found 2 Major. Fixed: the words at the chart say what happens when both answers are poor; an average names every kind of grader. Also fixed: weights when a test is about two traditions, the reason on a card only where it is true, submitted names stay whole, traditions first beside the title, "compared 50 times", less text above the chart of an average.
- **Round 5** (code; the three personas together): no Blocker, no Major. Fixed: the note on a card names the ranking it means; tests under "Other" are never averaged. Known and rare: two versions of a test can both count when the version between them has no results; a school written only in Tibetan or Chinese is not recognised as part of its tradition.
