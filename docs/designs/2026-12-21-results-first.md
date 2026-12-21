---
title: "Results first: defaults, then refine"
date: 2026-12-21
author: Claude, requested by NT (ngawangtrinley)
journeys: [find-and-use-a-skill, get-measured]  # constitution job J1, and the test catalog for J2
pages: [/find, /tests]
state: reviewed
---

# Results first: defaults, then refine

## Problem

NT, 2026-12-21, with a phone picture of Find AI (`/find?task=ocr&task=transcription`):

1. "On the phone I have several screens full of menus. Let's make it easier. Maybe we can have some defaults at first?"
2. "In general having defaults is good. We want people to get something first and then refine the query if needed."

Measured on a 390 × 844 px phone (synthetic data of the browser tests), the top of the first result is at:

| Page | First result | On the first screen? |
| --- | --- | --- |
| Find AI, no task | 1,229 px | No: four task boxes, two language lists, search, More filters, What matters most, the reading note |
| Find AI, Transcription | 1,379 px | No: also three "kind of transcription" buttons |
| Tests | 779 px | Only its title, at the bottom: three large buttons and five section buttons come first |
| What works | 676 px | Yes |
| Evaluations (Browse) | 446 px | Yes: its filters are already folded on phones |
| Grade responses | 496 px | Yes |
| Home | 511 px | Yes (Home has no results; its two doors show) |

So Find AI breaks the rule, and Tests is close to breaking it. The other pages already show something first.

The rule (NT): every page that lists things opens with a sensible default list. Choices that narrow the list are one tap away, not in front of the list.

## Change

### Find AI (`/find`)

Defaults: all tasks, all languages (or the languages the person chose last time, as today), Top performance. The list of evaluations shows at once.

0. **Shorter top on phones.** Below 640 px the subtitle under the title is hidden (the task question says the same), and the task buttons have no icons, so their names fit on one line.

1. **Task choice stays visible, but smaller.** "What do you need AI to do?" keeps its four choices, because the task is the first question and NT asked for the three presets: Buddhist Knowledge, Buddhist Translation, Transcription, and **More tasks**. On a phone they are a 2 × 2 grid of buttons at least 48 px high (a long or Tibetan name may still take two lines) instead of four tall boxes; from 1024 px they are one row of four, as today.
   - **More tasks** becomes one list box of the same size as the buttons. Its first line says "More tasks" (instead of a separate title and "Choose a task"); its label for screen readers is "More tasks". The other tasks and "My task is not here" stay in it.
   - Pressing a chosen preset again still shows all tasks, and "Show all tasks" stays beside the result count.
2. **Everything else is folded on phones and tablets (below 1024 px) under one button: "Languages and filters".** It is the folded panel that Browse evaluations already uses on phones (`ResultsFilters`), with a new option for the 1024 px breakpoint and its own title. Inside, in the same order as on a wide screen: the kind of transcription (Both, Scanned pages, Recorded teachings; only for Transcription), the language lists of the task, the search, context and method, What matters most (Top performance or Best value, with its hint), and at the end a button that says how many evaluations the choices leave ("Show 3 evaluations"; "Show results" while the list loads), which closes the panel and puts focus back on the button. While the panel is open, Show results stays at the bottom of the screen (sticky), so it never needs a long scroll; on Browse too.
   - The button says what is applied on a second line under its title, which wraps and is never cut off: the languages, then the kind of transcription when it is not Both, then "Best value" when it is chosen (Top performance is the default and is not repeated), then the search words in quotes, then the context and method names. Example: "All languages", or "Tibetan to English · Best value · Madhyamaka".
   - Languages are written so that their role is clear: with Buddhist Translation, or with no task or another task, "Tibetan to English", "From Tibetan" or "To English"; with Buddhist Knowledge (answers) or Transcription (material), only the language name, because there is one list. With no language: "All languages".
   - The summary uses what really filters the list: the remembered languages count, and a list that the task hides does not.
   - Below 1024 px, context and method are in the panel directly; the More filters button shows only from 1024 px, where it works as today (open when a context or method is on). Their block stays in the page and is hidden by CSS only from 1024 px when More filters is closed.
   - From 1024 px the button, the summary and Show results are hidden and all the controls show as today.
   - The panel is closed when the page opens, even when the address has choices: the button says what they are. This replaces, on phones only, the rule "a filter already on is shown, never hidden".
   - The panel is hidden by CSS (as on Browse), not removed, so the choices keep their state and desktop needs no script for the screen size.
