// Copy the test sets catalog, exam papers and partners from the BuddhistAI
// knowledge base into src/data/testSets/. The knowledge base is the source of
// truth: change the YAML files there, then run this script.
//
//   npm run sync:test-sets            # from knowledge-base main
//   npm run sync:test-sets -- <ref>   # from a branch or commit
import { writeFile } from "node:fs/promises";

const ref = process.argv[2] || "main";
const base = `https://raw.githubusercontent.com/BuddhistAI/knowledge-base/${ref}/test-sets`;
const files = ["test-sets.json", "exam-papers.json", "partners.json"];

for (const name of files) {
  const response = await fetch(`${base}/${name}`);
  if (!response.ok) throw new Error(`${name}: HTTP ${response.status} from ${base}`);
  const data = await response.json();
  const target = new URL(`../src/data/testSets/${name}`, import.meta.url);
  await writeFile(target, `${JSON.stringify(data, null, 2)}\n`);
  process.stdout.write(`${name}: copied from knowledge-base@${ref}\n`);
}
