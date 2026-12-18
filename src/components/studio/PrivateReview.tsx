import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { arenaRequest } from "../../api/arenaRequest";
import { formStyles as s } from "./formUtils";
import { FormFeedback } from "./FormUI";
import { downloadText, type Choice, type Comparison } from "./personalInputs";

const decisions: [Choice, string][] = [
  ["a", "studio.review.preferA"],
  ["b", "studio.review.preferB"],
  ["tie", "studio.review.tie"],
  ["neither", "studio.review.neither"],
];

function Results({ study, repeat }: { study: Comparison; repeat: () => void }) {
  const { t } = useTranslation();
  const [index, setIndex] = useState(0);
  const item = study.results?.[index];
  if (!study.scores || !item) return null;
  const outcomes = {
    personal: study.name,
    raw: t("studio.review.baseline"),
    tie: t("studio.review.tie"),
    neither: t("studio.review.neither"),
  };
  const { personal, raw, tie, neither } = study.scores;
  return (
    <div className="space-y-4">
      <section className={s.card}>
        <h2 className="text-xl font-semibold">
          {t("studio.review.preferred", { name: study.name, wins: personal, count: study.total })}
        </h2>
        <p className={s.hint}>
          {t("studio.review.otherScores", { raw, tie, neither })}
        </p>
        {!study.manual &&
          study.base_model &&
          study.base_model !== study.model && (
            <p className={s.hint}>
              {t("studio.review.modelsDiffer")}
            </p>
          )}
        {study.manual && (
          <p className={s.hint}>
            {t("studio.review.manualBaseline")}
          </p>
        )}
        <div className="mt-4 flex flex-wrap gap-2">
          <button className={s.primary} onClick={repeat}>
            {t("studio.review.compareAnother")}
          </button>
          <button
            className={s.secondary}
            onClick={() =>
              downloadText("comparison.json", JSON.stringify(study, null, 2))
            }
          >
            {t("studio.review.downloadResults")}
          </button>
        </div>
      </section>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong>
          {t("studio.review.passageOutcome", { number: index + 1, outcome: outcomes[item.outcome] })}
        </strong>
        {study.total > 1 && (
          <div className="flex gap-2">
            <button
              className={s.secondary}
              disabled={!index}
              onClick={() => setIndex(index - 1)}
            >
              {t("studio.review.previous")}
            </button>
            <button
              className={s.secondary}
              disabled={index + 1 >= study.total}
              onClick={() => setIndex(index + 1)}
            >
              {t("studio.review.next")}
            </button>
          </div>
        )}
      </div>
      <p className="whitespace-pre-wrap">{item.source}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Answer title={study.name} text={item.personal} />
        <Answer title={study.model} text={item.raw!} />
      </div>
      {item.served_model && (
        <p className={s.hint}>
          {t("studio.review.servedBy", { model: item.served_model, cost: item.cost })}
        </p>
      )}
    </div>
  );
}

function Answer({ title, text }: { title: string; text: string }) {
  return (
    <section className={s.card + " min-w-0"}>
      <h3 className="mb-2 font-semibold text-primary-700 dark:text-primary-300">
        {title}
      </h3>
      <p className="whitespace-pre-wrap leading-7">{text}</p>
    </section>
  );
}

