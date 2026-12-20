This section helps you, or an AI assistant working for you, choose an evaluation method and prepare the data files. AI assistants can read the same text as plain Markdown at [/llms.txt](/llms.txt).

### The most important rule

**For human and AI grading, the participants write the answers.** Each participant is a model with or without a skill. Give each item one **input** and, when appropriate, a **reference**.

- For a question about a teaching, the input is the question and any source passage the participants need. A teacher's accepted answer can serve as the reference.
- For translation, the input is one source text. A published human translation can serve as the reference. The two translations that voters compare come from the participant models.

For these comparison-based evaluations you cannot upload two existing translations to compare. A human translation can serve as a reference. Rule-based grading has a separate format for submitting predictions.

### The three grading methods

| Method | Who decides | What you upload for each item | Result |
|---|---|---|---|
| **Human grading, assigned reviewers** | Reviewers you choose, for example examiners or senior translators | Input. The reference is optional, and voters do not see it. | Elo ranking from their votes |
| **Human grading, open** | Anyone who is signed in | Input. The reference is optional, and voters do not see it. | Elo ranking from public votes |
| **AI grading** | 1 to 3 AI judge models, using your criteria | Input. Add a reference for every item if you choose **With reference answers**. | Elo ranking from judge verdicts |
| **Rule-based grading** | A scorer program | Input and reference for every item, in two files | A score per submission, for example a character error rate |

A benchmark can provide the same source inputs, references and criteria for any of the three methods. In Studio, the two Human grading options are one method, **Human grading**. You choose **Assigned reviewers** or **Open voting** under who can vote.

How a comparison works in Human grading and AI grading:

1. The platform picks one input and two different participants.
2. Each participant gets the evaluation's instructions, its skill if it has one, and the input. Nothing else is sent: no reference and no other items. (One exception: in human grading on Buddhist Knowledge with Tibetan or English questions, each question is kept in both languages, models answer the English version, and voters can read both. See [Human grading](/docs#arena).)
3. A voter or an AI judge sees the input and the two answers as **A** and **B**, without model names. An AI judge also gets the instructions, your criteria, and the reference when the run uses **With reference answers**. Human voters never see the reference.
4. The verdict is **A is better**, **B is better**, **Tie** or **Both are poor**. Votes update an Elo rating for each participant. Human votes and AI votes are kept in separate rankings.

Rule-based grading has no votes. Each submission is a predictions file with one answer per input, or Studio generates the answers with a model you choose. The scorer compares each answer with the private reference.

### Which method fits?

