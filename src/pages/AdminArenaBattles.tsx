import { useNavigate, useSearchParams } from "react-router-dom";
import { RefreshCw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useCurrentUser } from "../hooks/useUsers";
import { useArenaChallenges } from "../hooks/useArenaChallenges";
import { useArenaChallengeBattles } from "../hooks/useBattleOversight";
import type { ArenaUsage } from "../types/arenaChallenge";
import type {
  BattleAdminView,
  BattleModel,
  BattleStatus,
} from "../types/battle";

const cardClass = "bg-white dark:bg-neutral-800 rounded-lg shadow-md p-6";
const selectClass =
  "px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg bg-white dark:bg-neutral-700 text-neutral-700 dark:text-neutral-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent";
const textBoxClass =
  "whitespace-pre-wrap break-words text-sm text-neutral-800 dark:text-neutral-100 bg-neutral-50 dark:bg-neutral-900/40 rounded-md p-3 max-h-48 overflow-y-auto";

const formatTime = (iso: string) =>
  // Naive UTC from the backend.
  new Date(`${iso}Z`).toLocaleString();

const STATUS_CLASSES: Record<BattleStatus, string> = {
  generating: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  ready: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  voted: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
  failed: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
};

const StatusBadge = ({ status }: { status: BattleStatus }) => {
  const { t } = useTranslation();
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_CLASSES[status]}`}>
      {t(`arenaBattles.status.${status}`)}
    </span>
  );
};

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
      {t("arenaBattles.servedBy", {
        model: usage.served_model,
        provider: usage.provider,
      })}
    </p>
  );
};

const Side = ({
  label,
  model,
  output,
  usage,
}: {
  label: string;
  model: BattleModel | null;
  output: string | null;
  usage: ArenaUsage | null;
}) => {
  const { t } = useTranslation();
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
      {output === null ? (
        <p className="text-sm italic text-neutral-500">{t("arenaBattles.noOutput")}</p>
      ) : (
        <div className={textBoxClass}>{output}</div>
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
  return (
    <li className="py-5 space-y-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <StatusBadge status={battle.status} />
        {battle.result && (
          <span className="text-neutral-700 dark:text-neutral-200">
            {t(`arenaBattles.result.${battle.result}`)}
          </span>
        )}
        <span className="text-neutral-500">{formatTime(battle.created_at)}</span>
        <span className="text-neutral-500 font-mono break-all">{battle.user_id}</span>
        <span className="text-neutral-500">
          {t("arenaBattles.totalCost", { cost: totalCost(battle).toFixed(6) })}
        </span>
        <span className="text-xs text-neutral-400 font-mono break-all">{battle.id}</span>
      </div>
      <div>
        <h4 className="text-xs uppercase tracking-wide text-neutral-500 mb-1">
          {t("arenaBattles.input")}
        </h4>
        <div className={textBoxClass}>{battle.input_text}</div>
      </div>
      {battle.error_message && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {t("arenaBattles.error", { error: battle.error_message })}
        </p>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        <Side
          label={t("arenaBattles.modelA")}
          model={battle.model_a}
          output={battle.output_a}
          usage={battle.usage_a}
        />
        <Side
          label={t("arenaBattles.modelB")}
          model={battle.model_b}
          output={battle.output_b}
          usage={battle.usage_b}
        />
      </div>
    </li>
  );
};

// Admin page: every Battle of a chosen Arena Challenge, with input, outputs,
// both Arena Models, status, result, error and cost per side. The chosen
// Arena Challenge is the `?challenge=` search param.
const AdminArenaBattles = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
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
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-6 text-center">
          <h1 className="text-2xl font-bold text-red-900 dark:text-red-100 mb-2">
            {t("arenaBattles.accessDenied")}
          </h1>
          <p className="text-red-700 dark:text-red-300">
            {t("arenaBattles.accessDeniedDesc")}
          </p>
          <button
            onClick={() => navigate("/")}
            className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
          >
            {t("arenaBattles.goHome")}
          </button>
        </div>
      </div>
    );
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
          <p className="text-sm text-neutral-500">{t("arenaBattles.loadingArenaChallenges")}</p>
        ) : arenaChallenges.length === 0 ? (
          <p className="text-sm text-neutral-500">{t("arenaBattles.noArenaChallenges")}</p>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <label
              htmlFor="arena-battles-challenge"
              className="text-sm font-medium text-neutral-700 dark:text-neutral-200"
            >
              {t("arenaBattles.arenaChallenge")}
            </label>
            <select
              id="arena-battles-challenge"
              value={arenaChallengeId ?? ""}
              onChange={(e) => setSearchParams({ challenge: e.target.value })}
              className={selectClass}
            >
              {arenaChallenges.map((arenaChallenge) => (
                <option key={arenaChallenge.id} value={arenaChallenge.id}>
                  {arenaChallenge.name} ({t(`arenaAdmin.status.${arenaChallenge.status}`)})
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
