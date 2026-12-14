import type { ResourceEntry, SharedWorkflow } from "../../types/contributions";
import { platformLanguageName } from "../platform/platformUtils";
import { listValues, safeExternalUrl } from "../studio/formUtils";

const valueOf = (data: FormData, key: string) =>
  String(data.get(key) || "").trim();
const lines = (value: string) => [
  ...new Set(
    value
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean),
  ),
];

export function workflowPath(id: string) {
  return `/resources?type=workflows&resource=${encodeURIComponent(id)}`;
}

export function workflowEvaluationId(value: string): string | undefined {
  const input = value.trim();
  if (!input) return undefined;
  // An evaluation identifier is resolved by the server; an external URL is never followed.
  if (/^[a-zA-Z0-9][a-zA-Z0-9:_-]{0,99}$/.test(input)) return input;
  try {
    const url = new URL(input, "https://buddhistai.org");
    const query = url.hash.startsWith("#/")
      ? new URL(url.hash.slice(1), url.origin).searchParams
      : url.searchParams;
    const id = query.get("evaluation");
    if (id && /^[a-zA-Z0-9][a-zA-Z0-9:_-]{0,99}$/.test(id)) return id;
  } catch {
    /* Return a helpful validation error below. */
  }
  throw new Error(
    "Paste an evaluation or leaderboard link that includes an evaluation, or enter its evaluation ID.",
  );
}

export function workflowFromForm(data: FormData): SharedWorkflow {
  const task = valueOf(data, "workflow-task");
  const input_language = valueOf(data, "workflow-input-language");
  const output_language = valueOf(data, "workflow-output-language");
  const steps = data.getAll("workflow-step").map((step) => String(step).trim());
  if (!task || !input_language || !output_language)
    throw new Error(
      "Add the task, input language, and output language for this workflow.",
    );
  if (
    task.length > 80 ||
    input_language.length > 40 ||
    output_language.length > 40
  )
    throw new Error(
      "Keep the task within 80 characters and each language within 40 characters.",
    );
  if (
    steps.length === 0 ||
    steps.length > 20 ||
    steps.some((step) => !step || step.length > 3000)
  )
    throw new Error(
      "Add between 1 and 20 steps. Each step needs instructions of no more than 3,000 characters.",
    );
  const model_ids = listValues(valueOf(data, "workflow-models"));
  if (model_ids.length > 20 || model_ids.some((model) => model.length > 180))
    throw new Error(
      "Include up to 20 model names, with no more than 180 characters each.",
    );
  const skill_urls = lines(valueOf(data, "workflow-skills"));
  if (
    skill_urls.length > 10 ||
    skill_urls.some((url) => url.length > 2000 || !safeExternalUrl(url))
  )
    throw new Error(
      "Use up to 10 public http or https skill links, one per line. Links must not contain passwords.",
    );
  return {
    task,
    input_language,
    output_language,
    model_ids,
    steps,
    skill_urls,
    prompt: valueOf(data, "workflow-prompt") || undefined,
    notes: valueOf(data, "workflow-notes") || undefined,
    evaluation_id: workflowEvaluationId(valueOf(data, "workflow-evaluation")),
  };
}

const headingText = (value: string) => value.replace(/[\r\n]/g, " ");
function codeBlock(value: string) {
  const fence = "~".repeat(
    Math.max(
      3,
      ...[...value.matchAll(/~+/g)].map((match) => match[0].length + 1),
    ),
  );
  return `${fence}text\n${value}\n${fence}`;
}

export function workflowMarkdown(resource: ResourceEntry): string {
  const workflow = resource.workflow;
  if (!workflow) return "";
  const parts = [
    `# ${headingText(resource.name)}`,
    resource.description,
    resource.source === "BuddhistAI starter template"
      ? "BuddhistAI starter template; not evaluated. Adapt these instructions and have a knowledgeable person review the results."
      : "Shared community workflow. Inclusion in Resources is not an independent evaluation of this setup.",
    `- Task: ${headingText(workflow.task)}\n- Input language: ${platformLanguageName(workflow.input_language)}\n- Output language: ${platformLanguageName(workflow.output_language)}\n- Models: ${workflow.model_ids.length ? workflow.model_ids.join(", ") : "Not specified / model-independent"}`,
    "## Steps",
    ...workflow.steps.map((step, index) => `### Step ${index + 1}\n\n${step}`),
  ];
  if (workflow.prompt) parts.push("## Prompt", codeBlock(workflow.prompt));
  const skills = workflow.skill_urls.filter((url) => safeExternalUrl(url));
  if (skills.length)
    parts.push("## Skills", ...skills.map((url) => `- ${url}`));
  if (workflow.notes) parts.push("## Notes", workflow.notes);
  if (safeExternalUrl(resource.url))
    parts.push("## Original resource", resource.url!);
  if (resource.evidence)
    parts.push(
      "## Author-linked evaluation",
      `${resource.evidence.name}\nhttps://buddhistai.org/${resource.evidence.has_results ? "leaderboards" : "evaluate"}?evaluation=${encodeURIComponent(resource.evidence.evaluation_id)}`,
      "The author supplied this link. Check that the evaluation uses the same models, prompt, skills, and task before applying its results to this workflow.",
    );
  if (resource.license) parts.push(`## Reuse terms\n\n${resource.license}`);
  if (safeExternalUrl(resource.contact))
    parts.push(`## Contact\n\n${resource.contact}`);
  return `${parts.join("\n\n")}\n`;
}

export function workflowFilename(name: string) {
  const filename = name
    .normalize("NFKC")
    .replace(/[^\p{L}\p{N}_-]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);
  return `${filename || "shared-workflow"}.md`;
}
