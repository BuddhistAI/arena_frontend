# Entity extraction

> Reference material imported from the former knowledge base. Dated findings, examples and local repository workflows describe the original work, not guaranteed current platform features. For current evaluation instructions and terminology, see [Docs](/docs#overview) and [Terminology](/docs#terminology).

Find people, places, texts, deities, dates and other named entities.

## Definition

Finding named entities in a text and classifying them (person, place, text, deity, monastery, date), ideally linking each to an authority record such as a BDRC or other database ID.

## Input and output

- **Input:** A text.
- **Output:** A list of entity mentions with type, position and, where possible, an authority ID.

## Examples

None yet. Add a short real example with its correct answer, and say where it comes from.

## Edge cases

- The same person under many names and titles.
- Dates in the Tibetan calendar or coded as words.
- Deity names that are also ordinary words.
- Author names in colophons.

## Languages and traditions

- Tibetan (bo): one team has an author-name detection skill and benchmark set (team call, 2026-11-17).

## How it is measured

**No benchmark yet: help build one.** See below.

## Help wanted

Texts with entities marked and linked by a human reader. A first benchmark can be small: twenty to fifty items. See [how to submit a benchmark](https://github.com/BuddhistAI/buddhist-benchmarks/blob/main/SUBMIT.md).

## Related tasks

- [citation-mapping](/docs?article=tasks%2Fcitation-mapping.md#reference)
- [term-extraction](/docs?article=tasks%2Fterm-extraction.md#reference)

<!-- used-in:start -->
## Found in workflows

- [Preparing a digital edition from a template repo](/docs?article=workflows%2Fdigital-edition-pipeline.md#reference) (Sitar)
- [Translating a Buddhist text](/docs?article=workflows%2Ftranslation.md#reference) (Kurt Keutzer)
<!-- used-in:end -->
