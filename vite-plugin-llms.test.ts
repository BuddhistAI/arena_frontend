import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildLlmsFiles, docsExport } from "./vite-plugin-llms";
import { docSections } from "./src/content/docs/sections";
import referenceManifest from "./src/content/docs/reference/manifest.json";

const files = buildLlmsFiles("https://buddhistai.org", "https://api.buddhistai.org");

describe("docs for AI assistants", () => {
  it("serves only the known guide exports with explicit UTF-8 media types", () => {
    expect(docsExport("/llms-full.txt")?.contentType).toBe("text/plain; charset=utf-8");
    expect(docsExport("/llms.txt")?.contentType).toBe("text/plain; charset=utf-8");
    expect(docsExport("/llms/scoring.md?lang=en", "text/html,*/*")).toEqual({
      file: "llms/scoring.md", contentType: "text/plain; charset=utf-8",
    });
    for (const { id } of docSections)
      expect(docsExport(`/llms/${id}.md`)?.contentType).toBe("text/markdown; charset=utf-8");
    expect(docsExport("/llms/../index.html")).toBeUndefined();
    expect(docsExport("/llms/examples/translation-voting.csv")).toBeUndefined();
    expect(docsExport("/docs")).toBeUndefined();
    expect(files["llms-full.txt"]).toContain("བཀྲ་ཤིས་");
    expect(files["llms-full.txt"]).toContain("Bradley–Terry");
    expect(files["llms/terminology.md"]).toContain("Benchmarks can be used with all three grading methods");
  });

  it("publishes one Markdown file per Docs section, and all of them in llms-full.txt", () => {
    for (const { id } of docSections) {
      expect(files[`llms/${id}.md`]).toMatch(/^# \S/);
      expect(files[`llms/${id}.md`]).toContain(`Source: https://buddhistai.org/docs#${id}`);
      expect(files["llms-full.txt"]).toContain(files[`llms/${id}.md`].split("\n")[0].replace("# ", "## "));
    }
  });

  it("publishes the canonical user constitution for humans and AI assistants", () => {
    const source = readFileSync("docs/product-constitution.md", "utf8");
    expect(source.match(/^## .+$/gm)).toEqual([
      "## Part 1. User reality",
      "## Part 2. Success measures",
    ]);
    const [reality, measures] = source.split(/^## Part 2\. Success measures$/m);
    expect(reality.match(/^### .+$/gm)).toEqual([
      "### 🌍 Environment", "### 👥 User personas", "### 🎯 Primary jobs", "### ❤️ Urges", "### 🛤️ Existing solutions & journeys",
      "### 😣 Pains", "### 😊 Joys", "### 💬 User wishes", "### 🚧 Real constraints", "### 🔍 Evidence",
    ]);
    expect(measures.match(/^### .+$/gm)).toEqual([
      "### 🎯 Job success", "### 😣 Less pain", "### 😊 More joy",
    ]);
    expect(source).not.toContain("## Part 2. Desired experience");
    expect(source).toContain("No directly attributed user wishes or interview quotations");
    expect(source).toContain("not a prescribed ideal experience");
    expect(source).toContain("without assuming a new solution would be better");
    expect(source).toContain("withhold explicit feature requests");
    expect(source).toContain("unrecognized needs");
    expect(source).toContain("Wider environment and changes to investigate");
    expect(source).toContain("Stakeholder roles, decisions, trust and information sources");
    expect(source).toContain("Practical motivation | Emotional motivation | Social motivation");
    expect(source).toContain("Cost and barriers to change");
    expect(source).toContain("Frequency to validate (unknown)");
    expect(source).toContain("Say / intend / do comparisons");
    expect(source).toContain("Evidence categories and confidence");
    expect(source).toContain("AI hypotheses");
    const journal = readFileSync("docs/solution-journal.md", "utf8");
    expect(journal).toContain("## User-requested solutions");
    expect(journal).toContain("idea source (user / team / AI");
    expect(source).toContain("The WeBuddhist Method v2026.12.5");
    expect(source).toContain("Even high-level solution concepts, inspirational examples and interaction patterns belong outside this Constitution.");
    expect(source).toContain("only as evidence of what users actually do, prefer, struggle with or enjoy");
    expect(source).not.toContain("Please create an evaluation and find out which AI translates them most reliably");
    expect(readFileSync("docs/solution-journal.md", "utf8")).toContain("Illustrative ideas and unverified existing-tool assumptions");
    expect(readFileSync("docs/solution-journal.md", "utf8")).toContain("# BuddhistAI Solution Journal");
    expect(source).not.toContain("## Prior solution hypotheses");
    expect(source).toContain("No direct user interviews");
    for (const section of measures.split(/^### .+$/m).slice(1)) {
      for (const job of ["J1", "J2", "J3"]) expect(section).toContain(`| ${job} |`);
      expect(section).toContain("Not measured");
    }
    const personaShares = [...source.matchAll(/^\| P\d\. [^|]+\| (\d+)% \|/gm)].map(
      (match) => Number(match[1]),
    );
    expect(personaShares.length).toBeGreaterThan(0);
    expect(personaShares.length).toBeLessThanOrEqual(5);
    expect(personaShares.reduce((total, share) => total + share, 0)).toBe(100);
    const jobs = reality.split(/^### 🎯 Primary jobs$/m)[1].split(/^### ❤️ Urges$/m)[0];
    const jobCount = jobs.match(/^\| J\d\. [^|]+\|/gm)?.length ?? 0;
    expect(jobCount).toBeGreaterThan(0);
    expect(jobCount).toBeLessThanOrEqual(5);
    expect(source).not.toMatch(/^## .*Product solutions/m);
    expect(source).toContain("solution-independent");
    expect(source).toContain("Not measured");
    const body = source.trim().replace(/^# [^\r\n]+\r?\n+/, "").replace(/^(#{2,5}) /gm, "#$1 ");
    expect(files["llms/product-constitution.md"]).toBe(
      `# User Constitution\n\nSource: https://buddhistai.org/docs#product-constitution\n\n${body}\n`,
    );
    expect(files["llms-full.txt"]).toContain("## User Constitution");
    expect(readFileSync("public/llms.txt", "utf8")).toContain("/llms/product-constitution.md");
  });

  it("serves every migrated reference article and indexes its Markdown", () => {
    expect(referenceManifest.length).toBeGreaterThan(60);
    for (const { path } of referenceManifest) {
      expect(existsSync(`src/content/docs/reference/${path}`)).toBe(true);
      expect(files[`llms/reference/${path}`]).toContain(`https://buddhistai.org/docs?article=${encodeURIComponent(path)}#reference`);
      expect(files["llms/reference.md"]).toContain(`https://buddhistai.org/llms/reference/${path}`);
      expect(docsExport(`/llms/reference/${path}`)?.contentType).toBe("text/markdown; charset=utf-8");
    }
    expect(files["llms/reference.md"]).not.toContain("buddhistai.github.io/knowledge-base");
  });

  it("makes every site link absolute and fills in the API address", () => {
    const all = Object.values(files).join("\n");
    expect(all).not.toMatch(/\]\(\//);
    expect(all).not.toContain("{{SERVER_URL}}");
    expect(files["llms/api.md"]).toContain("https://api.buddhistai.org/docs");
  });

  it("lists every scorer in the scorers file", () => {
    for (const name of ["cer", "wer", "span_f1", "toc", "mcq_accuracy", "gemba_da"])
      expect(files["llms/scorers.md"]).toContain(`\`${name}\``);
  });

  it("links llms.txt only to files that exist", () => {
    const index = readFileSync("public/llms.txt", "utf8");
    const links = [...index.matchAll(/\]\(https:\/\/buddhistai\.org\/(llms[^)]*)\)/g)].map((m) => m[1]);
    expect(links.length).toBeGreaterThan(5);
    for (const path of links) expect(path in files || existsSync(`public/${path}`), path).toBe(true);
  });
});
