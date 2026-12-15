import { BenchmarkDatasetDownload } from "./BenchmarkDatasetDownload";
import { caseLabel } from "./platformUtils";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { LockKeyhole, ShieldCheck } from "lucide-react";
import { useAuth } from "../../auth/use-auth-hook";
import { arenaRequest } from "../../api/arenaRequest";
import type { Evaluation, EvaluationMethod } from "../../types/platform";
import { QueryState } from "./PlatformUI";
import { platformStyles as s } from "./platformStyles";
import { evaluationLink } from "./platformUtils";

type Case = {
  id: string; input: unknown; topic?: string | null; source_title?: string | null;
  source_page_start?: number | null; source_page_end?: number | null;
  translation_reviewed?: boolean | null;
};
type Detail = Case & {
  reference?: string | null;
  answers: { model_id: string; output: string; finish_reason?: string | null }[];
  comparisons: { id: string; model_a: string; model_b: string; result: string;
    judgements: { judge_model_id: string; verdict: string; reason: string }[] }[];
};
type Evidence = {
  items: Case[]; total: number; case_count: number; topics: string[];
  full_access: boolean; sample_count: number; dataset_version?: number;
  run_id?: string; reference_mode?: string; references_available: boolean;
  methodology?: { status: string; completed_at?: string; model_ids: string[];
    judge_model_ids: string[]; prompt: string; judge_instructions: string;
    generation_settings: unknown; pairing_protocol: string; judging_protocol: string;
    rubric: string; total_pairs: number; completed_pairs: number } | null;
};
function useEvidence<T>(id: string, method: EvaluationMethod, runId: string | null | undefined, extra: Record<string,string>, enabled = true) {
  const auth = useAuth();
  const viewer = auth.isAuthenticated ? auth.currentUser?.id : "public";
  return useQuery({
    queryKey: ["platform", viewer, "evidence", id, method, runId ?? null, extra],
    queryFn: async ({signal}) => {
      if (auth.isAuthenticated && !(await auth.getToken())) throw new Error("Please sign in again.");
      const params = new URLSearchParams({method, ...(runId ? {run_id:runId} : {}), ...extra});
      return arenaRequest<T>(`/platform/evaluations/${encodeURIComponent(id)}/evidence?${params}`, {signal, cache:"no-store"}, {signedIn:auth.isAuthenticated});
    },
    enabled: enabled && !auth.isLoading && Boolean(viewer),
    gcTime: 0, staleTime: 0, retry: false,
  });
}
function exampleText(input: unknown): string {
  if (typeof input === "string") return input;
  if (input == null) return "No text preview available.";
  if (Array.isArray(input)) return input.map(exampleText).join("\n");
  if (typeof input !== "object") return String(input);
  return Object.entries(input).map(([key, value]) => {
    if (key === "audio_len" && typeof value === "number") return `Audio length · ${value} s`;
    const label = key.replace(/_/g, " ").replace(/^./, c => c.toUpperCase());
    return `${label} · ${exampleText(value)}`;
  }).join("\n");
}

