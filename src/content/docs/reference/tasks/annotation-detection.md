# Annotation detection

> Reference material imported from the former knowledge base. Dated findings, examples and local repository workflows describe the original work, not guaranteed current platform features. For current evaluation instructions and terminology, see [Docs](/docs#overview) and [Terminology](/docs#terminology).

Find interlinear notes, glosses and other annotations and separate them from the main text.

## Definition

Marking which parts of a text are annotations (interlinear notes, glosses, marginal remarks, editorial notes) rather than the main text, and where each attaches.

## Input and output

- **Input:** A text, or a page image.
- **Output:** The main text and the annotations, each annotation with its position.

## Examples

None yet. Add a short real example with its correct answer, and say where it comes from.

## Edge cases

- Annotations written in the same size and script as the main text.
- Notes by later hands.
- Annotation commentaries (mchan ’grel) where notes are woven into the root text.

## Languages and traditions

- Tibetan (bo): benchmark sets exist in one team and could seed a public benchmark (team call, 2026-11-17).

## How it is measured

**No benchmark yet: help build one.** See below.

## Help wanted

Texts with annotations marked by a human reader. A first benchmark can be small: twenty to fifty items. See [how to submit a benchmark](https://github.com/BuddhistAI/buddhist-benchmarks/blob/main/SUBMIT.md).

## Related tasks

- [ocr](/docs?article=tasks%2Focr.md#reference)
- [text-cleanup](/docs?article=tasks%2Ftext-cleanup.md#reference)
- [text-commentary-alignment](/docs?article=tasks%2Ftext-commentary-alignment.md#reference)

<!-- used-in:start -->
## Found in workflows

- [Preparing a digital edition from a template repo](/docs?article=workflows%2Fdigital-edition-pipeline.md#reference) (Sitar)
<!-- used-in:end -->