Start with the decision you need to make. [How scoring works](/docs#scoring) gives task examples and explains the proposed changes separately from today's Studio settings.

1. **Can you check the result against an agreed key or annotation?** Use rule-based grading if a scorer fits. Choose `mcq_accuracy` for letter choices, `cer` or `wer` for scans and speech, `toc` for outlines or `span_f1` for labelled passages. Studio uses rule-based grading for OCR and transcription.
2. **Does the answer require interpretation?** Use assigned reviewers familiar with the source, language and tradition, especially for teaching, disputed readings and decisions about publication. For search and summarization, choose a voting method.
3. **Do you need a quick shortlist?** Use AI grading with trusted reference answers when possible. In blind comparison, supply the relevant evidence in the input where appropriate. Have a qualified person check a sample of wins, losses and disagreements before relying on either ranking.
4. **Do you want to know what readers prefer?** Use open human grading. Evaluate accuracy separately when it matters.

For a fixed translation benchmark that can accept later submissions, `gemba_da` gives each translation a score from 0 to 100 against a reference. It uses an AI judge. Keep its model, languages and settings fixed when comparing submissions.

Each evaluation has one method and one set of instructions. Split a mixed exam into letter choices and written answers. To compare methods, use separate evaluations with the same items. Check that the answers themselves match before measuring agreement between judges. Separate runs can generate different answers.

Voting ranks participants. It does not assign a mark to each exam answer. The proposed detailed review in [How scoring works](/docs#scoring) can be done manually outside Studio.

AI grading and `gemba_da` call AI models, so they cost inference credits. Studio shows a cost estimate before you start a run.

### Data format for human grading and AI grading

Upload one file. Each row is one item.

| Field | Required | Type and limits | Meaning |
|---|---|---|---|
| `input` | Yes | Text, not empty, at most 2,000 characters | The source text or question, exactly as participants should receive it. Do not put the instructions here. Studio also accepts the names `text` or `question`. |
| `id` | No, but recommended | Text, at most 100 characters, unique in the file | Your stable name for the item, for example `colophon-001`. Without it, an id is made from the input text. |
| `reference` | Only for AI grading with reference answers, then on every row | Text, not empty, at most 32,000 characters | The accepted human answer, for example a published human translation. Only AI judges see it. Studio also accepts the name `expected_answer`. |
| `metadata` | No | JSON object, at most 32 KB | Notes about the item. Never sent to participants or judges. The results page shows `topic` (text) and `source` (an object with `title`, `pdf_page_start` and `pdf_page_end`). Other keys, for example `translator` and `license`, are kept but not shown. |
| `tags` | No | List of at most 30 labels, each at most 80 characters. Spaces are allowed. | Labels shown with the item, for example `["colophon", "verse"]`. |

File rules:

- **JSONL** (recommended): one JSON object per line. **JSON**: one array of objects. **CSV**: a header row with the column `input`, and optionally `id` and `reference`. Do not use `metadata` or `tags` in a CSV file. **TXT or Markdown**: one input per line, with no id and no reference.
- UTF-8 text, 1 to 1,000 rows per upload, at most 2 MB per file. Upload more items in several files.
- Every `input` must be different, and every `id` must be unique.
- The 2,000-character limit counts Unicode code points. A Tibetan stack such as སྒྲ counts as several characters.
- If only some items have a reference, either leave out the items without one, or use **Blind comparison** so that no item needs one. Never write a reference yourself.
- Keep the text exactly as it is in the source. Do not normalize spelling and do not add line numbers.
- Split a passage that is longer than 2,000 characters into several items, at sentence or verse boundaries.
- For segmentation tasks, Studio also accepts raw TXT or Markdown files: one file is one passage, and a line of `---` separates passages in one file.

Example: Tibetan to English translation, AI grading with reference answers. Each line is one Tibetan source and its human translation. The texts are short format examples, not benchmark items.

```json
{"id": "example-001", "input": "བཀྲ་ཤིས་བདེ་ལེགས།", "reference": "Good fortune and well-being.", "metadata": {"topic": "Greeting", "source": {"title": "Your source", "pdf_page_start": 12}, "translator": "Translator name", "license": "CC BY 4.0"}, "tags": ["greeting"]}
{"id": "example-002", "input": "སངས་རྒྱས་ཆོས་དང་ཚོགས་ཀྱི་མཆོག་རྣམས་ལ། །བྱང་ཆུབ་བར་དུ་བདག་ནི་སྐྱབས་སུ་མཆི། །", "reference": "In the Buddha, the Dharma and the Supreme Assembly, I take refuge until enlightenment.", "metadata": {"topic": "Refuge verse", "source": {"title": "Your source", "pdf_page_start": 14}, "translator": "Translator name", "license": "CC BY 4.0"}, "tags": ["verse"]}
```

The same items as CSV:

```text
id,input,reference
example-001,བཀྲ་ཤིས་བདེ་ལེགས།,Good fortune and well-being.
example-002,སངས་རྒྱས་ཆོས་དང་ཚོགས་ཀྱི་མཆོག་རྣམས་ལ། །བྱང་ཆུབ་བར་དུ་བདག་ནི་སྐྱབས་སུ་མཆི། །,"In the Buddha, the Dharma and the Supreme Assembly, I take refuge until enlightenment."
```

Example files to download: [translation-voting.jsonl](/llms/examples/translation-voting.jsonl) and [translation-voting.csv](/llms/examples/translation-voting.csv).

You also set these in Studio, not in the file:

- **Instructions** for the participants, at most 16,000 characters. Example: *Translate the Tibetan text into English. Answer with the translation only.*
- **Participants**: at least 2 models, each with or without a skill.
- For AI grading: **judges** (1 to 3 models that are not participants), **criteria** for the judges (at most 8,000 characters), and **Blind comparison** or **With reference answers**. Example criteria: *Judge fidelity to the Tibetan source first, then correct Buddhist terminology, then clear English. Use the reference as a guide, but a different correct translation is as good as the reference. Penalize omissions and added content. Choose Tie only when both translations are equally good.*
- Upload the file in the item list on the same page. Studio names this list after the task: **Questions** for Buddhist Knowledge, **Passages** for segmentation, and **Examples** for every other task, such as translation.

After publishing, the participants and instructions are fixed. Judges and criteria are chosen again for each AI grading run. To compare a new model later, create a new version of the evaluation. For a fixed test that accepts later submissions, choose a script scorer suited to the task.

How big should it be? There is no fixed minimum, but rankings from a few items are not reliable. A first run of 50 varied items can help you spot problems. Test more independent examples when results are close. Studio shows how many answers and comparisons a plan needs, and its cost, before you start.

### Data format for rule-based grading

Upload two JSONL files with the same ids: the **inputs** and the private **reference answers**. Each file can be at most 10 MB. For OCR and speech, also upload a ZIP of the media files.

```json
inputs.jsonl
{"id": "example-001", "input": "བཀྲ་ཤིས་བདེ་ལེགས།"}

ground_truth.jsonl
{"id": "example-001", "reference": "Good fortune and well-being."}
```

Each id must appear exactly once in both files. The shape of `input` and `reference` depends on the scorer:

| Scorer | `input` | `reference` | A prediction looks like |
|---|---|---|---|
| `cer`, `wer` (OCR, speech) | Not read. Use `null` and set `"media": "images/page-001.jpg"` | The correct text | `"the text"` |
| `mcq_accuracy` | The question with its options, for example `"How many noble truths are there?\nA) two\nB) three\nC) four\nD) five"` | The correct choice, for example `"C"` | `"C"`. Only the letter: `"C) four"` counts as wrong, so tell models to answer with the letter only. |
| `toc` (outline headings) | The passage | `[{"depth": 1, "start": 0}]`: heading level and character offset in the passage | `[{"depth": 1, "anchor": "first words of the heading"}]` |
| `span_f1` (for example quotations) | The passage | `[{"start": 10, "end": 42, "tag": "quote"}]`: character offsets, `end` included | Same shape as the reference |
| `gemba_da` (translation) | The source text | The human translation | `"the model's translation"` |

The **Scorers** section below shows every scorer's parameters, for example `language` for `cer` (a code such as `bo`), and for `gemba_da` the `judge_model` (an OpenRouter model id) and `source_language` and `target_language` (language names such as `Tibetan` and `English`).

Participants submit a predictions file with one row per input id: `{"id": "example-001", "prediction": "..."}`. See **Submitting**.

### What is public and what is private

- **Participants** (the models being tested) receive only the instructions, their skill and the input. They never see references, metadata or other items.
- **AI judges** receive the instructions, the input, the two answers, and the reference in **With reference answers** mode. They never see `metadata`.
- **Voting evaluations, open voting:** after publishing, anyone signed in can read the inputs, the answers and the judges' reasons. After a completed AI grading run with reference answers, they can also read the references. Visitors who are not signed in see up to 3 sample items.
- **Voting evaluations, assigned reviewers:** only you, your reviewers and administrators can read the inputs, answers and references. The evaluation's name and ranking are still public.
- `metadata` is never sent to participants or judges. The results page shows its `topic` and `source` to people who can read the items.
- Do not use questions from an exam that is still in use: people who can read the items, or download script-scoring inputs, will see them.
- **Rule-based grading:** participants can download the inputs. The reference answers are never published.
- Use only texts and translations that you have the right to share in this way. Record the license in `metadata`.
- After publishing, the task, languages, method, participants and instructions cannot change. A scored benchmark is locked after its first submission. To change it, create a new version.

### Steps for an AI assistant

If a person gives you this page and their files, work in this order:

1. **Ask** what the task is (for example Tibetan to English translation of colophons), what files they have, whether they have a human answer for each item, who should judge (themselves, assigned experts, the public, or AI), and their budget.
   If you cannot ask, follow the person's request. If they named a method, use it, and mention a better fit in one sentence if there is one.
2. **Recommend one method** with the questions in "Which method fits?", and say why in one or two sentences.
3. **Convert their files** into the format above. One row per item. Keep the texts exactly as written. Put the source text in `input` and the human answer in `reference`. Put provenance (source, translator, license) in `metadata`. Never write a reference yourself and never invent items: if an item has no human answer, leave the `reference` out or ask the person.
4. **Check the file** with the script below. Fix every problem it lists.
5. **Draft the Studio settings**: name, task, languages, instructions for participants, and for AI grading the judging criteria.
6. **Create the evaluation when authorized.** Use an available authenticated Studio workflow or the documented HTTP API. Otherwise give the person the prepared file and settings, and explain how to open [Studio](/studio?action=create), add participants, and upload it under **Questions** or **Examples**. Check the actual response or saved evaluation before reporting success. Review cost, data rights and visibility with the user before starting paid inference or publishing private material. See [API and external AI assistants](/docs#api) for the current authentication and planned integration.

A check script for voting files (Python 3, no packages needed). It reads JSONL, JSON and CSV, and lists every problem it finds. Run `python3 check.py items.jsonl`, and add `--reference` if every item needs a reference:

```python
import csv, json, sys
path, need_ref = sys.argv[1], "--reference" in sys.argv
text = open(path, encoding="utf-8-sig").read()
if path.endswith(".csv"):
    rows = list(csv.DictReader(text.splitlines()))
elif path.endswith(".json"):
    rows = json.loads(text)
else:
    rows = [json.loads(line) for line in text.splitlines() if line.strip()]
problems = []
if not 1 <= len(rows) <= 1000:
    problems.append("Use 1 to 1,000 rows per file.")
if len(text.encode()) > 2 * 1024 * 1024:
    problems.append("Use at most 2 MB per file.")
ids, inputs = set(), set()
for n, row in enumerate(rows, 1):
    value = row.get("input", row.get("text", row.get("question")))
    if not isinstance(value, str) or not value.strip():
        problems.append(f"Row {n}: no input. Name the column or field input.")
        continue
    if len(value) > 2000:
        problems.append(f"Row {n}: input has {len(value)} characters. Use at most 2,000.")
    if value in inputs:
        problems.append(f"Row {n}: the same input appears twice.")
    inputs.add(value)
    ref = row.get("reference", row.get("expected_answer"))
    if ref is None:
        if need_ref:
            problems.append(f"Row {n}: no reference.")
    elif not isinstance(ref, str) or not ref.strip() or len(ref) > 32000:
        problems.append(f"Row {n}: reference must be text, at most 32,000 characters. Leave the field out if there is none.")
    if "metadata" in row and (not isinstance(row["metadata"], dict) or len(json.dumps(row["metadata"], ensure_ascii=False).encode()) > 32000):
        problems.append(f"Row {n}: metadata must be a JSON object of at most 32 KB.")
    tags = row.get("tags", [])
    if not isinstance(tags, list) or len(tags) > 30 or not all(isinstance(t, str) and t.strip() and len(t) <= 80 for t in tags):
        problems.append(f"Row {n}: tags must be a list of at most 30 labels of at most 80 characters.")
    if row.get("id"):
        key = str(row["id"])
        if len(key) > 100 or key in ids:
            problems.append(f"Row {n}: id {key[:40]} is longer than 100 characters or appears twice.")
        ids.add(key)
print("\n".join(problems) or f"OK: {len(rows)} items.")
sys.exit(1 if problems else 0)
```

Studio refuses an empty reference, also an empty cell in a CSV file. In JSONL, leave the `reference` field out when an item has none. In CSV, put items without a reference in a separate file that has no `reference` column.
