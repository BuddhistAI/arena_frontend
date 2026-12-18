import { useState, type ReactNode } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Clock,
  Equal,
  Loader2,
  Maximize2,
  MessageSquareText,
  SkipForward,
  ThumbsDown,
  Trophy,
  XCircle,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { formatUtc } from "../../utils/arena";
import type { ArenaUsage } from "../../types/arenaUsage";
import type { BattleAdminView, ResponseNote, ResponseVersion, ScriptRun } from "../../types/battle";
import ArenaStatusBadge from "../ArenaStatusBadge";
import ExpandedResponse, { TIBETAN } from "../ExpandedResponse";
import NotedResponse from "../responseNotes/NotedResponse";
import { totalCost, verdictOf, winnerOf, type Verdict } from "./verdict";

type Side = "a" | "b";
// Which version of the answers is shown: the Tibetan translation, the
// models' English, or both one above the other.
type Language = "bo" | "en" | "both";

const BANNER: Record<Verdict, { icon: typeof Trophy; className: string }> = {
  a: { icon: Trophy, className: "border-green-200 bg-green-50 text-green-900 dark:border-green-900 dark:bg-green-950/40 dark:text-green-200" },
  b: { icon: Trophy, className: "border-green-200 bg-green-50 text-green-900 dark:border-green-900 dark:bg-green-950/40 dark:text-green-200" },
  draw: { icon: Equal, className: "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200" },
  both_worst: { icon: ThumbsDown, className: "border-red-200 bg-red-50 text-red-900 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200" },
  skipped: { icon: SkipForward, className: "border-neutral-200 bg-neutral-50 text-neutral-800 dark:border-neutral-700 dark:bg-neutral-900/40 dark:text-neutral-200" },
  awaiting: { icon: Clock, className: "border-blue-200 bg-blue-50 text-blue-900 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200" },
  generating: { icon: Loader2, className: "border-blue-200 bg-blue-50 text-blue-900 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200" },
  failed: { icon: XCircle, className: "border-red-200 bg-red-50 text-red-900 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200" },
};

const sectionLabel = "text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400";

// A block of a model's text, rendered as markdown with the evaluator's notes
// on it, and a button to read it full screen.
const TextBlock = ({
  label,
  title,
  text,
  ...noted
}: {
  label?: string;
  title: string;
  text: string;
  side: Side;
  version: ResponseVersion;
  segmented: boolean;
  notes: ResponseNote[];
}) => {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const tibetan = TIBETAN.test(text);
  const responseLabel = t(noted.side === "a" ? "arena.battlePage.responseA" : "arena.battlePage.responseB");
  return (
    <div className="min-w-0">
      <div className="flex items-center justify-between gap-2 mb-1">
        {label ? <h5 className={sectionLabel}>{label}</h5> : <span />}
        <button
          type="button"
          onClick={() => setExpanded(true)}
          aria-label={t("arena.battlePage.expand", { label: title })}
          title={t("arena.battlePage.expand", { label: title })}
          className="p-1 rounded-md text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-700"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
      </div>
      <NotedResponse
        {...noted}
        label={responseLabel}
        text={text}
        className={`max-h-[30rem] overflow-y-auto pr-1 ${tibetan ? "font-bo text-[1.05rem] leading-loose" : "text-sm"}`}
        listClassName="mt-3 border-t border-neutral-200 dark:border-neutral-700 pt-3"
      />
      {expanded && (
        <ExpandedResponse label={title} output={text} onClose={() => setExpanded(false)}>
          <NotedResponse
            {...noted}
            label={responseLabel}
            text={text}
            className={`min-h-0 overflow-y-auto px-6 py-5 ${tibetan ? "font-bo text-lg leading-loose" : ""}`}
            listClassName="shrink-0 border-t border-neutral-200 dark:border-neutral-700 px-6 py-4"
          />
        </ExpandedResponse>
      )}
    </div>
  );
};

const UsageLine = ({ usage }: { usage: ArenaUsage | null }) => {
  const { t, i18n } = useTranslation();
  if (usage === null) {
    return <p className="text-xs text-neutral-500">{t("arenaBattles.noUsage")}</p>;
  }
  return (
    <p className="text-xs text-neutral-500 dark:text-neutral-400">
      {t("arenaBattles.usage", {
        prompt: usage.prompt_tokens.toLocaleString(i18n.language),
        completion: usage.completion_tokens.toLocaleString(i18n.language),
        cost: Number(usage.cost_usd).toFixed(4),
      })}
      <br />
      {t("arena.servedBy", { model: usage.served_model, provider: usage.provider })}
    </p>
  );
};

