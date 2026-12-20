# Text-translation alignment

> Reference material imported from the former knowledge base. Dated findings, examples and local repository workflows describe the original work, not guaranteed current platform features. For current evaluation instructions and terminology, see [Docs](/docs#overview) and [Terminology](/docs#terminology).

Align a source text with its translation, segment by segment.

## Definition

Pairing each segment of a source text with the segment of a translation that renders it. The source and translation can be in different languages, or be two translations of one original (for example a Sanskrit text and its Tibetan and Chinese translations).

## Input and output

- **Input:** A source text and a translation.
- **Output:** Pairs of aligned segments, including one-to-many and unaligned segments.

## Examples

None yet. Add a short real example with its correct answer, and say where it comes from.

## Edge cases

- Free translations that merge or reorder sentences.
- Translator additions in brackets.
- Verse rendered as prose.

## Languages and traditions

- Any source and target pair; note the pair on each item.

## How it is measured

**No benchmark yet: help build one.** See below.

## Help wanted

Published translations aligned sentence by sentence by a translator. A first benchmark can be small: twenty to fifty items. See [how to submit a benchmark](https://github.com/BuddhistAI/buddhist-benchmarks/blob/main/SUBMIT.md).

## Related tasks

- [segmentation](/docs?article=tasks%2Fsegmentation.md#reference)
- [translation-review](/docs?article=tasks%2Ftranslation-review.md#reference)
- [edition-collation](/docs?article=tasks%2Fedition-collation.md#reference)

<!-- used-in:start -->
## Found in workflows

- [Translating a Buddhist text](/docs?article=workflows%2Ftranslation.md#reference) (Kurt Keutzer)
<!-- used-in:end -->
