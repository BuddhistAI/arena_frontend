// Tibetan text needs more line height than Latin: its stacked letters reach
// far above and below the line. Content typed by people (challenge names,
// descriptions, questions) is in the challenge's own language, whatever the
// UI's; mark it with lang="bo" when it is Tibetan, and index.css gives it
// room. The Tibetan font itself applies to Tibetan letters everywhere.

const TIBETAN = /[ༀ-࿿]/g;
const LETTERS = /[\p{L}\p{M}]/gu;

/** "bo" when most of ``text``'s letters are Tibetan, else undefined. */
export function scriptLang(text: string | null | undefined): "bo" | undefined {
  if (!text) return undefined;
  const tibetan = text.match(TIBETAN)?.length ?? 0;
  if (!tibetan) return undefined;
  const letters = text.match(LETTERS)?.length ?? 0;
  return tibetan * 2 >= letters ? "bo" : undefined;
}
