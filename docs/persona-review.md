# BuddhistAI · Choosing a model for real work

16 December 2026 · Product walkthrough

These are working personas drawn from the site's tasks and the feedback about the ranking card. They are hypotheses for usability testing. No interviews or user analytics informed this review.

## What a visitor can decide today

The public discovery catalogue returned five ranked studies during the review. Two covered Tibetan speech, one covered OCR, and two covered Buddhist knowledge with different judging conditions. None measured translation or proofreading directly. A Tibetan-to-English label on a speech challenge can easily look like a translation recommendation. Keep the task and languages together and distinguish a workflow someone can try from a model that has won an evaluation.

## Walkthroughs

| Person and immediate decision | Friction in the original flow | Path in this change | Next question to test |
| --- | --- | --- | --- |
| Translator preparing an English edition of a Tibetan commentary | The task menu has no translation result. A fluent knowledge answer says little about consistency across a chapter. | Search for translation, open the glossary workflow from the empty state, or create a study with the selected languages. | Can they find a workflow without assuming it won a translation benchmark? |
| Proofreader reviewing a corrected edition | OCR measures transcription errors. It does not test whether an editor changes passages that were correct. | Use **+ New task**, select the same language for output and include both correct and deliberately altered passages. | Can they test false corrections alongside missed errors? |
| Transcriber choosing a backup for a recorded teaching | The winner alone hides how close the alternatives are. A catalogue ID can occur on several submissions. | Compare the first three submission names and scores together. Inspect a clip's domain and duration, then download the dataset if needed. | Can they identify the runner-up and tell whether the recording resembles their own? |
| Digitization lead processing scans of a woodblock print | A decimal and an unfamiliar metric give little sense of cleanup work. | Check score direction and edits per 100 reference characters. Compare page quality before choosing a model. | Can they explain why a low error rate may still matter for names or mantras? |
| Researcher checking a doctrinal answer | A long list of questions and many answers obscures the source and judging conditions. | Open one question, check the source and reference where available, then choose two answers to compare. Inspect judge criteria under **Methodology**. | Can they distinguish a blind judgment from one supported by a reference? |
| Volunteer reviewer with ten minutes to spare | A completed study can look like a request to vote. | Use **Evaluate AIs → Human voting**, look for **Voting open** and check the language and access rules. | Can they find an eligible study without opening closed ones? |
| Creator comparing a model with and without a glossary | Old guidance suggested multiple methods and a separate upload step. | Choose one method, pair each participant with its skill, add examples on the same page and review workload before publishing. | Can they tell which step starts paid inference? |
| Team lead deciding who should review and who may spend | Reviewer, administrator and budget access serve different purposes. | Assign evaluation reviewers in Studio. Use **Administration → Users and access** for staff roles and shared budget access. | Can they grant review access without granting spending rights? |
| Sponsor or project partner | Recurring commitments can be mistaken for a spendable balance. | Check the balance report date on **Support** and treat offers separately from payments. | Can they identify when the remaining balance is unknown? |

## Priorities after this change

1. **Collect missing evidence.** Commission paired translation and proofreading studies. Include terminology, omissions, unnecessary edits and unchanged controls. Record reviewer expertise and the source edition.
2. **Verify the language labels on speech studies.** Check what language each submitted transcript actually contains. Confirm this with the dataset owner before changing catalogue metadata.
3. **Make samples more representative.** The public API limits visitors to the first three approved inputs. Let owners curate samples across speakers, genres or scan quality while preserving access rules.
4. **Test the participation flow.** Observe volunteers finding an open study on a phone. If they repeatedly open closed studies, prioritize an open-for-voting filter. Time a few real comparisons before estimating a volunteer's session length.

## Acceptance checks

- On a narrow phone, read the first three names, score direction and scores without opening a full leaderboard. Preserve distinct setups that share a model ID.
- Open a sample without losing the study. Navigate back and forth, then return to rankings. Show how many samples are public and how many inputs the study contains.
- With full access, jump to a distant example, search, clear the search and inspect two model answers. Never expose extra inputs through a search or a historical run link.
- Start a missing task without adding a speculative category to public filters. Preserve the chosen languages and context.
