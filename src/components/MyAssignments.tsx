import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowRight, Check, CheckCircle2, Copy } from "lucide-react";
import { arenaVoteLink, useMyAssignments } from "../hooks/useMyAssignments";
import { scriptLang } from "../lib/script";
import type { ArenaChallenge } from "../types/arenaChallenge";
import { arenaChallengeSummary } from "../utils/arena";
import QuestionProgress from "./QuestionProgress";
import { platformStyles as s } from "./platform/platformStyles";

// How far the evaluator has got in one assignment, in words or as a bar.
const Progress = ({ challenge }: { challenge: ArenaChallenge }) => {
  const { t } = useTranslation();
  const { question_count: count, questions_done: done } = challenge;
  if (count > 0 && done >= count)
    return (
      <p className="flex items-center gap-1.5 text-xs text-green-700 dark:text-green-400">
        <CheckCircle2 aria-hidden className="h-4 w-4 shrink-0" />
        {t("arena.assignments.allDone", { count })}
      </p>
    );
  if (count > 0 && done > 0) return <QuestionProgress done={done} count={count} />;
  return (
    <p className="text-xs text-neutral-500 dark:text-neutral-400">
      {count > 0 ? t("arena.cards.questions", { count }) : t("arena.assignments.ownQuestions")}
    </p>
  );
};

/** The cards of evaluations to grade: progress and one button to start or go on. */
export function AssignmentCards({ assignments, level = 3 }: { assignments: ArenaChallenge[]; level?: 3 | 4 }) {
  const { t } = useTranslation();
  const Name = level === 4 ? "h4" : "h3";
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {assignments.map((challenge) => {
        const started = challenge.questions_done > 0;
        return (
          <li
            key={challenge.id}
            className="flex flex-col gap-3 rounded-xl border border-primary-200 bg-primary-50/60 p-4 dark:border-primary-900 dark:bg-primary-950/30"
          >
            <div className="min-w-0">
              <Name lang={scriptLang(challenge.name)} className="break-words font-semibold text-neutral-950 dark:text-neutral-50">
                {challenge.name}
              </Name>
              <p className="text-sm text-neutral-600 dark:text-neutral-400">{arenaChallengeSummary(challenge, t)}</p>
            </div>
            <div className="mt-auto flex flex-wrap items-center justify-between gap-3">
              <Progress challenge={challenge} />
              <Link
                className={`${s.primaryButton} shrink-0`}
                to={arenaVoteLink(challenge.id)}
                aria-label={t(started ? "arena.assignments.continueIn" : "arena.assignments.startIn", { name: challenge.name })}
              >
                {t(started ? "arena.assignments.continue" : "arena.assignments.start")}
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

const finished = (challenge: ArenaChallenge) => challenge.question_count > 0 && challenge.questions_done >= challenge.question_count;

// "Your assignments" at the top of Grade responses: each Arena Challenge an
// admin assigned the evaluator to, how far they have got, and one button
// to start or go on. Nothing for admins, visitors or people with none.
export function MyAssignments() {
  const { t } = useTranslation();
  const { assignments } = useMyAssignments();
  if (assignments.length === 0) return null;
  return (
    <section aria-labelledby="my-assignments" className="mb-8">
      <h2 id="my-assignments" className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
        {t("arena.assignments.title")}
      </h2>
      <p className="mb-3 text-sm text-neutral-600 dark:text-neutral-400">{t("arena.assignments.subtitle")}</p>
      {/* Unfinished first; finished ones stay listed below. Known at once, so the cards do not move. */}
      <AssignmentCards assignments={[...assignments.filter((challenge) => !finished(challenge)), ...assignments.filter(finished)]} />
    </section>
  );
}

// The email the user signed in with, and a button that copies it, so a
// new evaluator can send it to the admin who has to add them.
export function CopyEmail({ email }: { email: string }) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  return (
    <span className="inline-flex max-w-full items-center gap-2 rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-sm dark:border-neutral-600 dark:bg-neutral-800">
      <span className="truncate font-medium">{email}</span>
      <button
        type="button"
        className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-primary-700 hover:bg-primary-50 dark:text-primary-300 dark:hover:bg-neutral-700"
        onClick={() =>
          void navigator.clipboard?.writeText(email).then(() => {
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2000);
          })
        }
      >
        {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
        {copied ? t("arena.assignments.copied") : t("arena.assignments.copyEmail")}
      </button>
    </span>
  );
}
