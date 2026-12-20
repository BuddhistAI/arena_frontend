Open an Evaluation and choose **Submit**. You need to be signed in.

### The Predictions File

A **Predictions File** is JSONL with exactly one row per Input id, and nothing else:

```json
{"id": "page-001", "prediction": "བཀྲ་ཤིས་བདེ་ལེགས།"}
{"id": "page-002", "prediction": "…"}
```

- Every Input id must have exactly one row. A missing id, an id that is not an Input, or a duplicate is refused.
- `prediction` must have the shape the Evaluation's Scorer expects: plain text for CER and WER, a list of Spans for span F1, a list of Headings for TOC, a choice for multiple choice. Each Scorer's card below shows the exact shape.
- The easiest start is to copy `data/sample_submission.jsonl` from the Evaluation Repo and fill in the predictions.

Every check runs before anything is stored, and the form lists every problem at once, with the line or Input id. A refused Submission doesn't count toward your daily limit.

### Submission Types

Every **Submission** says what produced its predictions. That **Artifact** is published with the score.

| Submission Type | Artifact | Also give |
|---|---|---|
| **Model** | The model's name, and optionally an `https://` link to it | |
| **Prompt** | The prompt, typed or uploaded as Markdown | The **Preferred Model** it was run with (required), and optionally a license |
| **Skill** | A skill folder, uploaded as a zip | The **Preferred Model** it was run with (required), and optionally a license |

The **Preferred Model** is the exact model id a Prompt or Skill was run with. It is not the same thing as a Model Submission.

Every Submission is independent: there are no versions of an entry. You can store up to 10 Submissions per Evaluation per UTC day.

### Scoring

After you submit, the Submission is scored in the background; its page shows its status until the score is in. The first Submission to an Evaluation **Locks** it: from then on, its Scorer, parameters, Inputs and Ground Truth can never change, so every score on the Leaderboard is comparable.

### Rank

Each Scorer declares one **Headline Metric**, for example the mean CER, and a **Direction**: lower is better or higher is better. A Submission's **Rank** is its position by Headline Metric in that Direction. On a tie, the earlier Submission ranks first.

- Filtering the Leaderboard by Submission Type hides rows but never changes a Rank.
- Only the Headline Metric and the Scorer's **Public Summary** (a few aggregate numbers, like Corpus CER) are ever shown. Per-item scores are never published, because they would leak the Ground Truth.
