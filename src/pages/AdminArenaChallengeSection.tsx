import { ArrowLeft, FileUp, Users } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import ArenaAdminLayout from "../components/ArenaAdminLayout";
import ArenaAccessBadge from "../components/ArenaAccessBadge";
import ArenaEvaluators from "../components/ArenaEvaluators";
import ArenaQuestions from "../components/ArenaQuestions";
import ArenaStatusBadge from "../components/ArenaStatusBadge";
import { cardClass } from "../components/arenaClasses";
import { useArenaChallenges } from "../hooks/useArenaChallenges";
import { arenaChallengeSummary } from "../utils/arena";

// The pages one Arena Challenge has of its own, besides its row in the list.
export type ArenaChallengeSection = "questions" | "evaluators";

const SECTIONS = [
  { key: "questions", icon: FileUp },
  { key: "evaluators", icon: Users },
] as const;

const LIST = "/admin/arena-challenges";

const tabClass =
  "inline-flex items-center gap-2 px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors";
const activeTabClass = "border-blue-600 text-blue-700 dark:text-blue-300";
const idleTabClass =
  "border-transparent text-neutral-600 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200";

// Admin page for one part of one Arena Challenge: its preset questions
// (upload, translate, delete) or its Arena Evaluators (who may battle in it).
// Tabs switch between the two; a link leads back to the list.
const AdminArenaChallengeSection = ({ section }: { section: ArenaChallengeSection }) => {
  const { t } = useTranslation();
  const { arenaChallengeId } = useParams<{ arenaChallengeId: string }>();
  const { data: arenaChallenges = [], isLoading, error } = useArenaChallenges();
  const arenaChallenge = arenaChallenges.find((challenge) => challenge.id === arenaChallengeId);

  const back = (
    <Link
      to={LIST}
      className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 dark:text-blue-300 hover:underline"
    >
      <ArrowLeft className="w-4 h-4" aria-hidden />
      {t("arenaAdmin.pages.list")}
    </Link>
  );

  if (isLoading || error || !arenaChallenge) {
    return (
      <ArenaAdminLayout title={t(`arenaAdmin.sections.${section}.title`)}>
        {back}
        <p
          role={error ? "alert" : undefined}
          className={`text-sm ${error ? "text-red-600 dark:text-red-400" : "text-neutral-500"}`}
        >
          {isLoading
            ? t("arena.loadingArenaChallenges")
            : error
              ? t("arenaAdmin.loadFailed")
              : t("arenaAdmin.sections.notFound")}
        </p>
      </ArenaAdminLayout>
    );
  }

  return (
    <ArenaAdminLayout title={arenaChallenge.name} subtitle={arenaChallengeSummary(arenaChallenge, t)}>
      <div className="flex flex-wrap items-center justify-between gap-3 -mt-3">
        <div className="flex flex-wrap items-center gap-2">
          <ArenaStatusBadge status={arenaChallenge.status} />
          <ArenaAccessBadge access={arenaChallenge.access} showOpen />
        </div>
        {back}
      </div>

      <section className={`${cardClass} !p-0`}>
        <nav
          aria-label={arenaChallenge.name}
          className="flex gap-1 px-4 border-b border-neutral-200 dark:border-neutral-700"
        >
          {SECTIONS.map(({ key, icon: Icon }) => (
            <Link
              key={key}
              to={`${LIST}/${arenaChallenge.id}/${key}`}
              aria-current={section === key ? "page" : undefined}
              className={`${tabClass} ${section === key ? activeTabClass : idleTabClass}`}
            >
              <Icon className="w-4 h-4" aria-hidden />
              {t(`arenaAdmin.sections.${key}.title`)}
              {key === "questions" && (
                <span className="px-1.5 py-0.5 rounded-full text-xs bg-neutral-100 dark:bg-neutral-700">
                  {arenaChallenge.question_count}
                </span>
              )}
            </Link>
          ))}
        </nav>
        <div className="p-6 space-y-4">
          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            {t(`arenaAdmin.sections.${section}.intro`)}
          </p>
          {section === "questions" ? (
            <ArenaQuestions arenaChallenge={arenaChallenge} />
          ) : (
            <ArenaEvaluators arenaChallenge={arenaChallenge} />
          )}
        </div>
      </section>
    </ArenaAdminLayout>
  );
};

export default AdminArenaChallengeSection;
