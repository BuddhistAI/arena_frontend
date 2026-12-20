# Text-commentary alignment

> Reference material imported from the former knowledge base. Dated findings, examples and local repository workflows describe the original work, not guaranteed current platform features. For current evaluation instructions and terminology, see [Docs](/docs#overview) and [Terminology](/docs#terminology).

Link each root text passage to the commentary passages that explain it.

## Definition

Separating root text from commentary and pairing each root passage with the commentary that explains it. Works whether the commentary quotes the root text in full, quotes only its first words, or does not quote it.

## Input and output

- **Input:** A root text and a commentary, or a commentary with the root text embedded.
- **Output:** Pairs of root passage and commentary span.

## Examples

None yet. Add a short real example with its correct answer, and say where it comes from.

## Edge cases

- Commentaries that quote only a few syllables of each verse.
- Several commentaries on one root text.
- Commentaries that skip or reorder passages.

## Languages and traditions

- Tibetan (bo): a root text and commentary pipeline is in use in one team.

## How it is measured

**No benchmark yet: help build one.** See below.

## Help wanted

A root text with one commentary aligned by hand. A first benchmark can be small: twenty to fifty items. See [how to submit a benchmark](https://github.com/BuddhistAI/buddhist-benchmarks/blob/main/SUBMIT.md).

## Related tasks

- [toc-extraction](/docs?article=tasks%2Ftoc-extraction.md#reference)
- [citation-mapping](/docs?article=tasks%2Fcitation-mapping.md#reference)
- [annotation-detection](/docs?article=tasks%2Fannotation-detection.md#reference)

<!-- used-in:start -->
## Found in workflows

- [Preparing a digital edition from a template repo](/docs?article=workflows%2Fdigital-edition-pipeline.md#reference) (Sitar)
- [Translating a Buddhist text](/docs?article=workflows%2Ftranslation.md#reference) (Kurt Keutzer)
<!-- used-in:end -->
