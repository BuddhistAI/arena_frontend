import SkillLibrary from "./SkillLibrary";
import { OriginTag } from "./SelectedModels";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { participantName } from "./baseline";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { contributionsApi as api } from "../../api/contributions";
import type { HumanConfiguration } from "../../types/contributions";
import type { OpenRouterModel } from "../../types/arenaModel";
import { formStyles as styles } from "./formUtils";
import { DIRECT, SCRIPTS, hasScripts, skillProblem } from "./skillScripts";
import { groupSkills, sharedBy } from "./skillGroups";
import { giveSkill, harnessFor, skillSummary, type SkillResult } from "./skillCards";
import { FormFeedback } from "./FormUI";
import { useAuth } from "../../auth/use-auth-hook";

interface Props {
  cards: HumanConfiguration[];
  setCards: (cards: HumanConfiguration[]) => void;
  models?: OpenRouterModel[];
  locked: boolean;
  /** Models the model assistant added; the others were added by hand. Tags show only once it has added any. */
  suggested?: ReadonlySet<string>;
}

// The list of what will be compared, with human grading: a card per model
// and skill. Models are added beside it, by the model assistant or a search.
export default function Configurations({ cards, setCards, models = [], locked, suggested }: Props) {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const versions = useQuery({ queryKey: ["packages", currentUser?.id], queryFn: api.packages, retry: false });
  const harnesses = useQuery({ queryKey: ["harnesses", currentUser?.id], queryFn: api.harnesses, retry: false });
  const canRunScripts = harnesses.data?.includes(SCRIPTS) ?? false;
  const download = useMutation({ mutationFn: api.downloadPackage });
  const packages = versions.data ?? [];
  const catalogue = new Map(models.map(model => [model.id, model]));
  const usable = packages.filter(p => !skillProblem(p, canRunScripts));
  const [bulkSkill, setBulkSkill] = useState("");
  const [keepRaw, setKeepRaw] = useState(true);
  const [bulkResult, setBulkResult] = useState<{ skill: string; result: SkillResult } | null>(null);
  const chosenSkill = usable.find(p => p.id === bulkSkill) ?? usable[0];
  function applyBulk() {
    if (!chosenSkill) return;
    const result = giveSkill(cards, chosenSkill, keepRaw,
      id => catalogue.get(id)?.name || id, id => catalogue.get(id)?.supports_tools !== false);
    setCards(result.cards);
    setBulkResult({ skill: chosenSkill.name, result });
  }
  const tagged = !!suggested?.size;

  return (
    <section aria-label={t("studio.configurations.title")} className="space-y-3">
      {!locked && <p role="status" className="sr-only">{t("studio.configurations.selected", { count: cards.length })}</p>}
      {versions.isError && <p role="alert">{t("studio.configurations.skillsFailed")}</p>}
      <FormFeedback error={download.error} />
      <ul className="space-y-2" aria-label={t("studio.configurations.title")}>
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
            <li key={index}>
            <article aria-label={title}
              className="min-w-0 rounded-xl border border-neutral-200 bg-white p-3 dark:border-neutral-700 dark:bg-neutral-900">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h4 className="font-semibold leading-snug [overflow-wrap:anywhere]">{title}</h4>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-neutral-600 [overflow-wrap:anywhere] dark:text-neutral-300">
                    <span>{[model?.provider, card.model_id !== title ? card.model_id : null].filter(Boolean).join(" · ")}</span>
                    {tagged && !locked && <OriginTag suggested={!!suggested?.has(card.model_id)} />}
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
              <label className="mt-2 flex items-center gap-2 text-sm font-medium">
                {t("studio.configurations.skill")}
                <select className={styles.input + " min-w-0 flex-1 !py-1.5 !text-sm"}
                  disabled={locked} value={card.package_id ?? ""} onChange={e => chooseSkill(e.target.value)}>
                  <option value="">{t("studio.configurations.noSkill")}</option>
                  {card.package_id && !pkg && <option value={card.package_id}>{t("studio.configurations.pinned", { id: card.package_id.slice(0,8) })}</option>}
                  {groupSkills(packages).map(group => (
                    <optgroup key={group.key} label={group.label}>
                      {group.items.map(p => {
                        const unsupported = [DIRECT, SCRIPTS].includes(card.harness) && (skillProblem(p, canRunScripts) ||
                          (hasScripts(p) && model?.supports_tools === false && t("studio.skills.problems.modelNoTools")));
                        return (
                          <option key={p.id} value={p.id} disabled={!!unsupported}>
                            {p.name} · {p.digest.slice(0,8)}{sharedBy(p)}{unsupported ? ` · ${unsupported}` : ""}
                          </option>
                        );
                      })}
                    </optgroup>
                  ))}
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
            </li>
          );
        })}
      </ul>
      {!locked && cards.length > 0 && chosenSkill && (
        <details className="rounded-xl border border-neutral-200 p-3 dark:border-neutral-700">
          <summary className="cursor-pointer text-sm font-medium text-primary-700 dark:text-primary-300">
            {t("studio.configurations.bulkLabel")}
          </summary>
          <div role="group" aria-label={t("studio.configurations.bulkLabel")} className="mt-3 space-y-3">
            <p className={styles.hint}>{t("studio.configurations.skillExplained")}</p>
            <label className="block text-sm font-medium">
              {t("studio.configurations.skill")}
              <select className={styles.input + " mt-1.5 min-w-0 !text-sm"} value={chosenSkill.id}
                onChange={e => setBulkSkill(e.target.value)}>
                {groupSkills(usable).map(group => (
                  <optgroup key={group.key} label={group.label}>
                    {group.items.map(p => <option key={p.id} value={p.id}>{p.name} · {p.digest.slice(0, 8)}{sharedBy(p)}</option>)}
                  </optgroup>
                ))}
              </select>
            </label>
            <label className="flex min-h-11 items-center gap-2 text-sm">
              <input type="checkbox" checked={keepRaw} onChange={e => setKeepRaw(e.target.checked)} />
              {t("studio.configurations.bulkKeepRaw")}
            </label>
            <button type="button" className={styles.primary} onClick={applyBulk}>{t("studio.configurations.bulkApply")}</button>
          </div>
        </details>
      )}
      {bulkResult && !locked && <p role="status" className="text-sm text-emerald-700 dark:text-emerald-300">
        {skillSummary(t, bulkResult.skill, bulkResult.result)}
      </p>}
      {!locked && <SkillLibrary canRunScripts={canRunScripts} onDeleted={id => setCards(cards.map(card => card.package_id === id ? {
        ...card, package_id: null, harness: harnessFor(card.harness), name: participantName(catalogue.get(card.model_id)?.name || card.model_id),
      } : card))} />}
    </section>
  );
}