// What a model ran while it wrote its answer.
const ScriptRuns = ({ runs }: { runs: ScriptRun[] }) => {
  const { t } = useTranslation();
  if (!runs.length) return <p className="text-xs text-neutral-500 dark:text-neutral-400">{t("arenaBattles.noScriptRuns")}</p>;
  const block = "mt-1 max-h-48 overflow-auto whitespace-pre-wrap rounded-lg bg-neutral-50 p-2 text-xs [overflow-wrap:anywhere] dark:bg-neutral-900";
  return (
    <details className="text-sm">
      <summary className="cursor-pointer font-medium">{t("arenaBattles.scriptRuns", { count: runs.length })}</summary>
      <ol className="mt-2 space-y-3">
        {runs.map((run, index) => (
          <li key={index} className="min-w-0">
            <p className="text-xs [overflow-wrap:anywhere]">
              <span className="font-mono">{run.script}</span>{" · "}
              {run.refused ? t("arenaBattles.scriptRefused", { reason: run.refused })
                : run.timed_out ? t("arenaBattles.scriptTimedOut")
                : t("arenaBattles.scriptExit", { code: run.exit_code })}
            </p>
            {([["scriptInput", run.input], ["scriptOutput", run.stdout], ["scriptErrors", run.stderr]] as const).map(
              ([label, text]) => text && (
                <div key={label} className="mt-1">
                  <p className={sectionLabel}>{t(`arenaBattles.${label}`)}</p>
                  <pre className={block}>{text}</pre>
                </div>
              ))}
          </li>
        ))}
      </ol>
    </details>
  );
};

// One model's response: its name, whether the evaluator chose it, its
// answer in the chosen language, and what the call used.
const ResponsePanel = ({
  battle,
  side,
  language,
  segmented,
}: {
  battle: BattleAdminView;
  side: Side;
  language: Language;
  segmented: boolean;
}) => {
  const { t } = useTranslation();
  const model = side === "a" ? battle.model_a : battle.model_b;
  const english = side === "a" ? battle.output_a : battle.output_b;
  const tibetan = side === "a" ? battle.output_a_translated : battle.output_b_translated;
  const usage = side === "a" ? battle.usage_a : battle.usage_b;
  // Where each side has its own skill, the raw model beside it has no scripts.
  const runs = model?.configuration && model.configuration.script_calls === undefined
    ? null : side === "a" ? battle.script_runs_a : battle.script_runs_b;
  const sideLabel = t(side === "a" ? "arena.modelA" : "arena.modelB");
  const title = `${sideLabel}: ${model?.display_name ?? "?"}`;
  const winner = winnerOf(battle);
  const verdict = verdictOf(battle);
  const translated = battle.source_text !== null;
  const noted = { side, segmented, notes: battle.response_notes ?? [] };

  let frame = "border-neutral-200 dark:border-neutral-700";
  let badge: ReactNode = null;
  if (winner === side) {
    frame = "border-green-500 ring-1 ring-green-500 dark:border-green-600 dark:ring-green-600";
    badge = (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-green-600 text-white">
        <Trophy aria-hidden className="w-3.5 h-3.5" />
        {t("arenaBattles.chosen")}
      </span>
    );
  } else if (verdict === "both_worst") {
    frame = "border-red-300 dark:border-red-900";
    badge = (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300">
        <ThumbsDown aria-hidden className="w-3.5 h-3.5" />
        {t("arenaBattles.ratedBad")}
      </span>
    );
  } else if (verdict === "draw") {
    frame = "border-amber-300 dark:border-amber-800";
    badge = (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
        <Equal aria-hidden className="w-3.5 h-3.5" />
        {t("arenaBattles.verdict.draw")}
      </span>
    );
  }

  const tibetanBody = (withLabel: boolean) =>
    tibetan !== null ? (
      <TextBlock
        label={withLabel ? t("arenaBattles.outputTibetan") : undefined}
        title={`${title} (${t("arena.battlePage.tibetan")})`}
        text={tibetan}
        version="translated"
        {...noted}
      />
    ) : (
      <div>
        {withLabel && <h5 className={`${sectionLabel} mb-1`}>{t("arenaBattles.outputTibetan")}</h5>}
        <p className="flex items-center gap-2 text-sm italic text-neutral-500">
          {battle.output_translation === "pending" && <Loader2 className="w-4 h-4 animate-spin" />}
          {battle.output_translation === "pending"
            ? t("arenaBattles.translationPending")
            : t("arenaBattles.translationFailed")}
        </p>
      </div>
    );

  let body: ReactNode;
  if (english === null) {
    body = <p className="text-sm italic text-neutral-500">{t("arenaBattles.noOutput")}</p>;
  } else if (!translated || language === "en") {
    body = (
      <TextBlock
        label={translated ? t("arenaBattles.outputEnglish") : undefined}
        title={translated ? `${title} (${t("arena.battlePage.english")})` : title}
        text={english}
        version="original"
        {...noted}
      />
    );
  } else if (language === "bo") {
    body = tibetanBody(true);
  } else {
    body = (
      <div className="space-y-4">
        {tibetanBody(true)}
        <div className="border-t border-neutral-200 dark:border-neutral-700 pt-3">
          <TextBlock
            label={t("arenaBattles.outputEnglish")}
            title={`${title} (${t("arena.battlePage.english")})`}
            text={english}
            version="original"
            {...noted}
          />
        </div>
      </div>
    );
  }

  return (
    <section className={`flex flex-col min-w-0 rounded-xl border bg-white dark:bg-neutral-800 ${frame}`}>
      <header className="flex items-start justify-between gap-2 px-4 pt-3 pb-2 border-b border-neutral-100 dark:border-neutral-700/60">
        <div className="min-w-0">
          <p className={sectionLabel}>{sideLabel}</p>
          <h4 className="font-semibold text-neutral-900 dark:text-neutral-100 truncate">
            {model?.display_name ?? "?"}
          </h4>
          {model && <p className="text-xs font-mono text-neutral-500 truncate">{model.id}</p>}
        </div>
        {badge}
      </header>
      <div className="flex-1 px-4 py-3">{body}</div>
      <footer className="space-y-2 px-4 py-2 border-t border-neutral-100 dark:border-neutral-700/60">
        {runs && <ScriptRuns runs={runs} />}
        <UsageLine usage={usage} />
      </footer>
    </section>
  );
};

