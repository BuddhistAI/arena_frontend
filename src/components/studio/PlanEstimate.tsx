import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { contributionsApi, type QuestionPreview } from "../../api/contributions";
import { useAuth } from "../../auth/use-auth-hook";
import type { OpenRouterModel } from "../../types/arenaModel";
import type { EvaluationDraft } from "../../types/contributions";
import { formStyles as s, type CaseKind } from "./formUtils";
import { SCRIPTS } from "./skillScripts";
import { minimumHumanVotes, planCost, workload } from "./planning";

const usd = (n: number) => n > 0 && n < 0.01 ? "< $0.01" : "$" + n.toFixed(2);

export default function PlanEstimate({ draft, preview, models, count, kind }: {
  draft: EvaluationDraft; preview?: QuestionPreview; models: OpenRouterModel[]; count: number; kind: CaseKind;
}) {
  const { t, i18n } = useTranslation();
  const [full, setFull] = useState(true);
  const [minutes, setMinutes] = useState("2");
  const [tokens, setTokens] = useState("500");
  const [chars, setChars] = useState("4");
  const [budget, setBudget] = useState("");
  const [hours, setHours] = useState("");
  const [reviewers, setReviewers] = useState("1");
  const { currentUser } = useAuth();
  const versions = useQuery({
    queryKey: ["packages", currentUser?.id], queryFn: contributionsApi.packages,
    enabled: !!draft.configurations?.some(c => c.package_id), retry: false,
  });
  const ai = draft.methods.includes("ai");
  const perToken = Number(chars) > 0 ? Number(chars) : 4;
  const participants = draft.configurations?.map(card => {
    const pkg = versions.data?.find(p => p.id === card.package_id);
    // Scripts are run, not read by the model.
    const bytes = pkg?.manifest.reduce((total, file) => total + (file.role === "script" ? 0 : file.size), 0);
    return { id: card.model_id, calls: card.harness === SCRIPTS ? 2 : 1, contextTokens: card.package_id && bytes == null ? null :
      Math.ceil(((bytes || 0) + (card.prompt?.length || 0)) / perToken) };
  }) ?? draft.model_ids.map(id => ({ id, contextTokens: draft.skill_url ? null : 0 }));
  const n = participants.length;
  const battles = workload(count, n, full, !ai);
  const questionChars = preview && count ? preview.input_chars / count : 0;
  const input = Math.ceil((questionChars + (draft.prompt?.length || 0)) / perToken) + 40;
  const reference = draft.reference_mode === "reference" && count ? (preview?.reference_chars ?? 0) / count : 0;
  const judgeInput = input + 500 + Math.ceil((reference + (draft.rubric?.length || 0)) / perToken);
  const { answers, calls, cost } = planCost(models, participants, draft.judge_model_ids,
    count, battles, ai, input, Number(tokens) > 0 ? Number(tokens) : 500, judgeInput);
  const review = battles * (Number(minutes) > 0 ? Number(minutes) : 2) / 60;
  const ready = battles > 0;
  const over = cost != null && budget !== "" && cost > Number(budget);
  const teamSize = Math.max(1, Math.floor(Number(reviewers)) || 1);
  const overtime = !ai && hours !== "" && review > Number(hours) * teamSize;
  const field = (title: string, value: string, set: (v: string) => void, min = 0) => (
    <label className={s.label}>{title}
      <input type="number" className={s.input} value={value} min={min} step="any"
        placeholder={t("studioSetup.plan.optional")} onChange={e => set(e.target.value)} />
    </label>
  );
  const answerTokens = Number(tokens) > 0 ? Number(tokens) : 500;
  const voteMinutes = Number(minutes) > 0 ? Number(minutes) : 2;
  return <section aria-label={t("studioSetup.plan.title")} className="space-y-4 rounded-xl border border-primary-200 bg-primary-50/60 p-4 dark:border-primary-800 dark:bg-primary-950/30">
    <div>
      <h3 className="text-lg font-semibold">{t("studioSetup.plan.title")}</h3>
      <p className={s.hint}>{[
        t("studioSetup.cases.count", { context: kind, count }),
        t("studioSetup.plan.participants", { count: n }),
        ...(ai ? [t("studioSetup.plan.judges", { count: draft.judge_model_ids.length })] : []),
      ].join(" · ")}</p>
    </div>
    {ready && <label className={s.label}>{t("studioSetup.plan.comparisonPlan")}
      <select className={s.input} value={full ? "full" : "coverage"} onChange={e => setFull(e.target.value === "full")}>
        <option value="full">{t("studioSetup.plan.everyPair", { context: kind })}</option>
        <option value="coverage">{t("studioSetup.plan.coverage")}</option>
      </select>
    </label>}
    {!ready ? <p role="status">{t("studioSetup.plan.needMore", { context: kind })}</p> :
      <div aria-live="polite" className="grid grid-cols-3 gap-2">
        {[[ai ? t("studioSetup.plan.comparisons") : t("studioSetup.plan.battles"), battles.toLocaleString(i18n.language)],
          [ai ? t("studioSetup.plan.judgeCalls") : t("studioSetup.plan.reviewerHours"),
            ai ? calls.toLocaleString(i18n.language) : review.toLocaleString(i18n.language, {maximumFractionDigits: 2})],
          [t("studioSetup.plan.cost"), cost == null ? t("studioSetup.plan.unavailable") : usd(cost)]].map(([title, value]) =>
          <div key={title} className="min-w-0 rounded-lg bg-white p-2 [overflow-wrap:anywhere] sm:p-3 dark:bg-neutral-900">
            <p className="text-xs sm:text-sm">{title}</p><strong className="text-base tabular-nums sm:text-xl">{value}</strong>
          </div>)}
      </div>}
    {ready && <div className="text-sm leading-6">
      <p>{ai
        ? t("studioSetup.plan.responsesAi", { count: answers })
        : t("studioSetup.plan.responsesHuman", { count: answers, votes: minimumHumanVotes })}</p>
      {ai && (answers > 2000 || battles > 10000) && <p role="alert">{t("studioSetup.plan.overRunLimit")}</p>}
      {draft.configurations?.some(card => card.harness === SCRIPTS) &&
        <p>{t("studioSetup.plan.scriptsCost")}</p>}
      {cost == null && <p>{ai && !draft.judge_model_ids.length ? t("studioSetup.plan.chooseJudge") : t("studioSetup.plan.unknownPrice")}</p>}
      {(over || overtime) && <p role="status" className="font-semibold text-amber-800 dark:text-amber-300">
        {over && overtime ? t("studioSetup.plan.overBoth") : over ? t("studioSetup.plan.overBudget") : t("studioSetup.plan.overTime")}
      </p>}
    </div>}
    {ready && <>
    <div className="grid gap-3 sm:grid-cols-2">
      {field(t("studioSetup.plan.budget"), budget, setBudget)}
      {!ai && <>
        <label className={s.label}>{t("studioSetup.plan.reviewers")}
          <input type="number" className={s.input} value={reviewers} min={1} step={1}
            onChange={e => setReviewers(e.target.value)} />
        </label>
        {field(t("studioSetup.plan.hours"), hours, setHours)}
        {ready && <p role="status" className="self-center text-sm">
          {t("studioSetup.plan.perReviewer", {
            battles: Math.ceil(battles / teamSize),
            hours: (review / teamSize).toLocaleString(i18n.language, { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
          })}
        </p>}
      </>}
    </div>
    <p className={s.hint}>{[
      t("studioSetup.plan.tokensPerAnswer", { count: answerTokens }),
      ...(!ai ? [t("studioSetup.plan.minutesPerBattle", { count: voteMinutes })] : []),
      t("studioSetup.plan.catalogueRates"),
    ].join(" · ")}</p>
    <details>
      <summary className="cursor-pointer text-sm font-medium">{t("studioSetup.plan.adjust")}</summary>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {!ai && field(t("studioSetup.plan.minutesField"), minutes, setMinutes, 0.01)}
        {field(t("studioSetup.plan.tokensField"), tokens, setTokens, 1)}
        {field(t("studioSetup.plan.charsField"), chars, setChars, 0.1)}
      </div>
      <p className={s.hint}>{[
        t("studioSetup.plan.assumptions.rates", { tokens: answerTokens, chars: perToken }),
        preview ? t("studioSetup.plan.assumptions.averaged") : t("studioSetup.plan.assumptions.noLengths"),
        t("studioSetup.plan.assumptions.packageSize"),
        ai ? t("studioSetup.plan.assumptions.judges") : t("studioSetup.plan.assumptions.human", { minutes: voteMinutes }),
        t("studioSetup.plan.assumptions.reasoning"),
      ].join(" ")}</p>
    </details>
    </>}
    <p className={s.hint}>{t("studioSetup.plan.planningOnly")}</p>
  </section>;
}
