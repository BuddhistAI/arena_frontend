---
title: "Calmer fonts and background"
date: 2027-01-01
author: Claude, from Sandup's request to look as clean as arena.ai
pages: [every page, through the theme]
state: built
---

# Calmer fonts and background

Sandup's decision: pages, menus, buttons and everything that works stay as they were. Only the fonts and the background change.

## Rules

1. The ground is a warm off-white, or charcoal in dark mode. The greys of text and lines are warm too, to go with it.
2. Headings and big numbers are in a light serif (Newsreader). Everything else is in Inter.
3. Tibetan keeps its own font, its tall lines and its normal letter spacing. Chinese headings are in the sans font.
4. Blue buttons, square corners, the lines of the grid and the layouts do not change.
5. The opening of Home has no dark blue band any more. It stands on the same ground as the page, with dark text and the buttons of the other pages. Its words and layout are the same.

The fonts and grounds are in `src/index.css`, the opening of Home in `src/pages/Landing.tsx`, and the font link and browser colours in `index.html`.

## Different from the design site

https://buddhistai.github.io/design/ still shows the old heading font and the cool background.
