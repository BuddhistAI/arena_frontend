import { useSearchParams } from "react-router-dom";
import { RefreshCw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useCurrentUser } from "../hooks/useUsers";
import { useArenaChallenges } from "../hooks/useArenaChallenges";
import { useArenaChallengeBattles } from "../hooks/useBattleOversight";
import ArenaAccessDenied from "../components/ArenaAccessDenied";
import ArenaStatusBadge from "../components/ArenaStatusBadge";
import { cardClass } from "../components/arenaClasses";
import { formatUtc } from "../utils/arena";
import type { ArenaUsage } from "../types/arenaUsage";
import type {
  BattleAdminView,
  BattleModel,
} from "../types/battle";

const selectClass =
  "px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg bg-white dark:bg-neutral-700 text-neutral-700 dark:text-neutral-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent";
const textBoxClass =
  "whitespace-pre-wrap break-words text-sm text-neutral-800 dark:text-neutral-100 bg-neutral-50 dark:bg-neutral-900/40 rounded-md p-3 max-h-48 overflow-y-auto";

const UsageLine = ({ usage }: { usage: ArenaUsage | null }) => {
  const { t } = useTranslation();
  if (usage === null) {
    return <p className="text-xs text-neutral-500">{t("arenaBattles.noUsage")}</p>;
  }
  return (
    <p className="text-xs text-neutral-500 dark:text-neutral-400">
      {t("arenaBattles.usage", {
        prompt: usage.prompt_tokens,
        completion: usage.completion_tokens,
        cost: usage.cost_usd,
      })}
      <br />
      {t("arena.servedBy", {
        model: usage.served_model,
        provider: usage.provider,
      })}
    </p>
  );
};

const labelClass = "text-xs uppercase tracking-wide text-neutral-500 mb-1";

// One side's answer translated back into the question's language, or why
// it is not there.
const TranslatedOutput = ({
  translation,
  text,
}: {
  translation: BattleAdminView["output_translation"];
  text: string | null;
}) => {
  const { t } = useTranslation();
  if (text !== null) {
    return (
      <div lang="bo" className={`${textBoxClass} font-bo text-base leading-loose`}>
        {text}
      </div>
    );
  }
  return (
    <p className="text-sm italic text-neutral-500">
      {translation === "failed"
        ? t("arenaBattles.translationFailed")
        : translation === "pending"
          ? t("arenaBattles.translationPending")
          : t("arenaBattles.noOutput")}
    </p>
  );
};

const Side = ({
  label,
  model,
  output,
  usage,
  translated,
  translation,
}: {
  label: string;
  model: BattleModel | null;
  output: string | null;
  usage: ArenaUsage | null;
  // Where the Battle's answers are translated back: this side's translation.
  translated?: string | null;
  translation: BattleAdminView["output_translation"];
}) => {
  const { t } = useTranslation();
  const showsTranslation = translated !== undefined;
  return (
    <div className="min-w-0 space-y-2">
      <div>
        <h4 className="text-sm font-semibold text-neutral-700 dark:text-neutral-200">
          {label}: {model?.display_name ?? "?"}
        </h4>
        {model && (
          <p className="text-xs font-mono text-neutral-500 break-all">{model.id}</p>
        )}
      </div>
      <div>
        {showsTranslation && <h5 className={labelClass}>{t("arenaBattles.outputEnglish")}</h5>}
        {output === null ? (
          <p className="text-sm italic text-neutral-500">{t("arenaBattles.noOutput")}</p>
        ) : (
          <div className={textBoxClass}>{output}</div>
        )}
      </div>
      {showsTranslation && output !== null && (
        <div>
          <h5 className={labelClass}>{t("arenaBattles.outputTibetan")}</h5>
          <TranslatedOutput translation={translation} text={translated} />
        </div>
      )}
      <UsageLine usage={usage} />
    </div>
  );
};

// Total cost of a Battle's recorded sides, in USD.
const totalCost = (battle: BattleAdminView) =>
  [battle.usage_a, battle.usage_b].reduce(
    (sum, usage) => sum + (usage ? Number(usage.cost_usd) : 0),
    0
  );

