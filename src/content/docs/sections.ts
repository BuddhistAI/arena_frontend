// The Docs page's sections, in order. The Docs page and the plain-text copies
// for AI assistants (/llms.txt, /llms-full.txt, /llms/<id>.md, built by
// vite-plugin-llms.ts) both read this list, so they never disagree.
// Section ids are part of the docs' public links (e.g. /docs#scorers): keep them stable.
export const docSections = [
  { id: "overview", titleKey: "docsPage.sections.overview", files: ["overview.md"] },
  { id: "community", titleKey: "docsPage.sections.community", files: ["community.md"] },
  { id: "terminology", titleKey: "docsPage.sections.terminology", files: ["terminology.md"] },
  // Two sections for the person's own AI: the text to copy, the page for people,
  // and the instructions the AI follows.
  { id: "create-a-benchmark", titleKey: "docsPage.sections.createABenchmark", files: ["create-a-benchmark-prompt.md", "create-a-benchmark.md", "create-a-benchmark-ai.md"] },
  { id: "improve-a-skill", titleKey: "docsPage.sections.improveASkill", files: ["improve-a-skill-prompt.md", "improve-a-skill.md", "improve-a-skill-ai.md"] },
  { id: "scoring", titleKey: "docsPage.sections.scoring", files: ["scoring.md", "scoring-examples.md"] },
  { id: "evaluation-guide", titleKey: "docsPage.sections.evaluationGuide", files: ["evaluation-guide.md"] },
  { id: "platform", titleKey: "docsPage.sections.platform", files: ["platform.md"] },
  { id: "challenges", titleKey: "docsPage.sections.challenges", files: ["challenges.md"] },
  { id: "submitting", titleKey: "docsPage.sections.submitting", files: ["submitting.md"] },
  // The Docs page shows Scorer cards from the API between these two files.
  { id: "scorers", titleKey: "docsPage.sections.scorers", files: ["scorers-intro.md", "scorers-local.md"] },
  { id: "creating-a-challenge", titleKey: "docsPage.sections.creatingAChallenge", files: ["creating-a-challenge.md"] },
  { id: "arena", titleKey: "docsPage.sections.arena", files: ["arena.md"] },
  { id: "api", titleKey: "docsPage.sections.api", files: ["api.md"] },
  // Read the repository constitution itself; never maintain a second copy.
  { id: "product-constitution", titleKey: "docsPage.sections.productConstitution", files: ["../../../docs/product-constitution.md"] },
  { id: "reference", titleKey: "docsPage.sections.reference", files: ["reference.md"] },
] as const;

export type DocSectionId = (typeof docSections)[number]["id"];

// The standalone constitution has its own title. Nest its remaining headings
// beneath the shared Docs section heading without changing the source document.
export function constitutionBody(markdown: string): string {
  return markdown.replace(/^# [^\r\n]+\r?\n+/, "").replace(/^(#{2,5}) /gm, "#$1 ");
}
