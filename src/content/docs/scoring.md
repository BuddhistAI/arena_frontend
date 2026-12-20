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

**Example.** A monastic exam asks students to choose an answer and explain their reasoning. For the first evaluation, request only the letter. A model that gets 18 of 20 choices right scores 90% on that paper. For a separate test of reasoning, ask for explanations. Include the passage, question and relevant tradition in `input`. Human voters cannot see a private reference or `metadata`. Share this instruction directly with the teachers.

> Check the conclusion against the passage. Then check whether the reason follows from it. Accept another reading if the student can support it from the text. Prefer the clearer explanation only when both are sound.

If one answer gives a good reason and the other invents a quotation, prefer the supported answer. Choose **Tie** for equally good answers and **Both bad** if neither meets the requirement. Tell the organizer about ambiguous questions. If a question asks how many precepts there are, whose vows does it mean?

That second evaluation ranks fresh answers. To check the reasoning behind the original choices, you would need to collect the choice and explanation together.

### Proposed update for fast comparison and detailed review

> **Proposal for testing.** The options below describe a proposed method. Studio still uses two answers and Elo for voting. You can use the review questions manually today.

| Who checks | Fast comparison | Detailed review |
|---|---|---|
| People | Compare two answers, or try three short answers together. Allow ties and a separate “cannot judge” choice. | For written exams, try scoring three answers side by side. Annotate evidence and give each answer its own percentage. |
| AI judges | Compare the same two answers in both orders. Count at most one decision per judge. | Review one answer at a time. Give evidence for each finding and flag missing information. |
| Scripts | Run a defined check on each output. | Show what failed and where, such as a missing heading, incorrect label or timestamp. |

**Why separate the two?** A quick vote helps you shortlist models. A detailed review tells you whether even the winner is usable. Audit a representative sample including winners, losses and unflagged answers. Keep extra investigations of suspicious cases separate so they do not inflate the reported error rate.

**Why compare in both orders?** If the judge always picks the first answer, switching the order changes the winner. That is an unresolved comparison. Only two explicit ties count as a tie. Two **Both bad** verdicts record that both answers failed. Report how many comparisons were unresolved or failed, and have a person check a sample. [Order effects have been observed in AI judges](https://aclanthology.org/2026.groundlm-1.61/).

**Why try three answers?** Reviewers can read the source once and spot differences. In a [translation study](https://aclanthology.org/2026.wmt-main.47.pdf#page=5), detailed English-to-Japanese review averaged 53.7 seconds per translated segment with three answers and 55.4 with two. That small gain needs testing for each task and language. A long commentary may be easier to compare in pairs.

### Three-way review for university and monastic exams

**Proposed for written answers.** Show one question, the marking scheme and three anonymous model answers in random order. Read them side by side, annotate each one and award each its own mark. All three can earn full marks. All three can fail.

This adapts [contrastive error span annotation (cESA)](https://aclanthology.org/2026.wmt-main.47/) from translation. Highlight a correct argument as well as a mistake. For a missing point, leave a note on the criterion. Use the university’s marks for each part and display the percentage. An annotation explains the mark without deducting points a second time.

**Example question worth 10 marks.** Explain why the seed alone is insufficient for a sprout to grow. Name two supporting conditions. For this example, the examiner gives 4 marks for the main idea, 4 for the explanation and 2 for the conditions.

| Answer | Examiner’s annotation | Marks | Result |
|---|---|---|---|
| A | Correctly explains what dependence means. Gives water and warmth but only explains the role of water. | 4 + 3 + 2 | 9/10 · **90%** |
| B | States that the seed needs other conditions. Names water and warmth. Omits the reasoning. | 4 + 0 + 2 | 6/10 · **60%** |
| C | “The seed is sufficient by itself” reverses the main point. Identifies water as one relevant condition. | 0 + 0 + 1 | 1/10 · **10%** |

For a whole paper, add the marks earned and divide by the total possible marks, following the exam’s weighting rules. A model scoring 9/10 and 12/20 earns **21/30 = 70%**. Averaging the two percentages would give the smaller question too much weight.

Have a second examiner mark a random sample one answer at a time, without seeing the other marks. Check whether the group of three changed the scores. Use individual review for long essays when comparisons get in the way.

### Recommended scoring methods for the pilot

| Method | How to calculate the result | Why this helps |
|---|---|---|
| Human voting | For pairs, use Bradley–Terry with Davidson ties. For three answers, use Plackett–Luce with ties. Count each ballot once. | All votes are considered together. Their arrival order cannot change the final result. |
| Human review | Use the examiner’s mark scheme for exams. For other tasks, report the share meeting every requirement and the share with critical errors. | One invented source can outweigh excellent writing. |
| AI voting | Count consistent decisions in a separate ranking per judge. Show how often the judge agreed with experts and how often it could decide. | A judge that skips hard questions can look unusually accurate. |
| AI review | Have a specialist check a sample. Measure how many flagged errors were real (precision) and how many real errors the judge caught (recall). | A judge may miss important mistakes even when most of its warnings are correct. |
| Script scoring | Use the task's own measure. For search, for example, measure the share of relevant passages found in the first five results (Recall@5). | A good search result has to help the reader find the right passage. |

Keep expert judgments, reader preferences, AI judgments and script results separate. For detailed translation review, a useful extra measure is a 0–100 rating given after marking errors. The marks explain the score without fixed deductions.

**Example of a detailed review.** Suppose teachers check 20 randomly selected explanations from the winning model. Sixteen are supported by the source. Two of the four unsupported answers invent a quotation. Report both findings, then send those two answers for correction before anyone teaches from them.

### Before choosing a model

Check that the examples match your language, tradition, audience and material. Compare the same versions on the same items. If the lead depends on one text or a few votes, report **too close to call** and test more examples. A useful conclusion names the task and the remaining risk, for example *“Best for a first transcription of these recordings. Check personal names before publication.”*

[Prepare an evaluation](/docs#evaluation-guide) · [Read the proposed scoring rules and research](https://github.com/BuddhistAI/arena_frontend/blob/main/docs/designs/2026-12-20-scoring-buddhist-tasks.md)
