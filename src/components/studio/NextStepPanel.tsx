import { useEffect, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import {
  BarChart3,
  Check,
  Circle,
  Copy,
  Globe2,
  LoaderCircle,
  LockKeyhole,
  Settings2,
  Scale,
  UserPlus,
} from "lucide-react";
import type { ManagedEvaluation } from "../../types/contributions";
import { programOnly } from "../platform/platformUtils";
import { formStyles } from "./formUtils";
import { resultsMethod, type NextStep } from "./nextStep";
import { LetAIsAnswer } from "./LetAIsAnswer";
import { GradingProgress } from "../platform/TestRows";

/** Copies a link, and says so; where copying is refused the link shows instead. */
function CopyLinkButton({ url, label, primary }: { url: string; label: string; primary: boolean }) {
  const { t } = useTranslation();
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  useEffect(() => {
    if (state !== "copied") return;
    const timer = window.setTimeout(() => setState("idle"), 2500);
    return () => window.clearTimeout(timer);
  }, [state]);
  return (
    <>
      <button
        type="button"
        className={primary ? formStyles.primary : formStyles.secondary}
        onClick={() => {
          const copy = navigator.clipboard?.writeText(url);
          if (!copy) return setState("failed");
          copy.then(() => setState("copied"), () => setState("failed"));
        }}
      >
        {state === "copied" ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
        {state === "copied" ? t("studio.nextStep.copied") : label}
      </button>
      <span role="status" className="sr-only">{state === "copied" ? t("studio.nextStep.copied") : ""}</span>
      {state === "failed" && (
        <input
          readOnly
          aria-label={label}
          value={url}
          onFocus={(event) => event.target.select()}
          className={`${formStyles.input} basis-full !text-xs`}
        />
      )}
    </>
  );
}

/**
 * The top of an evaluation's page: where it stands, in one sentence, and the
 * one button that moves it on. Everything else is a tab away.
 */
export function NextStepPanel({
  evaluation,
  step,
  onTab,
  onPublish,
  publishing,
  disabled,
}: {
  evaluation: ManagedEvaluation;
  step: NextStep;
  onTab: (action: string) => void;
  onPublish: () => void;
  publishing: boolean;
  /** Unsaved setup changes: nothing here may run until they are saved. */
  disabled: boolean;
}) {
  const { t } = useTranslation();
  const team = evaluation.participant_access === "team";
  const results = `/leaderboards?evaluation=${encodeURIComponent(evaluation.id)}&method=${resultsMethod(evaluation)}`;
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  const votingLink = evaluation.arena_id ? `${origin}/arena?arena=${evaluation.arena_id}` : null;
  // Before the first answers there is nothing to see.
  const hasResults = [evaluation, ...evaluation.method_results ?? []].some(({ result_summary: summary }) => summary?.has_results);
  const viewResults = evaluation.can_view_results && (
    <Link to={results} className={formStyles.secondary}>
      <BarChart3 className="size-4" aria-hidden />
      {t("studio.nextStep.viewResults")}
    </Link>
  );
  const earlierResults = hasResults && viewResults;
  const voteNow = votingLink && (
    <Link to={`/arena?arena=${evaluation.arena_id}`} className={formStyles.secondary}>
      <Scale className="size-4" aria-hidden />
      {t("studio.nextStep.voteNow")}
    </Link>
  );
  const inviteReviewers = (primary: boolean) => (
    <button type="button" className={primary ? formStyles.primary : formStyles.secondary} onClick={() => onTab("team")}>
      <UserPlus className="size-4" aria-hidden />
      {t(programOnly(evaluation) ? "studio.nextStep.inviteBuilders" : "studio.nextStep.inviteReviewers")}
    </button>
  );

  let eyebrow: string;
  let headline: string;
  let detail: ReactNode = null;
  let actions: ReactNode;
  switch (step.kind) {
    case "setup":
      eyebrow = t("studio.status.draft");
      headline = t("studio.nextStep.setup.title");
      detail = (
        <ul className="mt-2 space-y-1.5 text-sm text-neutral-700 dark:text-neutral-300">
          {step.needs.map((need) => (
            <li key={need} className="flex items-start gap-2">
              <Circle className="mt-1 size-3.5 shrink-0 text-neutral-400" aria-hidden />
              {need}
            </li>
          ))}
        </ul>
      );
      actions = (
        <>
          <button type="button" className={formStyles.primary} onClick={() => onTab("manage")}>
            <Settings2 className="size-4" aria-hidden />
            {t("studio.overview.continueSetup")}
          </button>
        </>
      );
      break;
    case "publish":
      eyebrow = t("studio.status.draft");
      headline = t("studio.nextStep.publish.title");
      detail = <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
        {team ? t("studio.nextStep.publish.team") : t("studio.nextStep.publish.open")}
      </p>;
      actions = (
        <>
          <button type="button" onClick={onPublish} disabled={publishing} className={formStyles.primary}>
            {publishing ? <LoaderCircle className="size-4 animate-spin" aria-hidden />
              : team ? <LockKeyhole className="size-4" aria-hidden /> : <Globe2 className="size-4" aria-hidden />}
            {t(evaluation.methods.includes("script") ? "papers.answers.openForAnswers" : "papers.answers.startTest")}
          </button>
          {team && inviteReviewers(false)}
        </>
      );
      break;
    case "votes": {
      eyebrow = t("platform.status.votingOpen");
      headline = t("studio.nextStep.votes.title", { count: step.votes });
      const { least, target } = step;
      detail = evaluation.shared_answers ? <div className="mt-2 text-sm"><GradingProgress test={{ ...evaluation, status: "published" }} /></div> : target != null && least != null && (
        <div className="mt-2 max-w-sm">
          <div
            role="progressbar"
            aria-label={t("studio.nextStep.votes.progress", { least, count: target })}
            aria-valuemin={0}
            aria-valuemax={target}
            aria-valuenow={Math.min(least, target)}
            className="h-1.5 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-700"
          >
            <span className="block h-full rounded-full bg-primary-500" style={{ width: `${Math.min(100, (least / target) * 100)}%` }} />
          </div>
          <p className="mt-1.5 text-sm text-neutral-600 dark:text-neutral-400">
            {t("studio.nextStep.votes.progress", { least, count: target })}
          </p>
        </div>
      );
      actions = (
        <>
          {team ? inviteReviewers(true) : votingLink && (
            <CopyLinkButton url={votingLink} label={t("studio.nextStep.copyVotingLink")} primary />
          )}
          {voteNow}
          {viewResults}
        </>
      );
      break;
    }
    case "aiRun":
      eyebrow = t("studio.status.published");
      headline = t("papers.answers.title");
      detail = (
        <>
          <p className="mb-3 mt-1 text-sm leading-6 text-neutral-700 dark:text-neutral-300">{t(evaluation.shared_answers ? "papers.answers.textBoth" : "papers.answers.text")}</p>
          <LetAIsAnswer evaluation={evaluation} onSettings={() => onTab("run")} />
        </>
      );
      actions = (evaluation.shared_answers && team || earlierResults) && (
        <>
          {evaluation.shared_answers && team && inviteReviewers(false)}
          {earlierResults}
        </>
      );
      break;
    case "submissions":
      eyebrow = t("studio.status.published");
      headline = t("studio.nextStep.submissions.title");
      actions = (
        <>
          {evaluation.benchmark_id && (
            <CopyLinkButton
              url={`${origin}/submit/${encodeURIComponent(evaluation.benchmark_id)}`}
              label={t("studio.nextStep.copySubmissionLink")}
              primary
            />
          )}
          {team && inviteReviewers(false)}
          {viewResults}
        </>
      );
      break;
    case "results":
      eyebrow = t("studio.nextStep.results.eyebrow");
      headline = t("studio.nextStep.results.title");
      detail = evaluation.shared_answers && <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">{t("papers.answers.twoResults")}</p>;
      actions = (
        <>
          {evaluation.can_view_results && (
            <Link to={results} className={formStyles.primary}>
              <BarChart3 className="size-4" aria-hidden />
              {t("studio.nextStep.viewResults")}
            </Link>
          )}
          {voteNow}
        </>
      );
      break;
    case "closed":
      eyebrow = t("studio.status.archived");
      headline = t("studio.nextStep.closed.title");
      actions = evaluation.can_view_results && (
        <Link to={results} className={formStyles.primary}>
          <BarChart3 className="size-4" aria-hidden />
          {t("studio.nextStep.viewResults")}
        </Link>
      );
      break;
  }

  return (
    <section
      aria-labelledby="next-step-title"
      className="mb-6 flex flex-col gap-4 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm xl:flex-row xl:items-center xl:justify-between dark:border-neutral-700 dark:bg-neutral-900"
    >
      <div className="min-w-0">
        <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">{eyebrow}</p>
        <h2 id="next-step-title" className="mt-0.5 text-lg font-semibold leading-snug">{headline}</h2>
        {detail}
      </div>
      {!disabled && actions && (
        <div className="flex flex-wrap items-center gap-2 xl:shrink-0 xl:justify-end">{actions}</div>
      )}
    </section>
  );
}
