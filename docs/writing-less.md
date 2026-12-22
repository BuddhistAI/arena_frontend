# Less text: the rule for every page

NT, 2026-12-22: "use tooltips and put less text. In general we have too much text all over the place. This is a tool, not a novel."

This rule is for every page, form and message, also for new ones.

## Before you add a sentence

1. **Delete it** when the title, the button, the picture or the page before it already says it.
2. **Make it a label** when two or three words are enough. A label and an icon are better than a sentence.
3. **Put it in an (i)** when it explains a word or a choice, and most people can go on without it.
4. **Keep it in sight** only when it is one of these:
   - what it costs, and who pays;
   - who can see or use something;
   - a missing permission;
   - what cannot be undone;
   - that a result can be chance, or is early;
   - an error, and how to repair it.

## Limits

| Where | At most |
|---|---|
| Under a page title | one line, or nothing |
| Under a section title | nothing; use an (i) |
| In a card | a name and one short line |
| Under a form field | nothing, or an example inside the field |
| In an (i) | two short sentences, no links or buttons |

Pages that people open to read (Docs, a shared method, About) may have more text. They start with the short answer, and the rest is folded.

## The (i)

There is one component: `InfoTip` in `src/components/ui/InfoTip.tsx`. Do not make another one, and do not use `title` for an explanation: a phone does not show it.

- Put it right after the words it explains, beside the heading or label and not inside it.
- It opens on hover with a mouse, on focus with a keyboard and on a tap on a phone.
- One for each group of words. If a form needs an (i) at every field, the words of the fields are not clear: change them.

## In four languages

A change of words is made in `en`, `bo`, `zh-Hans` and `zh-Hant` in the same pull request. Delete the words that no page uses any more.
