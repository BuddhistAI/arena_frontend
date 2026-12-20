For the contributor workflow, open **Studio** and choose **Rule-based grading**. The form below describes the existing administrative benchmark tool, which remains available under **Administration → Create script benchmark**.


### The form

| Field | What it is |
|---|---|
| **Title** | Shown everywhere and used for the Evaluation Repo's name. It must be unique. |
| **Category** | Groups script-scored benchmarks by task. You can create a new category from the form. |
| **Image URL**, **Description** | Shown on the Evaluation's page. |
| **Status** | Active, Upcoming or Completed. |
| **Scorer** | The metric the Evaluation is ranked by. The list comes from buddhist-eval; see Scorers. |
| **Scorer parameters** | Each parameter, prefilled with its default. For example `language` for CER, or `judge_model` for GEMBA-DA. |
| **Inputs** | A JSONL file of `{"id", "input", "media"?}` rows. Becomes public. |
| **Ground Truth** | A JSONL file of `{"id", "reference"}` rows, exactly one per Input id. **Stays private.** |
| **Media Archive** | For OCR and speech: a zip of the files that Inputs' `media` paths point to. Becomes public. |

### Validation

Every file is checked against the chosen Scorer before anything is stored: every Input has exactly one Reference, each Reference has the shape the Scorer expects, and every `media` path is a file in the Media Archive. Media Archive file names must be relative paths, with no `..` or backslashes, and may not be `inputs.jsonl`, `sample_submission.jsonl` or `README.md` at the top of the zip: those names are taken by the dataset participants download. The form lists every problem it finds, with the line or id.

Once an Evaluation is created, participants download its Inputs, a sample submission, a README and its media as one zip with **Download Dataset**. It is rebuilt whenever the data or Scorer changes.

### Lock

The first Submission **Locks** the Evaluation. After that, the Scorer, its parameters, the Inputs and the Ground Truth can never change, so every score on the Leaderboard stays comparable. Check them before you open the Evaluation. Its other details (title, category, description, image and status) can still be edited.

### Publishing

For legacy public Evaluations, a background job, the Sync Worker, publishes the Evaluation's public material to its **Evaluation Repo** on GitHub: `challenge.json`, the README, the Inputs, a sample Predictions File and every scored Submission's Artifact. It copies one way only, from the platform to GitHub, so edits made directly in the repo are overwritten. Deleting an Evaluation archives its repo.

Studio-managed evaluations use their own access and review settings. They are not automatically mirrored to public GitHub repositories.