3. **The reading note becomes one line on phones and tablets.** Above the cards, as today, but folded to its most important point, "Top performance is the best AI in that test. It can still be wrong.", followed in the same line of text by a text button "How to read these results" with an arrow (`aria-expanded`), so the fold costs no extra line. Opened, it shows all six points and "How to read a ranking". From 1024 px the button is hidden, the title is a heading and the note stays whole in the right column, as today. It is no longer two points plus "Read the whole note".
4. "Show all tasks" and "Clear filters" beside the result count become 44 px high tap targets and wrap together. "Clear filters" clears what the panel holds (languages, search, context, method, Best value) and keeps the task; it shows only when one of them is on. "Show all tasks" clears the task. Nothing else changes: the cards, the empty states, the result count, "Need a different answer?", the links at the end.

### Tests (`/tests`)

5. The header keeps two buttons: **Create an evaluation with your own material** and **Share exam papers** (to the Partners page, which says how papers are protected and credited). "Get help with an evaluation" becomes a link under them, at least 44 px high. "Projects, tools, skills and datasets" moves to the end of the page, beside "See or correct the data" (it is also in the footer). Below 640 px the intro sentence is hidden, as on Find AI: the section names say what the page holds. The old-bookmark note ("Looking for the grading page? Grade responses") shows only from 640 px; Grade responses is in the Evaluations tabs and the menu.
6. On phones (below 640 px) the five section buttons (Exam papers, Knowledge questions, Translation tests, Transcription tests, Other tasks) are one row that scrolls sideways and runs to the edge of the screen, so a cut button shows that more follow. From 640 px they wrap as today.

### Not changed

- Evaluations, Grade responses, What works and Home already show results (or their two doors) on the first phone screen. What works keeps its search, kinds and task list above the posts.

### Considered and not done

- A line "Results for all language pairs, choose yours" above the cards: the panel button right above the cards already says "All languages", and NT asked for less text.
- Keeping Top performance / Best value outside the panel: each card already shows both, with the cost. The choice only changes which one comes first.
- A "Share your tests" button in the Find AI empty state: sharing tests is the Tests page's job; the empty state keeps its four ways forward.

## Expected result