// One Battle as an admin reviews it: the Verdict up top (with the
// evaluator's note), the question, then both responses side by side with
// the chosen one marked. Previous / Next step through the filtered list;
// onBack (narrow screens) returns to it.
const BattleDetail = ({
  battle,
  segmented = false,
  evaluator,
  position,
  count,
  onPrevious,
  onNext,
  onBack,
}: {
  battle: BattleAdminView;
  // Whether its responses are segmentations, shown segment by segment.
  segmented?: boolean;
  evaluator: string;
  position: number;
  count: number;
  onPrevious: (() => void) | null;
  onNext: (() => void) | null;
  onBack: () => void;
}) => {
  const { t } = useTranslation();
  const verdict = verdictOf(battle);
  const translated = battle.source_text !== null;
  const [language, setLanguage] = useState<Language>("bo");
  // Whether there is (or soon will be) a Tibetan translation to show; where
  // it failed or never started (e.g. a failed Battle), English instead.
  const hasTibetan = battle.output_translation === "done" || battle.output_translation === "pending";
  const shownLanguage: Language = translated && !hasTibetan ? "en" : language;
  const banner = BANNER[verdict];
  const BannerIcon = banner.icon;
  const chosen = winnerOf(battle);
  const chosenModel = chosen === "a" ? battle.model_a : chosen === "b" ? battle.model_b : null;
  const question = battle.source_text ?? battle.input_text;

  const navButton =
    "inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-sm border border-neutral-300 dark:border-neutral-600 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-700 disabled:opacity-40 disabled:hover:bg-transparent";

  return (
    <article className="space-y-5" aria-labelledby={`battle-${battle.id}-title`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button type="button" onClick={onBack} className={`${navButton} lg:hidden`}>
          <ArrowLeft className="w-4 h-4" />
          {t("arenaBattles.backToList")}
        </button>
        <div className="flex items-center gap-2">
          <h2
            id={`battle-${battle.id}-title`}
            className="text-lg font-semibold text-neutral-900 dark:text-neutral-100"
          >
            {battle.question_number !== null
              ? t("arenaBattles.questionNumber", { number: battle.question_number })
              : t("arenaBattles.typedInput")}
          </h2>
          <ArenaStatusBadge status={battle.status} />
        </div>
        <div className="flex items-center gap-2 ml-auto">
          <span className="text-sm text-neutral-500 dark:text-neutral-400 tabular-nums">
            {t("arenaBattles.position", { position, count })}
          </span>
          <button
            type="button"
            onClick={onPrevious ?? undefined}
            disabled={!onPrevious}
            className={navButton}
            title={t("arenaBattles.previousHint")}
          >
            <ChevronLeft className="w-4 h-4" />
            <span className="hidden sm:inline">{t("arenaBattles.previous")}</span>
          </button>
          <button
            type="button"
            onClick={onNext ?? undefined}
            disabled={!onNext}
            className={navButton}
            title={t("arenaBattles.nextHint")}
          >
            <span className="hidden sm:inline">{t("arenaBattles.next")}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className={`rounded-xl border p-4 ${banner.className}`}>
        <div className="flex items-start gap-3">
          <BannerIcon
            aria-hidden
            className={`w-6 h-6 shrink-0 mt-0.5 ${verdict === "generating" ? "animate-spin" : ""}`}
          />
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-base font-semibold">
              {t(`arenaBattles.banner.${verdict}`, { model: chosenModel?.display_name ?? "?" })}
            </p>
            <p className="text-sm opacity-80">
              {t("arenaBattles.evaluatedBy", { name: evaluator })}
              {" · "}
              {formatUtc(battle.voted_at ?? battle.created_at, { dateStyle: "medium", timeStyle: "short" })}
              {" · "}
              {t("arenaBattles.totalCost", { cost: totalCost(battle).toFixed(4) })}
            </p>
            {battle.error_message && (
              <p className="text-sm font-medium">{t("arenaBattles.error", { error: battle.error_message })}</p>
            )}
          </div>
        </div>
        {battle.note && (
          <div className="mt-3 rounded-lg bg-white/70 dark:bg-neutral-900/50 p-3 text-neutral-800 dark:text-neutral-100">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400 mb-1">
              <MessageSquareText aria-hidden className="w-4 h-4" />
              {t("arenaBattles.note")}
            </p>
            <p
              lang={TIBETAN.test(battle.note) ? "bo" : undefined}
              className={`whitespace-pre-wrap ${TIBETAN.test(battle.note) ? "font-bo leading-loose" : "text-sm"}`}
            >
              {battle.note}
            </p>
          </div>
        )}
      </div>

      <section className="rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 p-4 space-y-3">
        <h3 className={sectionLabel}>
          {translated ? t("arenaBattles.questionTibetan") : t("arenaBattles.input")}
        </h3>
        <p
          lang={TIBETAN.test(question) ? "bo" : undefined}
          className={`whitespace-pre-wrap text-neutral-900 dark:text-neutral-100 ${
            TIBETAN.test(question) ? "font-bo text-lg leading-loose" : ""
          }`}
        >
          {question}
        </p>
        {translated && (
          <details className="group border-t border-neutral-100 dark:border-neutral-700 pt-2">
            <summary className="cursor-pointer text-sm text-blue-700 dark:text-blue-400 select-none">
              {t("arenaBattles.questionEnglish")}
            </summary>
            <p className="mt-2 whitespace-pre-wrap text-sm text-neutral-700 dark:text-neutral-300">
              {battle.input_text}
            </p>
          </details>
        )}
      </section>

      {battle.output_translation_error && (
        <p
          role="alert"
          className="flex items-start gap-2 text-sm text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 rounded-lg p-3"
        >
          <AlertTriangle aria-hidden className="w-4 h-4 shrink-0 mt-0.5" />
          {t("arenaBattles.translationError", { error: battle.output_translation_error })}
        </p>
      )}

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className={sectionLabel}>{t("arenaBattles.responses")}</h3>
          {translated && (
            <div
              role="group"
              aria-label={t("arena.battlePage.language")}
              className="inline-flex rounded-lg border border-neutral-300 dark:border-neutral-600 p-0.5 text-sm"
            >
              {(
                [
                  ["bo", t("arena.battlePage.tibetan")],
                  ["en", t("arena.battlePage.english")],
                  ["both", t("arenaBattles.both")],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={shownLanguage === value}
                  disabled={value !== "en" && !hasTibetan}
                  onClick={() => setLanguage(value)}
                  className={`px-3 py-1 rounded-md font-medium disabled:opacity-40 ${
                    shownLanguage === value
                      ? "bg-blue-600 text-white"
                      : "text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-700"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="grid gap-4 2xl:grid-cols-2">
          <ResponsePanel battle={battle} side="a" language={shownLanguage} segmented={segmented} />
          <ResponsePanel battle={battle} side="b" language={shownLanguage} segmented={segmented} />
        </div>
      </div>

      <dl className="grid gap-x-4 gap-y-1 sm:grid-cols-[auto_1fr] text-xs text-neutral-500 dark:text-neutral-400">
        <dt>{t("arenaBattles.battleId")}</dt>
        <dd className="font-mono break-all">{battle.id}</dd>
        <dt>{t("arenaBattles.userId")}</dt>
        <dd className="font-mono break-all">{battle.user_id}</dd>
        <dt>{t("arenaBattles.startedAt")}</dt>
        <dd>{formatUtc(battle.created_at, { dateStyle: "medium", timeStyle: "medium" })}</dd>
      </dl>
    </article>
  );
};

export default BattleDetail;
