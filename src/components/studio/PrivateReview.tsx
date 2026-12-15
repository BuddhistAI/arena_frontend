import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { arenaRequest } from "../../api/arenaRequest";
import { formStyles as s } from "./formUtils";
import { FormFeedback } from "./FormUI";
import { downloadText, type Choice, type Comparison } from "./personalInputs";

const decisions: [Choice, string][] = [
  ["a", "Prefer A"],
  ["b", "Prefer B"],
  ["tie", "Tie"],
  ["neither", "Neither"],
];

function Results({ study, repeat }: { study: Comparison; repeat: () => void }) {
  const [index, setIndex] = useState(0);
  const item = study.results?.[index];
  if (!study.scores || !item) return null;
  const outcomes = {
    personal: study.name,
    raw: "Baseline",
    tie: "Tie",
    neither: "Neither",
  };
  const { personal, raw, tie, neither } = study.scores;
  return (
    <div className="space-y-4">
      <section className={s.card}>
        <h2 className="text-xl font-semibold">
          You preferred {study.name} on {personal} of {study.total}{" "}
          {study.total === 1 ? "passage" : "passages"}
        </h2>
        <p className={s.hint}>
          Baseline wins {raw} · Ties {tie} · Neither {neither}
        </p>
        {!study.manual &&
          study.base_model &&
          study.base_model !== study.model && (
            <p className={s.hint}>
              The models differ. This comparison cannot isolate the effect of
              personalization.
            </p>
          )}
        {study.manual && (
          <p className={s.hint}>
            The baseline was supplied manually. Its model and settings are
            self-reported.
          </p>
        )}
        <div className="mt-4 flex flex-wrap gap-2">
          <button className={s.primary} onClick={repeat}>
            Compare another model
          </button>
          <button
            className={s.secondary}
            onClick={() =>
              downloadText("comparison.json", JSON.stringify(study, null, 2))
            }
          >
            Download results
          </button>
        </div>
      </section>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong>
          Passage {index + 1} · {outcomes[item.outcome]}
        </strong>
        {study.total > 1 && (
          <div className="flex gap-2">
            <button
              className={s.secondary}
              disabled={!index}
              onClick={() => setIndex(index - 1)}
            >
              Previous
            </button>
            <button
              className={s.secondary}
              disabled={index + 1 >= study.total}
              onClick={() => setIndex(index + 1)}
            >
              Next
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
          Served by {item.served_model} · Recorded cost USD {item.cost}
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
          My comparisons
        </button>
        {query.isLoading && <p role="status">Loading comparison…</p>}
        <FormFeedback error={query.error} />
      </>
    );
  const current = study.current;
  return (
    <div className="space-y-4 [overflow-wrap:anywhere]">
      <button className={s.quiet} onClick={back}>
        ← My comparisons
      </button>
      <div>
        <h2 className="text-xl font-semibold">
          {study.name} vs {study.model}
        </h2>
        <p className={s.hint}>
          {study.manual ? "Manually supplied baseline" : "Raw API model"} ·
          Private self-review
        </p>
        <details className="mt-2 text-sm">
          <summary className="cursor-pointer">Shared instruction</summary>
          <p className="mt-2 whitespace-pre-wrap">{study.prompt}</p>
        </details>
      </div>
      {study.results && <Results study={study} repeat={() => repeat(study)} />}
      {current && (
        <>
          <section className={s.card}>
            <h3 className="mb-2 font-medium" role="status">
              Passage {study.reviewed + 1} of {study.total}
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
                  Which translation best preserves the meaning and terminology?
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
                      {label}
                    </button>
                  ))}
                </div>
                <p className={s.hint}>
                  Each choice is final. We shuffle the order for each passage
                  and reveal the names at the end.
                </p>
              </fieldset>
            </>
          ) : (
            <section className={s.card + " space-y-3"}>
              <h3 className="font-semibold">
                Generate one baseline translation
              </h3>
              <p>
                Only the shared instruction and this passage go to{" "}
                {study.provider}. Your personal key will be billed.
              </p>
              <p className={s.hint}>
                USD per million tokens · Input {Number(study.input_rate) * 1e6}{" "}
                · Output {Number(study.output_rate) * 1e6} · Up to 4,096 output
                tokens
              </p>
              {current.busy && (
                <p role="status">
                  A request was started. Refresh before retrying. A retry may
                  cost extra.
                </p>
              )}
              <button
                className={s.primary}
                disabled={action.isPending}
                onClick={() => action.mutate("generate")}
              >
                {action.isPending
                  ? "Generating…"
                  : current.busy
                    ? "Retry generation"
                    : "Generate with my key"}
              </button>
              {current.busy && (
                <button
                  className={s.quiet}
                  onClick={() => void query.refetch()}
                >
                  Refresh
                </button>
              )}
            </section>
          )}
        </>
      )}
      <FormFeedback error={action.error} />
      {action.isError && (
        <button className={s.secondary} onClick={() => void query.refetch()}>
          Refresh comparison
        </button>
      )}
    </div>
  );
}
