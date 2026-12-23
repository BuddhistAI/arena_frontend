---
title: "Create a benchmark with your AI: a documentation page and a text to copy"
date: 2026-12-23
author: Claude, requested by NT (ngawangtrinley)
journeys: [share-a-benchmark]
pages: [/docs#create-a-benchmark (new), /tests/new, /llms/create-a-benchmark.md (new), /llms.txt]
state: built
---

# Create a benchmark with your AI

## Problem

A person who wants a benchmark first needs real, varied examples. Today the site starts at "add your questions" and says nothing about how many, how varied, or where to find them. NT (2026-12-23): people should have a text to give to their own AI (Claude, ChatGPT or another), which asks what they need, advises how much data and what coverage, and collects it. The person then uploads it as an exam paper with only questions, and the site does the rest.

NT also said that a person's AI is often weak at the work itself, for example Tibetan speech to text. So it collects, and does not make a first draft of the answers.

## Change

1. **New Docs section "Create a benchmark with your AI"** (`/docs#create-a-benchmark`), in this order: a short text to copy with the button "Copy the text"; what happens in five steps; a table of what works today and what does not yet; whether one correct answer is enough; and who sees the material. Right under the text to copy, folded, are the full instructions with "Copy the instructions" for an AI that cannot open links.
2. **The instructions for the AI** are the same text at `/llms/create-a-benchmark.md`, which AI assistants may read (`robots.txt`). They cover the interview, the size and variety, sources and permission, preparing the files, the formats that the site accepts today, and the final check.
3. **On "Create an exam paper"**, one link over the questions: "Collect them with your AI". It opens the section in a new tab, so nothing typed is lost.
4. `llms.txt` lists the new file.
5. The journey `ux/journeys/share-a-benchmark.md` in the knowledge base gets this as an optional step before "Create an exam paper".

The names of buttons are in the four languages. The section itself is in English, like the other Docs sections.

Steps that do not exist yet are marked "Not yet" with the date of the check: recordings and pages without a correct text, running AIs on them, making the answer key or multiple choice from graded answers.

## Not in scope

The missing features themselves. They are described in a separate write-up for the developer who builds them.

## Goldfish review

Run on 23 December 2026 with fresh subagents that had not seen this work. The EGM plugin was not installed, so the reviewers got the persona file of the benchmark publisher and the UX standard directly.

| Round | Readers | Found | Done |
| --- | --- | --- | --- |
| 1 | Benchmark publisher; an AI that follows the instructions for speech, page scans and questions | 1 Blocker, 19 Major | Step 5 is marked "Planned"; permission and privacy are stated; practice and test tables have clear names; a path for people who already have correct answers; the instructions stand right under the text to copy |
| 2 | The same two roles, new readers | No Blocker, no Major | - |
| 3 | Benchmark publisher, and a check of each claim against the code | 1 Major: a test shows the questions of an "Only me" exam paper to the people who take part | One line added under "Who sees your material", with the reviewer's facts |

The change after round 3 is one factual line, so there was no fourth round.
