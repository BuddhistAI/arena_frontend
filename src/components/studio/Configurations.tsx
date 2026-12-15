import ModelSelection from "./ModelSelection";
import { X } from "lucide-react";
import { baseline, participantName } from "./baseline";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { contributionsApi as api } from "../../api/contributions";
import type { HumanConfiguration, PackageVersion } from "../../types/contributions";
import type { OpenRouterModel } from "../../types/arenaModel";
import { formStyles as styles } from "./formUtils";
import { FormFeedback } from "./FormUI";
import { useAuth } from "../../auth/use-auth-hook";

export function PackageImporter({ onAdded }: { onAdded: (item: PackageVersion) => void }) {
  const [name, setName] = useState("");
  const [file, setFile] = useState<File>();
  const [github, setGithub] = useState("");
  const [share, setShare] = useState(false);
  const upload = useMutation({
    mutationFn: () => {
      const data = new FormData();
      data.set("name", name.trim());
      data.set("share_consent", String(share));
      if (file) data.set("file", file);
      else data.set("github", github.trim());
      return api.uploadPackage(data);
    },
    onSuccess: (item) => {
      setShare(false);
      onAdded(item);
    },
  });
  return (
    <details className="rounded-xl border border-neutral-300 p-4 dark:border-neutral-700">
      <summary className="cursor-pointer font-medium">Import a skill package</summary>
      <div className="mt-4 space-y-4">
        <p className={styles.hint}>Upload a ZIP with SKILL.md, CLAUDE.md, AGENTS.md or INSTRUCTIONS.md as the main file. Include other context as Markdown, text, JSON, YAML or CSV files. Use up to 100 files and 2 MiB total. GitHub folders need SKILL.md. Remove secrets and personal data. Check copyright and permission to send text to model providers. Package names and version hashes appear in results. Models may quote private text in their answers.</p>
        <label className={styles.label}>Package name
          <input className={styles.input} value={name} maxLength={100} onChange={e => setName(e.target.value)} />
        </label>
        <label className={styles.label}>ZIP file
          <input type="file" accept=".zip" className={styles.input} disabled={!!github} onChange={e => setFile(e.target.files?.[0])} />
        </label>
        <label className={styles.label}>Or public GitHub folder (pinned at import)
          <input className={styles.input} disabled={!!file} value={github} onChange={e => setGithub(e.target.value)} />
        </label>
        <label className="block text-sm">
          <input type="checkbox" checked={share} onChange={e => setShare(e.target.checked)} /> I authorize all signed-in users to download and reuse this version.
        </label>
        <button type="button" className={styles.secondary} disabled={upload.isPending || !name.trim() || !(file || github.trim())} onClick={() => upload.mutate()}>
          {upload.isPending ? "Validating…" : "Validate and save version"}
        </button>
        <FormFeedback error={upload.error} success={upload.data && `Saved ${upload.data.name} · ${upload.data.digest.slice(0,12)}. Choose it on any model card.`} />
      </div>
    </details>
  );
}

interface Props {
  cards: HumanConfiguration[];
  setCards: (cards: HumanConfiguration[]) => void;
  models?: OpenRouterModel[];
  locked: boolean;
  loading: boolean;
}

export default function Configurations({ cards, setCards, models = [], locked, loading }: Props) {
  const { currentUser } = useAuth();
  const versions = useQuery({ queryKey: ["packages", currentUser?.id], queryFn: api.packages, retry: false });
  const download = useMutation({ mutationFn: api.downloadPackage });
  const cache = useQueryClient();
  const packages = versions.data ?? [];
  const catalogue = new Map(models.map(model => [model.id, model]));
  function add(picks: OpenRouterModel[]) {
    setCards([...cards, ...picks.map(model => ({
      ...baseline(model.id), name: participantName(model.name || model.id),
    }))].slice(0, 20));
  }

  return (
    <section aria-label="Models to compare" className="space-y-4">
      <div>
        <h3 className="flex items-center justify-between gap-2 font-semibold">
          Models to compare
          <span className="text-sm font-normal text-neutral-600 dark:text-neutral-300">
            {cards.length} / 20
          </span>
        </h3>
        {!locked && (
          <p className={styles.hint}>
            Choose at least two participants. Pick the same model twice to compare it with and without a skill.
          </p>
        )}
      </div>
      {!locked && cards.length < 20 && (
        <div>
          <label className={styles.label} htmlFor="battle-model">Add a model</label>
          {loading ? <p role="status">Loading models…</p> :
            <ModelSelection id="battle-model" models={models} selected={cards.map(c => c.model_id)} add={add} limit={20} />}
        </div>
      )}
      {!locked && <p role="status" className="sr-only">{cards.length} participants selected</p>}
      {versions.isError && <p role="alert">Could not load the package library.</p>}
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
                  <button type="button" aria-label={`Remove ${title}`}
                    className="shrink-0 rounded-lg p-2 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                    onClick={() => setCards(cards.filter((_, i) => i !== index))}>
                    <X size={18} aria-hidden />
                  </button>
                )}
              </div>
              <label className="mt-3 block text-sm font-medium">
                Skill package
                <select className={styles.input + " mt-1.5 min-w-0 !text-sm"}
                  disabled={locked} value={card.package_id ?? ""} onChange={e => chooseSkill(e.target.value)}>
                  <option value="">Raw model · no skill</option>
                  {card.package_id && !pkg && <option value={card.package_id}>Pinned version {card.package_id.slice(0,8)}</option>}
                  {packages.map(p => {
                    const unsupported = card.harness === "direct-v1" && p.manifest.some(file => file.role === "script");
                    return (
                      <option key={p.id} value={p.id} disabled={unsupported}>
                        {p.name} · {p.digest.slice(0,8)}{unsupported ? " · contains scripts" : ""}
                      </option>
                    );
                  })}
                </select>
              </label>
              {duplicate && !locked && (
                <p className="mt-2 text-sm text-amber-800 dark:text-amber-300">
                  This participant is already selected. Choose a different skill or remove this card.
                </p>
              )}
            {pkg && <details className="mt-2 break-words text-sm">
              <summary className="cursor-pointer">Package details · {pkg.manifest.length} files</summary>
              {pkg.provenance.commit_sha && <p>Commit {pkg.provenance.commit_sha}</p>}
              <ul>{pkg.manifest.map(f => <li key={f.path}>{f.path} · {f.role} · {f.size} bytes</li>)}</ul>
              <button type="button" className={styles.quiet} onClick={() => download.mutate(pkg.id)}>Download this version</button>
            </details>}

            </article>
          );
        })}
      </div>
      {!locked && <PackageImporter onAdded={p => cache.setQueryData<PackageVersion[]>(["packages", currentUser?.id],
        (current = []) => [p, ...current.filter(item => item.id !== p.id)])} />}
    </section>
  );
}