const BattleCard = ({ battle }: { battle: BattleAdminView }) => {
  const { t } = useTranslation();
  // The models were given the question in English and their answers were
  // translated back into the question's language (Tibetan).
  const translated = battle.source_text !== null;
  return (
    <li className="py-5 space-y-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <ArenaStatusBadge status={battle.status} />
        {battle.result && (
          <span className="text-neutral-700 dark:text-neutral-200">
            {t(`arenaBattles.result.${battle.result}`)}
          </span>
        )}
        <span className="text-neutral-500">{formatUtc(battle.created_at)}</span>
        <span className="text-neutral-500 font-mono break-all">{battle.user_id}</span>
        <span className="text-neutral-500">
          {t("arenaBattles.totalCost", { cost: totalCost(battle).toFixed(6) })}
        </span>
        <span className="text-xs text-neutral-400 font-mono break-all">{battle.id}</span>
      </div>
      {translated ? (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="min-w-0">
            <h4 className={labelClass}>{t("arenaBattles.questionTibetan")}</h4>
            <div lang="bo" className={`${textBoxClass} font-bo text-base leading-loose`}>
              {battle.source_text}
            </div>
          </div>
          <div className="min-w-0">
            <h4 className={labelClass}>{t("arenaBattles.questionEnglish")}</h4>
            <div className={textBoxClass}>{battle.input_text}</div>
          </div>
        </div>
      ) : (
        <div>
          <h4 className={labelClass}>{t("arenaBattles.input")}</h4>
          <div className={textBoxClass}>{battle.input_text}</div>
        </div>
      )}
      {battle.error_message && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {t("arenaBattles.error", { error: battle.error_message })}
        </p>
      )}
      {battle.output_translation_error && (
        <p role="alert" className="text-sm text-amber-700 dark:text-amber-400">
          {t("arenaBattles.translationError", { error: battle.output_translation_error })}
        </p>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        <Side
          label={t("arena.modelA")}
          model={battle.model_a}
          output={battle.output_a}
          usage={battle.usage_a}
          translated={translated ? battle.output_a_translated : undefined}
          translation={battle.output_translation}
        />
        <Side
          label={t("arena.modelB")}
          model={battle.model_b}
          output={battle.output_b}
          usage={battle.usage_b}
          translated={translated ? battle.output_b_translated : undefined}
          translation={battle.output_translation}
        />
      </div>
      {battle.note && (
        <div>
          <h4 className={labelClass}>{t("arenaBattles.note")}</h4>
          <p className="text-sm text-neutral-700 dark:text-neutral-200 border-l-2 border-neutral-300 dark:border-neutral-600 pl-3 whitespace-pre-wrap">
            {battle.note}
          </p>
        </div>
      )}
    </li>
  );
};

// Admin page: every Battle of a chosen Arena Challenge, with input, outputs,
// both Arena Models, status, result, error and cost per side. The chosen
// Arena Challenge is the `?challenge=` search param.
const AdminArenaBattles = () => {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: currentUserData, isLoading: userLoading } = useCurrentUser();
  const isAdmin = currentUserData?.data?.role === "admin";
  const { data: arenaChallenges = [], isLoading: arenaChallengesLoading } = useArenaChallenges();
  const arenaChallengeId = searchParams.get("challenge") ?? arenaChallenges[0]?.id ?? null;
  const {
    data: battles = [],
    isLoading,
    isFetching,
    error,
    refetch,
  } = useArenaChallengeBattles(arenaChallengeId, isAdmin);

  if (userLoading) {
    return null;
  }

  if (!isAdmin) {
    return <ArenaAccessDenied description={t("arenaBattles.accessDeniedDesc")} />;
  }

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-neutral-700 dark:text-neutral-100 mb-2">
          {t("arenaBattles.title")}
        </h1>
        <p className="text-neutral-600 dark:text-neutral-400">
          {t("arenaBattles.subtitle")}
        </p>
      </div>

      <section className={cardClass}>
        {arenaChallengesLoading ? (
          <p className="text-sm text-neutral-500">{t("arena.loadingArenaChallenges")}</p>
        ) : arenaChallenges.length === 0 ? (
          <p className="text-sm text-neutral-500">{t("arena.noArenaChallenges")}</p>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <label
              htmlFor="arena-battles-challenge"
              className="text-sm font-medium text-neutral-700 dark:text-neutral-200"
            >
              {t("arena.arenaChallenge")}
            </label>
            <select
              id="arena-battles-challenge"
              value={arenaChallengeId ?? ""}
              onChange={(e) => setSearchParams({ challenge: e.target.value })}
              className={selectClass}
            >
              {arenaChallenges.map((arenaChallenge) => (
                <option key={arenaChallenge.id} value={arenaChallenge.id}>
                  {arenaChallenge.name} ({t(`arena.status.${arenaChallenge.status}`)})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => refetch()}
              disabled={isFetching}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm border border-neutral-300 dark:border-neutral-600 text-neutral-700 dark:text-neutral-200 disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${isFetching ? "animate-spin" : ""}`} />
              {t("arenaBattles.refresh")}
            </button>
          </div>
        )}

        {arenaChallengeId !== null && (
          <div className="mt-4">
            {isLoading ? (
              <p className="text-sm text-neutral-500">{t("arenaBattles.loading")}</p>
            ) : error ? (
              <p role="alert" className="text-sm text-red-600 dark:text-red-400">
                {t("arenaBattles.loadFailed", { error: error.message })}
              </p>
            ) : battles.length === 0 ? (
              <p className="text-sm text-neutral-500">{t("arenaBattles.empty")}</p>
            ) : (
              <>
                <p className="text-sm text-neutral-500">
                  {t("arenaBattles.count", { count: battles.length })}
                </p>
                <ul className="divide-y divide-neutral-200 dark:divide-neutral-700">
                  {battles.map((battle) => (
                    <BattleCard key={battle.id} battle={battle} />
                  ))}
                </ul>
              </>
            )}
          </div>
        )}
      </section>
    </div>
  );
};

export default AdminArenaBattles;
