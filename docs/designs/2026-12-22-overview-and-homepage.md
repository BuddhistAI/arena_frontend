---
title: "Every winner in one picture, and a homepage that changes"
date: 2026-12-22
author: Claude, requested by NT (ngawangtrinley)
journeys: [find-and-use-a-skill, understand-the-field]
pages: [/, /find]
state: reviewed
---

# Every winner in one picture, and a homepage that changes

## Problem

NT, 2026-12-22: "how can we make the overview page more visual? an overall bar chart?" and "how can we have variable content on the homepage to make things more engaging?"

- **Overview** of Best AI for your work shows one large ranking after the other. A person has to scroll through several screens to see who is best at what. Work without any test is only a line of text.
- **Home** is the same at every visit. It explains the site, and shows nothing that the site has found.

## Decided by NT

NT saw two pictures and chose "Build both" (2026-12-22):

- **Overview:** one chart with the main kinds of work side by side and the best 3 AIs in each. No overall score: no AI took all the tests, so one number for all kinds of work would be made up.
- **Home:** four parts that change by themselves, from data the site already has: *Result of the day*, *Question of the day*, *New*, *Help needed*. The chart takes the place of the large logo beside the title. The three steps, support and the rest stay below.
- Later, not now: "Which answer is better?", where visitors choose between two answers. It needs public AI answers.

From before: our colors and words; results first; little text; numbers are never made up; the language of the site decides what is shown first.

## Change

### 1. Overview (/find without a task)

One wide white panel with four columns: Buddhist Knowledge, Buddhist Translation, Scanned pages, Recordings. On a tablet two stand beside each other, on a phone one under the other.

Each column has, from the top:

1. The kind of work in large words. It is a link to its tab.
2. What the ranking covers: traditions, topics, language. When that is not the language chosen above, "No results are marked as English yet."
3. The best three AIs as upright bars, the best one dark (all of them when several share the best number), with the number above and the logo, name and skill below.
4. What the numbers are ("Wins in 100 comparisons (estimate)"), and for wins: "Shows which answers were preferred, not how many are correct." Then how far the best is ahead of number 2, with "this can be chance" when it is; who graded, and the date. "Voting open" and "Early result" stand there too. An average of several tests says how many they are and the newest date.
5. A link: "See the ranking of 15 AIs". The tab opens at the language of the ranking in the column, so that both show the same.

The numbers and words are those of the full ranking. The bars start at zero, and wins and "right out of 100" use the same height for 100, because a column has no scale beside it. Where the numbers are not out of 100 (for example BLEU), the best AI has the full height. When an AI of a test made more than 100 mistakes per 100 characters, the ranking counts mistakes, as in the earlier design, and the column says "Lower is better".

With the panel: "Each kind of work has its own test. Do not compare numbers between them." On a phone this line stands under the panel, so that the first bars are on the first screen.

**Which test a column shows** does not change: the rules for the large rankings of [the earlier design](2026-12-22-rankings-with-charts.md) (the chosen language first, else the closest other result; the average when several tests count).

**Without a result**, a column shows three empty bars with dashed lines, "No public result yet", and a link to the tab, which says how to help. With a filter on, it says "No result with these filters", and "No results in this language with these filters" in place of the line about the language. No column ever goes away. On a phone the columns with results come first. This replaces the lines "No results yet: …" and "No results are marked as English yet: …" above the charts.

The other tests follow as small rankings under "Other results". The full large ranking, with Best value, stands on the tab of each kind of work.

### 2. Home, beside the title: Result of the day

A white card with a small chart and one fact. It is another one every day, from midnight where the visitor is. "Show another result" goes to the next one at once. It never changes by itself while a person reads; after the button, screen readers hear the new fact.

There are two kinds of facts, made from the same rankings as Overview:

- **The best three AIs** for one kind of work: "Number 1: Gemini 4 Neon". When several have the same best number: "GPT-6.2 Sol, Gemini 4 Neon: same result".
- **A known assistant beside the best other AI**, the better one first: "Monlam STT V4 is ahead of Gemini 3.5 transcribe". It answers a question many visitors have: is my everyday AI good enough for this? Known assistants are ChatGPT and GPT, Claude, Gemini, Grok and Copilot; the highest-ranked one counts. The fact is shown whichever is ahead, only for what is right out of 100, and only when they are 10 or more apart. Results of comparisons are left out: there, 10 wins can be chance.

