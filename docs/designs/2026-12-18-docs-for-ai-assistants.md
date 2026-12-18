# Docs that any AI assistant can use to plan an evaluation

Date: 2026-12-18. Requested by NT.

## Problem

A translator gave Claude the address https://buddhistai.org and asked it to prepare an AI voting dataset (Tibetan sources with human translations). Claude was confused. It could not tell whether each item is one Tibetan source with two candidate translations to vote on.

Causes found:

1. The site is a JavaScript app. A plain fetch of `/docs` returns an empty `<div id="root">`, so an AI assistant sees no text.
2. `robots.txt` blocks the main AI crawlers from the whole site.
3. The Docs page explains script scoring files in detail, but never gives the file format for human or AI voting, never says that participants write the compared answers, and never helps a person choose a method.

## Change

- New Docs section **Choose a method and prepare data** (`/docs#evaluation-guide`): the rule "you never upload the compared answers", the four ways to evaluate, a decision list, exact field tables and examples for voting and script scoring, who can see what, steps for an AI assistant, and a check script.
- Plain Markdown for AI assistants, built from the same Docs text: `/llms.txt` (hand-written index), `/llms/<section>.md`, `/llms-full.txt`, and example files in `/llms/examples/`.
- `robots.txt` allows only these files to the AI crawlers that are otherwise blocked. `index.html` has a hidden pointer to `/llms.txt` that readers without JavaScript see.
- Small fixes in Overview, Contributing in Studio (1 to 3 judges) and Arena (bilingual questions apply to question answering only).

Pages changed: Docs. Journeys: "Create an evaluation" (contributor), and "Ask an AI assistant to prepare a dataset" (new, no journey file yet).

## Review (Goldfish)

Fresh subagents got only the files the site serves to AI assistants, plus a person's file, and no source code.

- Round 1 (translation dataset for AI voting): understood the item format correctly and built a valid file. Found a check-script bug (long inputs without id), no CSV support in the script, unclear "Questions or Examples", wrong privacy statement, missing judge criteria example, no advice for rows without a reference. All fixed. The privacy text was checked against the backend (`platform_access.materials_visible`, `platform_evidence`).
- Round 2 (the same, plus a mixed monastery exam): no Blocker. Major findings fixed: mixed sets and the lack of per-answer marking are now stated, multiple-choice input example and "letter only" warning, the check script lists every problem and matches the backend on empty references, bilingual question text corrected, judges see instructions and criteria.

Not run: the full EGM `egm-review-loop` with persona files.
