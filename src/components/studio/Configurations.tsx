import ModelSelection from "./ModelSelection";
import SkillLibrary from "./SkillLibrary";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { baseline, participantName } from "./baseline";
import { useMutation, useQuery } from "@tanstack/react-query";
import { contributionsApi as api } from "../../api/contributions";
import type { HumanConfiguration, PackageVersion } from "../../types/contributions";
import type { OpenRouterModel } from "../../types/arenaModel";
import { formStyles as styles } from "./formUtils";
import { DIRECT, SCRIPTS, hasScripts, skillProblem } from "./skillScripts";
import { FormFeedback } from "./FormUI";
import { useAuth } from "../../auth/use-auth-hook";

interface Props {
  cards: HumanConfiguration[];
  setCards: (cards: HumanConfiguration[]) => void;
  models?: OpenRouterModel[];
  locked: boolean;
  loading: boolean;
}

/** Skills with scripts need the mode that can run them. Other modes (set through the API) are kept. */
const harnessFor = (current: string, skill?: PackageVersion) =>
  [DIRECT, SCRIPTS].includes(current) ? (skill && hasScripts(skill) ? SCRIPTS : DIRECT) : current;

export default function Configurations({ cards, setCards, models = [], locked, loading }: Props) {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const versions = useQuery({ queryKey: ["packages", currentUser?.id], queryFn: api.packages, retry: false });
  const harnesses = useQuery({ queryKey: ["harnesses", currentUser?.id], queryFn: api.harnesses, retry: false });
  const canRunScripts = harnesses.data?.includes(SCRIPTS) ?? false;
  const download = useMutation({ mutationFn: api.downloadPackage });
  const packages = versions.data ?? [];
  const catalogue = new Map(models.map(model => [model.id, model]));
  function add(picks: OpenRouterModel[]) {
    setCards([...cards, ...picks.map(model => ({
      ...baseline(model.id), name: participantName(model.name || model.id),
    }))].slice(0, 20));
  }

  return (
    <section aria-label={t("studio.configurations.title")} className="space-y-4">
      <div>
        <h3 className="flex items-center justify-between gap-2 font-semibold">
          {t("studio.configurations.title")}
          <span className="text-sm font-normal text-neutral-600 dark:text-neutral-300">
            {cards.length} / 20
          </span>
        </h3>
        {!locked && (
          <p className={styles.hint}>
            {t("studio.configurations.hint")}
          </p>
        )}
      </div>
      {!locked && cards.length < 20 && (
        <div>
          <label className={styles.label} htmlFor="battle-model">{t("studio.configurations.add")}</label>
          {loading ? <p role="status">{t("studio.configurations.loading")}</p> :
            <ModelSelection id="battle-model" models={models} selected={cards.map(c => c.model_id)} add={add} limit={20} />}
        </div>
      )}
      {!locked && <p role="status" className="sr-only">{t("studio.configurations.selected", { count: cards.length })}</p>}
      {versions.isError && <p role="alert">{t("studio.configurations.skillsFailed")}</p>}
      <FormFeedback error={download.error} />
      <div className="grid gap-3 sm:grid-cols-2">
        {cards.map((card, index) => {
          const pkg = packages.find(p => p.id === card.package_id);
          const model = catalogue.get(card.model_id);
          const modelName = model?.name || card.model_id;
          const title = card.name || participantName(modelName, pkg?.name);
          const duplicate = cards.slice(0, index).some(other =>
            other.model_id === card.model_id && other.harness === card.harness &&
            other.prompt === card.prompt && other.max_tokens === card.max_tokens &&
            other.temperature === card.temperature && other.package_id === card.package_id
          );
          function chooseSkill(id: string) {
            const skill = packages.find(p => p.id === id);
            setCards(cards.map((item, i) => i === index ? {
              ...item, package_id: skill?.id ?? null, name: participantName(modelName, skill?.name),
              harness: harnessFor(item.harness, skill),
            } : item));
          }
          return (
            <article key={index} aria-label={title}
              className="min-w-0 rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-700 dark:bg-neutral-900">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h4 className="font-semibold leading-snug [overflow-wrap:anywhere]">{title}</h4>
                  <p className="mt-1 text-xs text-neutral-600 [overflow-wrap:anywhere] dark:text-neutral-300">
                    {[model?.provider, card.model_id !== title ? card.model_id : null].filter(Boolean).join(" · ")}
                  </p>
                </div>
                {!locked && (
                  <button type="button" aria-label={t("studio.configurations.remove", { name: title })}
                    className="shrink-0 rounded-lg p-2 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                    onClick={() => setCards(cards.filter((_, i) => i !== index))}>
                    <X size={18} aria-hidden />
                  </button>
                )}
              </div>
              <label className="mt-3 block text-sm font-medium">
                {t("studio.configurations.skill")}
                <select className={styles.input + " mt-1.5 min-w-0 !text-sm"}
                  disabled={locked} value={card.package_id ?? ""} onChange={e => chooseSkill(e.target.value)}>
                  <option value="">{t("studio.configurations.noSkill")}</option>
                  {card.package_id && !pkg && <option value={card.package_id}>{t("studio.configurations.pinned", { id: card.package_id.slice(0,8) })}</option>}
                  {packages.map(p => {
                    const unsupported = [DIRECT, SCRIPTS].includes(card.harness) && (skillProblem(p, canRunScripts) ||
                      (hasScripts(p) && model?.supports_tools === false && t("studio.skills.problems.modelNoTools")));
                    return (
                      <option key={p.id} value={p.id} disabled={!!unsupported}>
                        {p.name} · {p.digest.slice(0,8)}{unsupported ? ` · ${unsupported}` : ""}
                      </option>
                    );
                  })}
                </select>
              </label>
              {card.harness === SCRIPTS && (
                <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300">
                  {t("studio.configurations.scriptsHint")}
                </p>
              )}
              {duplicate && !locked && (
                <p className="mt-2 text-sm text-amber-800 dark:text-amber-300">
                  {t("studio.configurations.duplicate")}
                </p>
              )}
            {pkg && <details className="mt-2 break-words text-sm">
              <summary className="cursor-pointer">{t("studio.configurations.details", { count: pkg.manifest.length })}</summary>
              {pkg.provenance.commit_sha && <p>{t("studio.configurations.commit", { sha: pkg.provenance.commit_sha })}</p>}
              <ul>{pkg.manifest.map(f => <li key={f.path}>{f.path} · {f.role} · {t("studio.configurations.bytes", { count: f.size })}</li>)}</ul>
              <button type="button" className={styles.quiet} onClick={() => download.mutate(pkg.id)}>{t("studio.configurations.download")}</button>
            </details>}

            </article>
          );
        })}
      </div>
      {!locked && <SkillLibrary canRunScripts={canRunScripts} onDeleted={id => setCards(cards.map(card => card.package_id === id ? {
        ...card, package_id: null, harness: harnessFor(card.harness), name: participantName(catalogue.get(card.model_id)?.name || card.model_id),
      } : card))} />}
    </section>
  );
}
