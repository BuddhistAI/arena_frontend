import { useState } from "react";
import { Copy, Download, ExternalLink, Link as LinkIcon } from "lucide-react";
import { Link } from "react-router-dom";
import type { ResourceEntry } from "../../types/contributions";
import { platformLanguageName, taskLabel } from "../platform/platformUtils";
import { FormFeedback } from "../studio/FormUI";
import { formStyles, safeExternalUrl } from "../studio/formUtils";
import {
  workflowFilename,
  workflowMarkdown,
  workflowPath,
} from "./workflowUtils";

export default function WorkflowDetails({
  resource,
  shareable = false,
  expanded = false,
}: {
  resource: ResourceEntry;
  shareable?: boolean;
  expanded?: boolean;
}) {
  const [copied, setCopied] = useState<"setup" | "link" | null>(null);
  const [copying, setCopying] = useState<"setup" | "link" | null>(null);
  const [copyError, setCopyError] = useState<{
    kind: "setup" | "link";
    message: string;
  } | null>(null);
  const workflow = resource.workflow;
  if (!workflow) return null;
  const isStarter = resource.source === "BuddhistAI starter template";
  const shareUrl = new URL(workflowPath(resource.id), window.location.origin).href;
  const copy = async (kind: "setup" | "link") => {
    if (copying) return;
    setCopied(null);
    setCopyError(null);
    setCopying(kind);
    let timeout: number | undefined;
    try {
      if (!navigator.clipboard?.writeText)
        throw new Error("Clipboard unavailable");
      await Promise.race([
        navigator.clipboard.writeText(
          kind === "link" ? shareUrl : workflowMarkdown(resource),
        ),
        new Promise<never>((_, reject) => {
          timeout = window.setTimeout(
            () => reject(new Error("Clipboard timed out")),
            2000,
          );
        }),
      ]);
      setCopied(kind);
    } catch {
      setCopyError({
        kind,
        message:
          kind === "link"
            ? "Copying is unavailable in this browser. Open the workflow link below, then copy its address."
            : "Copying is unavailable in this browser. Use Download .md to keep the complete workflow.",
      });
    } finally {
      window.clearTimeout(timeout);
      setCopying(null);
    }
  };
  const download = () => {
    const url = URL.createObjectURL(
      new Blob([workflowMarkdown(resource)], {
        type: "text/markdown;charset=utf-8",
      }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = workflowFilename(resource.name);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  };
  return (
    <div className="mt-3 space-y-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-neutral-600 dark:text-neutral-300">
        <span className="rounded-full bg-neutral-100 px-2.5 py-1 dark:bg-neutral-800">
          {isStarter ? "Starter workflow" : "Community workflow"}
        </span>
        <span>{taskLabel(workflow.task)}</span>
        <span>
          {platformLanguageName(workflow.input_language)}
          {workflow.output_language !== workflow.input_language
            ? ` → ${platformLanguageName(workflow.output_language)}`
            : ""}
        </span>
      </div>
      <details
        open={expanded}
        className="rounded-lg border border-neutral-200 p-3.5 dark:border-neutral-700"
      >
        <summary className="cursor-pointer text-sm font-semibold text-primary-700 dark:text-primary-300">
          View workflow
        </summary>
        <div className="mt-4 space-y-5 text-sm leading-6">
          <p className="text-neutral-600 dark:text-neutral-400">
            {isStarter
              ? "BuddhistAI starter template; not evaluated. Adapt these instructions and have a knowledgeable person review the results."
              : "Shared by a contributor; this setup has not been independently verified."}
          </p>
          <div>
            <h4 className="font-semibold">Models</h4>
            <p className="mt-1 break-words text-neutral-600 dark:text-neutral-300">
              {workflow.model_ids.length
                ? workflow.model_ids.join(" · ")
                : "Model-independent or not specified"}
            </p>
          </div>
          <div>
            <h4 className="font-semibold">Steps</h4>
            <ol className="mt-2 list-decimal space-y-3 pl-5">
              {workflow.steps.map((step, index) => (
                <li
                  key={index}
                  className="whitespace-pre-wrap break-words pl-1 text-neutral-700 dark:text-neutral-300"
                >
                  {step}
                </li>
              ))}
            </ol>
          </div>
          {workflow.prompt && (
            <div>
              <h4 className="font-semibold">Prompt</h4>
              <pre className="mt-2 max-h-96 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-neutral-50 p-3 font-mono text-xs leading-6 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200">
                {workflow.prompt}
              </pre>
            </div>
          )}
          {workflow.skill_urls.some((url) => safeExternalUrl(url)) && (
            <div>
              <h4 className="font-semibold">Skills</h4>
              <ul className="mt-1 space-y-2">
                {workflow.skill_urls.map(
                  (url) =>
                    safeExternalUrl(url) && (
                      <li key={url}>
                        <a
                          href={safeExternalUrl(url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 break-all text-primary-700 hover:underline dark:text-primary-300"
                        >
                          {url}
                          <ExternalLink
                            className="size-3.5 shrink-0"
                            aria-label="opens in a new tab"
                          />
                        </a>
                      </li>
                    ),
                )}
              </ul>
            </div>
          )}
          {workflow.notes && (
            <div>
              <h4 className="font-semibold">Limitations and notes</h4>
              <p className="mt-1 whitespace-pre-wrap break-words text-neutral-600 dark:text-neutral-300">
                {workflow.notes}
              </p>
            </div>
          )}
          {resource.evidence && (
            <div className="rounded-lg bg-neutral-50 p-3 dark:bg-neutral-800">
              <Link
                to={`/${resource.evidence.has_results ? "leaderboards" : "evaluate"}?evaluation=${encodeURIComponent(resource.evidence.evaluation_id)}`}
                className="font-medium text-primary-700 hover:underline dark:text-primary-300"
              >
                {resource.evidence.has_results
                  ? "View available results"
                  : "Evaluation details"}
                : {resource.evidence.name}
              </Link>
              <p className="mt-1 text-neutral-600 dark:text-neutral-400">
                The author supplied this link. Check that the evaluation uses
                the same setup before applying its results here.
              </p>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void copy("setup")}
              disabled={copying !== null}
              aria-busy={copying === "setup"}
              className={formStyles.secondary}
            >
              <Copy className="size-4" aria-hidden />
              {copying === "setup" ? "Copying…" : "Copy setup"}
            </button>
            <button
              type="button"
              onClick={download}
              className={formStyles.secondary}
            >
              <Download className="size-4" aria-hidden />
              Download .md
            </button>
            {shareable && (
              <button
                type="button"
                onClick={() => void copy("link")}
                disabled={copying !== null}
                aria-busy={copying === "link"}
                className={formStyles.secondary}
              >
                <LinkIcon className="size-4" aria-hidden />
                {copying === "link" ? "Copying…" : "Copy link"}
              </button>
            )}
          </div>
          {copying && (
            <p
              role="status"
              className="text-sm text-neutral-600 dark:text-neutral-400"
            >
              {copying === "link"
                ? "Copying workflow link…"
                : "Copying complete workflow…"}
            </p>
          )}
          <FormFeedback
            error={copyError?.message}
            success={
              copied === "link"
                ? "Workflow link copied."
                : copied === "setup"
                  ? "Complete workflow copied."
                  : undefined
            }
          />
          {shareable && copyError?.kind === "link" && (
            <div className="space-y-2">
              <label className="block text-sm font-medium">
                Workflow link
                <input
                  type="url"
                  readOnly
                  value={shareUrl}
                  onFocus={(event) => event.currentTarget.select()}
                  className={`${formStyles.input} mt-1 font-normal`}
                />
              </label>
              <Link
                to={workflowPath(resource.id)}
                className="text-primary-700 hover:underline dark:text-primary-300"
              >
                Open this workflow
              </Link>
            </div>
          )}
        </div>
      </details>
    </div>
  );
}