The days go through a list of all the facts, each once: first the pairs, then the best three of each kind of work. A result that does not load is left out of the list, and so is a test with one AI only. An AI that worked with a skill is named with it. For a pair the card gives the place of both, "Number 1 and number 4 of 5 AIs", because others can stand between them. The card names the kind of work, traditions and language, and has the same notes as a column of Overview. While results load, the bars are grey. Without any result, or when the server does not answer, the logo stands there as before.

On a phone the card comes after the title and the buttons.

The paragraph "Everyday AI tools, such as ChatGPT and Gemini, can misunderstand the Dharma…" moves to the support part, where it says why the work matters.

### 3. Home, under the title: Now on BuddhistAI

A row of three cards, on a phone one under the other. A card without content is left out.

- **Question of the day.** A real question from a test of Buddhist knowledge, as it stands in the test, with the number of questions and AIs, and a link to the results. Only questions of public tests that everyone may already read are used (the server gives at most three for each test), so they repeat soon. When the question is in another language than the site, the card says which. The test is the one that leads Buddhist Knowledge in the language of the site, else the closest one.
- **New.** The three newest events: a new test, or the results of a completed test, each with its date and a link. The versions of a test stand there once. The date of a new test is the day it was made; the server has no date of publication.
- **Help needed.** One gap, and what to do about it, another one each day: a test that waits for graders and is open to everyone; a kind of work without any result (with the name of the test that has no results yet, if there is one; nothing when a test has results that only its team can see); Buddhist knowledge without a result in the language of the site (not said when a test does not state its language).

Everyone sees the same on these parts, signed in or not: Home asks the server as a visitor without an account, so tests of a team cannot appear.

## What does not change

The server, the scores, the ranks, who may see what, the tabs, the filters, the other parts of Home.

## Tests

- Overview: one column for each kind of work, the best three AIs with the numbers of the full ranking, bars from zero, empty columns, filters, other languages, links to the tabs, trying again.
- Home: what a day shows, "Show another result", both kinds of facts and when there is none, news once for each test, gaps only when all the tests are known, no empty cards, requests as a visitor.
- First phone screen, 360 × 640: the best AI of Overview with its bar. No page wider than the screen. English, Tibetan, Chinese; light and dark; accessibility check.

## Goldfish review

- **Round 1** (2026-12-22, on the design; translator, project lead, funder; design critic with the code): no Blocker, 13 Major. Fixed: columns stay with a filter; "not how many are correct" at wins; chance, date and traditions on the Home card; the rule and the list for known assistants; bars from zero; the tab opens at the language of the column; Home asks as a visitor; dates and versions in New; when "no result yet" may be said.
- **Round 2** (2026-12-22, on the built pages; the three personas together; a code reviewer): no Blocker, 3 Major. Fixed: equal results are no longer called "Number 1"; the line about the language with a filter on; the new fact is always read out. Minor, fixed: every fact once, a failed result, the day is kept while the page is open, assistant names such as GPT-4o, a difference of exactly 10, "results so far". Not changed: the Recordings tests that state no language (their owner sets it).
- **Round 3** (2026-12-22, the same reviewers' roles, new readers): no Blocker, 1 Major. Fixed: the Home card names the skill of an AI. Minor, fixed: the fact in sight stays when results load again; one AI alone is not "Number 1"; more than three equal AIs; "were preferred" in place of "graders preferred", because the grader can be an AI; a test that a team has for itself is named under Help needed. Not changed: the number of questions in each column (it stands in the full ranking).
- **Round 4** (2026-12-22, new readers): no Blocker, no Major, 7 Minor. Fixed: the places of a pair; "A small difference can be chance" on the Home card; a card that waits keeps its button; "No public result yet"; the words for a test of a team.
- **Round 5** (2026-12-22, new readers): no Blocker, no Major, 7 Minor. Two rounds in a row are clean. Fixed: "Average of 2 tests"; no "number 2" when results are equal, no places for a pair when a place is shared; the whole new fact is read out. Not changed: on Overview the general line about chance stays under the results.
