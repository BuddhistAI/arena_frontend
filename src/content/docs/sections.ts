// The Docs page's sections, in order. The Docs page and the plain-text copies
// for AI assistants (/llms.txt, /llms-full.txt, /llms/<id>.md, built by
// vite-plugin-llms.ts) both read this list, so they never disagree.
// Section ids are part of the docs' public links (e.g. /docs#scorers): keep them stable.
export const docSections = [
  { id: "overview", titleKey: "docsPage.sections.overview", files: ["overview.md"] },
  { id: "community", titleKey: "docsPage.sections.community", files: ["community.md"] },
  { id: "terminology", titleKey: "docsPage.sections.terminology", files: ["terminology.md"] },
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
] as const;

export type DocSectionId = (typeof docSections)[number]["id"];
