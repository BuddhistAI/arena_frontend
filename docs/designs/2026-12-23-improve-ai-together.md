# Improve AI together: gaps

Status: NT approved the idea on 2026-12-23 ("I like your idea. go ahead and implement it"). This design was then reviewed (see EGM review) and built in this pull request.

## Problem

The opening of Home says two things: "Find the best AI for Buddhist work" and "Improve AI for everyone". The first has a path: tests, results, "Find the best AI". The second has none. The About page explains the five steps (build tests, run them, find the gaps, fill them, test again), but a visitor on Home does not see how a community improves AI. "Report an AI mistake" sends a report that only the team reads, and the reporter never sees what happened to it.

NT: "the part about how to improve AI as a community is missing in the current implementation". NT also likes the live site because it is "very clean and simple", and asked for much less text on screen (memory: simplify-test-and-papers).

## Who and where

- Personas (product constitution): a translator or teacher who finds a wrong answer (P1, P2), a monastery or scholar who can write about their own tradition (P3), a funder who looks for a minute (P5).
- Pages: Home (a new section, the report strip folds into it, a new "Take part" tile), a new page `/gaps`, the footer, the About page ("Tell us about a gap" now opens `/gaps`), Studio > Community inbox (a new "Gaps" tab for administrators).

## What a gap is

A gap is something that all or most AI models get wrong, in one kind of work and one language or tradition. The team writes it in its own short words. A gap is never the text of a report: reports stay private, as the report form promises.

A gap has a status, in this order:

1. **Confirmed**: the team checked it (from reports or from a test where most AIs fail). Help is welcome.
2. **Being written**: someone writes reliable, sourced material where AI will find it (for example a Wikipedia article). A name is shown only when the administrator ticks "This person or group agreed to be named" and writes how and when they agreed (for example the reference of their help offer).
3. **Tested again**: the AIs were asked again. The card links the test before and the test after. Both are required for this status, and they must be the same test or two tests of the same exam paper and version (the server refuses others; results across data versions are never compared). The the dates and scores are on those test pages, never typed here. The card gives a short note in the team's words. It always adds: "We do not know for sure why the result changed."

A gap can also be a **draft** (only administrators see it). The page never invents a gap, a result or a name.

## Home: "Improve AI together"

One section, after "How it works", in the same style as the three steps there (icon, title, one line, one link):

1. **Find a mistake**: "Did an AI give a wrong answer or translation? Tell us." Link: Report an AI mistake.
2. **Write facts with sources**: "People of each tradition write short texts with sources, in public places such as Wikipedia. AI may learn from these places." Link: See what AI gets wrong (`/gaps`).
3. **Test again**: "We ask the AIs again and show the result."

The section is one compact band (small icons, one line each), not a second copy of the large "How it works" cards. Its title, "Improve AI together", is different from "How it works".

Below the steps, one line of numbers from the gaps list, only when there are 3 gaps or more, and only for statuses that have one ("2 confirmed · 1 being written"). The separate "Did an AI give a misleading answer" strip is removed: step 1 replaces it. So Home gets one block and loses one block.

## Report form

- The privacy line adds: "…or describe the mistake in its own words in the public list of gaps, without your name." The team checks a mistake itself before it writes a gap.
- After sending, the thank-you text adds: "If many AIs make the same mistake, the team may add it to the Gaps page." with a link.

## Take part

A new tile "Write about a gap": "Write about what AI gets wrong in your tradition." It opens `/gaps`.

## The Gaps page (`/gaps`)

- A small "Support this work" link at the end.
- Title "Gaps: what AI gets wrong" and one sentence. No steps row (Home and About have the steps).
- One button: "Report an AI mistake".
- A short guide, "Before you write on Wikipedia", closed by default, translated like the rest of the site: write in a neutral way and do not promote; cite published sources; say if you are connected to the subject or paid to write; each language's Wikipedia has its own rules. Links to the English guidelines.
- The gaps, grouped, in this order: Tested again, Being written, Confirmed. Each card: title; kind of work, language and tradition; the short description; the status; who fills it (when agreed); links to the written material, shown only after an administrator ticks "Material checked: accurate and sourced" (each with its domain, `rel="noopener nofollow ugc"`); for "Tested again", the note and the tests before and after; its source, always: a link to the test where most AIs failed, or "From reports to the team" (with the number only from 3 reports, so that a small number cannot point to a person); a link "See which AI does best" for that kind of work; the date of the last change.
- A card shows the title, one line, the status and the source. The rest is behind "Details".
- On each card, "I can help with this": a small form on the page, no account, any language (message and an optional way to contact you). Only administrators read it. When a contact is given, a tick is required: "The team may keep my message and contact for one year." The form says: "Only the team reads this. We use your contact only to answer you. To delete it sooner, send this form again with your reference and the word delete. We delete offers after one year." The server deletes offers older than one year. After sending, it shows the reference, and then the community discussions on GitHub as a second way.
- With no public gap: "No gaps are confirmed yet." Plus the report button. No sample or invented gap.
- The team writes each gap in plain short English, and may add a Tibetan and a Chinese version. A version is shown only when the administrator ticks "Checked by a native reader" (a machine translation of a Dharma error can make a new error). The card shows the version for the site's language; when there is none, it shows the English and says "In English". Each card says "Written by the BuddhistAI team".

## Studio: Gaps tab (administrators)

