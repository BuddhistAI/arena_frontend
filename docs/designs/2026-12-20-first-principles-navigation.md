---
title: "New navigation and user flows from the first-principles mock"
date: 2026-12-20
author: Claude, requested by NT (ngawangtrinley)
journeys: [J1-find-ai, J2-evaluate-and-improve, J3-discover-and-share-methods, J4-enable-reliable-information]
pages: [/, /find, /evaluations, /leaderboards, /evaluate, /studio, /evaluations/help, /report, /benchmarks, /what-works, /resources, /support, /about, /partners, header and footer of every page]
state: reviewed
---

# New navigation and user flows from the first-principles mock

The journeys are the four primary jobs of the [User Constitution](../product-constitution.md) v2026.12.7 (J1 to J4). The users are its five personas (P1 to P5). The mock is `BuddhistAI-First-Principles-Mock.html`, which NT shared on 2026-12-20.

## Words used on the site

| Word | Meaning | Rule |
| --- | --- | --- |
| Evaluation | A test that compares the answers of several AI tools on the same questions or passages. | |
| Grading | Judging the answers. **Human grading**: people judge, either graders invited by the creator of the evaluation or the public in open voting. **AI grading**: an AI judge follows written criteria. **Rule-based grading**: a computer program compares each answer with a correct answer. | These names are used on every card and page. |
| Grader | A person who judges answers in an evaluation. | One word for these people. "Vote" is used only for open public voting. |
| The BuddhistAI team | The administrators of the site. | Never called "reviewers". |
| Benchmark | Test material that can be used again. | Explained where it first appears. |
| Top performance | The AI with the best result in one evaluation. | |
| Best value | When at least two AI tools are close to the top (within 50 rating points, each with at least 10 graded answers and 10 answers with a recorded price), the one of them with the lowest cost for one answer. This is the existing rule of the server (`recommendations` in `service/platform_catalogue.py`). | The hint says it in one short line; the full results give the whole rule. |
| Buddhist work / task | Headlines say "Buddhist work". One thing a person chooses is a "task". | NT, 2026-12-20. The voice guide and the handbook are updated in the same change. |
| Studio | The page where a person creates and manages evaluations. | The name stays. See "Old word, new word". |

## Problem

We looked at the live site on 2026-12-20 (signed in, desktop) and ran the code at 360px.

1. **No home page.** `/` opens a rankings table. A funder (P5) or a member of the public (P2) cannot see what BuddhistAI is, or how to help, without finding About in a side menu.
2. **The menu follows our tools, not people's jobs.** "Evaluate AIs", "Leaderboards" and "Studio" are three menu items for one job (J2). A new visitor cannot tell them apart.
3. **Find AI starts from a list, not from the person's work.** Two task buttons are shown. "Buddhist Translation" leads to "No ranked tasks match this selection". Results for scanned pages and recordings exist but are hidden in a dropdown.
4. **No simple way to report a bad AI answer** (P2 wants this), no way to ask for help with an evaluation (P4), and no way to give money on the site (P5). The Support page only records an offer.
5. **Cost is hard to find.** Best value is shown only deep inside one ranking.

## Decisions by NT (2026-12-20)

- Keep our colors, logo and design system. The mock has no design system.
- Use a top menu. Put About, Partners and similar links in the footer. Keep the language switcher, sign-in, theme and every existing feature.
- Say "Buddhist work" in headlines.
- Find AI has three preset choices: Buddhist Knowledge, Buddhist Translation, Transcription (scanned pages and recorded teachings). All other tasks are in a "More tasks" menu.
- Build the new features, with a backend where one is needed: report an AI mistake, get help with an evaluation, prepare a post with your AI, donations.
- Take the payment setup from the WeBuddhist website (it uses Stripe payment links).
- Change the navigation and the flows. Keep the inside of the existing pages. Every existing feature stays reachable.
- Update the Tibetan and Chinese texts in the same change.

## Change

### Header

Shown on every page except `/embed/*` (pages shown inside other websites).

