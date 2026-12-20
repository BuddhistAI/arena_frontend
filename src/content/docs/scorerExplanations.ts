// One plain-language paragraph per Scorer, keyed by its immutable name.
// A Scorer the backend lists without an entry here still gets a card.
export const scorerExplanations: Record<string, string> = {
  cer:
    "Character Error Rate: the character edits (substitutions, deletions and insertions) needed to turn the Prediction into the Reference, divided by the Reference's length and capped at 1 per item. The Headline Metric is the mean over every item. For Tibetan (`language: bo`), Unicode text is compared with whitespace removed. Used for OCR and speech-to-text.",
  wer:
    "Word Error Rate measures word edits divided by the number of words in the reference. With Tibetan (`language: bo`), the scorer converts text to Wylie and measures syllable errors. A Tibetan word can contain several syllables.",
  span_f1:
    "Span IoU F1 for annotation tasks such as finding quotations. A Prediction is a list of Spans (`start`, inclusive `end` and `tag`) over the Input passage's characters. A Predicted Span matches a Gold Span with the same Tag when their overlap (intersection over union) is at least `iou_threshold`; each Span matches at most once. The Headline Metric is the F1 of precision and recall over those matches.",
  toc:
    "TOC heading score for outline (ས་བཅད, sa-bcad) extraction. A Prediction is a list of headings, each a `depth` and an `anchor`: the verbatim text the heading starts with. Each anchor is located in the passage and matched to the nearest Gold Heading within `tolerance` characters. The score per passage is 0.3 × position F1 + 0.7 × depth F1, and the Headline Metric is the mean over passages.",
  mcq_accuracy:
    "Multiple-choice accuracy against an Answer Key. A Prediction is the chosen option, such as `B`, compared to the correct choice ignoring case and surrounding whitespace. Free-text answers are not parsed. A question with no Prediction counts as wrong.",
  gemba_da:
    "GEMBA-DA translation score. A Judge Model (an LLM on OpenRouter, fixed by the `judge_model` parameter) reads the source text, the human Reference and the Prediction, and gives a Judge Score from 0 (no meaning preserved) to 100 (perfect meaning and grammar). An empty Prediction scores 0. The Headline Metric is the mean Judge Score.",
};