export default function PrivateReview({
  id,
  owner,
  back,
  repeat,
}: {
  id: string;
  owner: string;
  back: () => void;
  repeat: (study: Comparison) => void;
}) {
  const { t } = useTranslation();
  const cache = useQueryClient();
  const path = "/platform/personal/comparisons/" + encodeURIComponent(id);
  const key = ["personal", owner, id];
  const query = useQuery({
    queryKey: key,
    queryFn: ({ signal }) =>
      arenaRequest<Comparison>(path, { signal, cache: "no-store" }),
    retry: false,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });
  const study = query.data;
  const action = useMutation({
    mutationFn: (choice: Choice | "generate") =>
      arenaRequest<Comparison>(
        path +
          "/" +
          study!.reviewed +
          (choice === "generate" ? "/generate" : "/vote"),
        {
          method: "POST",
          body: choice === "generate" ? undefined : JSON.stringify({ choice }),
        },
      ),
    retry: false,
    gcTime: 0,
    onSuccess: (next) => {
      cache.setQueryData(key, next);
      void cache.invalidateQueries({
        queryKey: ["personal", owner, "library"],
      });
      document.getElementById("main-content")?.scrollTo?.(0, 0);
    },
  });
  if (!study)
    return (
      <>
        <button className={s.quiet} onClick={back}>
          {t("studio.review.myComparisons")}
        </button>
        {query.isLoading && <p role="status">{t("studio.review.loading")}</p>}
        <FormFeedback error={query.error} />
      </>
    );
  const current = study.current;
  return (
    <div className="space-y-4 [overflow-wrap:anywhere]">
      <button className={s.quiet} onClick={back}>
        ← {t("studio.review.myComparisons")}
      </button>
      <div>
        <h2 className="text-xl font-semibold">
          {t("studio.versus", { a: study.name, b: study.model })}
        </h2>
        <p className={s.hint}>
          {study.manual ? t("studio.review.manualSubtitle") : t("studio.review.apiSubtitle")}
        </p>
        <details className="mt-2 text-sm">
          <summary className="cursor-pointer">{t("studio.personal.sharedInstruction")}</summary>
          <p className="mt-2 whitespace-pre-wrap">{study.prompt}</p>
        </details>
      </div>
      {study.results && <Results study={study} repeat={() => repeat(study)} />}
      {current && (
        <>
          <section className={s.card}>
            <h3 className="mb-2 font-medium" role="status">
              {t("studio.review.passageOf", { number: study.reviewed + 1, total: study.total })}
            </h3>
            <p className="whitespace-pre-wrap leading-7">{current.source}</p>
          </section>
          {current.a && current.b ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <Answer title="A" text={current.a} />
                <Answer title="B" text={current.b} />
              </div>
              <fieldset disabled={action.isPending} className="space-y-3">
                <legend className="font-semibold">
                  {t("studio.review.question")}
                </legend>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {decisions.map(([choice, label]) => (
                    <button
                      key={choice}
                      className={
                        choice === "a" || choice === "b"
                          ? s.primary
                          : s.secondary
                      }
                      onClick={() => action.mutate(choice)}
                    >
                      {t(label)}
                    </button>
                  ))}
                </div>
                <p className={s.hint}>
                  {t("studio.review.choiceFinal")}
                </p>
              </fieldset>
            </>
          ) : (
            <section className={s.card + " space-y-3"}>
              <h3 className="font-semibold">
                {t("studio.review.generateTitle")}
              </h3>
              <p>
                {t("studio.review.generateHint", { provider: study.provider })}
              </p>
              <p className={s.hint}>
                {t("studio.review.rates", {
                  input: Number(study.input_rate) * 1e6,
                  output: Number(study.output_rate) * 1e6,
                })}
              </p>
              {current.busy && (
                <p role="status">
                  {t("studio.review.busy")}
                </p>
              )}
              <button
                className={s.primary}
                disabled={action.isPending}
                onClick={() => action.mutate("generate")}
              >
                {action.isPending
                  ? t("studio.review.generating")
                  : current.busy
                    ? t("studio.review.retry")
                    : t("studio.review.generate")}
              </button>
              {current.busy && (
                <button
                  className={s.quiet}
                  onClick={() => void query.refetch()}
                >
                  {t("common.refresh")}
                </button>
              )}
            </section>
          )}
        </>
      )}
      <FormFeedback error={action.error} />
      {action.isError && (
        <button className={s.secondary} onClick={() => void query.refetch()}>
          {t("studio.review.refresh")}
        </button>
      )}
    </div>
  );
}
