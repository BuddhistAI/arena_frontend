import { useEffect, useState } from "react";
import { Loader2, Maximize2, SkipForward, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useBattle } from "../hooks/useBattles";
import BattleReveal from "./BattleReveal";
import BattleVoting from "./BattleVoting";
import FailedBattle from "./FailedBattle";
import MarkdownText from "./MarkdownText";
import { Landscape, TINTS } from "./ArenaChallengeGrid";
import type { ArenaChallengeType } from "../types/arenaChallenge";

// Tibetan script anywhere in the text: set it in the Tibetan typeface.
const TIBETAN = /[ༀ-࿿]/;

const Placeholder = () => (
  <div aria-hidden className="space-y-2 animate-pulse">
    <div className="h-3 rounded bg-neutral-200 dark:bg-neutral-700 w-11/12" />
    <div className="h-3 rounded bg-neutral-200 dark:bg-neutral-700 w-9/12" />
    <div className="h-3 rounded bg-neutral-200 dark:bg-neutral-700 w-10/12" />
  </div>
);

// One full-screen response, closed with Escape or ×.
const ExpandedResponse = ({
  label,
  output,
  onClose,
}: {
  label: string;
  output: string;
  onClose: () => void;
}) => {
  const { t } = useTranslation();
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/40 p-4"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className="w-full max-w-4xl max-h-[90dvh] flex flex-col rounded-2xl bg-white dark:bg-neutral-800 shadow-xl"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200 dark:border-neutral-700">
          <h2 className="font-serif text-xl text-neutral-900 dark:text-neutral-100">{label}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("arena.battlePage.close")}
            className="p-1 rounded-md text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div
          className={`overflow-y-auto px-6 py-5 ${TIBETAN.test(output) ? "font-bo text-lg leading-loose" : ""}`}
        >
          <MarkdownText text={output} />
        </div>
      </div>
    </div>
  );
};

// One side's response, with an expand button once it is there.
const ResponseCard = ({
  label,
  output,
  waiting,
}: {
  label: string;
  output: string | null;
  // Shown with the placeholder while the output is on its way.
  waiting?: string;
}) => {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  return (
    <section className="flex flex-col rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 shadow-sm">
      <div className="flex items-center justify-between px-5 pt-4 pb-2">
        <h3 className="font-serif text-lg text-neutral-900 dark:text-neutral-100">{label}</h3>
        {output !== null && (
          <button
            type="button"
            onClick={() => setExpanded(true)}
            aria-label={t("arena.battlePage.expand", { label })}
            title={t("arena.battlePage.expand", { label })}
            className="p-1.5 rounded-md text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-700"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        )}
      </div>
      <div
        className={`px-5 pb-5 max-h-[28rem] overflow-y-auto ${
          output && TIBETAN.test(output) ? "font-bo text-lg leading-loose" : ""
        }`}
      >
        {output === null ? (
          <div className="space-y-3">
            {waiting && (
              <p className="flex items-center gap-2 text-sm text-neutral-500 dark:text-neutral-400 font-sans">
                <Loader2 className="w-4 h-4 animate-spin" />
                {waiting}
              </p>
            )}
            <Placeholder />
          </div>
        ) : (
          <MarkdownText text={output} />
        )}
      </div>
      {expanded && output !== null && (
        <ExpandedResponse label={label} output={output} onClose={() => setExpanded(false)} />
      )}
    </section>
  );
};

interface BattleViewProps {
  battleId: string;
  // The Arena Challenge's name and language pair, shown on the banner.
  arenaChallengeLabel: string | null;
  // Its type, which words the Battle: translations, or answers.
  arenaChallengeType: ArenaChallengeType;
  // Whether it has preset questions: a Skip then starts the next one.
  presetQuestions: boolean;
  onStarted: (battleId: string) => void;
}

