import { readFile, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { Plugin } from "vite";
import { constitutionBody, docSections } from "./src/content/docs/sections";
import { scorerExplanations } from "./src/content/docs/scorerExplanations";
import referenceManifest from "./src/content/docs/reference/manifest.json";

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
    let body = absolute(section.id === "product-constitution" ? constitutionBody(parts.join("\n\n")) : parts.join("\n\n"));
    // The assistant-facing reference index links to the raw articles, not the SPA.
    if (section.id === "reference") {
      for (const { path } of referenceManifest) body = body.replaceAll(`${site}/docs?article=${encodeURIComponent(path)}#reference`, `${site}/llms/reference/${path}`);
    }
    files[`llms/${section.id}.md`] = `# ${title}\n\nSource: ${site}/docs#${section.id}\n\n${body}\n`;
    all.push("", `## ${title}`, "", body.replace(/^(#{3,5}) /gm, "#$1 "));
  }
  for (const { path } of referenceManifest) {
    files[`llms/reference/${path}`] = `Source: ${site}/docs?article=${encodeURIComponent(path)}#reference\n\n${absolute(readFileSync(resolve(docsDir, "reference", path), "utf8"))}`;
  }
  files["llms-full.txt"] = all.join("\n") + "\n";
  return files;
}

// The deployed app runs vite preview. Serve the built public docs as UTF-8,
// including when the browser would otherwise download Markdown as a binary file.
const exportPaths = new Map([
  ["/llms.txt", "llms.txt"],
  ["/llms-full.txt", "llms-full.txt"],
  ...docSections.map(({ id }): [string, string] => [`/llms/${id}.md`, `llms/${id}.md`]),
  ...referenceManifest.map(({ path }): [string, string] => [`/llms/reference/${path}`, `llms/reference/${path}`]),
]);

export function docsExport(url: string, accept = "") {
  const file = exportPaths.get(url.split("?")[0]);
  if (!file) return;
  const markdown = file.endsWith(".md") && !accept.includes("text/html");
  return { file, contentType: `${markdown ? "text/markdown" : "text/plain"}; charset=utf-8` };
}

export default function llmsDocs({ siteUrl, serverUrl }: { siteUrl: string; serverUrl: string }): Plugin {
  return {
    name: "buddhistai-llms-docs",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const doc = docsExport(req.url ?? "", req.headers.accept);
        if (!doc || doc.file === "llms.txt") return next();
        res.setHeader("Vary", "Accept");
        res.setHeader("Content-Type", doc.contentType);
        res.end(buildLlmsFiles(siteUrl, serverUrl)[doc.file]);
      });
    },
    configurePreviewServer(server) {
      const out = resolve(server.config.root, server.config.build.outDir);
      server.middlewares.use((req, res, next) => {
        if (req.method !== "GET" && req.method !== "HEAD") return next();
        const doc = docsExport(req.url ?? "", req.headers.accept);
        if (!doc) return next();
        readFile(resolve(out, doc.file), (err, bytes) => {
          if (err) return next(err);
          res.setHeader("Vary", "Accept");
          res.setHeader("Content-Type", doc.contentType);
          res.end(req.method === "HEAD" ? undefined : bytes);
        });
      });
    },
    generateBundle() {
      for (const [fileName, source] of Object.entries(buildLlmsFiles(siteUrl, serverUrl)))
        this.emitFile({ type: "asset", fileName, source });
    },
  };
}
