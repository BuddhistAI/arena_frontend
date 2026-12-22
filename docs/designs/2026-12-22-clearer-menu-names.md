---
title: "Clearer menu names: Find AI, Rank AI, AI test papers"
date: 2026-12-22
author: Claude, requested by NT (ngawangtrinley)
journeys: [find-and-use-a-skill, get-measured, share-a-benchmark, understand-the-field]
pages: [top menu and phone menu (all pages), /evaluations, /tests, /resources, /evaluations/help, Home (/), /about, /arena (human grading), /evaluate, /studio, /profile, /docs]
state: reviewed
---

# Clearer menu names: Find AI, Rank AI, AI test papers

## Problem

The top menu today is: Home, Find AI, Evaluations, Tests, What works.

NT (2026-12-22, with a picture of the menu): "this is not clear enough. someone asked me if we are going to turn this site into an ai arena... Maybe Find AI | Test AI or Rank AI | AI Test Papers. we have to make it clearer what each thing is for."

What goes wrong, for each persona (knowledge-base `ux/personas/`):

- **Translator, project lead (first visit).** "Evaluations" and "Tests" sound like the same thing. Neither says what the person does there. Next to the rankings, "Evaluations" reads like a contest between AI models, an "AI arena".
- **Benchmark publisher.** "Tests" is short for "test sets and exam papers", but on its own it could mean "our test results" or "the site's own tests".
- **Funder.** Reads the menu to understand the project in a few seconds. "Evaluations, Tests" does not say that communities test AI on their own work and share the material.

## Change

### 1. Menu names

| Address | Before | After (en) | bo | zh-Hans | zh-Hant |
| --- | --- | --- | --- | --- | --- |
| `/` | Home | Home | (same) | (same) | (same) |
| `/find` | Find AI | Find AI | (same) | (same) | (same) |
| `/evaluations` | Evaluations | **Rank AI** | རིག་ནུས་གོ་རིམ། | AI 排名 | AI 排名 |
| `/tests` | Tests | **AI test papers** | རྒྱུགས་ཤོག (menu), རིག་ནུས་ཆེད་ཀྱི་རྒྱུགས་ཤོག (page heading) | AI 试卷 | AI 試卷 |
| `/what-works` | What works | What works | (same) | (same) | (same) |

The menu now says what each item is for: **Find AI** (choose an AI with the results), **Rank AI** (the evaluations that rank AI, and how to grade or create one), **AI test papers** (the material for evaluations), **What works** (methods people share).

**NT decided "Rank AI"** (a question card with options in the project thread, 2026-12-22), over "Test AI", which Claude had recommended. Claude's concern, kept here for the record: rankings of models are what makes a site look like an AI arena, and the section also holds grading, creating and help. The line under the heading (section 2) and the "arena" clean-up (section 4) answer that concern.

Why "AI test papers": NT's own words. Exam papers are the first and largest section of the page, and the Tibetan (རྒྱུགས་ཤོག) and Chinese (试卷) words are the usual ones for exam papers. Reviewers noted that "papers" can also mean research articles, and that the page also holds passages, page images and recordings. NT chose "AI test papers" on the card.

Capitals: the site uses sentence case ("Find AI", "What works"), so "AI test papers", not "AI Test Papers".

The same names appear in the phone menu (it reads the same list) and in the Home link "AI test papers" under "Learn from the community".

### 2. One line that says what the page is for

Find AI, AI test papers and What works already have one line under the heading that says what the page is for. The first page of Rank AI has none. It gets one, in two parts:

