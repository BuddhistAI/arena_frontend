---
title: "AIs write first drafts of recordings and page images"
date: 2026-12-24
author: Claude, from NT's plan "Creating a benchmark: user flows" (2026-12-23), Part 2
journeys: [share-a-benchmark]
pages: [/tests/paper/:id, /tests/new]
state: demo approved 2026-12-24; built, not released
---

# AIs write first drafts of recordings and page images

## Problem

A person has recordings or page images without correct texts. Writing each text from nothing is slow. Correcting a draft is faster.

**Done when** (NT's plan): three AIs write out 10 clips, the cost is shown before the start, and one failed clip does not stop the others.

## Rules

1. A draft is never a correct text. A person corrects it (Part 3).
2. The highest cost is in sight before the start. The server refuses a start that would cost more than the person saw, and no call starts that could go over it.
3. A call that ends without saying its cost counts in full towards the limit.
4. A failed draft never stops the others. Only failed and unwritten drafts are tried again; those that are ready are never paid twice.
5. The site never says which AI wrote a draft, also not to the owner. Drafts have letters, in an order that differs from file to file. The person who sends in a file sees its texts under a letter too.
6. The practice files come first. No list says which AIs know Tibetan, so the page asks to try a few files.

## The page, `/tests/paper/:id`

For the owner of recordings or page images, a card "Drafts by AIs" under the count of correct texts:

- **Choose AIs:** practice files or all files; at most 6 AIs, a few to try first and the rest behind "Show all"; the highest cost of each and of all; who pays; and that the companies of the AIs get the files.
- **At work:** how many drafts are ready, what is spent, and Stop. Calls on their way still end, since they are paid.
- **Drafts:** each file opens to Draft A, B, C, or says in words why there is none.
- **Send in texts of another AI:** a table with `file` and `text`, for AIs that are not on OpenRouter.

New recordings or images in place of the old ones delete the drafts. The page says so.

## Facts about OpenRouter

Read on 24 December 2026.

- Recordings go to `/audio/transcriptions`. A provider gives up after 60 seconds of work, so recordings longer than 60 seconds are refused when they are uploaded, by name. Papers saved before keep theirs; such a file gets no draft and costs nothing.
- The price field of speech models has no unit. Most are per second, some per token, and a few per hour. Models whose unit is unclear are left out.
- Page images go to AIs that take images, in a normal chat request. TIFF scans are converted to JPEG.

## Who pays

Administrators use this site's key, within the limits that AI runs have. Everybody else adds an own OpenRouter key. Sponsoring belongs to tests, and a paper has none.
