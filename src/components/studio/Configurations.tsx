import ModelCombobox from "../ModelCombobox";
import { baseline } from "./baseline";
import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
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
      <summary className="cursor-pointer font-medium">Add a package version</summary>
      <div className="mt-4 space-y-4">
        <p className={styles.hint}>Include SKILL.md and up to 99 additional UTF-8 files. ZIPs can use CLAUDE.md, AGENTS.md or INSTRUCTIONS.md as their sole entry point, normalized to SKILL.md (2 MiB total). Remove secrets and personal data. Check copyright and permission to send text to model providers. Package names and version hashes appear in results. Models may quote private text in their answers.</p>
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
        <FormFeedback error={upload.error} success={upload.data && `Saved ${upload.data.name} · ${upload.data.digest.slice(0,12)}. Select it in a configuration below.`} />
      </div>
    </details>
  );
}

interface Props {
  cards: HumanConfiguration[];
  setCards: (cards: HumanConfiguration[]) => void;
  models?: OpenRouterModel[];
  locked: boolean;
}

export default function Configurations({ cards, setCards, models, locked }: Props) {
  const { currentUser } = useAuth();
  const versions = useQuery({ queryKey: ["packages", currentUser?.id], queryFn: api.packages, retry: false });
  const harnesses = useQuery({ queryKey: ["harnesses"], queryFn: api.harnesses, retry: false });
  const download = useMutation({ mutationFn: api.downloadPackage });
  const [added, setAdded] = useState<PackageVersion[]>([]);
  const packages = [...new Map([...added, ...(versions.data ?? [])].map(p => [p.id, p])).values()];
  return (
    <section aria-label="Human configurations" className="space-y-4">
      <h3 className="font-semibold">Configurations to compare</h3>
      <p className={styles.hint}>Choose at least two distinct setups. Direct API loads text resources without running scripts. Native modes send packages to isolated workers and allow read-only access.</p>
      {!locked && <PackageImporter onAdded={p => setAdded([p, ...added])} />}
      {versions.isError && <p role="alert">Could not load the package library.</p>}
      <FormFeedback error={download.error} />

      {cards.map((card, index) => {
        const change = (values: Partial<HumanConfiguration>) => setCards(cards.map((c,i) => i === index ? {...c,...values} : c));
        const pkg = packages.find(p => p.id === card.package_id);
        return (
          <fieldset key={index} className="rounded-xl border border-neutral-300 p-4 dark:border-neutral-700">
            <legend className="px-2 text-sm font-semibold">Configuration {index+1}</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className={styles.label}>Display name
                <input className={styles.input} disabled={locked} maxLength={180} value={card.name} placeholder={card.model_id || "Defaults to model ID"} onChange={e => change({name:e.target.value})} />
              </label>
              <div>
                <label className={styles.label} htmlFor={`configuration-model-${index}`}>Exact model ID</label>
                {locked ? <input className={styles.input} id={`configuration-model-${index}`} value={card.model_id} disabled/> :
                  <ModelCombobox id={`configuration-model-${index}`} models={models ?? []} value={card.model_id} onChange={model_id=>change({model_id})}/>}
                {card.model_id && !locked && <p className={styles.hint}>{card.model_id}</p>}
              </div>
              <label className={styles.label}>Harness
                <select className={styles.input} disabled={locked} value={card.harness} onChange={e => change({harness:e.target.value})}>
                  {[...new Set(["direct-v1",card.harness,...(harnesses.data ?? [])])].map(h => <option key={h} value={h}>{h === "direct-v1" ? "Direct API · v1" : h}</option>)}
                </select>
              </label>
              <label className={styles.label}>Skill package
                <select className={styles.input} disabled={locked} value={card.package_id ?? ""} onChange={e => change({package_id:e.target.value || null})}>
                  <option value="">Baseline · no skill</option>
                  {card.package_id && !pkg && <option value={card.package_id}>Pinned version {card.package_id.slice(0,8)}</option>}
                  {packages.map(p => <option key={p.id} value={p.id}>{p.name} · {p.digest.slice(0,12)} · {p.shared ? "Shared" : "Private"}</option>)}
                </select>
              </label>
              <label className={styles.label + " sm:col-span-2"}>Additional instructions (optional)
                <textarea className={styles.input} disabled={locked} rows={2} maxLength={4000} value={card.prompt ?? ""} onChange={e => change({prompt:e.target.value})} placeholder="Leave blank to use only the shared instructions" />
              </label>
              <label className={styles.label}>Temperature
                <input type="number" min={0} max={2} step="any" disabled={locked} className={styles.input} value={card.temperature} onChange={e => change({temperature:Number(e.target.value)})} />
              </label>
              <label className={styles.label}>Maximum output tokens
                <input type="number" min={256} max={16384} disabled={locked} className={styles.input} value={card.max_tokens || ""} onChange={e => change({max_tokens:Number(e.target.value)})} />
              </label>
            </div>
            {pkg && card.harness === "direct-v1" && pkg.manifest.some(file => file.role === "script") &&
              <p role="status" className={styles.hint}>Direct API cannot execute scripts. Select a text-only package or a supported isolated harness.</p>}
            {pkg && <details className="my-2 break-words text-sm">
              <summary className="cursor-pointer">{pkg.name} · {pkg.manifest.length} files</summary>
              {pkg.provenance.commit_sha && <p>Commit {pkg.provenance.commit_sha}</p>}
              <ul>{pkg.manifest.map(f => <li key={f.path}>{f.path} · {f.role} · {f.size} bytes</li>)}</ul>
              <button type="button" className={styles.quiet} onClick={() => download.mutate(pkg.id)}>Download this version</button>
            </details>}
            {!locked && <div className="flex flex-wrap gap-2">
              <button type="button" className={styles.quiet} disabled={cards.length >= 20} onClick={() => setCards([...cards,{...card,name:"",model_id:""}])}>Reuse with another model</button>
              {cards.length > 2 && <button type="button" className={styles.quiet} onClick={() => setCards(cards.filter((_,i) => i !== index))}>Remove configuration {index+1}</button>}
            </div>}
          </fieldset>
        );
      })}
      {!locked && <button type="button" className={styles.secondary} disabled={cards.length >= 20} onClick={() => setCards([...cards,baseline()])}>Add configuration</button>}
    </section>
  );
}