- In the Community inbox, a fourth tab "Gaps": the list with drafts, a form to add or change a gap (title, description, kind of work, language, tradition, status, who fills it and whether they agreed to be named, links to material, result after testing again, test id, report references), and delete.
- On each report, a button "Make a gap from this report": it opens the form with the kind of work, the language and the report's reference filled in, and marks the report "kept". The description stays empty: the team writes it, in plain short English. Gaps are made only from reports sent after this change (the form's privacy line changed then). Before a gap made from reports leaves draft, the form asks the administrator to tick "This text cannot point to the person who reported it".

## Backend

- New table `platform_gap` (reference `GAP-XXXXXXXX`, title, description, task, language, tradition, status, filled_by, filled_by_agreed, links (up to 10 https links with a label), links_checked, note, before_evaluation_id, after_evaluation_id, translations (title, description and note per site language), report_refs, created/updated by and at).
- `GET /platform/gaps` (public): every gap that is not a draft, the counts per status. `filled_by` is left out unless agreed. "Tested again" needs both test ids. Links go out only when checked; the public list gives a report count, never references. Never a report's text, reference or sender.
- `GET/POST/PATCH/DELETE /platform/admin/gaps…` for administrators.
- Deleting a report removes its reference from any gap; the gap stays.
- New table `platform_gap_offer` and `POST /platform/gaps/{reference}/offers` (no account; the same limits as the report form: length, hidden field, totals per day and per sender). Administrators read offers in the Gaps tab.

## Words

Plain English, short sentences, no idioms. "Gap" is explained once on each page where it appears ("something that most AI models get wrong"). Tibetan and Chinese strings are machine-made, like the rest of the site; the footer already says so.

## Checks

Backend tests: public list hides drafts and report details; only administrators write; links must be https; counts. Frontend: unit tests for Home (section, no strip), the Gaps page (empty state, groups), Take part tile, the footer, the Studio tab; a browser test of `/gaps` on a phone; pictures in light and dark.

## EGM review

Round 1 (a fresh reviewer, as a translator, a monastic scholar, a funder and a privacy-minded engineer): 8 Major, 6 Minor. Fixed:
- The reporter can now follow: the thank-you text points to the Gaps page. A private status check by reference is left for later.
- The report form's privacy line now covers gaps.
- A name of who fills a gap needs a stored "agreed to be named".
- "Tested again" needs a test and both dates, and says that we do not know for sure why a result changed (product constitution: a change and its cause are checked separately).
- Step 2 no longer says "fix the source" (it could read as changing a scripture).
- "Help fill a gap" says it is on GitHub, and that any language is welcome.
- Wikipedia's conflict of interest rules are linked.
- Home has one link to the gaps in the section, not three; the section title differs from "How it works". The "Take part" tile stays, because NT chose it.
- Minor: zero counts hidden; the waiting count only on /gaps; one order of statuses; "Written by the BuddhistAI team"; outside links with their domain and nofollow.
- Left: a gap text is not marked by language (the team may write in any language).

Round 2 (another fresh reviewer): 3 Major, 6 Minor. Fixed:
- The thank-you text no longer promises that a report becomes a gap ("If many AIs make the same mistake, the team may add it"). Cards say "Based on N reports".
- "Tested again" stores the test before and the test after; dates and scores stay on those test pages, never typed.
- A scholar can offer help on the card itself, in any language, with no account. GitHub is the second way.
- Minor: links are public only after "Material checked"; a tick that the text cannot point to the reporter; step 1 names translations; a link to the best AI for that kind of work; counts only from 3 gaps; "Support this work" on /gaps; gaps written in plain short English.

Round 3 (another fresh reviewer): 3 Major, 7 Minor. Fixed:
- Gap texts can have a Tibetan and a Chinese version; a card without one says "In English".
- Step 2 says only that AI "may" learn from these places.
- The help form says who reads it and how to delete it, and gives a reference.
- Minor: the button to the gaps appears only when a gap is public, and reads "See what AI gets wrong"; "Being filled" is now "Being written"; report counts only from 3; deleting a report removes it from gaps; no steps row on /gaps; GitHub only after sending the help form.
- Left: scores before and after are not copied onto the card (they stay on the two test pages, linked). The reporter's private status check stays for later.

Round 4 (another fresh reviewer): 3 Major, 6 Minor. Fixed:
- Every public card names its source: the test where most AIs failed, or "From reports to the team".
- "Tested again" accepts only the same test or the same exam paper and version.
- The help form says how to delete an offer, and offers are deleted after one year.
- Minor: the Home section is a compact band; step 2 links to the gaps and says "facts with sources"; the tile says "Write about a gap"; no count of waiting reports; consent to be named records how and when; translations say "Machine translation" when they are.
- Left: the Wikipedia guideline link is in English.

Round 5 (another fresh reviewer, the last of the 5 allowed): 1 Major, 6 Minor. Fixed:
- Major: a short, translated guide for writing on Wikipedia (neutral, sourced, declare a connection or payment, each language has its own rules).
- Minor: compact cards with "Details"; translations only after a native reader checked them; gaps only from reports sent after the new privacy line; a consent tick for keeping a contact.
- Left: the reporter's status check by reference (for later); a sentence that "Tested again" does not always mean better (the note says what changed, and the tests are linked).

The review stopped at 5 rounds, as the handbook allows. The last round had one Major, fixed above.
