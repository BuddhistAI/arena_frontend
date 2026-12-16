import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { contributionsApi, type QuestionPreview } from "../../api/contributions";
import { useAuth } from "../../auth/use-auth-hook";
import type { OpenRouterModel } from "../../types/arenaModel";
import type { EvaluationDraft } from "../../types/contributions";
import { formStyles as s } from "./formUtils";
import { SCRIPTS } from "./skillScripts";
import { minimumHumanVotes, planCost, workload } from "./planning";

const usd = (n: number) => n > 0 && n < 0.01 ? "< $0.01" : "$" + n.toFixed(2);

export default function PlanEstimate({ draft, preview, models, count, label }: {
  draft: EvaluationDraft; preview?: QuestionPreview; models: OpenRouterModel[]; count: number; label: string;
}) {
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
        placeholder="Optional" onChange={e => set(e.target.value)} />
    </label>
  );
  return <section aria-label="Estimated workload" className="space-y-4 rounded-xl border border-primary-200 bg-primary-50/60 p-4 dark:border-primary-800 dark:bg-primary-950/30">
    <div>
      <h3 className="text-lg font-semibold">Estimated workload</h3>
      <p className={s.hint}>{count.toLocaleString()} {label.toLowerCase()} · {n} participants{ai && ` · ${draft.judge_model_ids.length} judges`}</p>
    </div>
    {ready && <label className={s.label}>Comparison plan
      <select className={s.input} value={full ? "full" : "coverage"} onChange={e => setFull(e.target.value === "full")}>
        <option value="full">Every pair on every {label === "Questions" ? "question" : "example"}</option>
        <option value="coverage">Each participant at least once per item</option>
      </select>
    </label>}
    {!ready ? <p role="status">Add at least two participants and one {label === "Questions" ? "question" : "example"} for an estimate.</p> :
      <div aria-live="polite" className="grid grid-cols-3 gap-2">
        {[[ai ? "Comparisons" : "Battles", battles.toLocaleString()],
          [ai ? "Judge calls" : "Reviewer hours", ai ? calls.toLocaleString() : review.toLocaleString(undefined, {maximumFractionDigits: 2})],
          ["Estimated cost", cost == null ? "Unavailable" : usd(cost)]].map(([title, value]) =>
          <div key={title} className="min-w-0 rounded-lg bg-white p-2 [overflow-wrap:anywhere] sm:p-3 dark:bg-neutral-900">
            <p className="text-xs sm:text-sm">{title}</p><strong className="text-base tabular-nums sm:text-xl">{value}</strong>
          </div>)}
      </div>}
    {ready && <div className="text-sm leading-6">
      <p>{answers.toLocaleString()} model responses. {ai
        ? "Each answer is generated once and reused. Set the comparison limit when starting the run."
        : `Each participant needs ${minimumHumanVotes} votes. Random pairings may require extra battles.`}</p>
      {ai && (answers > 2000 || battles > 10000) && <p role="alert">This plan exceeds the single-run limit of 2,000 answers or 10,000 comparisons. Reduce the plan or split the questions.</p>}
      {draft.configurations?.some(card => card.harness === SCRIPTS) &&
        <p>Cost assumes each skill with scripts runs one script per answer. Up to 5 runs are possible, and each adds a model call.</p>}
      {cost == null && <p>{ai && !draft.judge_model_ids.length ? "Choose a judge to include voting costs." : "A price or skill size is unknown. No partial total is shown."}</p>}
      {(over || overtime) && <p role="status" className="font-semibold text-amber-800 dark:text-amber-300">
        {over && "Over your budget. "}{overtime && "More review time needed. "}Try fewer participants or a smaller comparison plan.
      </p>}
    </div>}
    {ready && <>
    <div className="grid gap-3 sm:grid-cols-2">
      {field("Available budget (USD)", budget, setBudget)}
      {!ai && <>
        <label className={s.label}>Reviewers
          <input type="number" className={s.input} value={reviewers} min={1} step={1}
            onChange={e => setReviewers(e.target.value)} />
        </label>
        {field("Hours available per reviewer", hours, setHours)}
        {ready && <p role="status" className="self-center text-sm">
          About {Math.ceil(battles / teamSize).toLocaleString()} battles and {(review / teamSize).toFixed(1)} hours per reviewer if split evenly.
        </p>}
      </>}
    </div>
    <p className={s.hint}>{Number(tokens) > 0 ? Number(tokens) : 500} tokens per answer{!ai && ` · ${Number(minutes) > 0 ? Number(minutes) : 2} minutes per battle`} · USD at catalogue rates</p>
    <details>
      <summary className="cursor-pointer text-sm font-medium">Adjust assumptions</summary>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {!ai && field("Minutes per battle", minutes, setMinutes, 0.01)}
        {field("Tokens per answer", tokens, setTokens, 1)}
        {field("Characters per token", chars, setChars, 0.1)}
      </div>
      <p className={s.hint}>Uses catalogue rates, {Number(tokens) > 0 ? Number(tokens) : 500} output tokens, {perToken} characters per token and 40 tokens of formatting. {preview ? "Inputs are averaged across your upload." : "Existing input lengths are unavailable and excluded."} Package size is estimated from file bytes. {ai ? "Each judge reads both answers plus about 500 extra instruction tokens and generates 150 tokens." : "Assumes equal participation and " + (Number(minutes) > 0 ? Number(minutes) : 2) + " minutes per vote."} Reasoning tokens and retries can increase costs.</p>
    </details>
    </>}
    <p className={s.hint}>Planning only. Saving a draft does not run models, reserve funds or change spending limits.</p>
  </section>;
}