// One Battle, as its starter sees it: the question on a tinted banner, then
// Response A and Response B side by side (each can be expanded), then
// "Which response is better?" with the four Votes, a note and Skip. While
// it generates (polled every 2 seconds) both sides show a placeholder and
// only the note and Skip work; once voted, which model was A and which was
// B. A skipped Battle shrinks to its banner. A Failed Battle offers to start
// another; onStarted gets the new Battle's id.
const BattleView = ({
  battleId,
  arenaChallengeLabel,
  arenaChallengeType,
  presetQuestions,
  onStarted,
}: BattleViewProps) => {
  const { t } = useTranslation();
  const battle = useBattle(battleId);
  // Which language the answers are shown in, where they were translated
  // back: the source text's (Tibetan) by default, or the English originals.
  const [showEnglish, setShowEnglish] = useState(false);

  if (battle.isError) {
    return (
      <p role="alert" className="text-sm text-red-600 dark:text-red-400">
        {battle.error.message}
      </p>
    );
  }
  if (battle.data === undefined) {
    return (
      <div role="status" className="flex items-center gap-2 text-neutral-500 dark:text-neutral-400">
        <Loader2 className="w-4 h-4 animate-spin" />
        {t("arena.loadingBattle")}
      </div>
    );
  }

  const data = battle.data;
  // The question as uploaded, where the models were given its English.
  const shownQuestion = data.source_text ?? data.input_text;
  const translated = data.output_translation !== null;
  const inTibetan = translated && !showEnglish && data.output_translation !== "failed";
  const outputOf = (side: "a" | "b") =>
    inTibetan
      ? data[`output_${side}_translated` as const]
      : data[`output_${side}` as const];
  const tint = TINTS[(data.question_number ?? 0) % TINTS.length];
  const banner = (
    <div className="relative overflow-hidden rounded-2xl border border-neutral-200 dark:border-neutral-700">
      <Landscape tint={tint} />
      <div className="relative px-5 py-5 sm:px-7 sm:py-6 sm:pr-40">
        <p
          className="text-xs font-semibold uppercase tracking-[0.14em]"
          style={{ color: tint.accent }}
        >
          {data.question_number !== null
            ? t("arena.battlePage.questionEyebrow", { number: String(data.question_number).padStart(2, "0") })
            : t("arena.battlePage.yourText", { context: arenaChallengeType })}
        </p>
        <p
          className={`mt-2 text-neutral-900 whitespace-pre-wrap ${
            TIBETAN.test(shownQuestion) ? "font-bo text-xl leading-loose" : "font-serif text-xl"
          }`}
        >
          {shownQuestion}
        </p>
        {data.source_text !== null && (
          <div className="mt-3 border-t border-neutral-900/10 pt-2">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
              {t("arena.battlePage.givenInEnglish")}
            </p>
            <p className="mt-0.5 text-sm text-neutral-700 whitespace-pre-wrap">{data.input_text}</p>
          </div>
        )}
        {arenaChallengeLabel && (
          <p className="mt-2 text-xs text-neutral-600">{arenaChallengeLabel}</p>
        )}
      </div>
    </div>
  );

  if (data.status === "skipped") {
    return (
      <article className="space-y-2 opacity-70">
        {banner}
        <p className="flex items-center gap-2 text-sm text-neutral-500 dark:text-neutral-400">
          <SkipForward aria-hidden className="w-4 h-4" />
          {t("arena.skipped")}
        </p>
        {data.note && (
          <p className="text-sm text-neutral-600 dark:text-neutral-300 border-l-2 border-neutral-300 pl-3 whitespace-pre-wrap">
            {data.note}
          </p>
        )}
      </article>
    );
  }

  return (
    <article className="space-y-4">
      {banner}

      {data.status === "failed" ? (
        <FailedBattle battle={data} onStarted={onStarted} />
      ) : (
        <>
          {data.status === "generating" && (
            <p
              role="status"
              className="flex items-center gap-2 text-sm text-neutral-500 dark:text-neutral-400"
            >
              <Loader2 className="w-4 h-4 animate-spin" />
              {t("arena.generating", { context: arenaChallengeType })}
            </p>
          )}
          {translated && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              {data.output_translation === "failed" ? (
                <p className="text-sm text-amber-700 dark:text-amber-400">
                  {t("arena.battlePage.translationFailed")}
                </p>
              ) : (
                <span />
              )}
              <div
                role="group"
                aria-label={t("arena.battlePage.language")}
                className="inline-flex rounded-lg border border-neutral-300 dark:border-neutral-600 p-0.5 text-sm"
              >
                {[
                  { english: false, label: t("arena.battlePage.tibetan") },
                  { english: true, label: t("arena.battlePage.english") },
                ].map((option) => (
                  <button
                    key={option.label}
                    type="button"
                    aria-pressed={showEnglish === option.english}
                    disabled={!option.english && data.output_translation === "failed"}
                    onClick={() => setShowEnglish(option.english)}
                    className={`px-3 py-1 rounded-md font-medium disabled:opacity-40 ${
                      (option.english ? showEnglish || !inTibetan : inTibetan)
                        ? "bg-blue-600 text-white"
                        : "text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-700"
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="grid gap-4 md:grid-cols-2">
            <ResponseCard
              label={t("arena.battlePage.responseA")}
              output={outputOf("a")}
              waiting={inTibetan ? t("arena.battlePage.translatingAnswers") : undefined}
            />
            <ResponseCard
              label={t("arena.battlePage.responseB")}
              output={outputOf("b")}
              waiting={inTibetan ? t("arena.battlePage.translatingAnswers") : undefined}
            />
          </div>
          {(data.status === "ready" || data.status === "generating") && (
            <BattleVoting
              battleId={battleId}
              arenaChallengeId={data.arena_challenge_id}
              arenaChallengeType={arenaChallengeType}
              ready={data.status === "ready"}
              presetQuestions={presetQuestions}
              onStarted={onStarted}
            />
          )}
          {data.status === "voted" && (
            <BattleReveal battle={data} arenaChallengeType={arenaChallengeType} />
          )}
        </>
      )}
    </article>
  );
};

export default BattleView;