function CaseCard({item, evaluation, method, runId}: {item:Case; evaluation:Evaluation; method:EvaluationMethod; runId?:string|null}) {
  const [expanded,setExpanded] = useState(false);
  const detail = useEvidence<Detail>(evaluation.id,method,runId,{case_id:item.id},expanded);
  const preview = <span className="mt-2 block whitespace-pre-wrap [overflow-wrap:anywhere] font-medium">{exampleText(item.input)}</span>;
  if (method !== "ai" && !item.source_title) return (
    <article className={`${s.card} p-4`}>
      <span className={`${s.muted} break-all`}>{item.id}{item.topic && ` · ${item.topic}`}</span>
      {preview}
    </article>
  );
  return <article className={`${s.card} p-4`}>
    <button type="button" className="w-full text-left" aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>
      <span className="flex flex-wrap gap-2 text-xs text-neutral-500"><span>{item.id}</span>{item.topic && <span className={s.pill}>{item.topic}</span>}</span>
      {preview}
      <span className="mt-2 block text-sm text-primary-700 dark:text-primary-300">{expanded ? "Hide details" : "View details"}</span>
    </button>
    {expanded && <div className="mt-4 border-t border-neutral-200 pt-4 dark:border-neutral-700">
      <QueryState loading={detail.isLoading} error={detail.error} onRetry={()=>void detail.refetch()}>
        {detail.data && <>
          {detail.data.reference && <section className="rounded-lg bg-neutral-100 p-4 dark:bg-neutral-800">
            <h3 className="font-semibold">Reference answer</h3>
            <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6">{detail.data.reference}</p>
            {detail.data.translation_reviewed===false && <p className="mt-2 text-xs text-neutral-500">AI-assisted translation; specialist review pending.</p>}
          </section>}
          {detail.data.source_title && <p className="mt-3 break-words text-xs text-neutral-500">Source: {detail.data.source_title}{detail.data.source_page_start != null && ` · PDF page ${detail.data.source_page_start}${detail.data.source_page_end && detail.data.source_page_end!==detail.data.source_page_start ? "–"+detail.data.source_page_end : ""}`}</p>}
          {detail.data.answers.length>0 && <details className="mt-4">
            <summary className="cursor-pointer font-medium">Model answers ({detail.data.answers.length})</summary>
            <div className="mt-3 grid gap-3 lg:grid-cols-2">{detail.data.answers.map(a=><section key={a.model_id} className="min-w-0 rounded-lg border border-neutral-200 p-3 dark:border-neutral-700">
              <h4 className="break-all text-sm font-medium">{a.model_id}</h4>
              <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6">{a.output || "No visible answer recorded."}</p>
            </section>)}</div>
          </details>}
          {detail.data.comparisons.length>0 && <details className="mt-4">
            <summary className="cursor-pointer font-medium">AI judgments ({detail.data.comparisons.length})</summary>
            <div className="mt-3 space-y-3">{detail.data.comparisons.map(c=><section key={c.id} className="rounded-lg border border-neutral-200 p-3 dark:border-neutral-700">
              <p className="break-words text-sm font-semibold">{c.model_a} vs {c.model_b}</p>
              <p className="mt-1 text-sm">Result: {c.result==="a" ? c.model_a : c.result==="b" ? c.model_b : c.result==="draw" ? "Tie" : c.result==="both_worst" ? "Both poor" : "Not recorded"}</p>
              {c.judgements.map((j,i)=><div key={i} className="mt-2 text-sm"><p className="break-all text-xs text-neutral-500">{j.judge_model_id}</p><p className="whitespace-pre-wrap break-words leading-6">{j.reason}</p></div>)}
            </section>)}</div>
          </details>}
        </>}
      </QueryState>
    </div>}
  </article>;
}
export default function EvaluationEvidence({evaluation,method,runId,tab}: {evaluation:Evaluation;method:EvaluationMethod;runId?:string|null;tab:"questions"|"methodology"}) {
  const auth=useAuth();
  const [q,setQ]=useState("");
  const [topic,setTopic]=useState("");
  const [page,setPage]=useState(0);
  const label=caseLabel(evaluation);
  const query=useEvidence<Evidence>(evaluation.id,method,runId,{limit:"25",offset:String(page*25),q,topic});
  const data=query.data;
  const download = method === "script" && evaluation.benchmark_id && evaluation.participant_access === "public"
    ? <BenchmarkDatasetDownload evaluation={evaluation} /> : null;
  if (tab === "questions" && data && !data.case_count) {
    return <section className="space-y-3">
      <h2 className="text-xl font-semibold">{label}</h2>
      <p className={s.muted}>No {label.toLowerCase()} are available to preview here.</p>
      {download}
    </section>;
  }
  return <QueryState loading={query.isLoading || auth.isLoading} error={query.error} onRetry={()=>void query.refetch()}>
    {data && (tab==="questions" ? <section className="space-y-4">
      <h2 className="text-xl font-semibold">{label} ({data.case_count})</h2>
      {download}
      <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4 dark:border-neutral-700 dark:bg-neutral-800">
        <p className="flex items-center gap-2 font-semibold"><ShieldCheck size={19} aria-hidden="true"/> Benchmark integrity</p>
        <p className="mt-2 text-sm leading-6">{data.full_access ? "You can view the full available test set." : data.sample_count ? `Showing ${data.sample_count} public samples of ${data.case_count}.` : "No public preview is available for this evaluation."} Access controls discourage bulk collection, but cannot guarantee that data will not be used for AI training.</p>
        {!auth.isAuthenticated && evaluation.status === "published" && !data.full_access && data.case_count>data.sample_count && <button type="button" className={`${s.primaryButton} mt-3`} onClick={()=>auth.login()}><LockKeyhole size={16}/>Sign in to view all {data.case_count} {label.toLowerCase()}</button>}
        {auth.isAuthenticated && !data.full_access && <p className="mt-2 text-sm">Full material access is restricted for this evaluation.</p>}
      </div>
      {(data.full_access || data.sample_count > 0) && <>
      <div className="flex flex-wrap gap-3">
        <input type="search" aria-label={`Search ${label.toLowerCase()}`} className={`${s.input} flex-1`} value={q} placeholder={`Search ${label.toLowerCase()}`} onChange={e=>{setQ(e.target.value);setPage(0);}}/>
        {data.topics.length>0 && <select className={`${s.input} !w-auto max-w-full`} aria-label="Topic" value={topic} onChange={e=>{setTopic(e.target.value);setPage(0);}}><option value="">All topics</option>{data.topics.map(t=><option key={t}>{t}</option>)}</select>}
      </div>
      {data.items.map(item=><CaseCard key={item.id} item={item} evaluation={evaluation} method={method} runId={data.run_id ?? runId}/>)}
      {!data.items.length && <p className={s.muted}>No matching {label.toLowerCase()} available.</p>}
      {data.total>25 && <div className="flex items-center gap-3"><button className={s.secondaryButton} disabled={page===0} onClick={()=>setPage(page-1)}>Previous</button><span className="text-sm">Page {page+1} of {Math.ceil(data.total/25)}</span><button className={s.secondaryButton} disabled={(page+1)*25>=data.total} onClick={()=>setPage(page+1)}>Next</button></div>}
      </>}
      {evaluation.status === "published" && <Link className={s.textButton} to={evaluationLink("/studio",evaluation.id,{action:"contribute"})}>Suggest a correction or add an example</Link>}
    </section> : <section className={`${s.card} space-y-4 p-5`}>
      <h2 className="text-xl font-semibold">Methodology</h2>
      <p className="text-sm">{evaluation.description}</p>
      <dl className="grid gap-4 text-sm sm:grid-cols-2">
        <div><dt className={s.muted}>Dataset version</dt><dd>{data.dataset_version ?? "Not recorded"}</dd></div>
        <div><dt className={s.muted}>{label}</dt><dd>{data.case_count}</dd></div>
        {data.methodology && <>
          <div><dt className={s.muted}>Completed</dt><dd>{data.methodology.completed_at ? new Date(data.methodology.completed_at.endsWith("Z") ? data.methodology.completed_at : data.methodology.completed_at+"Z").toLocaleString() : "Not recorded"}</dd></div>
          <div><dt className={s.muted}>Comparisons</dt><dd>{data.methodology.completed_pairs}/{data.methodology.total_pairs}</dd></div>
          <div><dt className={s.muted}>Reference mode</dt><dd>{data.reference_mode==="reference" ? "With reference answers" : "Blind judging"}</dd></div>
          <div><dt className={s.muted}>AI judges</dt><dd className="break-all">{data.methodology.judge_model_ids.join(", ")}</dd></div>
          <div className="sm:col-span-2"><dt className={s.muted}>Candidate models</dt><dd className="break-words">{data.methodology.model_ids.join(", ")}</dd></div>
          <div><dt className={s.muted}>Pairing protocol</dt><dd className="break-all">{data.methodology.pairing_protocol}</dd></div>
          <div><dt className={s.muted}>Judging protocol</dt><dd className="break-all">{data.methodology.judging_protocol}</dd></div>
        </>}
      </dl>
      {data.methodology && [["Candidate prompt",data.methodology.prompt],["Judging criteria",data.methodology.rubric],["Judge instructions",data.methodology.judge_instructions],["Generation settings",JSON.stringify(data.methodology.generation_settings,null,2)]].map(([name,value])=><details key={name} className="border-t border-neutral-200 pt-3 dark:border-neutral-700"><summary className="cursor-pointer font-medium">{name}</summary><p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6">{value}</p></details>)}
      {!data.methodology && <p className={s.muted}>Detailed AI run settings are not recorded for this method.</p>}
    </section>)}
  </QueryState>;
}