- Logo and the name **BuddhistAI**. It opens Home.
- Menu: **Home**, **Find AI**, **Evaluations**, **Benchmarks**, **What works**.
- Right side: button **Report an AI mistake**, the language switcher (English, བོད་ཡིག, 简体中文, 繁體中文, each name in its own script), the theme button, and **Sign in**.
- A signed-in person sees their name. It opens: Profile, My evaluations (Studio), My assignments, My submissions, Settings, Sign out. "My assignments" opens Grade responses. An administrator also sees: Users and access, Funding and provider keys, Task and tag names, Community inbox (with the number of new items).
- The full row is shown from 1280px. Under 1280px the header shows the logo, the language switcher and a **Menu** button. The button opens a panel with: the five menu items, Report an AI mistake, the footer links, the theme button and the account items. The panel keeps the keyboard focus inside while it is open, closes with Escape, with the Close button or when a link is chosen, and returns the focus to the Menu button (same behavior as today's side menu).
- We check the header at 1280px with Tibetan labels. No label may wrap or be cut. Every new or changed page is checked at 360px and in dark mode.

Active menu item and tab row, by address:

| Address | Active menu item | Tab row |
| --- | --- | --- |
| `/` | Home | no |
| `/find` | Find AI | no |
| `/evaluations`, `/leaderboards` (same page) | Evaluations | yes, Browse evaluations |
| `/evaluate` | Evaluations | yes, Grade responses |
| `/studio` and `/studio?action=create`, `personal`, `wallet`, `contribute`, `run`, `manage` | Evaluations | yes, Create and manage |
| `/evaluations/help` | Evaluations | yes, Get help with an evaluation |
| `/arena`, `/leaderboard/:id`, `/leaderboards/legacy`, `/submit/:id`, `/benchmark_eval` | Evaluations | no |
| `/studio?action=users`, `funding`, `names`, `inbox` (administrators) | none | no |
| `/benchmarks` | Benchmarks | no |
| `/what-works` | What works | no |
| `/report` | none (the Report button is marked as the current page) | no |
| `/resources`, `/about`, `/partners`, `/support`, `/docs`, `/profile`, `/my-submissions`, `/settings` | none | no |

Pages that open without sign-in and without waiting for sign-in to load: all of today's public pages, and `/`, `/find`, `/evaluations`, `/evaluations/help`, `/report`, `/benchmarks`, `/what-works`, `/about`, `/partners`, `/support`.

### Footer

Shown at the end of every page, inside the scrolling area, after the page content. Not shown on `/embed/*` and not on `/arena` (the grading screen uses the full height).

- One line: "BuddhistAI is free and open. It belongs to everyone who takes part."
- Links: **About**, **Partners**, **Support**, **Docs**, **Resources**, **GitHub**, **Community discussions**.
- In Tibetan and Chinese only, one more line: "Parts of this translation were made with AI and are not checked by a native reader yet. Tell us about a mistake." The link opens Community discussions. See "Risks".

### Home (`/`), new

1. Heading: "Find the best AI for Buddhist work." and, in the accent color, "Improve AI for everyone."
2. Text: "Many people now ask everyday AI tools, such as ChatGPT and Google Gemini, about Buddhism. But AI can misunderstand the Dharma, invent information or mistranslate Buddhist teachings." Then: "**BuddhistAI brings Buddhist communities together to evaluate AI and share what works.** Our goal is authentic, reliable and relevant Buddhist information for everyone who uses AI."
3. Two doors:
   - **Find the best AI**: "Compare AI tools and learn useful methods for your work, language and budget." Link: "Explore AI for Buddhist work". It opens Find AI.
   - **Improve AI for everyone**: "Help people who use everyday AI get accurate Buddhist information." Two links: "Take part in an evaluation" opens Grade responses. "Support the mission" moves to the support section of Home (item 6).
4. A small picture in words, "How an evaluation helps", in four steps:
   1. "Someone asks an AI about Buddhism."
   2. "Two or more AI tools answer."
   3. "Invited graders, the public, an AI judge or a computer program judge the answers by clear criteria. Each result says who judged."
   4. "The result is evidence. It helps people choose, and it shows AI makers where to improve."

   Under it: "Example only. Improving everyday AI is the goal. We cannot promise that AI makers change their answers." Then one real fact from the server, shown only when it loads: "{{count}} evaluations have results today." with the link "Browse evaluations". The count is the total of the Find AI list with no filter. Links under the picture: "Browse evaluations", "Create an evaluation", "Get help with an evaluation".
5. "Find AI for your Buddhist work": three cards. Each opens Find AI with that choice.
   - **Buddhist Knowledge**: "Understand teachings and texts."
   - **Buddhist Translation**: "Translate Buddhist material."
   - **Transcription**: "Scanned pages and recorded teachings."

   A card whose tasks have no result yet shows one more line: "No result yet. See what people share." (from the server list of tasks with results; without that list the line is not shown). A link "More tasks" opens Find AI.
6. "Help make authentic Dharma available to everyone who uses AI". Text: "Running AI models costs money, and so does the time of qualified people who grade answers. Support from individuals and foundations pays for both. The results of public evaluations are free for everyone to read. Work to correct the mistakes of everyday AI is starting. We test again and publish what we find." Then: "Individuals, foundations and organizations can choose to be named. You can also give without being named."
   - Button **Support the project**: opens `/support#give` with "Where support is most needed" chosen.
   - Card **Fund AI testing**: "The cost of running AI models on real Buddhist questions and texts." Opens `/support?fund=testing#give`.
   - Card **Fund human graders**: "The time of Buddhist scholars and qualified graders." Opens `/support?fund=graders#give`.
   - Card **Become a partner**: "Share exam papers, expertise, resources or a grant as an institution." Opens Partners (`/partners`), which explains what a partner does and how to start.
   - Links: "How this works, and what is planned" opens About. "See the reported budget" opens the budget on Support.
   - If card gifts are turned off (see Support), the button and the two "Fund" cards open `/support?contribute=1`, which shows the existing offer form as today.
   - "Our supporters" in two groups: **Organizations** (the partner list that the Support page already loads) and **Donors** (people whose card gift is confirmed and whose name is approved). A group with no entry is not shown. If the list does not load, the whole block is not shown; no error box.
7. Two lists. Each link has one line of explanation.
   - "Learn from the community": **What works** ("Methods that people share for Buddhist work with AI."), **Share how you use AI** ("Write a post about your own method."), **Benchmarks** ("Test material that can be used again.").
   - "Contribute to better AI": **Browse evaluations** ("See every evaluation and its results."), **Grade responses** ("Judge AI answers in your language and tradition."), **Create an evaluation** ("Test AI tools on your own material."), **Get help with an evaluation** ("Describe your goal and get a proposed plan."), **For monasteries and scholars: how grading works** (opens that part of About).
8. A strip: "Did an AI give a misleading answer or translation?" with the button **Report an AI mistake**.

A signed-in person with assignments sees one line at the top of Home: "{{count}} evaluations are assigned to you." with the link "Grade responses". The number is the number of evaluations assigned to the person, from the list that the Grade responses page already loads (`useMyAssignments`). The same number is on the Grade responses tab and next to "My assignments" in the account menu.

Nothing on Home is invented. It shows no score.

### Find AI (`/find`), changed

1. Heading "Find AI for your work". Text: "Choose by your task, your language and the evidence. Not by a general ranking of AI models."
2. "What do you need AI to do?" with four choices:

| Choice | Tasks it shows | Address | Language fields (address parameter) |
| --- | --- | --- | --- |
| none chosen (the start) | every task | `/find` | "Language of the material" (`input_language`), "Language of the result" (`output_language`) |
| **Buddhist Knowledge**: "Understand teachings and texts." | `question_answer` (old name `qa`) | `/find?task=question_answer` | "Language of the answers" (`output_language`) |
| **Buddhist Translation**: "Translate Buddhist material." | `translation` | `/find?task=translation` | "From" (`input_language`), "To" (`output_language`) |
| **Transcription**: "Scanned pages and recorded teachings." | `ocr` and `transcription` | `/find?task=ocr&task=transcription` | "Language" (`input_language`) |
| **More tasks** (a menu) | the one task chosen in the menu | `/find?task=<task>` | as "none chosen" |

   - Under Transcription a small choice keeps one of the two: "Both", "Scanned pages (text recognition)" (`/find?task=ocr`), "Recorded teachings (speech to text)" (`/find?task=transcription`).
   - The More tasks menu lists every other task that has at least one result the visitor can see (new small endpoint `GET /platform/discovery/tasks`; it counts only evaluations whose results are public, so one shared cache of a few minutes shows no private task; not added to `/platform/options`, which many pages load). Its last item is **My task is not here**. It shows the ways forward of item 7 (c).
   - With no choice the page shows every evaluation that has results, at once, with no extra button. When a choice is active, a link **Show all tasks** is next to the heading of the results.
   - A language field that is not visible for a choice is removed from the address and is not filled from the languages the browser remembers. So a hidden field never filters the list.
   - The task, the languages and the choice of item 4 are in the address. Back from the full results, and a shared link, keep the selection. Old links keep working: `/find?task=ocr&input_language=bo` opens Transcription with "Scanned pages".
   - The task label "Transcription" of the single task `transcription` becomes "Speech to text" in the four languages, so "Transcription" has one meaning: the choice that covers both.
   - Tasks that someone created as a test or as a second copy (the live list has "Lkmlknm" and a second "Translation") are not part of a preset. They appear under More tasks only if they have a result. An administrator can rename a task in "Task and tag names"; removing one needs the team and is not part of this change.
3. The existing **More filters** (context tags, grading method) and the search box stay.
4. "What matters most?": **Top performance** (the start) or **Best value** (`prefer=value` in the address). This choice never hides and never sorts evaluations. It only decides which of the two AI tools is shown first and larger on each card. A one-line hint is next to the switch. Top performance: "The best result in each test." Best value: "The cheapest AI close to the top, when costs are confirmed." What cost means is a point of the note of item 6.
   - When Best value is chosen and no card on the page has a Best value, one line above the cards says: "No Best value in this selection yet."
5. "Evidence for your work": one card for each evaluation. A card shows:
   - The task, the languages and the name of the evaluation.
   - The context tags of the evaluation (for example the tradition or the text), as today.
   - One line of facts. Who judged, in one of four forms: "Judged by invited graders", "Judged by public votes", "Judged by an AI", "Judged by a computer program". For human grading the form follows the present setting of the evaluation ("who may grade"). The creator can change this setting, so the card states it as the present setting and the note of item 6 says what that means. Then: the date of the result, or "Date not recorded"; the number of questions or passages; the number of AI tools compared.
   - **Top performance**: the name of the AI as recorded, its result in plain words as today (`plainScore`: "Voted best in 24 comparisons", "Judged best in 12 comparisons", "3 mistakes per 100 characters"), the **Early result** marker as today when fewer than 10 votes or judgements support it, and its cost for one answer when the server gives one. The name of the measure and its direction ("Elo rating, higher is better") follow in small text. When the Best value is the same AI, the line "Also the Best value" replaces the Best value block. If the result used a skill, the line "With the skill {{name}}".
   - **Best value**: the same three things for the Best value AI. When there is none, one of three true reasons:
     - the server sent a cost note (the billing of the run is not confirmed): "Best value: costs not confirmed yet."
     - rule-based grading: "Best value: no costs for this kind of test."
     - otherwise: "Best value: not enough priced answers yet."
   - We never show a cost that the server withholds (existing rule, commit 4594f93 in the backend).
   - The card opens the full results with the questions, the method and the Best value rule.
6. A note "How to read these results", as six short points. On a phone it is above the cards; it shows the first two points and a button "Read the whole note", and "Need a different answer?" comes after the cards (found in the persona walk: the whole note pushed the results below the first screen). Points: "Each result comes from one test: one task, one language, one set of questions." "Top performance is the best AI in that test. It can still be wrong." "Check who judged. Public votes show what readers prefer, not what is correct. BuddhistAI does not check invited graders yet. An AI judge can be wrong." "Cost is the provider's price in US dollars for one answer through paid access (API). It is not a monthly plan, and you do not pay it to BuddhistAI." "Names are AI models, not apps. Your app may answer differently." "AI does not replace Buddhist teachers." Links: "How to read a ranking" (About). Then "Need a different answer?" with **Create an evaluation** and **Get help with an evaluation**.
7. When the list is empty, the page checks why and shows one of three messages. The second count uses the existing filter "evaluations without a ranking that the visitor may see" (`unranked_only`) and the page keeps only evaluations whose status is published (the status is in each item). Archived and closed evaluations are not counted. The page checks (b) first, then (a), then shows (c). `<selection>` is the choice and the languages, for example "Buddhist Translation, Tibetan to English".
   - (a) Evaluations with results exist for the task but not with the other filters: "No result with these filters for `<selection>`." Buttons: **Show all languages**, **Clear filters**.
   - (b) Evaluations exist but have no result yet: "{{count}} evaluations for `<selection>` are still collecting results. There is no result yet." The note of item 6 with **Create an evaluation** and **Get help with an evaluation** stays visible. Buttons: **Grade responses for these evaluations** (opens Grade responses with the task; when none of the counted evaluations uses human grading and is open to everyone, or for Transcription, where people cannot grade in the app, the button is **Explore these evaluations** and opens Browse evaluations with the task), **See what works**.
   - (c) No evaluation: "No evaluation yet for `<selection>`." Ways forward: **See what works** (opens What works with the Task filter set), **Report an AI mistake**, **Create an evaluation**, **Get help with an evaluation**, **Show all tasks**.
8. At the end: "Found an AI mistake?" (Report), "Learn from other people's work" (What works) and "Explore evaluations" (Browse evaluations).

### Evaluations: one place for three old menu items

A row of tabs is at the top of the pages named in the table of the Header section. On a narrow screen the row scrolls sideways and the active tab is scrolled into view.

| Tab | Page | What it is |
| --- | --- | --- |
| **Browse evaluations** | `/evaluations` (and `/leaderboards`, the same page) | The old Leaderboards page: every evaluation with its results and evidence. |
| **Grade responses** | `/evaluate` | The old Evaluate AIs page: your assignments and the evaluations open for voting. A signed-in person with open assignments sees their number on the tab. |
| **Create and manage** | `/studio` | Studio: create an evaluation, manage your evaluations, compare your own AI setup, test a prompt. |
| **Get help with an evaluation** | `/evaluations/help` | New. See below. |

"Leaderboards" is no longer a menu item, because a ranking is the result of one evaluation. The inside of the three old pages does not change, except: the heading "Leaderboards" becomes "Browse evaluations"; the heading "Evaluate AIs" and the buttons with that name become "Grade responses"; Studio keeps its heading and gets the line "Create and manage your evaluations." Under "Grade responses" a link: "For monasteries and scholars: how grading works" (About).

#### Old word, new word

| Old | New | Where it changes |
| --- | --- | --- |
| Leaderboards (menu, headings, links) | Browse evaluations | pages, About, Support, Docs, `llms.txt` |
| Evaluate AIs | Grade responses | pages, About, Docs |
| Find the best AI (menu) | Find AI | menu, Docs |
| Studio (menu) | tab "Create and manage"; the page is still called Studio; buttons say "Continue in Studio" | menu, About ("Open Studio" stays) |
| Resources, Workflows filter | What works | links, Docs |
| Test sets (under Resources) | Benchmarks | menu, links |
| Share a workflow | Share how you use AI | button |
| Transcription (the single task) | Speech to text | task label |
| reviewers, examiners (for people who judge) | graders | new pages; About keeps "examiner" only for the planned sign-up, with "(grader)" after it |

About changes in the same release, so that it agrees with the new pages:

- "Best value" moves from "Planned" to "Ready today": "Best value: shown when the costs of an evaluation are confirmed." The short definition "good results for a much lower price" becomes "the cheapest of the AI tools close to the top".
- "In BuddhistAI evaluations, reference answers stay private." becomes: "Reference answers are not published, with one exception: after an AI grading run that used them, the people who may read the evaluation can read them."
- Sentences that describe public examiner profiles as if they exist today ("Named scholars, with public profiles, judge…", "Rankings by named examiners, whose profiles you can see…", "Your public profile shows…") get "(planned)" or "will", as the existing sentence "Public examiner profiles and a sign-up form are planned" already says. The sentence "Every ranking says who judged it" stays; it is true on the new cards.

Partners (`/partners`) changes in the same release, because Home and Support now send institutions there:

- "Each examiner has a public profile, listed on every evaluation they judge." becomes "Each examiner will have a public profile, listed on every evaluation they judge (planned)."
- "The correct answers stay private" becomes "The correct answers are not published", with the same exception as on About.
- A new short part "Fund the work as an institution": "A foundation or an institution can fund the cost of running AI models and the time of qualified graders, by a grant or a bank transfer. Write to us, and we agree the purpose, the reporting and how you are credited." with the existing button **Write to us**.

#### Old addresses

| Old address | What happens |
| --- | --- |
| `/` with any of `task`, `q`, `method`, `input_language`, `output_language`, `from`, `to`, `tag`, `tags`, `page`, `prefer` | goes to `/find` with the same query |
| `/leaderboards…` | same page as `/evaluations`, nothing lost |
| `/benchmarks` with no query (it opened the grading page before) | now opens the Benchmarks catalog; the grading page is one click away under Evaluations |
| `/benchmarks` with a query key that the old grading page read (`evaluation`, `method`, `task`, the language keys, `tag`, `page`, `card`, `tab`, `run_id` and the like) | goes to `/evaluate` with the same query. Other keys, such as `kind`, `q`, `lineage` or a tracking key (`fbclid`, `utm_source`), keep the Benchmarks page. |
| `#/benchmarks` (old hash links) | goes to `/evaluate`, as today |
| `/resources/test-sets` with its query | goes to `/benchmarks` with the same query |
| `/resources?type=workflows…` and `/resources?type=guides…` with any other query (`resource`, `q`, `suggest`, `kind`, `review`, `archived`) | goes to `/what-works` with the same query |
| `/evaluate…`, `/studio?action=…`, `/arena…`, `/leaderboard/:id`, `/submit/:id` | unchanged |

One end-to-end test checks each row.

### Get help with an evaluation (`/evaluations/help`), new, for P4

1. Text: "Describe your goal and your material. You get a proposed plan to review. Nothing runs before you start it." (The sentence on the fixed rules was removed in the shorter texts of 2026-12-21; the plan itself says what a person reads.)
2. Who pays, folded under "Who pays?" (closed at the start): "This website never charges a card. In Studio, the creator of an evaluation chooses how the AI answers are paid: the free credits of the account, your own provider keys, or a sponsorship that the BuddhistAI team can grant. Studio shows a cost estimate before a run starts, shows your free credits, and stops a run at the budget you set. With your own provider key, the AI company charges you. Voting and grading by people cost nothing. AI grading uses AI models, so it adds to the cost." Studio is the part of this site where you create and run evaluations. A provider key is the paid access code that an AI company gives to its customers.
3. Form:
   - "What do you want to find out?" (required, up to 2,000 characters).
   - "Task": the same list as in Studio.
   - "Language of the material" and "Language of the answers": the same language pickers as in Studio. The second one is hidden for tasks that keep the language of the material.
   - "Your material": My own material / A benchmark from the Benchmarks page / I have no material yet. Then "Describe it" (what it is, how many items, your rights to use it; up to 3,000).
   - "Do you have correct answers for your material?": Yes / For some / No.
   - "Who can judge the answers?": I have qualified people / I need help to find graders / I am not sure.
   - "The most you agree to spend, in US dollars" (optional).
   - "Other requirements" (optional, up to 3,000).
   - Under the form: "Only the BuddhistAI team reads your request, and only if you send it. Your request is not published. Do not paste private or restricted material here. An evaluation is different: the plan says who can read your material."
4. Button **See the proposed plan**. The plan appears on the same page. The plan has:
   - The grading approach and the reason, from this table. The table follows the rules that Studio already applies (`src/components/studio/taskGuide.ts`).

| Task | Correct answers | Who can judge | Approach | Reason shown |
| --- | --- | --- | --- | --- |
| Text recognition, Speech to text | Yes or For some | any | Rule-based grading | "A computer program compares each AI output with your correct text. In the app, graders cannot see page images or hear recordings yet." |
| Text recognition, Speech to text | No | any | none possible yet | "This task needs correct text. First prepare correct text for a sample of your pages or recordings. Then come back, or ask the team." Continue in Studio is not offered. |
| Text correction | Yes or For some | any | Rule-based grading | "A computer program compares each AI output with your corrected text." |
| any other case | any | I have qualified people | Human grading by your graders | "Several answers can be right. People who know the tradition and the language judge them side by side, without seeing which AI wrote which answer. Your graders do not see your correct answers. You can add an AI grading run with them later." |
| any other case | Yes or For some | no graders, or not sure | AI grading, with your correct answers as the reference | "An AI judge compares each answer with your correct answer. It is fast, and it can be wrong. Add human grading later for results people can trust more." |
| any other case | No | no graders, or not sure | Human grading by open voting, as a start | "Without correct answers and without your own graders, the public can vote. This shows what readers prefer. It does not show what is correct. Signed-in people can read your questions and the AI answers when voting opens." |

   - One line that explains the three kinds of grading in plain words.
   - When the answer was "For some" and the approach uses correct answers: "This approach needs a correct answer for every item. Use only the items that have one. With AI grading you can also choose 'Blind comparison' in Studio, so that no item needs one."
   - When the goal mentions letter choices, or for any other case: "If a program can check your answers (for example letter choices or an outline), ask the team about rule-based grading."
   - **Who can read your material** with this approach. These are the rules of Docs, "What is public and what is private":

| Approach | Who can read your questions and the AI answers | Your correct answers |
| --- | --- | --- |
| Human grading by your graders (Studio: "Assigned reviewers only") | You, your graders and the BuddhistAI team. | Graders do not see them while they grade. After an AI grading run that used them, the same people can read them. |
| Human grading by open voting | Anyone who is signed in, and anyone can make an account. Visitors who are not signed in see up to 3 sample items. | Not used. |
| AI grading, as the plan sets it (Studio: "Assigned reviewers only") | You, the people you invite and the BuddhistAI team. | The same people, after a run that used them. |
| AI grading, if you change it to open participation in Studio | Anyone who is signed in; visitors see up to 3 sample items. | Anyone who is signed in, after a run that used them. |
| Rule-based grading (Studio's starting setting, open participation) | Anyone can download the inputs (questions, pages or recordings), also without an account, and anyone signed in can take part. With "Assigned reviewers only", only the people you invite can. | Never published. |

     For every approach: "The name of the evaluation and its results are public after you publish. After publishing, the task, the languages, the grading, the AI tools and the instructions cannot change."
   - When the person chose "I need help to find graders", in every case: "BuddhistAI has no service to find graders for you yet. The team can advise."
   - The first step depends on "Your material" and on the approach:
     - My own material, human or AI grading: "Prepare your material with one question or passage in each row (a file, or rows that you paste). Studio and Docs, 'Data format', show the format."
     - My own material, rule-based grading: "Prepare two files with the same ids: your inputs and the correct text. For pages or recordings, also a ZIP of the files. Docs, 'Data format for rule-based grading', shows the format."
     - A benchmark from the Benchmarks page: "Check that the entry says you may reuse it. Get the file from the place that the entry links to. Load it in Studio like your own material. There is no direct button for this yet."
     - I have no material yet: "First collect a small set, for example 20 to 50 real questions or passages from your own work. The Benchmarks page shows what other people use."
   - The next steps, in the order that Studio requires: choose at least two AI tools to compare (name them in "Other requirements" if you ask the team); check the cost estimate; publish the evaluation (see "Who can read your material" above); invite graders or start the run; read the results in Studio and under Browse evaluations.
   - What makes the cost: "the number of items, times the number of AI tools, plus AI grading if you use it". If a limit was given: "Your limit: {{amount}} US dollars. In Studio, set it as 'Maximum spend for this run' when you start a run. A run stops there."
   - "You can give this plan and Docs, 'Steps for an AI assistant' (/llms.txt), to your own AI assistant. It can prepare and check your files."
   - What stays your decision: the material, the criteria, the AI tools to compare, who can read your material, who may grade, when to publish, and the spending. Do not use questions from an exam that is still in use.
5. Actions. A line says: "Continue in Studio and Ask the BuddhistAI team need an account. Your answers are kept while you sign in."
   - **Continue in Studio (where you create and run evaluations)**: opens Create with the task, the languages, the grading approach, who may take part (`access`: "Assigned reviewers only" for your graders and for AI grading, open for open voting; not set for rule-based grading) and, for AI grading with correct answers, "With reference answers" (`reference_mode`) filled in. Studio's create form learns these two new starting values. Under the button: "Studio receives the task, the languages, the grading approach and who may take part. Copy your plan to keep the rest."
   - **Copy the plan**: copies the answers and the plan as text.
   - **Ask the BuddhistAI team to help**: sends the answers and the plan to the team. The page then says: "Your request is sent. Reference: {{reference}}. What happens next: 1. A person from the team reads your request. 2. They write to the email of your account ({{email}}). 3. You agree on the plan and the cost together. The team can advise, check the format of your file and grant a sponsorship for the AI costs. 4. You create and publish the evaluation in your own Studio account, with their help, so it stays yours. Nothing runs before you start it. 5. The results appear in your Studio and under Browse evaluations. We do not promise a waiting time. You see the status under 'Your requests' at the end of this page." The limit is 5 requests a day for one account; above it: "You sent 5 requests today. Try again tomorrow." If sending fails: "Your request was not sent. Your answers are still here. Try again."
   - **Change my answers**.
6. A signed-in person sees "Your requests" at the end of the page: reference, date, the goal they wrote, status (New, In contact, Plan agreed, Closed) and a short note from the team when there is one. The team closes a request when the evaluation is published, or when the person or the team stops; the note says which, with a link to the evaluation when there is one. A button **Withdraw request** closes the person's own request.

The answers are kept in the browser (session storage) while the person signs in, and the person returns to this page.

### Report an AI mistake (`/report`), new, for P2

1. Text: "Tell us what happened and why it matters. You do not need an account. You can write in any language."
2. Form:
   - "What did you ask the AI to do?": Buddhist Knowledge / Buddhist Translation / Transcription / Other (required).
   - "Which AI gave the answer?" (optional, up to 200; hint: "For example: ChatGPT, free plan, December 2026").
   - "Language" (optional, up to 200; hint: "For a translation: from which language, to which language").
   - "Your question, or the passage you gave" (required, up to 5,000).
   - "The answer of the AI" (required, up to 10,000).
   - "What seems wrong, and why?" (required, up to 5,000).
   - "Source or context" (optional, up to 2,000).
   - "Link to the conversation" (optional, a web address).
   - "Your email" (optional). Under it: "Only the BuddhistAI team sees your email. We use it only to ask you about this report."
   - A tick that is required: "I may share this text. It has no private or restricted material, for example personal letters, personal data, teachings that need permission, or texts that I may not copy."
3. Before the button: "We do not publish your report or your email. After a check, the team may use your question or passage, without your name, in a public evaluation." A signed-in person also reads: "You are signed in. The report is linked to your account."
4. Button **Send report**. While it sends, the button says "Sending…" and cannot be pressed twice. If it fails: "Your report was not sent. Your text is still here. Try again." If a limit is reached: "Too many reports were sent. Try again later."
5. After it is saved: "Thank you. Your report is saved. Reference: {{reference}}. Keep this reference if you write to us about this report. The BuddhistAI team reads each report. We cannot answer every report. To have your report deleted, give this reference in Community discussions (a public forum on GitHub; it needs a GitHub account). Do not post private details there." Links: **Report another mistake**, **Home**.

What happens to a report: the BuddhistAI team reads it in the Community inbox and marks it New, Read, Kept for an evaluation, or Not usable. A check of the Buddhist content by a qualified grader of that language and tradition is **planned**; until it exists a report is a lead for a future evaluation, not proof. The page says: "A person from the team reads each report. A check by a qualified grader is planned."

### Benchmarks (`/benchmarks`), moved

The catalog of test sets and exam papers moves from `/resources/test-sets` to `/benchmarks`. Heading: "Benchmarks". Text: "A benchmark is test material that can be used again. This page lists the test sets that exist for Buddhist work, and the exam papers we hold. Each entry says if you may reuse it." The warning about exam papers that are not public stays. Actions: **Create an evaluation with your own material** (opens Studio, Create), **Get help with an evaluation**, **Share exam papers** (opens Partners). The link "All resources" becomes "Projects, tools, skills and datasets" (opens Resources). A small line for people with an old bookmark: "Looking for the grading page? Open Grade responses." The catalog itself does not change.

### What works (`/what-works`), moved

The Workflows and Guides of the Resources page get their own page: the same list component, limited to these two kinds, with its search box, its "Workflows" (step-by-step methods) and "Guides" (longer explanations) filter, and a Task filter. The Task field of a post is free text today, so the filter keeps a post when its Task text contains the name of the chosen task (in any of the four languages) or its ID, without regard to capital letters. Guides have no task, so they stay visible under every task. Resources (`/resources`) keeps projects, tools and datasets, and gets a link "Workflows and guides are now under What works".

- Heading: "What works". Text: "Learn how other people use AI for Buddhist work: their setup, their steps, their results and what they learned."
- Under the heading and on each post: "Shared by a community member. BuddhistAI has not tested this method. The team checks that a post is clear and safe to share, not that its results are right."
- **Share how you use AI** opens the existing form. It needs an account; a signed-out person sees "Sign in to share" before they start. Before the form: "The team checks each post before it is listed. This is the existing rule." The job is done when the form confirms that the post was sent. An administrator sees "Add resource" as today and reviews shared posts with the existing review link.
- **Prepare a post with your AI**, in three steps on the page: "1. Copy the prompt. 2. Give it to your AI assistant and answer its questions. 3. Paste each part into the form." The prompt is shown so the person can read it. It asks the assistant to write one labelled part for each field of the form, inside the limits of the form: Name; Description (up to 3,000 characters); Task; Languages; AI models (up to 20); Steps (1 to 20); Links; Prompt (optional); Notes (up to 3,000: how the result was checked, the results, the limits). It tells the assistant never to invent results and never to include secret keys or private material. This feature needs no backend: the existing endpoints for shared workflows store and review the posts.
- "Test a method yourself": links to "Compare my Claude" and "Create an evaluation" in Studio.
- When a search finds nothing: "No post yet for '{{search}}'." with **Show all posts** and **Share how you use AI**.
- A link "Projects, tools, skills and datasets" opens Resources.

### Support (`/support`), changed: card gifts, for P5

Payment facts, checked on 2026-12-20 by opening the payment page that the WeBuddhist donation page links to:

- It is a Stripe payment link for a one-time gift of any amount. The page is titled "WeBuddhist" and names the gift "support WeBuddhist". It does not mention BuddhistAI.
- WeBuddhist receives Canadian dollars. Stripe shows the amount in the visitor's local currency.
- The address of the link is a setting of the server (`PLATFORM_DONATION_URL`). Its default is the WeBuddhist link, by NT's decision. An empty value turns card gifts off.
- We add two parameters that Stripe documents for payment links: `client_reference_id` (our reference code; only letters, digits and "-") and `locale`. We do not send an amount, because a filled-in amount would be in Canadian cents, and we do not send the donor's email.

A new first section, "Give" (`#give`):

1. "What would you like your gift to support?": **Where support is most needed**, **AI testing** ("the cost of running AI models"), **Human graders** ("the time of Buddhist scholars and qualified graders"). `?fund=testing` or `?fund=graders` chooses one at the start. Under it: "This is your wish, not a promise. It is saved with your gift and the BuddhistAI team sees it."
2. "Recognition": **Do not show my name in public** (chosen at the start) or **Show my name, or the name of my organization, as a supporter**, with the field "Name to show" (up to 120). Under it: "We check the name before we show it. We never show the amount. Names appear on Home and on this page."
3. "Your email" (optional): "Only the BuddhistAI team sees it. Without an email we cannot write to you about this gift."
4. A note: "You pay on a page of Stripe, a payment company. The page belongs to WeBuddhist and shows the name WeBuddhist. WeBuddhist does the day-to-day work of BuddhistAI and receives the payment in Canadian dollars. You type the amount there. WeBuddhist and Stripe see your payment details. BuddhistAI does not see your card." Link: "executing partner" opens Partners.
5. Button **Continue**. The site saves the choice and shows a panel: "Your wish is saved. Reference: {{reference}}. Keep it. The BuddhistAI team uses this reference to match your payment with your wish." with the link **Open the payment page** (a normal link that opens in a new tab, so a pop-up blocker cannot stop it; `locale` is `en`, `zh` for Simplified Chinese, `zh-TW` for Traditional Chinese, and is left out for Tibetan) and "After you pay, you can close that page. The receipt, if you get one, comes from Stripe and WeBuddhist. The BuddhistAI team confirms gifts by hand and does not write to you unless there is a question. Your name is shown on Home and on this page only after that check. We do not promise a waiting time. To change or remove your name later, give your reference in Community discussions (a public forum on GitHub; it needs a GitHub account). Do not post private details there."
6. "For a monthly offer for the cost of running AI models, use **Offer inference support** on this page. It needs an account. For a grant, a bank transfer or support as an institution, see Partners."
7. "See the reported budget" moves to the existing budget on the same page. Its heading stays "Reported inference budget", with one new line: "Inference means running AI models. This budget shows only the account that pays for running AI models. Card gifts are not shown here yet."

If the server has no payment address, or the Support data does not load, the Give section is not shown and the rest of the page works as today. If saving fails: "Your choice was not saved. Try again." If a limit is reached: "Too many gifts were started. Try again later."

A name is public only when all three are true: an administrator marked the payment as received; the donor asked to be named; an administrator approved the name (and may correct it). To change or remove a name later, the donor gives the reference in Community discussions. The existing parts of the page ("Offer inference support", the reported budget, partners) stay as they are. The existing button "Contribute through our funding partner" is hidden while Give is shown, so that every card gift has a reference.

### Community inbox (administrators), new

`/studio?action=inbox`, a fourth administration page next to Users, Funding and Names. Three lists, 20 items a page, newest first: **Mistake reports**, **Help requests**, **Gifts**.

| Kind | Statuses | Other actions |
| --- | --- | --- |
| Mistake report | New, Read, Kept for an evaluation, Not usable | Delete (for a removal request) |
| Help request | New, In contact, Plan agreed, Closed | Write a short note that the person sees under "Your requests" (up to 500 characters) |
| Gift | Started, Payment received, Not received | Enter the amount received in Canadian dollars; approve, correct or remove the shown name |

- All text that people sent is shown as plain text, never as formatted text. A link is clickable only when it is a normal web address.
- A gift that stays "Started" for 30 days is hidden from the list unless the administrator chooses "Show old".
- The account menu of an administrator shows the number of new items. The server sends no email, so this number is how the team learns of new items.
- Empty: "Nothing here yet." If loading fails, the standard error box with "Try again".

### Limits for the forms that anyone can send

`POST /platform/mistake-reports` and `POST /platform/support/gifts` need no account. `POST /platform/help-requests` needs an account.

- Every field has a maximum length (given above), unknown fields are refused, and a request body over 256 KB is refused (a report at the full length of every field in Tibetan or Chinese is about 70 KB).
- A hidden field that people cannot see must stay empty. A request that fills it is refused with the same "not sent, try again" answer, and nothing is saved. The field has a name that browsers do not fill by themselves, has automatic filling turned off, cannot get keyboard focus and is hidden from screen readers.
- Total per day, counted in the database: 300 mistake reports, 100 started gifts. Above this the server answers 429 and the form shows the "too many" text. This is the hard limit against filling the database.
- Per sender: 5 an hour and 20 a day for reports; 5 an hour and 10 a day for gifts. The counter is kept in Redis under a salted hash of the sender's address, for 24 hours. The address is the first entry of `X-Forwarded-For`, or the connection address. No address is stored with a report or a gift. A sender can fake this header, so this limit only slows simple abuse; the total per day is the real guard. When Redis is not reachable, only the total per day applies.
- Help requests: 5 a day for one account.

## Journeys and pages

| Job | Before | After |
| --- | --- | --- |
| J1 Find the best AI (P1, P2) | Open the site, see a table, pick from two buttons or a dropdown, open a ranking. Cost only inside a ranking. | Home; choose Knowledge, Translation or Transcription; set the language; read on each card who judged, when, the Top performance and the Best value with cost; open the full evidence. Done when the person knows which AI the evidence supports for their task and language, or reads an honest "no result yet" with next steps. |
| J2 as a grader (P3) | "Evaluate AIs" in the side menu. | Evaluations, tab Grade responses (the number of open assignments is on the tab and in the account menu); grade; done when the grading is sent. |
| J2 as a creator (P3) | "Studio" in the side menu. | Evaluations, tab Create and manage (or "My evaluations (Studio)" in the account menu); create, check the cost, publish, then run or invite graders; done when the result is visible under Browse evaluations. |
| J2 with help (P4) | No path. | Evaluations, tab Get help with an evaluation; answer the questions; read the plan; continue in Studio or ask the team; done when the plan is in Studio or the request has a reference and a status. |
| J2 report (P2) | No form. | Report an AI mistake from every page, without an account; done at "Your report is saved" with a reference. |
| J3 Discover and share methods (P1) | Resources, then the Workflows filter. | What works in the menu; search; read a post with its "not tested by BuddhistAI" line; share a post, with the help of the person's own AI; done when the form confirms that the post was sent for a check. |
| J4 Enable reliable information (P5) | About and Support in a side menu. An offer form. | Home shows the mission, what works today and what is starting; choose a purpose; state a wish for the gift; pay by card on the WeBuddhist page with a reference; done when the payment page confirms the payment. Later the team confirms the gift, and the name is shown after a check. |

Every existing page stays reachable: Find AI, Evaluations (results, grading, Studio), Benchmarks, What works and Report from the header; About, Partners, Support, Docs and Resources from the footer and the phone menu; Profile, My submissions, Settings and Administration from the account menu.

## Alternatives considered

- **Where the rankings live.** A separate "Leaderboards" menu item (today) keeps three items for one job. A redirect from `/leaderboards` to a new page would break shared links with their query. Chosen: the same page under two addresses, as the first tab of Evaluations.
- **A plan written by an AI for "Get help".** It could read the free text, but it costs money for each visitor, can invent a method, and needs a new safety review. Chosen: fixed rules from the table that Studio already uses, and a person on request.
- **Confirming gifts automatically.** A Stripe webhook or a dedicated BuddhistAI payment link needs access to the WeBuddhist Stripe account, which we do not have. Chosen: a reference code and a manual check by an administrator.
- **Asking the amount on our page.** The payment link takes amounts in Canadian cents and shows the visitor's local currency, so a number typed on our page could show a different amount on the payment page. Chosen: the donor types the amount only on the payment page.
- **A CAPTCHA on the public forms.** It adds a third-party script and is hard for people with slow connections. Chosen: length limits, a hidden field, a total per day and a per-sender counter.
- **What works as a filter of Resources.** This is today's state; people do not find it. Chosen: its own menu item and page, with the same list component.
- **Tibetan and Chinese payment and privacy texts in English until a native reader checks them.** A form in two languages is harder for a reader who has no English, and NT asked for the translation in this change. Chosen: translate everything, show the "made with AI, not checked yet" line in the footer, and ask for a native check as the first follow-up.

## Risks

| Risk | What we do |
| --- | --- |
| A Tibetan or Chinese sentence about payment, consent or privacy is wrong. | Existing words of the site are reused. The footer line says the translation is not checked. Open task for NT: a native reader checks the header, Home, Find AI, Report, Get help and Give texts. |
| The site is released while NT is away, and the side menu is removed. | The backend is merged first; it only adds tables and fields. The frontend works with the old backend (new lists are optional). To go back, revert the merge commit of each repository; the new tables can stay. All unit tests and end-to-end tests run before each merge, plus one walk through the site as each persona. |
| Nobody reads the inbox. | The number of new items is in the administrator's menu. The pages promise no waiting time. |
| A donor thinks the gift goes to another project, because the payment page says only "WeBuddhist". | The note before the link says so in plain words. Open question for NT below. |
| A false name is sent as a supporter. | A name is shown only after an administrator approves it. |
| A public form is flooded. | See "Limits". |

How we know it works: each persona can finish their job in the walk-through of the "Journeys and pages" table; after release we watch the number of reports, help requests and started gifts in the inbox, and the measures of Part 2 of the constitution.

## Open questions for NT (asked once, none blocks the build)

1. The legal name, country and status of WeBuddhist, and whether a gift with a BuddhistAI reference is used only for BuddhistAI and for the purpose the donor wished. Until NT answers, the page promises neither: it calls the purpose a wish and states only what we checked (Give, items 1 and 4).
2. Who checks the Stripe account to confirm gifts.
3. A private contact address for questions about a gift or a report. Today the site has only Community discussions, which are public.
4. A native reader for the Tibetan and Chinese texts.
5. Whether graders are paid today, and from which budget. The pages say only what the Constitution reports: support pays for running AI models and for the time of human graders.

## Files

Frontend (`arena_frontend`):

- `src/components/TopNav.tsx`, `src/components/SiteFooter.tsx`, `src/components/EvaluationTabs.tsx`: new. `src/components/Sidebar.tsx`: removed.
- `src/app.tsx`: new layout and routes; old routes kept; the redirects of "Old addresses"; the public pages.
- `src/pages/Landing.tsx` (Home), `src/pages/EvaluationHelp.tsx`, `src/pages/ReportMistake.tsx`, `src/pages/WhatWorks.tsx`, `src/components/support/GiveForm.tsx`, `src/components/studio/CommunityInbox.tsx`, `src/components/help/planRules.ts`: new.
- `src/pages/FindAI.tsx`: task choices, language fields, Top performance and Best value, evidence cards, empty states.
- `src/pages/Resources.tsx`, `src/pages/TestSets.tsx`, `src/pages/Support.tsx`, `src/pages/PlatformLeaderboards.tsx`, `src/pages/EvaluateAI.tsx`, `src/pages/Studio.tsx`, `src/pages/About.tsx`, `src/pages/Partners.tsx`: headings, tabs, links, the words of "Old word, new word", and the About and Partners sentences listed above.
- `src/content/docs/*.md` (community, overview and every page that names the old menu), `public/robots.txt` (`/evaluations?*`), the generated `llms` files.
- `src/locales/*`: every new string in English, Tibetan, Simplified and Traditional Chinese.
- `docs/solution-journal.md`: one entry. Unit tests and `e2e/platform.spec.ts`: the new menu, each redirect, the three new forms.

Backend (`arena_backend`):

- `GET /platform/discovery` and `/platform/evaluations`: `task` can be repeated. New `GET /platform/discovery/tasks`: the tasks that have a result the visitor can see, with their count.
- `POST /platform/mistake-reports`, `POST /platform/help-requests`, `GET /platform/help-requests/mine`, `POST /platform/help-requests/{reference}/withdraw`, `POST /platform/support/gifts`, with the limits above.
- Administrators: `GET /platform/admin/inbox/summary`, list and update for the three kinds, delete for a report.
- `GET /platform/support`: adds `donation_url` and `supporters` (approved names only, no amounts).
- One migration with three tables. `deploy/backend.env.example` and the API notes: `PLATFORM_DONATION_URL`, `PLATFORM_FORM_SALT`.

Knowledge base: the handbook and the voice guide get the rule "Headlines say Buddhist work; one choice is a task", and `ux/journeys/` gets the new steps of J1 to J4 from the table "Journeys and pages".

## Shorter texts (2026-12-21)

NT reviewed the live site on 2026-12-21: "some areas are too text heavy … review the main screens to make sure that the UX flow doesn't suffer but so there's less text". The steps of every flow stay the same. Only words and folds change. The exact words are in `src/locales/<code>/site.json`, in all four languages.

- Find AI: the three preset buttons show only their names (Home keeps one short line under each work card). The Best value hint is one line next to the switch. The cost note under the switch is now a point of the reading note. The reading note is six short points; a phone shows two and the button "Read the whole note". Card lines are shorter ("Judged by public votes", "Best value: costs not confirmed yet.").
- Home: one short sentence under the headline instead of two paragraphs; shorter "How it works" steps and support texts.
- Get help: "Who pays?" and "Who can read your material" are folds that open with one click; the sentence on the fixed rules and the list of plan kinds are gone; other texts are shorter.
- Report a mistake, Give, What works and Benchmarks: shorter intros, hints, consent and confirmation texts. The facts stay: no account needed, what is stored, who sees the payment, the reference to keep.

## Not in scope

- The inside of Studio (except the new administration page Community inbox), the results pages, grading and the arena.
- Automatic confirmation of payments, monthly gifts by card, and a budget report split by purpose.
- A plan written by an AI for "Get help".
- Publishing mistake reports, and the check of reports by qualified graders (planned).
- Showing a cost when the server withholds it.
- New evaluations. Translation has no result today; the page now says so and shows what a person can do.
- Removing test tasks and second copies of tasks from the live list.
- The words "reviewers" and "evaluators" inside Studio and the grading screen. The new pages say "graders"; the inside of the old pages is not rewritten in this change.
- Private results for a new evaluation. Studio publishes an evaluation with public results today.

## Goldfish review

Reviewers in every round: five persona reviewers built from the User Constitution (P1 to P5) and the EGM design critic, each a fresh agent that sees only this file, the standard and the current pages.

- **Round 1** (2026-12-20): 2 Blockers, 45 Majors. Blockers: evidence cards did not say who judged; the public forms had no workable limits. Both are fixed above. The Majors were answered: the contract of Find AI, the three true reasons for a missing Best value, the three empty states, the tables for addresses, tabs and words, who pays, the rule table of Get help, the honest privacy texts, the payment facts, the inbox statuses, Alternatives and Risks.
- **Round 2** (2026-12-20): no Blocker, 11 Majors (6 different ones). Fixed: a card now says "assigned graders" or "open public voting", with the number of votes, and the note says what each kind of judging is worth; the third reason for a missing Best value is now always true; the gift purpose is a wish, and the budget text says what the budget really shows; "every result is published" became "the results of public evaluations are free to read"; Get help now follows the real order of Studio (publish, then run), uses the material choice, and says what the team can do today; the offer form is named as it is on the page.
- **Round 3** (2026-12-20): no Blocker, 2 Majors; P1, P2, P3 and P5 had none. Fixed: the card now states who may grade as the present setting, and the note says that the creator chooses invited graders, that BuddhistAI does not check their qualifications and that the setting can change; Get help now gives the real rules for what people can read (questions, AI answers, correct answers) for each kind of grading, and passes "who may grade" to Studio.
- **Round 4** (2026-12-20): no Blocker, 6 Majors; P1, P2 and P5 had none. Fixed: the plan now has a table "Who can read your material" for every approach, and Get help opens Studio with "Assigned reviewers only" for AI grading; the first step fits rule-based grading (two files) and "For some"; empty state (b) counts only published evaluations; the card keeps today's plain-words result and the Early result marker; About changes in the same release where it described profiles and private answers too strongly.
- **Round 5** (2026-12-20, the last round allowed): no Blocker, 4 Majors, all text fixes; P1, P2 and P4 had none. Fixed in this version without a further round: the pages no longer say that graders are unpaid (the Constitution reports paid graders; open question 5); Partners changes with About and gets a part for institutions that fund the work; the What works Task filter matches the free-text Task field of posts by name. Remaining Nits are left to the build.

The review stopped at the limit of 5 rounds. Round 5 was not clean, so the last fixes were checked by reading, not by a sixth round. NT asked on 2026-12-20 for the work to be built, reviewed and released while NT is away; the open questions above do not block the build.
