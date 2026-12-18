import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { Plugin } from "vite";
import { docSections } from "./src/content/docs/sections";
import { scorerExplanations } from "./src/content/docs/scorerExplanations";

// The site is a single-page app: a plain fetch of /docs returns an empty page.
// This plugin publishes the same Docs text as Markdown that any AI assistant
// can read without running JavaScript (https://llmstxt.org):
//   /llms/<section>.md   one Docs section
//   /llms-full.txt       every section in one file
// /llms.txt itself is hand-written in public/.

const root = dirname(fileURLToPath(import.meta.url));
const docsDir = resolve(root, "src/content/docs");
const titles: Record<string, string> = JSON.parse(
  readFileSync(resolve(root, "src/locales/en/docsPage.json"), "utf8"),
).sections;

function scorerList() {
  return Object.entries(scorerExplanations)
    .map(([name, text]) => `- \`${name}\`: ${text}`)
    .join("\n");
}

export function buildLlmsFiles(siteUrl: string, serverUrl: string): Record<string, string> {
  const site = siteUrl.replace(/\/$/, "");
  // Root links such as (/studio) become full links, so they work outside the site.
  const absolute = (text: string) =>
    text.replaceAll("{{SERVER_URL}}", serverUrl).replace(/\]\(\//g, `](${site}/`);
  const files: Record<string, string> = {};
  const all: string[] = [
    "# BuddhistAI documentation (all sections)",
    "",
    `Source: ${site}/docs. This file is generated from the same text as the Docs page.`,
  ];
  for (const section of docSections) {
    const title = titles[section.titleKey.split(".").pop() as string];
    const parts = section.files.map((file) => readFileSync(resolve(docsDir, file), "utf8").trim());
    if (section.id === "scorers") parts.splice(1, 0, "### Available Scorers\n\n" + scorerList());
    const body = absolute(parts.join("\n\n"));
    files[`llms/${section.id}.md`] = `# ${title}\n\nSource: ${site}/docs#${section.id}\n\n${body}\n`;
    all.push("", `## ${title}`, "", body.replace(/^### /gm, "#### "));
  }
  files["llms-full.txt"] = all.join("\n") + "\n";
  return files;
}

export default function llmsDocs({ siteUrl, serverUrl }: { siteUrl: string; serverUrl: string }): Plugin {
  return {
    name: "buddhistai-llms-docs",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = (req.url ?? "").split("?")[0].replace(/^\//, "");
        const body = buildLlmsFiles(siteUrl, serverUrl)[path];
        if (body === undefined) return next();
        res.setHeader("Content-Type", "text/markdown; charset=utf-8");
        res.end(body);
      });
    },
    generateBundle() {
      for (const [fileName, source] of Object.entries(buildLlmsFiles(siteUrl, serverUrl)))
        this.emitFile({ type: "asset", fileName, source });
    },
  };
}
