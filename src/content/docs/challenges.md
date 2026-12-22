A **rule-based evaluation** is a task with public **Inputs**, a private **Ground Truth** and one **Scorer**, ranked on a **Leaderboard**. Open one from **Rank AI** in the top menu: the tab **Grade responses** with the evaluation method **Rule-based grading**, or the tab **Browse evaluations**.

### Inputs

The Inputs are the items you run inference on. They are a JSONL file, one JSON object per line, each with a unique `id`:

```json
{"id": "page-001", "input": "བཀྲ་ཤིས་བདེ་ལེགས།"}
{"id": "page-002", "input": null, "media": "images/page-002.jpg"}
```

- `input` is whatever the task needs: a passage to annotate, a source text to translate, a question. Some Scorers don't read it at all.
- `media` is set for OCR and speech Evaluations. It is the path of an image or audio file inside the Evaluation's **Media Archive**.

### Downloading the dataset

Click **Download Dataset** on an Evaluation's card in **Grade responses → Rule-based grading**, or at the top of its Submit page. You get one zip with everything you need to run inference and submit, whatever the task:

```
inputs.jsonl              the Inputs
sample_submission.jsonl   the format to submit: one {"id", "prediction"} per Input id
README.md                 how to take part, and the Scorer and its parameters
images/page-002.jpg …     the media, for OCR and speech evaluations only
```

The media files sit at the paths the Inputs name, so after unzipping each `media` path is relative to the folder. The Ground Truth is never in the download.

### Ground Truth

The Ground Truth holds one **Reference** (the human-made answer) per Input id. It is private and never published: not in the app, not in the Evaluation Repo, not through the API. This is what keeps the Leaderboard honest. To check your work before submitting, score against a few items you labelled yourself (see Scorers).

### The Evaluation Repo

Every Evaluation has a public GitHub repository under the BuddhistAI organisation. It holds:

- `challenge.json`: the Evaluation's definition (below).
- `data/inputs.jsonl`: the Inputs. For very large Evaluations this is a download link in `challenge.json` instead.
- `data/sample_submission.jsonl`: a Predictions File in the right shape, with one row per Input id.
- `models/`, `prompts/` and `skills/`: one folder per scored Submission, with its Artifact.

The repo is written only by the platform. Ground Truth, Predictions Files and media files are never committed.

### `challenge.json`

```json
{
  "schema_version": 1,
  "id": "…",
  "title": "Tibetan OCR: Derge Kangyur",
  "scorer": {
    "name": "cer",
    "label": "Character Error Rate (CER)",
    "direction": "lower_is_better",
    "params": {"language": "bo"},
    "package_version": "0.3.2"
  },
  "data": {
    "id_field": "id",
    "inputs": "data/inputs.jsonl",
    "inputs_url": null,
    "media_url": "https://…/media.zip",
    "sample_submission": "data/sample_submission.jsonl"
  },
  "submission_format": {"file_type": "jsonl", "fields": ["id", "prediction"]}
}
```

`scorer.name`, `scorer.params` and `scorer.package_version` are everything you need to run the same Scorer on your own machine.
