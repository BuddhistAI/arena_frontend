# Segmentation

> Reference material imported from the former knowledge base. Dated findings, examples and local repository workflows describe the original work, not guaranteed current platform features. For current evaluation instructions and terminology, see [Docs](/docs#overview) and [Terminology](/docs#terminology).

Split a text into sentences or translation units.

## Definition

Dividing a text into units small enough to translate, align or cite, at boundaries a careful reader would accept. The unit (sentence, verse line, couplet, paragraph) is set by the project and should be stated.

## Input and output

- **Input:** A text.
- **Output:** The same text split into units, each unit a span of the original with nothing added or removed.

## Examples

None yet. Add a short real example with its correct answer, and say where it comes from.

## Edge cases

- Verse, where a sentence runs across lines or stanzas.
- Long Tibetan sentences joined by connective particles.
- Quotations embedded mid-sentence.
- Unpunctuated Classical Chinese.

## Languages and traditions

- Tibetan (bo): shad is not a reliable sentence boundary.
- Classical Chinese (lzh): sentence breaking (句读) is itself an interpretive task.

## How it is measured

**No benchmark yet: help build one.** See below.

## Help wanted

Texts segmented by translators in real projects, with the unit stated. A first benchmark can be small: twenty to fifty items. See [how to submit a benchmark](https://github.com/BuddhistAI/buddhist-benchmarks/blob/main/SUBMIT.md).

## Related tasks

- [block-id-assignment](/docs?article=tasks%2Fblock-id-assignment.md#reference)
- [text-translation-alignment](/docs?article=tasks%2Ftext-translation-alignment.md#reference)

<!-- used-in:start -->
## Found in workflows

- [Preparing a digital edition from a template repo](/docs?article=workflows%2Fdigital-edition-pipeline.md#reference) (Sitar)
- [Translating a Buddhist text](/docs?article=workflows%2Ftranslation.md#reference) (Kurt Keutzer)
<!-- used-in:end -->
