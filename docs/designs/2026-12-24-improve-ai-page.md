---
title: "Improve AI: the Gaps page shows the whole cycle"
date: 2026-12-24
author: ngawangtrinley (with Claude)
journeys: [report-an-ai-mistake, understand-the-field]
pages: [/improve (was /gaps), / (band "Improve AI together"), top menu, footer, /about, /report]
state: approved
---

# Improve AI: the Gaps page shows the whole cycle

## Problem

NT, 2026-12-24: "should we have a page for the improve part?" and "I'm talking about a plan to do the gap analysis and fill it in and measure again".

The cycle is: find what AI does not know, fill it, measure again. Today `/gaps` shows only the list of gaps. The cycle is explained on Home in a small band and on About in a part that is closed. A person who opens `/gaps` does not see that it is one step of three, or that it starts and ends with a test.

A second page would repeat `/gaps`. So `/gaps` becomes this page.

## Change

`/gaps` becomes `/improve`, "Improve AI". The old address opens the new one.

**Top:** small line "Improve AI", title "To improve AI, measure it first." It is our own sentence. The known quote "You can't improve what you don't measure" has no certain author, so we do not use it.

**Three steps**, in one card like "How it works" on Home:

1. **Find the gaps.** "Test many AIs. A gap is something that all or most of them get wrong." Link: "Help test AIs" (`/evaluations`).
2. **Fill the gaps.** "Write short texts with sources in public places, such as Wikipedia. AI may learn from them." Link: "Choose a gap", down to the first gap that needs help, only when a gap is open.
3. **Measure again.** "We give the AIs the same test. A better score can still be chance."

**Gaps:** the list, the help form and "Report an AI mistake", as before. With no gap: "No gaps are confirmed yet." and the button to report a mistake.

**Under it:** "Before you write on Wikipedia" (closed) gets one new rule: "Write about the whole subject, not only the test question." Without it, a better score would show only that the AI saw the answer. Then two links: "Improve the instructions you give to your AI" (`/docs#improve-a-skill`), for people who want to improve their own AI, and "Support this work".

**Home, band "Improve AI together":** the same three names as the page (before: "Find a mistake", "Write facts with sources", "Test again"). The first gets an (i) that says what a gap is. The links stay.

**Top menu:** "Improve AI" is the fourth name (NT, 2026-12-24, decision card "Live, and add it to the top menu"). "Gaps" leaves the footer.

In Tibetan the four names are long, so on wide screens "Report an AI mistake" shows only its icon in the header. The words stay in the phone menu, on Home and on this page.

**Gold:** "Improve AI" is gold, as in the title and the band of Home (NT, 2026-12-24): its name in the menu, the small line above the title, and the card with the three steps. Links and buttons stay blue.

**About and the thank-you text of a report:** their links open `/improve`. The steps on About use the same names ("Fill the gaps", "Measure again").

## Journeys and pages

- **understand-the-field:** a funder sees the cycle and the gaps on one page.
- **report-an-ai-mistake:** the reporter's link opens the page where a gap may appear.

`ux/journeys/` in the knowledge base gets the new name when the page is live.

## Files

`src/pages/Improve.tsx` (was `Gaps.tsx`), `src/app.tsx`, `src/components/navigation.ts`, `src/pages/Landing.tsx`, `About.tsx`, `ReportMistake.tsx`, `src/locales/*/gaps.json`, tests.

## Not in scope

- A result. The page claims none. An experiment to show that the cycle works is planned apart. Its gaps and tests can appear here as "Tested again", with links to the test before and after.
- The backend, the help form, the administrators' tab "Gaps": no change.

## Goldfish review

Round 1 (2026-12-24, one fresh reviewer as translator, skill builder, funder and design critic) read an earlier draft: a second page about improving a skill or writing facts. No Blocker, 3 Major. NT then said what the page is for, and this design replaced it. Kept from round 1: "may learn" and not "can help"; a link to the tests in step 1; never tell people to improve on the test itself (the new Wikipedia rule).

Round 2 (2026-12-24, another fresh reviewer, on this design and the built page, as translator, project lead, funder and critic): clean, no Blocker and no Major, 5 Minor. Fixed: links that name the list open the list; "Choose a gap" opens the first group that needs help; the list label for screen readers claims nothing; About uses the same names; "We give the AIs the same test". Left: "Choose a gap" scrolls only once when the address does not change, as every link to a part of a page on this site.

Round 3 (2026-12-24, another fresh reviewer): clean, no Blocker and no Major, 3 Minor. Fixed: the link after a report opens the list. Left: older words on About ("where AI will find it"); step 1 does not name reports, because the button for them is below.
