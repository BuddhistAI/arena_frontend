# Languages

> Reference material imported from the former knowledge base. Dated findings, examples and local repository workflows describe the original work, not guaranteed current platform features. For current evaluation instructions and terminology, see [Docs](/docs#overview) and [Terminology](/docs#terminology).

This section shows, for each Buddhist language, what data exists, who is building AI for it, and how well today's AI can translate into it. Use it to choose an AI system before you translate Buddhist material into a language, and to find gaps that need data or a benchmark.

There is one page per language, and a table of Buddhist countries and regions below. Each language page lists projects and datasets from the [Directory](/docs?article=directory%2FREADME.md#reference) at the time of the source review.

> **Short answer (November 2026).** For Chinese, Japanese, Korean, Vietnamese and Thai, all major AI systems translate well, and the main risk is Buddhist terms. For Burmese, Lao, Khmer, Sinhala, Nepali and Mongolian, the large AI models from Google, OpenAI and Anthropic are usable but need a native reviewer. For Tibetan, Dzongkha, Sanskrit and Newari, quality is low and there is no good public test of translation into these languages. For Pali, Buryat, Kalmyk, Tuvan, Ladakhi and the other Himalayan languages, there is almost no data and no test, so a human translator must lead. In every case, test a few systems on your own sample before you choose.

**How to read the tables.**

- **AI resources** is our judgement of how much data and AI support a language has: high, medium, low or very low. It is based on vendor support and published tests, not on our own measurement.
- **Google Translate** says if Google supports the language and since when.
- **To translate into it, use** is the current best option from the published evidence. **Confidence** says how strong that evidence is. "Low" means there is no real test, only support lists or a few reports.
- **Directory** is the number of projects and datasets in the Directory for that language.

**Read the evidence with care.**

- Most published translation scores are from 2023 to 2025. Newer models may be better.
- Scores such as chrF++ and BLEU can only be compared between systems in the same language and direction. A lower score in Japanese than in Lao does not mean Japanese is worse: the scores depend on the script and the test.
- Almost no test uses Buddhist text. General scores show if a model can write the language, not if it uses Buddhist terms correctly.
- We have not yet measured these languages on the [BuddhistAI leaderboard](/find). If you can help build a small translation test for a language, [open an issue](https://github.com/BuddhistAI/knowledge-base/issues/new) or see the [translation task](/docs?article=tasks%2Ftranslation.md#reference).

**How this was made.** The pages were written on 17 November 2026 from web research on published papers, vendor language lists, Hugging Face and project sites. Every fact has a source on its page. Where we could not check a fact, the page says "not verified". Corrections can be proposed in the Docs source.

<!-- languages:start -->
## Where help reaches the most people

Compare how many people speak each language with how much AI support the language has. Languages with many speakers and weak AI support are especially important. Work there (a benchmark, a dataset, a reviewed glossary or a tested skill) can help the most people. The tables and individual language pages provide the underlying figures.

Findings from November 2026:

- **Tibetan** is the largest language with weak AI support: about 6 million speakers. Newari and Dzongkha follow, with less than 1 million each.
- Buryat, Tuvan, Kalmyk and the Himalayan languages are small (under 500,000 speakers each) and have almost no AI support. Here a small dataset or test already makes a large difference for the community, but it reaches fewer people.
- Burmese, Nepali, Khmer, Sinhala, Lao and Mongolian have medium AI support and together about 125 million speakers. A Buddhist glossary and a small translation test for each could improve quality for many people.
- The classical languages (Pali, Sanskrit, Classical Chinese) are not on the chart. They matter as source languages for translation, not by number of speakers.



## Languages

| Language | Kind | Where | Speakers | AI resources | Google Translate | To translate into it, use | Confidence | Directory |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [Dzongkha](/docs?article=languages%2Fdzongkha.md#reference) | modern | Bhutan | about 640,000 including second-language speakers (2013, via Wikipedia; weak source) | low | yes (since 2024) | Google Translate as a baseline with native review | low | 2 |
| [Ladakhi and other Himalayan languages](/docs?article=languages%2Fhimalayan-tibetic.md#reference) | modern | India, Nepal, Pakistan | about 400,000 together: Ladakhi 110,826 (2011 census), Sherpa about 260,000, Sikkimese about 25,000 (via Wikipedia) | very low | no | Human translation; AI only for drafts | low | 0 |
| [Tibetan](/docs?article=languages%2Ftibetan.md#reference) | classical and modern | China, India, Nepal, Bhutan | about 6 million first-language speakers of all Tibetic varieties (2014, Tournadre, via Wikipedia) | low | yes (since 2024) | Google or Microsoft as a baseline with a human translator | low | 70 |
| [Nepali](/docs?article=languages%2Fnepali.md#reference) | modern | Nepal, India, Bhutan | about 32 million (19 million first language; Wikipedia) | medium | yes (year not verified) | Google Translate or a frontier LLM; IndicTrans2 as open option | medium | 1 |
| [Newari (Nepal Bhasa)](/docs?article=languages%2Fnewari.md#reference) | classical and modern | Nepal | about 880,000 native speakers (2021 census; Wikipedia) | low | yes (since 2024) | Google Translate plus a frontier LLM with native review | low | 2 |
| [Pali](/docs?article=languages%2Fpali.md#reference) | classical | Sri Lanka, Myanmar, Thailand, Cambodia, Laos | not applicable (liturgical language) | very low | no | Frontier LLM with a glossary and a Pali reviewer | low | 33 |
| [Sanskrit](/docs?article=languages%2Fsanskrit.md#reference) | classical | India, Nepal | about 20,000 users in India (Google 2022) | low | yes (since 2022) | Frontier LLM with retrieval and a Sanskrit reviewer | low | 24 |
| [Sinhala](/docs?article=languages%2Fsinhala.md#reference) | modern | Sri Lanka | about 20 million (18 million first language; Wikipedia) | medium | yes (year not verified) | Google Translate or a frontier LLM with a Sinhala reviewer | medium | 6 |
| [Burmese](/docs?article=languages%2Fburmese.md#reference) | modern | Myanmar | about 33 million first language and 10 million second language (2019; Wikipedia) | medium | yes | Gemini 2.5 Pro or newer with Unicode checks and native review | medium | 4 |
| [Khmer](/docs?article=languages%2Fkhmer.md#reference) | modern | Cambodia | about 21 million incl. second-language speakers (2019 and 2024; Wikipedia, no source named) | medium | yes | Frontier LLM or Google Translate after a side-by-side test | low | 5 |
| [Lao](/docs?article=languages%2Flao.md#reference) | modern | Laos, Thailand | about 3.7 million first language and 0.8 million second language (2015; Wikipedia, no source named) | medium | yes | Gemini (2.5 Pro or 3 Pro) with a glossary and native review | medium | 3 |
| [Thai](/docs?article=languages%2Fthai.md#reference) | modern | Thailand | about 71 million incl. second-language speakers (2024; Wikipedia) | high | yes | Frontier LLM with a Buddhist glossary and monastic review | medium | 13 |
| [Chinese](/docs?article=languages%2Fchinese.md#reference) | modern | China, Taiwan, Hong Kong, Singapore, Malaysia | Mandarin about 1.18 billion and Cantonese about 86 million (Ethnologue 2026) | high | yes (Simplified and Traditional; Cantonese NMT only) | Frontier LLM with a Buddhist glossary and native review | medium | 12 |
| [Classical Chinese](/docs?article=languages%2Fclassical-chinese.md#reference) | classical | China, Taiwan, Hong Kong, Japan, South Korea, Vietnam | not verified (a written language with no native speakers) | medium | not verified | Frontier LLM with RAG over CBETA and DDB; compare with MITRA | low | 32 |
| [Japanese](/docs?article=languages%2Fjapanese.md#reference) | modern | Japan | about 126 million (Ethnologue 2026) | high | yes (Translation LLM and NMT) | Frontier LLM with a Buddhist glossary and native review | medium | 4 |
| [Korean](/docs?article=languages%2Fkorean.md#reference) | modern | South Korea, North Korea | about 82 million (Ethnologue 2026) | high | yes (Translation LLM and NMT) | Frontier LLM with a Buddhist glossary and native review | medium | 0 |
| [Vietnamese](/docs?article=languages%2Fvietnamese.md#reference) | modern | Vietnam | about 97 million (Ethnologue 2026) | high | yes (Translation LLM and NMT) | Frontier LLM with a Hán-Việt glossary and native review | low | 3 |
| [Buryat](/docs?article=languages%2Fburyat.md#reference) | modern | Russia, Mongolia, China | 130,500 to 440,000; sources disagree (2010 census and Wikipedia infobox) | very low | yes (since 2024) | Google Translate or Yandex compared with a frontier LLM on a small test | low | 2 |
| [Kalmyk](/docs?article=languages%2Fkalmyk.md#reference) | modern | Russia | about 110,000 (2021 Russian census; Wikipedia) | very low | no | Frontier LLM with full native post-editing | low | 1 |
| [Mongolian](/docs?article=languages%2Fmongolian.md#reference) | classical and modern | Mongolia, China, Russia | about 5 million native speakers (2020 to 2022; Wikipedia) | medium | yes (Cyrillic only) | Frontier LLM (Gemini first) in Cyrillic with native review | medium | 1 |
| [Tuvan](/docs?article=languages%2Ftuvan.md#reference) | modern | Russia, China | about 253,000 native speakers (2020; Rosstat via Wikipedia) | very low | yes (since 2024) | Google Translate or Yandex compared with a frontier LLM on a small test | low | 2 |

## Countries and regions

| Country or region | Buddhists | Main traditions | Languages | Source |
| --- | --- | --- | --- | --- |
| **South Asia and the Himalayas** | | | | |
| Bhutan | about 75% (2020); the count is our estimate from the Pew share and population | Vajrayana (Drukpa Kagyu, Nyingma) | [Tibetan](/docs?article=languages%2Ftibetan.md#reference), [Dzongkha](/docs?article=languages%2Fdzongkha.md#reference), [Ladakhi and other Himalayan languages](/docs?article=languages%2Fhimalayan-tibetic.md#reference) | [source](https://www.pewresearch.org/religion/2025/06/09/buddhist-population-change/) |
| Tibet (Tibet Autonomous Region and Tibetan areas of China) | not verified | Vajrayana (Gelug, Kagyu, Nyingma, Sakya) | [Tibetan](/docs?article=languages%2Ftibetan.md#reference), [Sanskrit](/docs?article=languages%2Fsanskrit.md#reference), [Chinese](/docs?article=languages%2Fchinese.md#reference) | [source](https://en.wikipedia.org/wiki/Buddhism_by_country) |
| Tibetan diaspora (India and Nepal) | about 94,200 Tibetans in India and 13,500 in Nepal (2009 survey of Tibetans in exile; counts people, not religion) | Vajrayana (Gelug, Kagyu, Nyingma, Sakya) | [Tibetan](/docs?article=languages%2Ftibetan.md#reference), [Sanskrit](/docs?article=languages%2Fsanskrit.md#reference) | [source](https://en.wikipedia.org/wiki/Tibetan_diaspora) |
| Ladakh and Himalayan India | about 66% in Leh district, Ladakh (2011 census) | Vajrayana (Drikung Kagyu, Drukpa Kagyu, Gelug; Nyingma and Karma Kagyu in Sikkim) | [Tibetan](/docs?article=languages%2Ftibetan.md#reference), [Ladakhi and other Himalayan languages](/docs?article=languages%2Fhimalayan-tibetic.md#reference), [Nepali](/docs?article=languages%2Fnepali.md#reference) | [source](https://www.census2011.co.in/data/religion/district/621-leh.html) |
| Nepal | 8.2%, about 2.39 million (2021 census); the count is our estimate from the Pew share and population | Vajrayana (Tibetan schools and Newar Buddhism); Theravada revival | [Sanskrit](/docs?article=languages%2Fsanskrit.md#reference), [Tibetan](/docs?article=languages%2Ftibetan.md#reference), [Pali](/docs?article=languages%2Fpali.md#reference), [Nepali](/docs?article=languages%2Fnepali.md#reference), [Newari (Nepal Bhasa)](/docs?article=languages%2Fnewari.md#reference), [Ladakhi and other Himalayan languages](/docs?article=languages%2Fhimalayan-tibetic.md#reference) | [source](https://theprint.in/world/nepals-81-19-per-cent-population-is-hindu-even-as-followers-of-hinduism-buddhism-decline-and-islam-christians-increase/1611622) |
| Sri Lanka | about 70% (2020) | Theravada | [Pali](/docs?article=languages%2Fpali.md#reference), [Sinhala](/docs?article=languages%2Fsinhala.md#reference) | [source](https://www.pewresearch.org/religion/2025/06/09/buddhist-population-change/) |
| **Mainland Southeast Asia** | | | | |
| Myanmar | about 89% (2020) | Theravada | [Pali](/docs?article=languages%2Fpali.md#reference), [Burmese](/docs?article=languages%2Fburmese.md#reference) | [source](https://www.pewresearch.org/religion/2025/06/09/buddhist-population-change/) |
| Thailand | about 94%, 68 million (2020) | Theravada (Maha Nikaya, Dhammayuttika Nikaya) | [Pali](/docs?article=languages%2Fpali.md#reference), [Thai](/docs?article=languages%2Fthai.md#reference) | [source](https://www.pewresearch.org/religion/2025/06/09/buddhist-population-change/) |
| Laos | about 64% (2020); the count is our estimate from the Pew share and population | Theravada | [Pali](/docs?article=languages%2Fpali.md#reference), [Lao](/docs?article=languages%2Flao.md#reference) | [source](https://www.pewresearch.org/religion/2025/06/09/buddhist-population-change/) |
| Cambodia | about 97% (2020) | Theravada | [Pali](/docs?article=languages%2Fpali.md#reference), [Khmer](/docs?article=languages%2Fkhmer.md#reference) | [source](https://www.pewresearch.org/religion/2025/06/09/buddhist-population-change/) |
| Vietnam | about 23% (2020, Pew estimate as reported by Wikipedia) | Mahayana (Thien/Zen, Pure Land); Theravada among Khmer Krom | [Classical Chinese](/docs?article=languages%2Fclassical-chinese.md#reference), [Pali](/docs?article=languages%2Fpali.md#reference), [Vietnamese](/docs?article=languages%2Fvietnamese.md#reference), [Khmer](/docs?article=languages%2Fkhmer.md#reference) | [source](https://en.wikipedia.org/wiki/Buddhism_by_country) |
| **East Asia** | | | | |
| China (mainland) | about 4%, 53 million (2020) | Mahayana (Chan, Pure Land, Tiantai, Huayan) | [Classical Chinese](/docs?article=languages%2Fclassical-chinese.md#reference), [Chinese](/docs?article=languages%2Fchinese.md#reference) | [source](https://www.pewresearch.org/religion/2025/06/09/buddhist-population-change/) |
| Taiwan | about a quarter of adults (2023 survey); the count is our estimate from the Pew share and population | Mahayana (Pure Land, Chan, humanistic Buddhism) | [Classical Chinese](/docs?article=languages%2Fclassical-chinese.md#reference), [Chinese](/docs?article=languages%2Fchinese.md#reference) | [source](https://www.pewresearch.org/short-reads/2024/07/29/4-facts-about-religion-and-diversity-in-taiwan/) |
| Hong Kong | more than 1 million followers (2016 government fact sheet); the count is our estimate from the Pew share and population | Mahayana (Chan, Pure Land) | [Classical Chinese](/docs?article=languages%2Fclassical-chinese.md#reference), [Chinese](/docs?article=languages%2Fchinese.md#reference) | [source](https://www.cstb.gov.hk/file_manager/en/documents/consultation-and-publications/hong_kong_fact_sheets.pdf) |
| Japan | about 37% (2020, Pew estimate as reported by Wikipedia) | Mahayana (Pure Land, Zen, Nichiren, Shingon, Tendai) | [Classical Chinese](/docs?article=languages%2Fclassical-chinese.md#reference), [Japanese](/docs?article=languages%2Fjapanese.md#reference) | [source](https://en.wikipedia.org/wiki/Buddhism_by_country) |
| South Korea | about 19% (2020) | Mahayana (Seon/Zen, mainly the Jogye Order) | [Classical Chinese](/docs?article=languages%2Fclassical-chinese.md#reference), [Korean](/docs?article=languages%2Fkorean.md#reference) | [source](https://www.pewresearch.org/religion/2025/06/09/buddhist-population-change/) |
| **Inner Asia and Russia** | | | | |
| Mongolia | about 51% (2020); the count is our estimate from the Pew share and population | Vajrayana (mainly Gelug) | [Tibetan](/docs?article=languages%2Ftibetan.md#reference), [Mongolian](/docs?article=languages%2Fmongolian.md#reference) | [source](https://www.pewresearch.org/religion/2025/06/09/buddhist-population-change/) |
| Inner Mongolia (China) | not verified | Vajrayana (mainly Gelug) | [Tibetan](/docs?article=languages%2Ftibetan.md#reference), [Mongolian](/docs?article=languages%2Fmongolian.md#reference), [Chinese](/docs?article=languages%2Fchinese.md#reference) | [source](https://en.wikipedia.org/wiki/Buddhism_by_country) |
| Buryatia (Russia) | about 20% (2012 survey) | Vajrayana (mainly Gelug) | [Tibetan](/docs?article=languages%2Ftibetan.md#reference), [Buryat](/docs?article=languages%2Fburyat.md#reference), [Mongolian](/docs?article=languages%2Fmongolian.md#reference) | [source](https://en.wikipedia.org/wiki/Buryatia) |
| Kalmykia (Russia) | about 48% (2012 survey) | Vajrayana (mainly Gelug) | [Tibetan](/docs?article=languages%2Ftibetan.md#reference), [Kalmyk](/docs?article=languages%2Fkalmyk.md#reference) | [source](https://en.wikipedia.org/wiki/Kalmykia) |
| Tuva (Russia) | about 62% (2012 survey) | Vajrayana (mainly Gelug) | [Tibetan](/docs?article=languages%2Ftibetan.md#reference), [Tuvan](/docs?article=languages%2Ftuvan.md#reference) | [source](https://en.wikipedia.org/wiki/Tuva) |
| Russia (overall) | about 0.4% (2020); about 590,000 is our estimate from the Pew share and population | Vajrayana (mainly Gelug), mostly in Buryatia, Kalmykia and Tuva | [Tibetan](/docs?article=languages%2Ftibetan.md#reference), [Buryat](/docs?article=languages%2Fburyat.md#reference), [Kalmyk](/docs?article=languages%2Fkalmyk.md#reference), [Tuvan](/docs?article=languages%2Ftuvan.md#reference) | [source](https://www.pewresearch.org/wp-content/uploads/sites/20/2025/06/PR_2025.06.09_global-religious-change_appendix-b.pdf) |
| **Other countries with large Buddhist communities** | | | | |
| Singapore | 31.1% of residents aged 15 and over (2020 census); the count is our estimate from the Pew share and population | Mahayana (Chinese schools); also Theravada and Vajrayana | [Classical Chinese](/docs?article=languages%2Fclassical-chinese.md#reference), [Pali](/docs?article=languages%2Fpali.md#reference), [Chinese](/docs?article=languages%2Fchinese.md#reference) | [source](https://www.singstat.gov.sg/-/media/files/publications/cop2020/sr1/executive-summary.pdf) |
| Malaysia | 18.7% (2020 census) | Mahayana (Chinese schools); also Theravada and Vajrayana | [Classical Chinese](/docs?article=languages%2Fclassical-chinese.md#reference), [Pali](/docs?article=languages%2Fpali.md#reference), [Chinese](/docs?article=languages%2Fchinese.md#reference) | [source](https://www.sinardaily.my/ampArticle/171461) |
| India (overall) | about 10 million, less than 1% (2020) | Navayana (Ambedkarite Buddhism, mainly in Maharashtra); Vajrayana in the Himalayas; Theravada | [Pali](/docs?article=languages%2Fpali.md#reference), [Sanskrit](/docs?article=languages%2Fsanskrit.md#reference), [Tibetan](/docs?article=languages%2Ftibetan.md#reference) | [source](https://www.pewresearch.org/religion/2025/06/09/buddhist-population-change/) |
<!-- languages:end -->
