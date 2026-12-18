import type {
  ManagedResource,
  ResourceCategory,
  ResourceEntry,
  ResourceWriteRequest,
  SharedWorkflow,
} from "../../types/contributions";
import i18n from "i18next";
import { platformLanguageName } from "../platform/platformUtils";
import { listValues, safeExternalUrl } from "../studio/formUtils";
import { workflowFromForm } from "./workflowUtils";

export const CATEGORIES: { id: ResourceCategory; titleKey: string }[] = [
  { id: "projects", titleKey: "resources.categories.projects" },
  { id: "tools", titleKey: "resources.categories.tools" },
  { id: "datasets", titleKey: "resources.categories.datasets" },
  { id: "workflows", titleKey: "resources.categories.workflows" },
  { id: "guides", titleKey: "resources.categories.guides" },
];
export const categoryName = (value: string) =>
  i18n.t(
    CATEGORIES.find((category) => category.id === value)?.titleKey ||
      "resources.categories.fallback",
  );

// Two links to one page often differ only in these details.
const comparableUrl = (value?: string | null) => {
  const safe = safeExternalUrl(value?.trim());
  if (!safe) return undefined;
  const url = new URL(safe);
  return `${url.host.replace(/^www\./, "")}${url.pathname.replace(/\/+$/, "")}${url.search}`;
};

export function sameLinkResource(
  url: string | null | undefined,
  existing: ManagedResource[],
  ownId?: string,
) {
  const key = comparableUrl(url);
  return key
    ? existing.find(
        (item) => item.id !== ownId && comparableUrl(item.url) === key,
      )
    : undefined;
}

// The form shows language names. A language nobody changed keeps its stored code.
const keepLanguageCodes = (
  workflow: SharedWorkflow,
  initial?: SharedWorkflow | null,
): SharedWorkflow => {
  const keep = (key: "input_language" | "output_language") =>
    initial && platformLanguageName(initial[key]) === workflow[key]
      ? initial[key]
      : workflow[key];
  return {
    ...workflow,
    input_language: keep("input_language"),
    output_language: keep("output_language"),
  };
};

function linksFromForm(data: FormData) {
  const urls = data.getAll("link-url").map((value) => String(value).trim());
  const links = data
    .getAll("link-label")
    .map((value, index) => ({ label: String(value).trim(), url: urls[index] }))
    .filter((link) => link.label || link.url);
  if (links.some((link) => !link.label || !safeExternalUrl(link.url)))
    throw new Error(i18n.t("resources.errors.extraLinks"));
  return links;
}

export function resourceFromForm(
  data: FormData,
  category: ResourceCategory,
  initial?: Pick<ResourceEntry, "languages" | "workflow">,
): ResourceWriteRequest {
  const value = (key: string) => String(data.get(key) || "").trim();
  const isWorkflow = category === "workflows";
  const workflow = isWorkflow
    ? keepLanguageCodes(workflowFromForm(data), initial?.workflow)
    : undefined;
  const url = value("url");
  const name = value("name");
  const description = value("description");
  const tags = listValues(value("tags"));
  if (!name || description.length < 10)
    throw new Error(i18n.t("resources.errors.nameAndDescription"));
  if (tags.length > 30 || tags.some((tag) => tag.length > 80))
    throw new Error(i18n.t("resources.errors.tags"));
  if ((!isWorkflow && !url) || (url && !safeExternalUrl(url)))
    throw new Error(i18n.t("resources.errors.url"));
  const sameLanguages =
    workflow &&
    workflow.input_language === initial?.workflow?.input_language &&
    workflow.output_language === initial.workflow.output_language;
  return {
    name,
    url: url || undefined,
    category,
    description,
    languages: !workflow
      ? listValues(value("languages"))
      : sameLanguages && initial
        ? initial.languages
        : [...new Set([workflow.input_language, workflow.output_language])],
    tags,
    contact: value("contact") || undefined,
    license: value("license") || undefined,
    ...(workflow ? { workflow } : {}),
    ...(data.has("links-shown") ? { links: linksFromForm(data) } : {}),
  };
}
