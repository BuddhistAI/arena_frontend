import { PackageImporter } from "./Configurations";
import { useState, useRef } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { arenaRequest } from "../../api/arenaRequest";
import { contributionsApi } from "../../api/contributions";
import { useAuth } from "../../auth/use-auth-hook";
import ModelCombobox from "../ModelCombobox";
import { FormFeedback } from "./FormUI";
import { formStyles as s, money } from "./formUtils";

interface Job {
  id: string;
  name: string;
  model_id: string;
  status: string;
  spent: number;
  budget: number;
  completed: number;
}
export default function GeneratePredictions({ id }: { id: string }) {
  const { currentUser } = useAuth();
  const [model, setModel] = useState("");
  const [skill, setSkill] = useState(false);
  const identity = useRef({ body: "", id: "" });
  const route =
    "/platform/evaluations/" + encodeURIComponent(id) + "/predictions";
  const models = useQuery({
    queryKey: ["platform", "availableModels", currentUser?.id],
    queryFn: contributionsApi.availableModels,
  });
  const packages = useQuery({
    queryKey: ["packages", currentUser?.id],
    queryFn: contributionsApi.packages,
    enabled: skill,
  });
  const jobs = useQuery({
    queryKey: ["predictions", currentUser?.id, id],
    queryFn: () => arenaRequest<Job[]>(route),
    refetchInterval: (q) =>
      q.state.data?.some((j) => ["queued", "running"].includes(j.status))
        ? 4000
        : false,
  });
  const generate = useMutation({
    mutationFn: (form: FormData) => {
      const body = {
        model_id: model,
        name: form.get("name"),
        prompt: form.get("prompt") || "",
        package_id: form.get("package") || null,
        budget_usd: Number(form.get("budget")),
        max_tokens: Number(form.get("tokens")),
      };
      const key = JSON.stringify(body);
      if (key !== identity.current.body)
        identity.current = { body: key, id: crypto.randomUUID() };
      return arenaRequest(route, {
        method: "POST",
        body: JSON.stringify({ ...body, request_id: identity.current.id }),
      });
    },
    onSuccess: () => {
      identity.current.body = "";
      void jobs.refetch();
    },
  });
  return (
    <section className={s.card}>
      <h2 className="font-semibold">Generate and score predictions</h2>
      <p className={s.hint}>
        One direct API configuration per run. Only text inputs are sent to the
        provider. Reference answers stay private. The evaluation funding source
        pays for generation, including partial results.
      </p>
      {skill && <PackageImporter onAdded={()=>void packages.refetch()}/>}
      <form
        className="mt-4 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          generate.mutate(new FormData(e.currentTarget));
        }}
      >
        <div className="flex gap-2">
          {["Models", "Skills"].map((name, i) => (
            <button
              type="button"
              key={name}
              aria-pressed={skill === !!i}
              className={skill === !!i ? s.primary : s.secondary}
              onClick={() => setSkill(!!i)}
            >
              {name}
            </button>
          ))}
        </div>
        <label className={s.label}>
          Entry name
          <input name="name" className={s.input} maxLength={120} required />
        </label>
        {skill ? (
          <label className={s.label}>
            Skill version
            <select className={s.input} name="package" required>
              <option value="">Choose a text-only package</option>
              {packages.data
                ?.filter((p) => !p.manifest.some((f) => f.role === "script"))
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} · {p.digest.slice(0, 10)}
                  </option>
                ))}
            </select>
          </label>
        ) : (
          <label className={s.label}>
            Optional prompt
            <textarea name="prompt" maxLength={4000} className={s.input} />
          </label>
        )}
        <label className={s.label} htmlFor="generate-model">
          Execution model
        </label>
        <ModelCombobox
          id="generate-model"
          models={models.data?.models ?? []}
          value={model}
          onChange={setModel}
        />
        <label className={s.label}>
          Maximum tokens per answer
          <input
            className={s.input}
            name="tokens"
            type="number"
            required
            min="64"
            max="8192"
            defaultValue={1024}
          />
        </label>
        <label className={s.label}>
          Maximum spend for this run (USD)
          <input
            name="budget"
            className={s.input}
            type="number"
            min="0.01"
            step="0.01"
            max="1000"
            required
          />
        </label>
        <button disabled={!model || generate.isPending} className={s.primary}>
          Generate and score
        </button>
        <FormFeedback
          error={generate.error || jobs.error || models.error || packages.error}
          success={
            generate.isSuccess
              ? "Run queued. Submitted files are scored by the benchmark worker."
              : undefined
          }
        />
      </form>
      {jobs.data?.map((job) => (
        <p className={s.hint} key={job.id}>
          {job.name} · {job.model_id} · {job.status} · {job.completed} answers ·{" "}
          {money(job.spent)} of {money(job.budget)}
        </p>
      ))}
    </section>
  );
}
