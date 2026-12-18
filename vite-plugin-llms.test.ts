import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildLlmsFiles } from "./vite-plugin-llms";
import { docSections } from "./src/content/docs/sections";

const files = buildLlmsFiles("https://buddhistai.org", "https://api.buddhistai.org");

describe("docs for AI assistants", () => {
  it("publishes one Markdown file per Docs section, and all of them in llms-full.txt", () => {
    for (const { id } of docSections) {
      expect(files[`llms/${id}.md`]).toMatch(/^# \S/);
      expect(files[`llms/${id}.md`]).toContain(`Source: https://buddhistai.org/docs#${id}`);
      expect(files["llms-full.txt"]).toContain(files[`llms/${id}.md`].split("\n")[0].replace("# ", "## "));
    }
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
