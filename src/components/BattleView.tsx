import { useEffect, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Loader2, Maximize2, SkipForward } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useBattle } from "../hooks/useBattles";
import { checkText } from "../utils/segments";
import BattleReveal from "./BattleReveal";
import BattleVoting from "./BattleVoting";
import ExpandedResponse, { TIBETAN } from "./ExpandedResponse";
import FailedBattle from "./FailedBattle";
import NoAnswerBattle from "./NoAnswerBattle";
import { QuestionDetailsChips } from "./QuestionSource";
import NotedResponse, { type NoteWriting } from "./responseNotes/NotedResponse";
import SkippedNotes from "./responseNotes/SkippedNotes";
import { Landscape, TINTS } from "./Landscape";
import type { ArenaWording } from "../types/arenaChallenge";
import type { ResponseNote, ResponseVersion } from "../types/battle";

const Placeholder = () => (
  <div aria-hidden className="space-y-2 animate-pulse">
    <div className="h-3 rounded bg-neutral-200 dark:bg-neutral-700 w-11/12" />
    <div className="h-3 rounded bg-neutral-200 dark:bg-neutral-700 w-9/12" />
    <div className="h-3 rounded bg-neutral-200 dark:bg-neutral-700 w-10/12" />
  </div>
);

// Whether a segmentation kept its passage's text, and where it first did not.
const KeptText = ({ passage, output }: { passage: string; output: string }) => {
  const { t } = useTranslation();
  const check = checkText(passage, output);
  if (!check) return null;
  if (check.kept)
    return (
      <p className="flex items-center gap-1.5 text-sm text-green-700 dark:text-green-400">
        <CheckCircle2 aria-hidden className="w-4 h-4 shrink-0" />
        {t("arena.battlePage.textKept")}
      </p>
    );
  return (
    <details className="text-sm text-amber-800 dark:text-amber-300">
      <summary className="cursor-pointer font-medium">
        <AlertTriangle aria-hidden className="mr-1.5 inline w-4 h-4 align-text-bottom" />
        {t("arena.battlePage.textChanged")}
      </summary>
      <dl className="mt-1 space-y-1 text-neutral-700 dark:text-neutral-200">
        {([["inPassage", check.expected], ["inResponse", check.found]] as const).map(([label, text]) => (
          <div key={label}>
            <dt className="text-xs">{t(`arena.battlePage.${label}`)}</dt>
            <dd lang="bo" className="font-bo leading-loose [overflow-wrap:anywhere]">{text ? `…${text}…` : "—"}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
};

// One side's response, with an expand button and notes once it is there.
const ResponseCard = ({
  label,
  output,
  side,
  version,
  notes,
  writing,
  waiting,
  passage,
  className = "flex",
}: {
  label: string;
  output: string | null;
  side: "a" | "b";
  version: ResponseVersion;
  notes: ResponseNote[];
  writing: NoteWriting;
  // Shown with the placeholder while the output is on its way.
  waiting?: string;
  // The text to segment, where the response is a segmentation of it.
  passage?: string;
  // Its display: "flex", or hidden on phones while the other side shows.
  className?: string;
}) => {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const hasVisibleOutput = output !== null && output.trim().length > 0;
  const noted = { label, side, version, notes, writing, segmented: passage !== undefined };
  const script = output && TIBETAN.test(output) ? "font-bo leading-loose" : "";
  return (
    <section aria-label={label} className={`${className} flex-col rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 shadow-sm`}>
      <div className="flex items-center justify-between px-5 pt-4 pb-2">
        <h3 className="font-serif text-lg text-neutral-900 dark:text-neutral-100">{label}</h3>
        {hasVisibleOutput && (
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
      {writing.open && hasVisibleOutput && (
        <p className="px-5 -mt-1 pb-2 text-xs text-neutral-500 dark:text-neutral-400">
          {t("arena.responseNote.selectHint")}
        </p>
      )}
      {output === null ? (
        <div className="px-5 pb-5">
          <div className="space-y-3">
            {waiting && (
              <p className="flex items-center gap-2 text-sm text-neutral-500 dark:text-neutral-400 font-sans">
                <Loader2 className="w-4 h-4 animate-spin" />
                {waiting}
              </p>
            )}
            <Placeholder />
          </div>
        </div>
      ) : !hasVisibleOutput ? (
        <div className="px-5 pb-5">
          <div role="note" className="space-y-1 text-sm text-neutral-600 dark:text-neutral-300">
            <p className="font-medium">{t("arena.battlePage.noVisibleAnswer")}</p>
            <p>{t("arena.battlePage.noVisibleAnswerHint")}</p>
          </div>
        </div>
      ) : (
        <>
          {passage !== undefined && (
            <div className="px-5 pb-2">
              <KeptText passage={passage} output={output} />
            </div>
          )}
          <NotedResponse
            key={version}
            {...noted}
            text={output}
            className={`px-5 pb-5 max-h-[28rem] overflow-y-auto ${script}`}
            listClassName="border-t border-neutral-200 dark:border-neutral-700 px-5 py-3"
          />
        </>
      )}
      {expanded && hasVisibleOutput && output !== null && (
        <ExpandedResponse label={label} output={output} onClose={() => !writing.unsaved && setExpanded(false)}>
          <NotedResponse
            {...noted}
            text={output}
            className={`min-h-0 overflow-y-auto px-6 py-5 ${script}`}
            listClassName="shrink-0 border-t border-neutral-200 dark:border-neutral-700 px-6 py-4"
          />
        </ExpandedResponse>
      )}
    </section>
  );
};

interface BattleViewProps {
  battleId: string;
  // The Arena Challenge's name and language pair, shown on the banner.
  arenaChallengeLabel: string | null;
  // Words the Battle: translations, answers, or segmentations.
  wording: ArenaWording;
  // Whether it has preset questions: a Skip then starts the next one.
  presetQuestions: boolean;
  // How many preset questions its Arena Challenge has: "Question 7 of 50".
  questionCount?: number;
  // The language its questions are uploaded in, which is shown first.
  sourceLanguage?: string;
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
  wording,
  presetQuestions,
  questionCount,
  sourceLanguage,
  onStarted,
}: BattleViewProps) => {
  const { t } = useTranslation();
  const battle = useBattle(battleId);
  // Which language the answers are shown in, where they were translated
  // back: the uploaded question's language until the evaluator picks one.
  const uploadedInEnglish = sourceLanguage === "en";
  const [chosenEnglish, setShowEnglish] = useState<boolean | null>(null);
  const showEnglish = chosenEnglish ?? uploadedInEnglish;
  const [unsavedNote, setUnsavedNote] = useState(false);
  // On phones one response shows at a time, switched from a bar that stays
  // at the top, so A and B are compared at the same place in the reading
  // instead of scrolling past all of A to reach B. Side by side from md up.
  const [phoneSide, setPhoneSide] = useState<"a" | "b">("a");
  // Whether the question banner has scrolled out of view: then a short copy
  // of the question stays pinned above the responses, so the evaluator
  // never loses what was asked while reading long answers.
  const bannerRef = useRef<HTMLDivElement>(null);
  const [bannerHidden, setBannerHidden] = useState(false);
  const hasBattle = battle.data !== undefined;
  useEffect(() => {
    const banner = bannerRef.current;
    if (!banner || typeof IntersectionObserver === "undefined") return;
    // Watch against the scrolling area, not the window: the page header
    // covers the window's top, so the question can be hidden behind it
    // while it still counts as on screen.
    let root: HTMLElement | null = banner.parentElement;
    while (root && !/(auto|scroll)/.test(getComputedStyle(root).overflowY)) root = root.parentElement;
    const observer = new IntersectionObserver(([entry]) => setBannerHidden(!entry.isIntersecting), { root });
    observer.observe(banner);
    return () => observer.disconnect();
  }, [hasBattle]);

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
  // The question as uploaded first, then its translation. The models were
  // given the English one.
  const shownQuestion = uploadedInEnglish ? data.input_text : data.source_text ?? data.input_text;
  const otherQuestion = data.source_text === null ? null : uploadedInEnglish ? data.source_text : data.input_text;
  const translated = data.output_translation !== null;
  const inTibetan = translated && !showEnglish && data.output_translation !== "failed";
  const outputOf = (side: "a" | "b") => {
    const original = data[`output_${side}` as const];
    // An empty completed answer has nothing to translate. Show it at once,
    // including while the other side's translation is still pending.
    if (original !== null && !original.trim()) return original;
    return inTibetan
      ? data[`output_${side}_translated` as const]
      : original;
  };
  const noted = {
    passage: wording === "segmentation" ? data.input_text : undefined,
    version: inTibetan ? ("translated" as const) : ("original" as const),
    notes: data.response_notes ?? [],
    writing: { battleId, open: data.status === "ready", unsaved: unsavedNote, onUnsaved: setUnsavedNote },
  };
  const tint = TINTS[(data.question_number ?? 0) % TINTS.length];
  const eyebrow =
    data.question_number !== null
      ? questionCount
        ? t("arena.battlePage.questionOf", { number: data.question_number, count: questionCount, context: wording })
        : t("arena.battlePage.questionEyebrow", { number: String(data.question_number).padStart(2, "0"), context: wording })
      : t("arena.battlePage.yourText", { context: wording });
  const banner = (
    <div ref={bannerRef} className="relative overflow-hidden rounded-2xl border border-neutral-200 dark:border-neutral-700">
      <Landscape tint={tint} />
      <div className="relative px-5 py-5 sm:px-7 sm:py-6 sm:pr-40">
        <p
          className="text-xs font-semibold uppercase tracking-[0.14em]"
          style={{ color: tint.accent }}
        >
          {eyebrow}
        </p>
        <p
          className={`mt-2 text-neutral-900 whitespace-pre-wrap ${
            TIBETAN.test(shownQuestion) ? "font-bo text-xl leading-loose" : "font-serif text-xl"
          }`}
        >
          {shownQuestion}
        </p>
        <QuestionDetailsChips details={data.question_details} onLight className="mt-3" />
        {otherQuestion !== null && (
          <div className="mt-3 border-t border-neutral-900/10 pt-2">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
              {uploadedInEnglish ? t("arena.battlePage.tibetan") : t("arena.battlePage.givenInEnglish")}
            </p>
            <p className={`mt-0.5 text-neutral-700 whitespace-pre-wrap ${TIBETAN.test(otherQuestion) ? "font-bo leading-loose" : "text-sm"}`}>{otherQuestion}</p>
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
        <SkippedNotes battle={data} />
      </article>
    );
  }

  if (data.auto_result) {
    return (
      <article className="space-y-4">
        {banner}
        <NoAnswerBattle battle={data} presetQuestions={presetQuestions} onStarted={onStarted} />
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
              {t("arena.generating", { context: wording })}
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
                    disabled={unsavedNote || (!option.english && data.output_translation === "failed")}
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
          <div
            className={`sticky top-0 z-10 -mx-1 px-1 bg-white/95 dark:bg-neutral-900/95 backdrop-blur ${
              bannerHidden ? "py-2 border-b border-neutral-200 dark:border-neutral-700" : "md:hidden py-2"
            }`}
          >
            {bannerHidden && (
              <p className="mb-2 md:mb-0 text-sm text-neutral-700 dark:text-neutral-200 line-clamp-2">
                <span className="font-semibold text-neutral-900 dark:text-neutral-100">{eyebrow}: </span>
                <span className={TIBETAN.test(shownQuestion) ? "font-bo leading-relaxed" : ""}>{shownQuestion}</span>
              </p>
            )}
            <div
              role="group"
              aria-label={t("arena.battlePage.showResponse")}
              className="md:hidden grid grid-cols-2 rounded-lg border border-neutral-300 dark:border-neutral-600 p-0.5 text-sm"
            >
              {(["a", "b"] as const).map((side) => (
                <button
                  key={side}
                  type="button"
                  aria-pressed={phoneSide === side}
                  onClick={() => setPhoneSide(side)}
                  className={`px-3 py-1.5 rounded-md font-medium ${
                    phoneSide === side
                      ? "bg-blue-600 text-white"
                      : "text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-700"
                  }`}
                >
                  {side === "a" ? t("arena.battlePage.responseA") : t("arena.battlePage.responseB")}
                </button>
              ))}
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {(["a", "b"] as const).map((side) => (
              <ResponseCard
                key={side}
                label={side === "a" ? t("arena.battlePage.responseA") : t("arena.battlePage.responseB")}
                output={outputOf(side)}
                side={side}
                {...noted}
                waiting={inTibetan ? t("arena.battlePage.translatingAnswers") : undefined}
                className={phoneSide === side ? "flex" : "hidden md:flex"}
              />
            ))}
          </div>
          {(data.status === "ready" || data.status === "generating") && (
            <BattleVoting
              battleId={battleId}
              arenaChallengeId={data.arena_challenge_id}
              wording={wording}
              ready={data.status === "ready"}
              presetQuestions={presetQuestions}
              unsavedNote={unsavedNote}
              onStarted={onStarted}
            />
          )}
          {data.status === "voted" && (
            <BattleReveal battle={data} wording={wording} presetQuestions={presetQuestions} />
          )}
        </>
      )}
    </article>
  );
};

export default BattleView;
