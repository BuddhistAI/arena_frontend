---
title: "Best AI for your work: the language in the title, and tests in plain words"
date: 2026-12-22
author: Claude, requested by NT (ngawangtrinley)
journeys: [find-and-use-a-skill, understand-the-field]
pages: [/find, /evaluations?evaluation=…]
state: built
---

# Best AI for your work: the language in the title, and tests in plain words

## Problem

NT, 2026-12-22: "have a look at https://openrouter.ai/rankings#natural-languages to make the language tab more elegant, have a look at how they describe benchmarks too". NT saw six ideas, then a [mock](https://claude.ai/artifact/G9czY3HDWwu8KdicLnGuPr), and chose "Build all six".

What is wrong today on `/find`:

- The language is a separate row of form fields between the tabs and the ranking.
- The menu offers 30 languages. Results exist in two of them, and nothing shows which.
- Tests are named by how they were graded ("Tibetan Buddhist knowledge — AI voting with source references"). No sentence says what the test is.
- A long explanation stands under the large chart: seven lines on a computer, about fifteen on a phone.
- The page of a test starts with a chart and does not say what the test is or who did best.
- AI names under the bars are cut inside a word ("DeepSe-ek", "Hydrog-en").

Words used here are explained in the earlier designs: [the rankings and their charts](2026-12-22-rankings-with-charts.md) (Top performance, Best value, "Early result", what counts as chance) and [Overview](2026-12-22-overview-and-homepage.md). Best value is the cheapest of the AIs close to the top. A skill is a set of instructions that an AI works with.

## Change

### 1. The language is in the title

Under the tabs, one line is the title of the results. The language in it is a button, in blue, underlined, with an arrow.

| Tab | Title |
| --- | --- |
| Overview | Results in **English ▾** (or in **all languages ▾**; the same in the other titles) |
| Buddhist Knowledge, and a task of "More tasks" | Buddhist Knowledge in **English ▾** |
| Buddhist Translation | Buddhist Translation from **all languages ▾** into **English ▾** |
| Transcription | Transcription of **Tibetan ▾** |

"More filters" becomes "Filters", at the right of the title. On a phone it is the sign only, with its name for screen readers. The buttons "Both", "Scanned pages" and "Recordings" stay under the title of Transcription. A task without any test has a title without a language, because a choice would change nothing.

What a language does stays the same: it starts at the language of the site, it is remembered, it stands in the address, and it never hides a test.

When a kind of work has no result in the chosen language, it shows no numbers of another language (NT, 2026-12-22: "this is confusing"). It says "No results in Tibetan yet." and has a link for each other language: "See English results". Tests that state no language have the link "See results with no language stated". This holds for a column of Overview and for the tab of a kind of work. When there are results in the language, tests in other languages stay below them, under "Other results". Until then, the closest result in another language stood in that place.

### 2. Languages with results come first

The button opens a list with a search field.

- First: "All languages".
- **With results**: each language that has results for this tab, with the number of tests: "English · 2 tests". Most tests first.
- **No results marked**: all others, in the order of the alphabet. They can be chosen. Not "no results": a test that does not state its language counts for none, and may be in one of these. When there are such tests, a line under this heading says so: "2 tests do not state their language. They stand under Other results." (the second sentence only on a tab, when a language is chosen and has results). In Overview, when there are translations: "For translation, this counts the language that AI translates into."

The numbers come from the tests that the page has loaded, with the filters in use; with a filter on, or the other language of a translation chosen, the second heading says "No results marked with these choices". In Overview the numbers are for all kinds of work; each tab has its own. For Translation, each list counts with the other language as it is chosen, by the page's own rule (`byLanguage`: a test matches when it states exactly the chosen language, or when all languages are chosen), so "English · 1 test" always opens one test. A translation that states only the original counts for no language in "into": `resultLanguage` stops using the original in its place. When there are more tests than the page loads (100), or while the list loads or has failed, there are no groups and no numbers: one list in the order of the alphabet.

Keyboard: the arrow keys move, Enter chooses, Escape closes and goes back to the button. The search finds a language by its name in the language of the site, in English and by its code.

### 3. One sentence says what a test is

It stands in the large ranking, in each column of Overview and on the page of the test:

- "50 questions in English, about Tibetan Buddhism, Geluk. An AI graded the answers. The AI that graded had the correct answers."
- "1,665 recordings to write down, in Tibetan. Topics: teachings. A computer program compared the texts with the correct ones."
- "Scanned pages to turn into text. Language not stated. A computer program compared the texts with the correct ones."

The page puts it together from what the test has recorded. Nobody writes it by hand. Each part is a whole phrase in each of the four languages:

| Part | Words | When it is missing |
| --- | --- | --- |
| Items | Knowledge: "50 questions". Translation: "17 passages to translate". Scanned pages: "120 scanned pages to turn into text". Recordings: "1,665 recordings to write down". Other tasks: "Summary: 40 items" (the name of the task) | Without a number: "Questions", "Passages to translate", and so on |
| About | Knowledge only: "about", then the context tags as in the ranking today (traditions first, at most 6), with commas. For other work, a sentence after the language: "Topics: teachings, poetry." | Left out |
| Language | "in English"; Translation: "from Tibetan into English". Other tasks whose material and answers are in two languages: "in Tibetan, with answers in English" | "Language not stated." Translation with one of the two: "into English. The language of the original is not stated." or "from Tibetan. The language of the translation is not stated." |
| Who graded | "An AI graded the answers." / "A computer program compared the texts with the correct ones." (transcription), "… compared the translations with reference translations." (translation), "… graded the answers." (other tasks). GEMBA (a program that asks an AI for the grades of translations) is given by an AI, so it says "An AI graded the answers.", on every page / "People graded the answers. Everyone could take part." (while voting is open: "People grade the answers. Everyone can take part.") / "Invited people graded the answers." | |
| The AI's help | "The AI that graded had the correct answers." / "… did not have the correct answers." For Translation: "The AI that graded had reference translations to compare with." / "… did not have …" From the results that are shown, because a run can differ from the setting of the test | Left out, also while the results load |

Under it, small: the name of the test, the date and the number of AIs: "Tibetan Buddhist knowledge · Dec 15, 2026 · 15 AIs compared". The names of tests are not changed. Their owners can do that.

Where each part stands, and what it replaces, so that no fact stands twice:

| Place | Items, about, language, topics | Who graded, the AI's help | Name, date, number of AIs |
| --- | --- | --- | --- |
| Large ranking | Under the title. Replaces the line with the tags and the language | On a computer, directly after it. On a phone, after the bars, so that the bars stay on the first screen | On a computer, under the sentence. On a phone, after the bars. Replaces "About this test" |
| Column of Overview | Under the title. Replaces the line with the tags and the language | Under the bars. Replaces "Graded by an AI" | The date, under the bars, as today. The name is in the ranking that the link opens |
| Page of a test | Under the name of the test | Directly after it | Under the sentence, without the name |

**On the page of a test, all of it comes from the results that are open**: who graded, the AI's help, the number of items, the date and the number of AIs. So a link to an older run, or to one type of grading, never shows the facts of another one. When a test is graded in several ways and none is chosen, the sentence ends after the language, and the date and the number of AIs are left out: each result in the overview says its own. The same without ranked results: nobody has graded yet.

An average of several tests has no sentence. It keeps what it has today: the line with tags and language, and the list of its tests with dates and links.

### 4. Long explanations are behind (i)

The (i) is the one the site has (`InfoTip`). In the large ranking it stands in the line above the bars, beside the name of the numbers, and opens how the number is made. There is no (i) when a score has no such text. Overview has none: its columns link to the ranking. (The rule in the code of `InfoTip`, one or two sentences, gets this exception.) These stay visible:

- what the number is, and where the bars start when that is not zero, or that lower is better;
- "Shows which answers were preferred, not how many are correct", for comparisons (on a phone, in the large ranking, directly under the bars, as in Overview);
- how large a difference must be;
- "Early result" and "Voting open";
- the short line about Best value ("Best value: costs not confirmed yet."), every known cost, and what Best value means ("The cheapest of the AIs close to the top.");
- who graded, and the date.

So what goes behind (i) is the long text on how the number is made. The line about preferred answers is new in the large ranking: today it stands only in Overview. It stands under the best AI, once on each page, not in the chart. For an average, "Only AIs that took all these tests are ranked: 12." stays visible, as today. The line about Best value stands under the best AI on a computer, and after the bars on a phone.

### 5. The page of a test starts with the answer

Order: the buttons for the type of grading, as today, when there are several; the name, the sentence, the date and the number of AIs, the tabs (Leaderboard, Questions, Methodology). Then on Leaderboard:

1. **Which AI did best?** The logo and name of the best AI (and its skill), "Early result" or "Voting open" when that is so, and one line. The line uses the words that the rankings have already:

| Case | Line |
| --- | --- |
| Comparisons | "81 wins in 100 comparisons (estimate) · 6 more wins in 100 than number 2 (this can be chance)". Under it: "Shows which answers were preferred, not how many are correct." |
| Characters, words or syllables right | "97.9 characters right, out of 100 · 1.2 more characters right in 100 than number 2" |
| Another score | "BLEU 41.2 · 3.1 ahead of number 2", and "Higher is better" or "Lower is better". Under it, also in the large ranking: "Use this number only to compare the AIs in this test. It does not say how many answers are correct." For BLEU also: "BLEU compares words with a reference translation.", which then is not behind (i) |
| A share of correct answers (multiple choice) | "0.82 · Accuracy · 0.04 ahead of number 2". Under it: "This is the share of the answers that are correct." |
| Graded by people, and some AIs have too few votes | "No best AI yet: some AIs have too few votes." No name and no number, then the chart |
| Several with the same number as it is shown | All of them are named, up to three, then "and 2 more". The number, then "They have the same result." |
| One AI only | "Only one AI took this test." With its number, unless the number comes from comparisons |

   When a Best value is confirmed: "Best value: DeepSeek V5 · 4 fewer wins in 100 than number 1 · $0.0004 for one answer", and what Best value means; the line of the best AI then has its cost too. When the best AI is also the Best value: "Also the Best value". Otherwise the short line that says why there is none. When several AIs share the first place and one of them is the Best value, it is named: "Best value: DeepSeek V5 · same result · $0.0004 for one answer". An older run (another run than the one the rankings use), opened from a link, shows its own best AI and no Best value, and says so beside it: "You see one selected run", with the link "Show latest", as under the table today.
2. The chart, without an (i): the text stands under "What the score tells you". All AIs with the best number have the dark bar. With one AI only, there is no chart.
3. **Example question**: the first question that everyone may see, with a link to the Questions tab. Only for Buddhist Knowledge, where the inputs are questions. While it loads, when it fails, or when there is none, this part is not there. Other kinds of work have a link in its place: "See the passages of this test" (or the pages, the recordings, the items).
4. **What the score tells you**: how the number is made. When a score has no text of its own, it is the paragraph on scores from "How to read these results", which then does not stand there twice. For comparisons that paragraph stays, because it explains the Elo rating in the table.
5. The search, the table and everything else, as today, without the labels beside the search and without the line with the language and the type of grading above the table. The status, the date and the number of items above the table stay.

A test graded in several ways, without one chosen, keeps its overview of the results.

### 6. Names under the bars stay whole

A name breaks between words or at a hyphen, not inside a word. Only a word of more than 10 letters that is wider than its place is still cut. This also holds in a browser set to small text with a smallest size for letters.

## Journeys and pages

- **Find and use a skill**, step 2: "Changes the language: one field" becomes "taps the language in the title; languages with results come first". Step 3: reads one sentence about the test; opens (i) for more; the page of the test starts with the best AI.
- **Understand the field**, step 0c: the list of languages also shows which languages have no results marked.

## Files

- `src/pages/FindAI.tsx`: title, filters. New `LanguagePicker.tsx`.
- `useTaskRankings.ts`: also gives the `reference_mode` of the results. The best AI and the Best value become one part of `RankingCards.tsx`, used by the large ranking and by the page of a test, with the same rule for equal results.
- `aboutTests.ts`: the sentence. On the page of a test it takes the method and the summary of the open results; `judgedBy` alone would read the test's default. `RankingCards.tsx`, `OverviewPanel.tsx`, `RankingChart.tsx`, `TopBars.tsx`.
- `src/pages/PlatformLeaderboards.tsx`: the page of a test.
- `src/locales/*/site.json`: words in four languages. The Tibetan and Chinese need a native reader.

Reused: `coversOf`, `itemCount`, `judgedBy`, `boardScale` (all numbers and their words), `InfoTip`, `useSampleQuestions` and `plainQuestions`. `LanguagePicker` follows the keyboard pattern of `ModelCombobox`.

## Tests

- `/find` as it opens, on a 360 × 640 screen: the first bar is on the first screen, in four languages. On the tab of one kind of work the name of the best AI is there. To make room, the ranking does not repeat the kind of work when the title above says it. No page moves sideways, also with the list open.
- On the page of a test, the name of the best AI is on that first screen in English, for a test that is graded in one way. With several ways, the buttons to choose one stand above it.
- The language list by keyboard, with counts, for one language and for Translation; no groups with more than 100 tests.
- The sentence for each task and grader, with parts missing. The best AI in each case of the table.
- A test graded by people and by an AI: each one open, none chosen, and an older run.
- Overview: a column with a result in another language says so.
- The example question: loading, failed, not public.

## Not in scope

Numbers in the language list with more than 100 tests: that needs counts from the server, the next step when there are that many. The server, scores, ranks, colors, the small ranking cards apart from names, price and speed comparisons (costs are not confirmed), and a chart of how much each AI is used in a language: that shows use, not quality.

## Goldfish review

2026-12-22, five rounds, each with six fresh reviewers: the translator, project lead and funder personas, and EGM `comprehension`, `design_critic` and `zoom_out`.

| Round | Blocker | Major |
| --- | --- | --- |
| 1 | 0 | 21 (the same seven points, found by several reviewers) |
| 2 | 0 | 6 (four points) |
| 3 | 0 | 1 |
| 4 | 0 | 3 (two points) |
| 5 | 0 | 2, by one reviewer: a share of correct answers got a false warning, and a best AI was named with too few votes |

All Major findings were resolved in the text, those of round 5 after the last round, so nobody reviewed these two corrections again. There were no two clean rounds in a row; the loop ended at its limit of five.

Accepted: the numbers in Overview are for all kinds of work together; there are no numbers with more than 100 tests; the Tibetan and Chinese words need a native reader.