On a 390 × 844 px phone, the first evaluation card on Find AI starts at about 500 px instead of 1,229 px (1,379 px with Transcription). Measured after building (360 × 640 px, about what a browser leaves on NT's phone; synthetic data): on Find AI the first card's title starts at 495 px in English and 589 px in Tibetan (it was 1,229 px at 390 px wide), and in English its Top performance starts at 614 px. With Transcription: 543 px. On Tests the first test's title starts at 573 px in English and 600 px in Tibetan (779 px before). From 1024 px Find AI is as before. The browser test checks the first card's title on Find AI and the first test's title on Tests, at 360 × 640, in English and Tibetan. Checked after building at 320, 360 and 390 px, in English and Tibetan, and at 1024 × 768.

## Journeys and pages

- J1 (P1 translator, P2 project lead) on a phone: before, they choose a task, then scroll past two language lists, a search box, More filters, What matters most and the reading note before the first result. After, they choose a task (or not) and see results at once; they open "Languages and filters" to narrow the list to their language pair.
- Test catalog (P4 benchmark publisher, P5 partner): the first tests show sooner; help and sharing papers stay one tap away as links.

## Accessibility

- "Languages and filters" is a button with `aria-expanded` and `aria-controls`; its name includes what is applied. The panel is in the page flow under it (not a dialog), so focus order stays simple. Show results returns focus to the button.
- The More tasks list box keeps a real `<label>` (visually hidden).
- Tap targets stay at least 44 px high.

## Words (all four languages)

- Reused: "Languages and filters" (`site.find.filtersLabel`, until now only a hidden name), "More tasks", "All languages", "Top performance", "Best value", "Show results", "Tibetan to English" (`site.find.fromTo`), "How to read these results", "Get help with an evaluation", "Share exam papers".
- New: "From {{language}}" and "To {{language}}" (`site.find.fromOnly`, `site.find.toOnly`) and "Show {{count}} evaluations" (`site.find.showCount`), in en, bo, zh-Hans, zh-Hant. The Traditional Chinese "More tasks" is fixed ("更多任務" instead of "更多工"). The Tibetan and Chinese words are written by Claude and need a native reader, like the other new words. "Read the whole note" is no longer used.

## Files

- `src/components/platform/PlatformUI.tsx`: `ResultsFilters` gets a `breakpoint` option ("sm" as today, or "lg", with written-out Tailwind classes), an optional title and an optional summary list shown on its own line; Show results is sticky.
- `src/pages/FindAI.tsx`: task grid, More tasks list box, the panel and its summary, context and method in the panel on phones, the folded note.
- `src/pages/TestSets.tsx`: header buttons and links, section row.
- `src/locales/<code>/site.json`: two new keys.
- Unit tests (`src/pages/platformPages.test.tsx`): the More tasks first option is "More tasks"; new tests for the summary words (from, to, pair, all languages, remembered languages) and the folded note.
- Unit tests change where they check that the method list is absent: jsdom ignores CSS, so the folds can only be tested in the browser tests.
- Browser tests (`e2e/platform.spec.ts`, run on desktop and on a Pixel 7): the `openFilters` helper also opens "Languages and filters"; the Find AI tests that use the language lists or From open it first, and again after each reload. The 360 px phone test opens the panel, chooses AI grading, presses Show results, checks that the button has focus and names AI grading, and reopens the panel to check the choice is kept. New: on a 360 × 640 phone the first card's title and Top performance are on the first screen of Find AI, in English and in Tibetan; on Tests the first test's title is on the first screen.

## Accepted risks

- On phones, a reader who never opens "Languages and filters" sees evaluations in every language. The button right above the list says "All languages", and each card names its languages.
- On phones the reading note is folded; its title stays above the cards. Each card says who judged it.
- In Tibetan, on a 360 × 640 phone, the first card's Top performance is just under the first screen: Tibetan lines are taller. Its title shows.

## Goldfish review

- **Round 1** (translator, project lead, benchmark publisher, egm-design): 0 Blocker, 6 Major, 15 Minor. Fixed: reuse `ResultsFilters` (CSS fold, Show results, summary in the button); summary counts remembered languages; one fold on phones (context and method in the panel); the note stays above the cards, folded to one line, instead of moving below; Share exam papers stays a button on Tests; full test plan; buttons may take two lines; summary wording for From and To; 44 px links; faded row edge; measured at 360 × 640. Not done (see "Considered and not done"): the all-pairs line, the Best value switch outside the panel, Share in the Find AI empty state.
- **Round 2** (translator, project lead, egm-design): 0 Blocker, 4 Major (the summary was cut off on one line, twice; the folded note hid "It can still be wrong"; first-screen estimate; control order; test plan), 9 Minor. Fixed: the summary has its own wrapping line and leaves out the default; the folded note shows the "can still be wrong" point; subtitle and task icons hidden on phones; one control order; test plan rewritten; written-out classes; note button hidden on desktop; 44 px result-row links; sticky Show results; Tests links on one line, old-bookmark note from 640 px, row to the screen edge instead of a fade. Not done: plain words for "Elo rating" and a link on "for one answer" (inside the cards, not this change).
- **Round 3** (on the built pages: translator, project lead, egm-design): 0 Blocker, 2 Major (More filters still showed on phones because the button style's `inline-flex` beat `hidden`; the folded note's title was not visible), 8 Minor. Fixed: `max-lg:hidden`; the note's title is a visible text button in the same line as the warning; "Clear filters" not shown beside "Show all tasks" when only a task is on; the closing button says how many evaluations ("Show 1 evaluation"); controls scroll clear of the sticky button; "How to read a ranking" is 44 px high; zh-Hant "More tasks"; browser tests for the 1024 px layout and for the hidden More filters on phones. Not done: a short intro line on Tests for phones (the section names say it), "Elo rating" wording inside the cards.
- **Round 4** (translator, project lead, egm-design): clean, 0 Blocker, 0 Major, 12 Minor. Fixed: "Clear filters" keeps the task; the two result-row buttons wrap together; What matters most buttons 44 px; a larger tap area for the note's inline button; no count on the closing button for "My task is not here"; the scroll margin only where the button is sticky; a pause (", ") between the button's title and summary for screen readers; focus outline room on the Tests row. Not done: a visible hint on the context field; a Top performance check in the browser test (the title is checked; English Top performance measured at 614 px of 640).
- **Round 5** (translator, project lead, egm-design): clean, 0 Blocker, 0 Major, 8 Minor. Two clean rounds in a row: review done. Fixed: the closing button says "Show results" while a change loads; any new choice leaves "My task is not here"; the empty boxes name languages in the button's words; no empty button group in the result row. Not done: a stronger pressed style for the chosen task; translated pause in the button name; one "Clear filters" when nothing matches; keeping remembered languages after switching between tasks with one and two language lists (existing rule, unchanged).
