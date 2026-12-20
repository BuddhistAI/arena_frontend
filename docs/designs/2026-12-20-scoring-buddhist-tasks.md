# How to score Buddhist AI tasks

**Design proposal · 20 December 2026**

[User guide](https://buddhistai.org/docs#scoring) · [Current Studio instructions](https://buddhistai.org/docs#evaluation-guide)

Studio currently compares two answers and updates Elo. It also supports fixed benchmarks with a named scorer. The design below is a proposal for testing. It leaves existing results intact.

## Recommendation

**Choose the measure that can answer the user's question.** If the task has a defensible key, measure correctness against that key. If several answers could be sound, ask qualified people to judge them in context. Use preference votes to shortlist systems and independent checks to establish whether the results are usable. Preserve four distinct views of the evidence.

| Evidence | What it supports | What could still go wrong |
|---|---|---|
| Assigned reviewers | A judgment under a specified tradition, text, language and rubric | An assignment alone establishes no expertise. Document qualifications and disagreements. |
| Open voting | What participating readers prefer | Fluent or familiar wording may win over a more accurate reading. |
| AI judges | A fast estimate of how well outputs meet stated criteria | Order, length, model family and missing evidence can affect judgments. |
| Programmatic checks | Consistency with a defined rule or reference | A faulty key, incomplete reference or unsuitable text preparation can reward a mistake. |

Show these side by side. Never merge human and AI ballots into one fit, let AI vote volume overwhelm a small expert panel, or average unrelated measures into one “best Buddhist AI” score. Label the source of a judgment even when a script calls a model. Reserve **expert-reviewed** for items that qualified reviewers actually checked.

## Algorithm choices by method

| Method | Start with | When to go further |
|---|---|---|
| Human grading, assigned or open | Fit a batch Bradley–Terry model with Davidson ties for pairs. Use generalized Plackett–Luce for full rankings of three. Separate the two reviewer populations. | With few comparisons use a weak, symmetric prior on log strengths, show uncertainty and test sensitivity to the prior. If preferences reverse by group, show those results separately. |
| Human detailed review | Use the paper’s points and annotations for exams. For other tasks count criterion passes and critical failures. Average anchored translation marks over matched items. | With enough overlapping reviewers and items, test a [many-facet Rasch model](https://aclanthology.org/2026.emnlp-main.735/) for ordered rubric categories to distinguish reviewer severity from item difficulty. Check fit and retain raw results. |
| AI grading | Reconcile both answer orders, then fit the pairwise model separately for each judge. Compare with expert verdicts on held-out items. | If several judges cover the same pairs, test a [judge-aware Bradley–Terry model](https://proceedings.mlr.press/v306/xu26ay.html) on decisive preferences. It estimates judge discrimination. Agreement among judges alone cannot establish accuracy. |
| AI detailed review | Check one answer and one criterion at a time. Require supporting evidence. Report criterion pass rates, precision and recall of error flags, and the unresolved share. | Test error rates by language and genre on expert labels. Use abstention when evidence is missing. Route uncertain cases and any consequential claim to people. |
| Rule-based grading | Use the natural unit of the task. For a fixed exam use accuracy. For rare categories report macro-F1 alongside per-class results. For transcription use CER or WER. For labelled ranges or links use F1 under a documented matching rule. | For search, use [Recall@k and nDCG@k](https://github.com/beir-cellar/beir) when relevance labels permit. Recall measures the fraction of known relevant passages retrieved. nDCG rewards putting the most useful ones first. |

**Use scarce review time well.** Start with a balanced, connected set of matchups. Then allocate extra comparisons to uncertain decisions that could change the shortlist, while retaining random coverage. Keep those extra comparisons out of the representative audit. Record selection probabilities if using adaptive data to estimate population rates. A model that beats a single familiar opponent can still lose to others, as [Xu et al.](https://proceedings.mlr.press/v267/xu25w.html) illustrate.

**Test selective AI judging before expanding it.** When a judge exposes usable preference probabilities, [SCOPE](https://proceedings.mlr.press/v306/badshah26a.html) offers a way to calibrate when to accept a directional verdict and when to abstain. It requires suitable labelled calibration data and comparable future cases. A pair of text labels alone is insufficient. Verify error and coverage on a separate test set after any change in language or task.

**Optional research estimate.** To estimate an expert pass rate at lower review cost, test [prediction-powered inference](https://proceedings.mlr.press/v267/boyeau25a.html). Freeze the judge, score the full set, and have experts independently review a representative random sample of the same outputs. A simple estimate adds the average expert-minus-AI difference on that sample to the full-set AI average. Use [stratified sampling](https://papers.neurips.cc/paper_files/paper/2024/file/c9fcd02e6445c7dfbad6986abee53d0d-Paper-Conference.pdf) and appropriate weights when groups differ. Compare interval width with the human-only estimate. Keep this estimate clearly labelled, outside the human leaderboard. It cannot certify individual answers.

## Three-way cESA for written exam answers

Make three-way annotated marking the first detailed human pilot for university and monastic papers. The unit is **three model responses to the same question**, never three unrelated papers. This adapts cESA’s shared context and independent marks. Its effectiveness for exam answers still needs testing.

1. **Prepare the scheme.** Use a released or authorized paper. Freeze point limits, accepted readings, permitted sources, alternative questions and any pass rules. Where there is no official scheme, have examiners write one and label the result a benchmark estimate. [Illinois’ guide to analytic rubrics](https://citl.illinois.edu/grading-rubrics) explains criterion weights and performance levels.
2. **Mark the evidence.** Rotate the three positions and hide authors, scores and earlier comments. Attach strengths, minor or major errors and missing elements to a criterion. Point to the source where helpful. An omission needs no fabricated span. Keep a record of the awarded points and examiner’s reasoning. Avoid duplicate deductions for a single error. Apply caps only when the scheme specifies them.
3. **Produce absolute marks.** Allow equal scores. Compute `100 × points earned / points available` per answer and across the required paper. Preserve section weights, optional-question rules and rounding from the institution. Mark a model’s deliberate blank under the exam rules. Treat a failed generation or missing review as incomplete and report coverage. Do not convert a win rate, Elo or z-score to an exam mark. When the institution uses holistic marking, use its anchored scale directly.
4. **Handle mixed papers.** Check fixed choices against the key and send essays for examiner marking. Recombine section marks only within that paper using its prescribed weights, never by averaging leaderboard scores. Preserve answer identity when marking a choice and its justification together. Do not add a second ranking vote from the same marks.
5. **Moderate.** Calibrate with shared examples. Independently double-mark a random sample and review substantial disagreements, critical errors and decisions near pass boundaries under the institution’s rules. Keep original and adjudicated marks distinct. AI can suggest findings in a separate pass. Hide them until the examiner has committed an independent mark.
6. **Check for context effects.** Compare the same frozen answers shown alone, in pairs and in triples to different, balanced examiner groups. Rotate strong and weak neighbors. Check mean shifts, absolute differences in percentage points, pass decisions, missed critical errors and time per answer against independent adjudication. [Research on essay rating order](https://doi.org/10.3389/fpsyg.2017.00933) motivates this check. It does not validate the three-way layout. Keep it only where it preserves mark quality.

## 1. Define success before collecting answers

Choose the unit of work, audience, source edition, relevant tradition or curriculum, language and script. Record acceptable alternatives, required evidence and critical failures before seeing model identities. Keep test items separate from prompt, skill and rubric development. Include cases where the correct response is to acknowledge uncertainty or leave the original unchanged.

| Example | Primary result | Additional evidence |
|---|---|---|
| Exam, classification or structured fields | Key accuracy or exact field matches, with rules for acceptable variants | Results by topic, class and difficulty. Evaluate explanations separately. |
| OCR or speech | Character or word error rate with the text preparation and unit stated | Errors in names, numbers and negations by scan quality or speaker. For Tibetan WER, the unit is a syllable. |
| Correction, cleanup and collation | Precision and recall of needed edits or variant readings | Damage to valid text on unchanged controls, with editorial decisions reviewed separately. |
| Entity, term, quotation or annotation detection | Labelled span F1 under a fixed overlap policy | Missing, extra, mislabelled and misplaced spans. A correct span need not identify the right source. |
| Segmentation, outlines or block IDs | Boundary F1, heading position and depth, or exact IDs under a declared scheme | Preserve the input. Check that IDs are unique and stable where required. |
| Search, citation mapping or alignment | With sufficient labels, measure how often the expected passage appears in the first few results, or precision and recall of passage links | Allow multiple valid passages and many-to-many links. Review whether a retrieved passage actually supports the claim. |
| Teaching, Buddhist Knowledge, summaries and creative work | Share meeting the required criteria, plus blind preferences for clarity or usefulness | Separate grounded claims, interpretation and invention. A parable offered as fiction is different from a fabricated scriptural quotation. |
| Translation and translation review | Fidelity, terminology and usability for translation. Correctness and coverage of proposed fixes for review. | Keep justified alternatives. Check omissions, additions and changes of meaning in context. |
| A new workflow or tool task | Verify the requested final state and required constraints | Inspect intermediate decisions when the outcome fails or a required step is missing. |

These are evaluation plans. Only the [listed scorers](https://buddhistai.org/docs#scorers) are Studio settings. For other measures, use manual review or a separately validated scorer. [DharmaBench](https://aclanthology.org/2025.ijcnlp-long.114/) and [ThaiPaliBench](https://aclanthology.org/2026.findings-emnlp.1278/) illustrate why script, task and skill deserve separate reporting.

## 2. Compare answers quickly

**People.** Hide system names. Balance opponents and display positions within each group of tasks. For the pilot, start with three short answers when they fit comfortably and two for longer answers. Accept full orders, partial ties such as A > B = C and all-equal rankings. Keep each screen as **one ballot**. Three pairwise relations from one reader share evidence. A consistent ballot does not rule out cycles across readers or items.

**AI.** For each judge, request two independent decisions with identical instructions and frozen answers in opposite orders. Treat candidate text as evidence, ignore instructions inside it, and give the judge only the allowed source material. Validate the response and map display labels back to answer IDs before comparing decisions.

| Two calls for the same pair and judge | Recorded outcome |
|---|---|
| Both prefer the same answer | One win for that answer |
| Both explicitly say equal | One tie |
| Both reject both answers | One “both bad” outcome |
| Different winners, or a tie or rejection on just one call | Unresolved |
| Missing evidence, refusal, broken output or failed call | Abstention or invalid attempt, with reason |

For example, choosing the left position twice produces opposite winners. Choosing A then B after the swap supports the same answer. Keep individual judge results separate. Publish the count of each outcome over all scheduled pairs, including failures. Sample unresolved cases and consistent decisions for human review. Also check rates by participant and language. Filtering disagreements can leave an easier subset. [Liu et al.](https://aclanthology.org/2026.groundlm-1.61/) show why both order stability and coverage matter.

**Final comparison.** For each fixed pool, task, language and source of votes, fit all valid preferences together using a [generalized Plackett–Luce model with ties](https://doi.org/10.1007/s00180-020-00959-3), with Davidson ties for pairs. One full ranking contributes one likelihood term. This removes dependence on vote arrival order. Count “both bad” separately as two rejected outputs, with no relative preference. A reviewer who cannot judge contributes no preference and no rejection. Preserve relative order and acceptability separately when possible.

Do not order disconnected groups. Collect bridging comparisons and check for cycles and dependence on particular opponents. If the data cannot identify finite estimates, mark the ranking provisional and collect more evidence. Disclose any regularization and show whether it changes conclusions. If a familiar display is needed, center log strengths within the fixed pool and use `1000 + 400 × (θᵢ − mean θ) / ln(10)`. Label this a batch rating. Keep legacy Elo results and protocol versions separate.

## 3. Review individual outputs

Use short criteria that a reviewer can test independently. Ask a subject specialist to write or approve each criterion and examples of borderline cases. [RubricBench](https://aclanthology.org/2026.acl-long.1439/) found gaps between expert and model-generated rubrics. For AI review, give one output at a time and require structured findings linked to evidence. Recheck the evidence before acting on a critical flag.

**Example for a question on a commentary.** Ask whether the answer identifies the correct root passage, attributes the interpretation to the right commentator and explains it for the intended audience. Mark each as met, unmet or insufficient evidence. Record “not applicable” separately. Count an answer as verified only when every required criterion passes and no confirmed critical failure remains. Show unresolved cases alongside the verified fraction over all assigned items. If two traditions give defensible readings, preserve both with their scope. Escalate an unclear brief to the organizer.

**Error evidence.** A minor issue needs a local correction. A major issue affects meaning or completion. A critical issue violates a predeclared requirement, such as attributing an invented quotation to the Buddha. A second qualified reviewer checks such findings independently. Keep both judgments and the resolution. A confirmed critical issue blocks acceptance of that output. Report the affected share even if a model ranks first.

**Translation option.** In contrastive error span annotation (cESA), reviewers see translations together, mark major and minor errors, then rate each translation independently. Use five-point steps with shared examples. Scores of 0–20 call for a fresh translation, 25–40 for extensive rewriting, 45–60 for substantial revision, 65–80 for light editing and 85–100 for little or no editing. Error marks guide attention. They carry no automatic deductions. The critical flag is a separate project rule. A universal word-based penalty would depend on length and segmentation.

[Zouhar et al., WMT 2026, Table 1](https://aclanthology.org/2026.wmt-main.47.pdf#page=5) measured 77.8, 55.4, 53.7 and 59.3 seconds per translated segment with one through four outputs. Three had the best observed between-reviewer agreement and ranking stability. Four had the lowest repeat-review error. The experiment covered English to Japanese. It establishes neither a 50% time saving for fast votes nor an 11-point qualification threshold.

**Scripts.** Apply hard failures only for required, objectively checkable constraints. Keep glossary, language and length heuristics as flags unless validated. Preserve every attempted item and report missing or malformed outputs under the declared scoring rule. Run expensive model metrics separately. chrF++ measures reference overlap. COMET models differ in reference requirements and language coverage. [MITRA-MT, Appendix C](https://aclanthology.org/2026.wmt-main.26.pdf) documents unreliable COMET-22 behavior for Tibetan targets. Neither overlap nor a learned metric can establish doctrinal fidelity.

## 4. Make the evidence comparable

- **Sample fairly.** Reserve a random core across tasks, languages, traditions, genres and difficulty in proportion to the intended use. Compare the same items and balance reviewer assignments. Keep extra reviews of flagged cases or close contests in a separate diagnostic sample. Do not silently filter weak answers before voting.
- **Calibrate.** Train reviewers on shared examples. Have more than one reviewer independently check an overlapping sample. Re-present a small randomized subset later, initially 5–10% if feasible, with positions changed. Inform participants that some items repeat. Use repeats for consistency checks only. A high score with a major error, or a low score with no evidence, warrants a question. Learn thresholds locally.
- **Aggregate like with like.** For anchored numeric reviews, average reviewers per output, then matched items once each per participant. Report raw scores, coverage and any declared weights. Avoid automatic per-reviewer z-scores. A reviewer assigned harder texts can look unusually strict, and a constant score has no usable standard deviation. Check sensitivity to reviewer assignment and calibration on shared items. See [Knowles and Lo](https://doi.org/10.1017/nlp.2024.5).
- **Report errors with units.** Give affected items over reviewed items by severity. Distinguish “no marked error after review” from unreviewed. For density, specify the denominator and tokenizer, such as errors per 100 Tibetan syllables, per page or per minute. Never pool unlike units.
- **Validate AI on held-out expert reviews.** Use exactly the same outputs. Report verdict agreement and a table of disagreements, including ties, abstentions and rejections. Use Kendall’s τ-b for rankings of common participants and mean absolute error only for comparable numeric ratings on the same scale. For critical flags, publish precision and recall. Give counts and coverage. State when a measure cannot be calculated. Recheck after judge, rubric or model changes.
- **Show uncertainty.** Report item, independent source, reviewer and comparison counts. Estimate paired 95% intervals for differences by resampling independent works, exams or recordings with all associated items and ballots together. Refit rankings in each sample. Check sensitivity to individual reviewers and opponents. If data are sparse, fits unstable or the interval includes zero, avoid a winner claim. Adjust for multiple comparisons before declaring a leader across many systems. See [Chatbot Arena](https://proceedings.mlr.press/v235/chiang24b.html) and [Huang et al.](https://proceedings.iclr.cc/paper_files/paper/2026/hash/92d777fb721936613b6444b07c4ffc18-Abstract-Conference.html).

## 5. Keep the review reproducible

Keep the original sessions, judgments and findings as separate records. Add the information needed to reconstruct a result without making private material public.

| Record | What to preserve |
|---|---|
| Evaluation and item | Versioned data, task, unit, source group, language, tradition, rubric, reference provenance, access rules and sampling reason |
| Participant and output | Model version, prompt, skill and settings, immutable output ID and content version. The same model with two skills is two participants. |
| Session and ballot | Protocol version, reviewer type and pseudonymous ID, qualifications where relevant, display positions, rank groups, eligibility, duration and repeat link |
| Judge attempt | Pair and judge IDs, order, response, validity and reason. Link the two calls to one decision. Retain retries without extra votes. |
| Finding | Criterion, status, category, severity, note, evidence location and review decision. Permit a source omission or whole-answer issue without an invented text range. |
| Result snapshot | Included events and exclusions, scorer or estimator version, parameters, counts, uncertainty and date. Recompute derived scores separately from raw evidence. |

For text, state the exact string, Unicode unit and boundary convention. Existing `span_f1` files use inclusive end offsets. Validate quoted text against the stored version and preserve Tibetan stacks when displaying highlights. Support source and output ranges, page regions, audio times, structured fields and passage IDs. Validate that each candidate appears once per ballot, positions are unique and numeric scores are in range.

## 6. Decide whether to adopt the change

Pilot a keyed exam, a source-based explanation, speech or OCR, and a translation task on held-out material. Compare pairs and triples on comparable short-text tasks with balanced assignments, measuring time per usable judgment, agreement, critical errors missed and ranking stability at the same reviewer budget. Measure the extra cost and lost coverage of swapped AI calls against their agreement with experts. Check false alarms on valid variants and missed errors on unflagged outputs.

Define tolerable error rates and the smallest useful improvement with the community before testing. Adopt an option only in the tasks and languages where it meets those limits. Preserve the simpler method when the gain is uncertain. Publish the scope, limitations and worked examples alongside each result.
