**What would make you reject an answer, even if it reads beautifully?** Start there. A model can win a vote for a clear explanation and still invent the passage it cites. A transcription can match nearly every word and still reverse a teaching by dropping “not.”

### Choose what to measure

In [Studio](/studio?action=create), choose one method per evaluation. If you need two kinds of evidence, run separate evaluations on the same items where supported. Keep the results side by side.

| Your task | A good first measure | What to check next |
|---|---|---|
| Monastic exam or classification with a fixed key | Use `mcq_accuracy` for letter choices. Higher is better. | Check disputed keys with a teacher. Score written reasoning separately. |
| Questions about doctrine, practice or history | Ask assigned reviewers who know the language and tradition to compare answers. | Verify each attribution against the named source. Credit a justified “the passage does not say.” |
| Teaching, summarization or creative writing | Ask teachers to check fidelity and suitability. Use open voting for audience preference. | A story can illustrate a teaching without being a historical account. Is that distinction clear? |
| Translation or translation review | Ask bilingual reviewers to compare meaning in context. | Look for a lost negation, an added claim or an unnecessary correction. Allow defensible alternative wording. |
| Scans (OCR) or speech transcription | Use `cer` for character errors or `wer` for word errors. Lower is better. | Check names and numbers against the page or recording. For Tibetan, `wer` counts syllables. |
| Proofreading, cleanup or comparing editions | With one agreed reading, measure edits against it. Otherwise ask reviewers to compare. | Include correct lines and genuine variants. Count changes that damage them. |
| Quotations, names, terms, annotations or segmentation | Use `span_f1` for matching labelled ranges, or `toc` for outline headings and levels. Higher is better. | Check both missed and extra matches. Define acceptable boundaries in advance. |
| Search, citations or aligning a commentary to a root text | Ask reviewers whether the retrieved passage supports the claim or explains the right line. | A correct title can point to the wrong passage. Check the edition and location. |

For a new task, write down one success and one plausible failure. Use a [scorer](/docs#scorers) if a rule can reliably tell them apart. Otherwise give the examples to reviewers. Studio currently uses script scoring for scans and recordings. Search and summarization use voting. You can do the checks in the last column by hand.

### Read a result today

- **Human voting** compares two anonymous answers. Assigned reviewers reflect the people you chose. Open voting reflects the preferences of participating readers. Check who voted before treating a result as expert advice.
- **AI voting** compares two answers in a randomized order against your criteria. A trusted reference helps when available. Inspect the reasons, especially where the judge relies on its own knowledge.
- **Elo** summarizes which participants tended to win within that evaluation. Higher is better. A rating of 1,200 does not mean 20% more accurate than 1,000. Check the number of votes, the opponents and examples of losses. Human and AI rankings are separate.
- **Script scoring** uses the named scorer and its settings. Read the unit and direction. One exception worth checking is `gemba_da`. It runs through a script but asks an AI model to grade a translation.

**Example.** A monastic exam asks students to choose an answer and explain their reasoning. For the first evaluation, request only the letter. A model that gets 18 of 20 choices right scores 90% on that paper. For the second, ask for explanations. Include the passage, question and relevant tradition in `input`. Human voters cannot see a private reference or `metadata`. Share this instruction directly with the teachers.

> Check the conclusion against the passage. Then check whether the reason follows from it. Accept another reading if the student can support it from the text. Prefer the clearer explanation only when both are sound.

If one answer gives a good reason and the other invents a quotation, prefer the supported answer. Choose **Tie** for equally good answers and **Both bad** if neither meets the requirement. Tell the organizer about ambiguous questions. If a question asks how many precepts there are, whose vows does it mean?

The second evaluation ranks fresh answers. It cannot tell you how many of the original 18 choices were well reasoned.

### Proposed update for fast comparison and detailed review

> **Proposal for testing.** The options below describe a proposed method. Studio still uses two answers and Elo for voting. You can use the review questions manually today.

| Who checks | Fast comparison | Detailed review |
|---|---|---|
| People | Compare two answers, or try three short answers together. Allow ties and a separate “cannot judge” choice. | Check each answer against the same criteria. Point to the evidence and explain the consequence of an error. |
| AI judges | Compare the same two answers in both orders. Count at most one decision per judge. | Review one answer at a time. Give evidence for each finding and flag missing information. |
| Scripts | Run a defined check on each output. | Show what failed and where, such as a missing heading, incorrect label or timestamp. |

**Why separate the two?** A quick vote helps you shortlist models. A detailed review tells you whether even the winner is usable. Audit a representative sample including winners, losses and unflagged answers. Keep extra investigations of suspicious cases separate so they do not inflate the reported error rate.

**Why compare in both orders?** If the judge always picks the first answer, switching the order changes the winner. That is an unresolved comparison. Only two explicit ties count as a tie. Two **Both bad** verdicts record that both answers failed. Report how many comparisons were unresolved or failed, and have a person check a sample. [Order effects have been observed in AI judges](https://aclanthology.org/2026.groundlm-1.61/).

**Why try three answers?** Reviewers can read the source once and spot differences. In a [translation study](https://aclanthology.org/2026.wmt-main.47.pdf#page=5), detailed English-to-Japanese review averaged 53.7 seconds per translated segment with three answers and 55.4 with two. That small gain needs testing for each task and language. A long commentary may be easier to compare in pairs.

**How would results be reported?** Count a three-way ranking as one judgment. A version of the Plackett–Luce method that allows ties estimates the final order from all comparable votes together. For detailed reviews, show how often each criterion was met and how many answers had a serious error. For translation, reviewers can mark errors and then rate the whole translation from 0 to 100. The marks explain the score without fixed deductions. Show expert judgments, reader preferences, AI judgments and script results separately.

**Example of a detailed review.** Suppose teachers check 20 randomly selected explanations from the winning model. Sixteen are supported by the source. Two of the four unsupported answers invent a quotation. Report both findings, then send those two answers for correction before anyone teaches from them.

### Before choosing a model

Check that the examples match your language, tradition, audience and material. Compare the same versions on the same items. If the lead depends on one text or a few votes, report **too close to call** and test more examples. A useful conclusion names the task and the remaining risk, for example *“Best for a first transcription of these recordings. Check personal names before publication.”*

[Prepare an evaluation](/docs#evaluation-guide) · [Read the proposed scoring rules and research](https://github.com/BuddhistAI/arena_frontend/blob/main/docs/designs/2026-12-20-scoring-buddhist-tasks.md)
