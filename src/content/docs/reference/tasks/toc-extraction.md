# Table-of-contents extraction

> Reference material imported from the former knowledge base. Dated findings, examples and local repository workflows describe the original work, not guaranteed current platform features. For current evaluation instructions and terminology, see [Docs](/docs#overview) and [Terminology](/docs#terminology).

List the titles, levels and locations of a text's sections.

## Definition

Recovering the outline of a work: every section heading, how deeply it is nested, and where it starts. In Tibetan commentaries the outline (sa bcad) is usually embedded in the running text rather than set as headings, so the task includes recognizing it.

## Input and output

- **Input:** The full text of a work.
- **Output:** A list of entries in reading order, each with its title as written, its level, and its start position or page.

## Examples

None yet. Add a short real example with its correct answer, and say where it comes from.

## Edge cases

- Outlines announced in the text ("this has two parts") whose parts appear pages later.
- Headings that look like ordinary sentences.
- Texts with both chapter titles and a sa bcad outline.

## Languages and traditions

- Tibetan (bo): measured; see the benchmark below.

## How it is measured

Benchmark: [toc-extraction, Tibetan, version 2.0.0](https://github.com/BuddhistAI/buddhist-benchmarks/tree/main/tasks/toc-extraction), scored by structure F1. [Leaderboard](/find). Best skill: [toc-extraction-tibetan](https://github.com/BuddhistAI/buddhist-skills/tree/main/skills/toc-extraction-tibetan).

## Help wanted

Benchmarks in other languages, and more Tibetan genres (sutras, collected works, histories). A first benchmark can be small: twenty to fifty items. See [how to submit a benchmark](https://github.com/BuddhistAI/buddhist-benchmarks/blob/main/SUBMIT.md).

## Related tasks

- [segmentation](/docs?article=tasks%2Fsegmentation.md#reference)
- [text-commentary-alignment](/docs?article=tasks%2Ftext-commentary-alignment.md#reference)

<!-- used-in:start -->
## Found in workflows

- [Preparing a digital edition from a template repo](/docs?article=workflows%2Fdigital-edition-pipeline.md#reference) (Sitar)
- [Translating a Buddhist text](/docs?article=workflows%2Ftranslation.md#reference) (Kurt Keutzer)
<!-- used-in:end -->
