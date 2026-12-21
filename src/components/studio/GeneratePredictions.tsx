import SkillLibrary from "./SkillLibrary";
import { useState, useRef } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { arenaRequest } from "../../api/arenaRequest";
import { contributionsApi } from "../../api/contributions";
import { useAuth } from "../../auth/use-auth-hook";
import ModelCombobox from "../ModelCombobox";
import { FormFeedback } from "./FormUI";
import { formStyles as s, money } from "./formUtils";
import { groupSkills, sharedBy } from "./skillGroups";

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
  const { t } = useTranslation();
  const statusName = (status: string) =>
    t(`studioSetup.runStatus.${status}`, { defaultValue: status.replace(/_/g, " ") });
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
      <h2 className="font-semibold">{t("studioSetup.predictions.title")}</h2>
      <p className={s.hint}>{t("studioSetup.predictions.intro")}</p>
      {skill && <div className="mt-4"><SkillLibrary /></div>}
      <form
        className="mt-4 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          generate.mutate(new FormData(e.currentTarget));
        }}
      >
        <div className="flex gap-2">
          {["models", "skills"].map((name, i) => (
            <button
              type="button"
              key={name}
              aria-pressed={skill === !!i}
              className={skill === !!i ? s.primary : s.secondary}
              onClick={() => setSkill(!!i)}
            >
              {t(`studioSetup.predictions.${name}`)}
            </button>
          ))}
        </div>
        <label className={s.label}>
          {t("studioSetup.predictions.entryName")}
          <input name="name" className={s.input} maxLength={120} required />
        </label>
        {skill ? (
          <label className={s.label}>
            {t("studioSetup.predictions.skillVersion")}
            <select className={s.input} name="package" required>
              <option value="">{t("studioSetup.predictions.choosePackage")}</option>
              {groupSkills(
                (packages.data ?? []).filter((p) => !p.manifest.some((f) => f.role === "script")),
              ).map((group) => (
                <optgroup key={group.key} label={group.label}>
                  {group.items.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} · {p.digest.slice(0, 10)}
                      {sharedBy(p)}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
        ) : (
          <label className={s.label}>
            {t("studioSetup.predictions.prompt")}
            <textarea name="prompt" maxLength={4000} className={s.input} />
          </label>
        )}
        <label className={s.label} htmlFor="generate-model">
          {t("studioSetup.predictions.model")}
        </label>
        <ModelCombobox
          id="generate-model"
          models={models.data?.models ?? []}
          value={model}
          onChange={setModel}
        />
        <label className={s.label}>
          {t("studioSetup.predictions.maxTokens")}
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
          {t("studioSetup.predictions.maxSpend")}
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
          {t("studioSetup.predictions.submit")}
        </button>
        <FormFeedback
          error={generate.error || jobs.error || models.error || packages.error}
          success={
            generate.isSuccess
              ? t("studioSetup.predictions.queued")
              : undefined
          }
        />
      </form>
      {jobs.data?.map((job) => (
        <p className={s.hint} key={job.id}>
          {[job.name, job.model_id, statusName(job.status),
            t("studioSetup.predictions.answers", { count: job.completed }),
            t("studioSetup.predictions.spentOf", { spent: money(job.spent), budget: money(job.budget) }),
          ].join(" · ")}
        </p>
      ))}
    </section>
  );
}
