---
title: "Clearer header menus, the logo on Home, and your evaluations first"
date: 2026-12-21
author: Claude, requested by NT (ngawangtrinley)
journeys: [find-and-use-a-skill, report-an-ai-mistake, get-measured]  # constitution jobs J1 and J2
pages: [header of every page, phone menu, /, /evaluations]
state: reviewed
---

# Clearer header menus, the logo on Home, and your evaluations first

## Problem

NT, 2026-12-21, three messages:

1. "in the evaluation page one should first see the evals assigned to them or the evals created by oneself."
2. "the language picker can be improved. add the logo as a visual on the home page too"
3. "UI elements like these can be made a bit more intuitive", with three pictures from other websites: a globe icon for the language, a short tinted button for an urgent report ("Under attack?"), and an account menu that starts with the person's email and has Settings, Appearance, Language and Log out.

Today the header shows "EN" as a bare list with no icon, so a Tibetan or Chinese reader (P1, P2) may not see that the language can change. The appearance button is an icon (a screen, a sun or a moon) that changes on each click, with no words. The account menu has no name or email at its top. Browse evaluations shows the public list first, also to a grader who was invited (P3) and to a creator (P3, P4) who comes back to their own work; they must go to Grade responses or Studio to find it.

## Change

### Header

1. **Language and appearance**: one button with a globe icon, the current language and a small down arrow. From 1280 px (where the full header shows) the language is its full name in its own script: "English", "བོད་ཡིག", "简体中文", "繁體中文"; below, its short name ("EN", "བོད", "简", "繁"). On a phone there is no room for more: below 640 px the arrow goes, and below 360 px only the globe stays (the name is still in its accessible name, and the phone menu has the full choices). Its accessible name starts with "Language and appearance" and includes the full and the short name (for example "Language and appearance: English (EN)"), and its tooltip says "Language and appearance".
   - It opens a small menu with two groups, each name with an icon (a globe, a sun and moon), because capitals mean nothing in Tibetan or Chinese; in Tibetan the group names are 14 px instead of 12 px capitals. **Language**: the four languages, each in its own script (with `lang` and the Tibetan font, also when the page is in English) and the English name under it in small text ("བོད་ཡིག" / "Tibetan"), and a check mark on the current one. **Appearance**: Same as device, Light, Dark, each with its icon (screen, sun, moon), and a check mark on the current one. "Same as device" replaces "System", which a non-native reader may not understand.
   - The choices are menu radio items (`menuitemradio`, `aria-checked`). When the menu opens, focus goes to the current language; arrow keys, Home and End move; Enter or Space chooses, applies at once, closes the menu and returns focus to the button; Escape closes it and returns focus to the button; Tab closes it and moves on from the button; a click outside closes it.
   - Below 640 px the menu is as wide as the screen (12 px margins) under the header, so nothing is cut off on a 320 px phone; from 640 px it hangs under the button, 256 px wide. It scrolls when the screen is low.
   - The separate appearance icon leaves the header. The header menu, the phone menu and the page share one appearance setting, so a change in one shows at once in the others.
2. **Report an AI mistake**: same words and place, in the header (now from 768 px, where there is room, instead of from 1280 px) and in the phone menu. It becomes a tinted button (saffron-50 background and saffron-800 text; dark mode saffron-950 background and saffron-200 text; warning icon) instead of an outlined one, like the "Under attack?" example. Both pairs pass WCAG AA.
3. **Account menu** (signed in): its top shows the person's name and email (the email once when the name is the email), in the header menu and at the top of the phone menu, under its title, so it shows without scrolling. Then the links: Profile, **Create and manage** and **Grade responses** (the names of the Evaluations tabs, instead of "My evaluations (Studio)" and "My assignments", so one place has one name), My submissions, Settings; Administration for administrators; and **Sign out** in red at the end.
4. **Phone menu**: the row with the language list and the appearance icon becomes two labelled groups of buttons: "Language" (the four names, each with its English name under it) and "Appearance" (Same as device, Light, Dark, each with its icon above the word, so long words fit at 320 px; 14 px words in Tibetan, 12 px in the other languages). The current choice is marked.
   - The Tibetan words for Appearance, Same as device, Light and Dark change: "ཕྱི་ཚུལ།", "མ་ལག་བཞིན།", "དཀར་མདོག", "ནག་མདོག" instead of "ཕྱི་བཞིན།", "རིམ་ལུགས།" (a social or political system), "འོད་གསལ།" (the Dharma term "clear light") and "ནག་ཁུང་།" ("darkness"). They need a native reader, like the other Tibetan words.
   - From 640 px, when the person is signed in, the Menu button also shows their picture (or a person icon), so it is clear that they are signed in.
   - The phone buttons are a set of toggle buttons (`aria-pressed`), each reached with Tab, rather than radio buttons, which would need arrow keys.

