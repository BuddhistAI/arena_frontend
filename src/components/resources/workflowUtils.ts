import type { ResourceEntry, SharedWorkflow } from "../../types/contributions";
import i18n from "i18next";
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
  return `/what-works?type=workflows&resource=${encodeURIComponent(id)}`;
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
  throw new Error(i18n.t("resources.errors.evaluationLink"));
}

export function workflowFromForm(data: FormData): SharedWorkflow {
  const task = valueOf(data, "workflow-task");
  const input_language = valueOf(data, "workflow-input-language");
  const output_language = valueOf(data, "workflow-output-language");
  const steps = data.getAll("workflow-step").map((step) => String(step).trim());
  if (!task || !input_language || !output_language)
    throw new Error(i18n.t("resources.errors.workflowRequired"));
  if (
    task.length > 80 ||
    input_language.length > 40 ||
    output_language.length > 40
  )
    throw new Error(i18n.t("resources.errors.workflowLengths"));
  if (
    steps.length === 0 ||
    steps.length > 20 ||
    steps.some((step) => !step || step.length > 3000)
  )
    throw new Error(i18n.t("resources.errors.workflowSteps"));
  const model_ids = listValues(valueOf(data, "workflow-models"));
  if (model_ids.length > 20 || model_ids.some((model) => model.length > 180))
    throw new Error(i18n.t("resources.errors.workflowModels"));
  const skill_urls = lines(valueOf(data, "workflow-skills"));
  if (
    skill_urls.length > 10 ||
    skill_urls.some((url) => url.length > 2000 || !safeExternalUrl(url))
  )
    throw new Error(i18n.t("resources.errors.workflowSkills"));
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
  const t = (key: string, options?: Record<string, unknown>) =>
    i18n.t(`resources.markdown.${key}`, options);
  const parts = [
    `# ${headingText(resource.name)}`,
    resource.description,
    resource.source === "BuddhistAI starter template"
      ? i18n.t("resources.workflow.starterNote")
      : t("communityNote"),
    [
      t("task", { value: headingText(workflow.task) }),
      t("inputLanguage", { value: platformLanguageName(workflow.input_language) }),
      t("outputLanguage", { value: platformLanguageName(workflow.output_language) }),
      t("models", {
        value: workflow.model_ids.length
          ? workflow.model_ids.join(", ")
          : t("noModels"),
      }),
    ]
      .map((line) => `- ${line}`)
      .join("\n"),
    `## ${t("steps")}`,
    ...workflow.steps.map(
      (step, index) => `### ${t("step", { number: index + 1 })}\n\n${step}`,
    ),
  ];
  if (workflow.prompt) parts.push(`## ${t("prompt")}`, codeBlock(workflow.prompt));
  const skills = workflow.skill_urls.filter((url) => safeExternalUrl(url));
  if (skills.length)
    parts.push(`## ${t("skills")}`, ...skills.map((url) => `- ${url}`));
  if (workflow.notes) parts.push(`## ${t("notes")}`, workflow.notes);
  if (safeExternalUrl(resource.url))
    parts.push(`## ${t("originalResource")}`, resource.url!);
  if (resource.evidence)
    parts.push(
      `## ${t("evidence")}`,
      `${resource.evidence.name}\nhttps://buddhistai.org/${resource.evidence.has_results ? "leaderboards" : "evaluate"}?evaluation=${encodeURIComponent(resource.evidence.evaluation_id)}`,
      t("evidenceNote"),
    );
  if (resource.license) parts.push(`## ${t("reuseTerms")}\n\n${resource.license}`);
  if (safeExternalUrl(resource.contact))
    parts.push(`## ${t("contact")}\n\n${resource.contact}`);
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