- `/evaluations` heading stays **Browse evaluations** (the first tab). New line under it:
  - First part, on every screen: "An evaluation tests AI tools on Buddhist work and ranks them by their results."
  - Second part, from 640px wide: "You can grade responses, create your own evaluation or get help with one. AI builders can submit their answers." Three links: "create your own evaluation" → `/studio?action=create` (the same place as Home's "Create an evaluation"); "get help with one" → `/evaluations/help`; "submit their answers" → `/evaluate?method=script` (Grade responses with the method Rule-based grading, where outside builders download inputs and submit outputs). Then, only while the address opens no evaluation and no task, a link to `/find`: "To choose an AI for your work, use Find AI."
  - bo: "དཔྱད་ཞིབ་ཀྱིས་ནང་ཆོས་ཀྱི་ལས་ཀའི་ཐོག་རིག་ནུས་ཡོ་བྱད་ལ་ཚོད་ལྟ་བྱས་ནས་མཇུག་འབྲས་ལྟར་དེ་དག་གི་གོ་རིམ་སྒྲིག" / "ལན་ལ་སྐར་མ་སྤྲོད་པ། རང་གི་དཔྱད་ཞིབ་གསར་བཟོ་བྱེད་པ། རོགས་རམ་ཞུ་བ། བཅས་བྱེད་ཆོག རིག་ནུས་བཟོ་མཁན་ཚོས་རང་གི་ལན་འབུལ་ཆོག" / "ཁྱེད་ཀྱི་ལས་ཀའི་ཆེད་དུ་རིག་ནུས་འདེམས་ན་«རིག་ནུས་འཚོལ།»བེད་སྤྱོད་གནང་།"
  - zh-Hans: "评估在佛教工作上测试 AI 工具，并按结果为它们排名。" / "你可以为回答评分、创建你自己的评估或获取帮助。AI 开发者可以提交他们的回答。" / "要为你的工作选择 AI，请使用“寻找 AI”。"
  - zh-Hant: "評估在佛教工作上測試 AI 工具，並按結果為它們排名。" / "你可以為回答評分、建立你自己的評估或獲取幫助。AI 開發者可以提交他們的回答。" / "要為你的工作選擇 AI，請使用“尋找 AI”。"
- The first part connects the menu name "Rank AI" with the word "evaluation" that the page uses everywhere, and says that the ranks come from tests on Buddhist work. It does not say "each" or "real": anyone can create an evaluation, so the line makes no promise about every one. Phones show it too: on a phone a person sees the heading and the menu name they tapped, and nothing else explains the word "evaluation". Measured at 360 × 640 on 2026-12-22, the first evaluation stays on the first screen (rule "results first", arena_frontend `docs/designs/2026-12-21-results-first.md`). Browser tests check this at 360 × 640 (en, bo), also for an evaluation opened from Find AI, and at 320 × 640 (bo).
- The second part names what the tabs are for, and links the three actions a newcomer or a builder may not find in the tab row. "AI builders" says who the submit link is for, so a translator does not think they need an AI of their own. The Find AI link is for a person asking "which AI should I use?"; Find AI answers that better, for one task and language. It is hidden while the address opens an evaluation (`?evaluation=…`) or a task (`?task=…`), because a person often comes to those pages from Find AI. In Chinese no space is put between the sentences.
- Phones do not show the second part or the Find AI link, to keep the first evaluation on the first screen. Accepted: on a phone, "Get help with an evaluation" is reached by scrolling the tab row sideways, and nothing on Rank AI points to Find AI. A phone held sideways (640px wide or more) shows the full line; the first-screen tests cover upright phones only.
- Words: "evaluation" is one test of AI; "test material" (or "material") is the questions, passages and papers it uses. The Get help strings below follow this.

The tab row keeps its four tabs (Browse evaluations, Grade responses, Create and manage, Get help with an evaluation). Its screen-reader name changes from "Evaluations" to "Rank AI", the same as the menu item.

### 3. Page titles and words that name the old menu items

| Where | Before | After (en) |
| --- | --- | --- |
| `/tests` heading | Tests | AI test papers |
| Resources card title (`/resources`) | Tests: test sets and exam papers | AI test papers: test sets and exam papers |
| Resources card link | Open Tests | Open AI test papers |
| Get help form, material choice (`/evaluations/help`) | A test from the Tests page | Material from the "AI test papers" page |
| Get help plan, "reuse a test" | Check that the test says you may reuse it. … | Check that the material says you may reuse it. … |
| Get help plan, "no material yet" | The Tests page shows what other people use. | The "AI test papers" page shows what other people use. |
| About page, card "Exams" | Tests | AI test papers |
| Docs pages "Human grading" (`arena.md`) and "Rule-based grading" (`challenges.md`) | Evaluations → Grade responses → Human grading | Rank AI → Grade responses, with the evaluation method Human grading (or Rule-based grading) |
| Close button of the human grading page (`arena.battlePage.closeArena`) | Close and go back to Evaluate AIs | Close and go back to Grade responses |

bo, zh-Hans and zh-Hant change in the same places, with the new names from the table in section 1. In Tibetan, the Get help texts use the menu word «རྒྱུགས་ཤོག»; the page heading, the Resources card and the About card use the full name རིག་ནུས་ཆེད་ཀྱི་རྒྱུགས་ཤོག.

The word "evaluation" stays inside the pages ("Your evaluations", "Show 3 evaluations", "Take part in an evaluation"). The new line under the heading ties it to the menu: an evaluation is one test of AI.

### 4. Other places that say "arena"

The menu is not the only thing that makes the site look like an AI arena. These words and pictures change too:

| Where | Before | After |
| --- | --- | --- |
| App name when a person adds the site to a phone's home screen (`public/site.webmanifest`) | Buddhist AI Arena / BuddhistAI Arena | BuddhistAI |
| Human grading page, empty state text (`arena.subtitle`, 4 languages) | Pick an Arena, type a text, and compare … | Type a text and compare … (the rest stays) |
| Picture on the human grading page, on the vote buttons of Grade responses, on "Vote now" in Studio (where people create and manage evaluations), and next to "Evaluations you voted in" on the Profile page | Crossed swords | Scales |

Human grading itself works like an arena by nature: two anonymous AI answers, a vote, Elo ratings. Clearer names cannot change that. The line under the Rank AI heading says that the ranks come from tests on Buddhist work. The address `/arena` stays (see below).

### 5. Desktop width

The menu shows in full from 1280px wide. Measured on 2026-12-22 at 1280px in the test browser (no scrollbar), free room in the header row, signed out: en 273px, zh-Hans and zh-Hant 418px. Tibetan with the full names had 36px signed out, so −46px signed in with the longest account name. A signed-in person's account button shows their name, up to 192px, which is 82px wider than "Sign in" in Tibetan. So the Tibetan **menu** uses the short name རྒྱུགས་ཤོག (exam papers) for AI test papers. The same key also names the link in the phone menu (the menu behind the "Menu" button below 1280px) and on Home, and the Get help texts point to «རྒྱུགས་ཤོག», the word a person sees in the menu. The page heading keeps the full name རིག་ནུས་ཆེད་ཀྱི་རྒྱུགས་ཤོག. With the short name Tibetan has 118px free signed out, so 36px signed in with the longest account name, and 19px on a desktop that shows a 17px scrollbar. The browser test "the header fits at 1280 px in every language" now covers English too, waits for the fonts, and checks that the row keeps room for a 192px account button and a 17px scrollbar. The numbers will change with the words; the test is the lasting check.

### 6. What does not change

- Addresses stay: `/evaluations`, `/tests`, `/arena` and all old addresses keep working. Bookmarks and shared links do not break.
- Translation keys and code names stay (`menu.evaluations`, `menu.tests`, menu ids `evaluations`, `tests`); only the words change.
- The pages behind the menu do not change, apart from the words above.

## Journeys and pages

- **find-and-use-a-skill** (translator, project lead). Step 1 sees the menu Home, Find AI, Rank AI, AI test papers, What works. Step 3 "Opens the full evidence under Evaluations" becomes "under Rank AI" (the full evidence is `/evaluations?evaluation=…`, the evaluation page that a Find AI card opens). With "Rank AI", the menu item marked as current on that page fits what the person is doing: reading a ranking. Update `ux/journeys/find-and-use-a-skill.md`.
- **get-measured** (skill builder, project lead). "Evaluations in the top menu has four tabs" becomes "Rank AI in the top menu has four tabs". An exam paper comes "from AI test papers". Update `ux/journeys/get-measured.md`.
- **share-a-benchmark** (benchmark publisher). The page with test sets and exam papers is "AI test papers". The journey file names no menu item; no change there. (Later: the journey could name the AI test papers page and its "Share exam papers" button.)
- **understand-the-field** (funder). The menu says what a person can do. Who does it (Buddhist communities) comes from the Home line "BuddhistAI brings Buddhist communities together to test AI and share what works" (unchanged). No step changes.

These journey files and the handbook live in the BuddhistAI/knowledge-base repository. One knowledge-base pull request updates the two journey files and `handbook/status.md` (its app row still lists an older menu).

## Files

- `src/locales/{en,bo,zh-Hans,zh-Hant}/site.json`: `menu.evaluations`, `menu.tests`, `tabs.label`, `tests.title`, the three Get help strings, new `tabs.purpose`, `tabs.purposeMore` (with `<create>`, `<help>` and `<submit>` links) and `tabs.chooseInFind` (the line under the heading); `src/locales/*.json`: `arena.battlePage.closeArena`.
- `src/locales/*/testSets.json`: `cardTitle`, `cardLink`. `src/locales/*/about.json`: `how.exams.title`. `src/locales/*.json`: `arena.subtitle`.
- `src/pages/PlatformLeaderboards.tsx`: the line under the heading and the Find AI link. `src/components/platform/PlatformUI.tsx`: `PageHeading` gets an optional `more` part that shows from 640px. `platformUtils.ts`: `sentenceGap` (no space after a Chinese full stop), used by both.
- `src/pages/Arena.tsx`, `EvaluateAI.tsx`, `Profile.tsx`, `src/components/studio/NextStepPanel.tsx`: Scales instead of Swords. `public/site.webmanifest`: the app name.
- `src/components/TopNav.tsx`: a `data-account-slot` mark on the sign-in/account box, for the width test.
- `src/content/docs/arena.md`, `challenges.md`: "Rank AI → …".
- Code comments that name the old menu items (`navigation.ts`, `TopNav.tsx`, `TestSets.tsx`, `sections.ts`).
- `src/pages/Arena.test.tsx` (the close button's new name), comments that say "Evaluate AIs" or "BuddhistAI Arena" (`Arena.tsx`, `MyAssignments.tsx`, `Docs.tsx`), and `index.html` (`site.webmanifest?v=4`, so phones load the new app name).
- Tests: `e2e/platform.spec.ts` (a new test for the Rank AI line on desktop: its two links, the Find AI link and when it hides, and the Chinese join; Tibetan at 320 × 640; `/evaluations` in the accessibility and fit loop; menu texts at two places, `navigate(page, "Evaluations")` calls, the tab row helper and its name, `aria-current`, the heading "Tests", the 1280px header test gets English and the room for the account button, the phone first-screen test gets `/evaluations` and its line); `src/pages/aboutPages.test.tsx` (heading "Tests"); test names and comments that say Evaluations or Tests (`navigation.test.ts`, `TopNav.test.tsx`, `referenceAnswers.test.tsx`, `EvaluationSetupForm.tsx`).
- Knowledge base: the two journey files and `handbook/status.md`.

## Decisions for NT

1. "Test AI" or "Rank AI": **decided, Rank AI** (NT, 2026-12-22, decision card).
2. "AI test papers": **decided** (NT's own words, and part of the option NT chose on the card, 2026-12-22). For the record: reviewers noted that "papers" can mean research articles and that the page also holds passages and recordings ("Test material" would cover them).
3. "What works" came from NT's mock and is not part of this request. A reviewer (funder) read it as "which AI works". If NT wants it clearer: "Shared methods". Not changed.

The Tibetan and Chinese words are written by Claude and need a native reader, like the other texts of the site (an open item for NT).

## Not in scope

- Renaming "What works" (see Decisions for NT).
- Renaming the word "evaluation" inside the pages, the tab names, or the addresses.
- Where builders submit: an outside builder downloads inputs and submits outputs under Grade responses → Rule-based grading; "Submit a model or skill" in Studio is for the people who manage an evaluation. Better tab names for builders, and a builder link on AI test papers, are a separate change.
- The old page `/leaderboards/legacy` still says "Arena leaderboards". No menu or page links to it; only its address opens it.
- In Tibetan the short menu name རྒྱུགས་ཤོག (exam papers) also shows in the phone menu and on Home, where there would be room for the full name. A separate key for those places is possible later; the native reader should say whether the short word reads as "this site publishes exam papers".
- The button "Share exam papers" on AI test papers (a scholar with other material may think it is not for them), and the Home line "Test material that can be used again".
- Short descriptions inside the menu itself. The phone menu already holds the account and footer links; more text makes it longer. The line under each page heading does this job.

## Goldfish review

2026-12-22, five rounds (the most the loop allows). Reviewers each round, as fresh subagents: personas translator, project lead, skill builder, benchmark publisher and funder (knowledge-base `ux/personas/`, standard `ux/standards/journey-standard.md`), and EGM comprehension, zoom-out and design.

- Round 1: Majors from every reviewer. "Test" had two meanings; the line was hidden on phones; "submit" was missing for builders; "AI test papers" names only part of the page; "arena" left in the app name and the swords pictures; the Tibetan header width. All fixed, except the name choice, which went to NT.
- NT chose "Rank AI" and "AI test papers" on the card. The design and build followed.
- Round 2: one Major (skill builder): outside builders submit under Grade responses, not Create and manage. Fixed.
- Round 3: one Major (skill builder): "submit" must link to the place. Fixed (link to `/evaluate?method=script`).
- Round 4: one Major (design): a unit test still used the old close-button name. Fixed; the full unit suite was then run.
- Round 5: no Blocker or Major findings. Minor findings fixed: links for "get help" and "create", the Find AI link also hidden on `?task=`, docs wording, a phone test for an evaluation opened from Find AI.

So the loop ended after round 5 with one clean round, not two in a row. The last Major (round 4) was a stale test, not a design gap.

Accepted risks: on phones nothing on Rank AI points to Find AI; the Tibetan menu word རྒྱུགས་ཤོག has no "AI" (native reader to check); the heading "Browse evaluations" differs from the menu name "Rank AI" (the line connects them); zh-Hant uses “” in site.json and 「」 in zh-Hant.json, as before (native reader to choose); a "submit" link on an open rule-based evaluation goes to the list, not to that evaluation; `/leaderboards/legacy` still says "Arena".