### Home

5. The BuddhistAI logo (a caliper measuring an eight-spoke wheel with "AI" at its hub, `/logo.png`) stands on the right of the headline and the two intro lines, about 220 px wide, from 1024 px. The two doors below stay full width. Below 1024 px it is not shown: the header already has the logo, and on a phone it would push the two doors down. It is decoration (empty `alt`), and it is inverted in dark mode as in the header.

### Evaluations: yours first

6. On Browse evaluations (`/evaluations`), when the person is signed in and the address chooses nothing (no evaluation, task, language, context, method other than All, or search), a section **Your evaluations** comes before the public list. It stays on the next pages of the list, so the page does not jump when the person goes to page 2, and it is hidden when the page was opened from a shared link to one card. A language remembered from an earlier visit still filters the public list, but does not hide this section.
   - **To grade**: up to 4 evaluations that invited the person as a grader and that they have not finished, with their progress and a Start or Continue button (the cards of Grade responses, `MyAssignments`, without its heading), leaving out evaluations the person published (`created_by`, an Auth0 id like the signed-in id) and those whose arena belongs to one of their 10 latest evaluations (someone else published it for them). This rule lives in one place (`leftToGrade` in `useMyAssignments`), and the account menu badge, the "Grade responses" tab, the line on Home and this section all use it, so the numbers agree. Their words change from "N evaluations are assigned to you" to "N evaluations are waiting for your grades". The count waits until that list has answered, so it does not change twice; if the list fails, the person's own are not left out. Known limit: an evaluation where graders type their own texts (no preset questions) has no end, so it always counts. On Grade responses ("See all in Grade responses"), the list keeps every assignment, unfinished first; its line under the title now says "Evaluations you were invited to grade" (owners invite graders too, not only administrators). On a phone, "To grade" shows 2 cards (then "See all"), so "Created by you" stays near the top. The list of the person's evaluations is one shared request (`useCreatedByMe`), asked for the count only when the person has assignments. Then **See all in Grade responses** when there are more. Known limits, written in the code: an administrator gets none (they may grade every evaluation), and an evaluation with open grading is not an invitation.
   - **Created by you**: the 3 most recently changed evaluations that the person created, not archived, from new server options (`mine=true&owned=true&sort=updated&active=true&limit=10`; `mine` alone also lists every evaluation an administrator manages, the usual order puts drafts last, and archiving changes `updated_at`, so `active` leaves archived ones out on the server). Ten are fetched so that the "To grade" check above sees more of the person's own arenas. The browser sorts again by last change. It cannot check `owned` itself, so only the deploy order below protects administrators from seeing every evaluation they manage. A name has " · v2" after it from its second version, as in Studio. Each shows its name (it opens it in Studio) and its state (Draft, Published). Then **See all in Create and manage** (the name of the Evaluations tab that opens Studio). No next-step button: the list does not carry what Studio needs to say the right step.
   - The section appears only when both lists have loaded, and each part only when it has items; if a list fails, its part is left out. With neither, the page is as today. Visitors see no change.
   - When the section shows, a line and the words **All evaluations** follow it, before the filters, so it is clear where the public list starts. It is not a heading, because the public list has its own headings (Available rankings, Other evaluations).
   - Deploy order: the server change (arena_backend#97) goes live before this page.

## Journeys and pages

- J2 (P3 grader): before, Evaluations opens on the public list; the grader goes to Grade responses. After, the invited evaluations are at the top of the first page they see.
- J2 (P3, P4 creator): before, Evaluations → Create and manage → find the evaluation. After, their latest evaluations are at the top of Evaluations; one click opens one in Studio, which shows what to do next.
- J1 (P1, P2): the language button says the language name with a globe, so a reader of Tibetan or Chinese finds it.

## Files

- `src/components/LanguageSwitcher.tsx` (menu with languages and appearance, and the phone choices), `src/components/TopNav.tsx` (header, account menu, phone menu), `src/hooks/useTheme.ts` (one shared appearance setting, applied once, kept in step across tabs), `src/i18n/languages.ts` (English names), `src/locales/<code>.json` (the appearance words).
- `src/pages/Landing.tsx` (logo).
- `src/pages/PlatformLeaderboards.tsx` and a new `src/components/platform/YourEvaluations.tsx`; `src/components/MyAssignments.tsx` gives its card list as its own component.
- `src/api/contributions.ts`: the owned list; `src/hooks/useCreatedByMe.ts`, `src/hooks/useMyAssignments.ts` (`leftToGrade`), `src/components/EvaluationTabs.tsx`. Backend: arena_backend#97 (`owned`, `sort=updated`, `active`).
- `src/locales/<code>/site.json`: new words in four languages.
- Tests: header, phone menu, Yours section, Playwright menu and accessibility tests.

## Accepted risks

- The section appears after the lists load, so the public list moves down once for a signed-in person. The public list also loads from the server, so both usually arrive together. The list of the person's own evaluations is tried twice at most; the arena list and the person's role keep the app's 4 tries, so if one of them fails the section can come about 7 seconds late, or not at all.
- On desktop, Appearance is reached only through the globe button (its tooltip and accessible name say "Language and appearance"); the account menu and Settings do not repeat it.
- "All evaluations" does not repeat a remembered language; the filters under it show it.
- The Tibetan words "མ་ལག་བཞིན།" (Same as device) and "དཀར་ཆག" (Menu) need a native reader.
- The 1280 px header test runs for visitors only (the browser tests cannot sign in). Signed in, the account button is at most 192 px, about 80 px wider than "Sign in"; at 1280 px in Tibetan the header has about 180 px free.

## Not in scope

- Time zone and "Copy account ID" from the example: the site has no time zone setting and no use for the ID.
- Moving Settings items into the menu.
- Changing Grade responses or Studio.

## Goldfish review

- **Round 1** (2026-12-21): P1 and P2 reviewer clean (no Blocker or Major); P3, P4 and design reviewer found 2 Majors, both fixed above: "Created by you" would have listed every evaluation for an administrator, and drafts last; the new server option `owned=true&sort=updated` fixes both. Minors fixed: `lang` and font on language names, menu radio items and focus, a down arrow and tooltip, icons for System, Light and Dark, widths for full and short names, the logo only from 1024 px, dark colors of the Report button, the email in the phone menu, the visible text in the accessible name, at most 4 unfinished items to grade without the creator's own, the section only when loaded and without filters, no next-step button (its data is not in the list).
- **Round 2** (2026-12-21, on the built code): P3 and P4 reviewer clean. P1 and P2 reviewer and design reviewer found the same Major: on phones under 360 px the language menu went past the left edge of the screen. Fixed above (full-width menu below 640 px) with a browser test at 320 px (English), 360 px (Tibetan) and 1280 px (Chinese) that also runs an accessibility scan on the open menu. Minors fixed: Tab handling; short name in the accessible name; icons above words in the phone menu; archived evaluations left out on the server (`active`); version numbers; own evaluations published by someone else; one count of what is left to grade everywhere; the "All evaluations" heading; clearer Tibetan words; appearance kept in step across tabs; a page test that the section hides when an evaluation is open or a filter is on; the deploy order; the knowledge-base journey get-measured. Kept: “ ” quotes in Traditional Chinese (the convention of this app's zh-Hant files).
- **Round 3** (2026-12-21): P1 and P2 reviewer and design reviewer clean. P3 and P4 reviewer found a Major: a language remembered from an earlier visit counted as a filter and hid "Your evaluations" for good. Fixed: the section looks at the address only (a page test covers a remembered language, `method=all` and `page`). Minors fixed: the count words; one rule for what is left to grade, shared by every count; the menu word in Tibetan no longer wraps at 320 px; "Report an AI mistake" from 768 px; who is signed in at the top of the phone menu; the account menu uses the tab names; "Same as device" and clearer Tibetan for "System"; icons before the group names; a line instead of a second h2 before the public list; the theme applied once and tested across the header, the phone menu and other tabs; the Tab test checks where focus goes; Escape in the language menu no longer also closes the account menu; design text. Kept: toggle buttons in the phone menu (see above).
- **Round 4** (2026-12-21): all three reviewers clean (no Blocker or Major). Minors fixed: the counts wait for the person's own list (no number that changes twice, which a screen reader would read twice); one retry for that list; the appearance is put on the page by a small script in the head of index.html, before the first paint (no light flash in dark mode), and kept by the shared store with one MediaQueryList; the account button says in words what its dot means; `aria-controls` only while open; the picture on the Menu button from 768 px; 14 px Tibetan words in the phone menu; on Grade responses, what is left to grade comes first; a test of the real `useMyAssignments` with its shared list; known limits and "Same as device" written down here and in the knowledge-base journeys. Accepted: see Accepted risks.
- **Round 5** (2026-12-21): all three reviewers clean (no Blocker or Major). With round 4, two clean rounds in a row: the review is done. Minors fixed: the head script for the appearance; Grade responses sorts by finished or not (known at once, so cards do not move); the section stays on page 2 and hides for a shared card link; the subtitle of Grade responses; 2 cards to grade on a phone; Tibetan group names at 14 px; English names under the phone language buttons; the account menu closes when focus leaves it; the picture on the Menu button from 640 px; a browser check that the header fits at 320 px in Tibetan. Kept: the account button is named by the person's name (with "aria-expanded" it is announced as a button that opens).
