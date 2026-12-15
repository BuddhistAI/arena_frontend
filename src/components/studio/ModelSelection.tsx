import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import ModelCombobox from "../ModelCombobox";
import { contributionsApi } from "../../api/contributions";
import type { OpenRouterModel } from "../../types/arenaModel";
import { formStyles as s } from "./formUtils";
import { license, origin, shortlist } from "./modelGroups";

interface Props {
  id: string;
  models: OpenRouterModel[];
  selected: string[];
  add: (models: OpenRouterModel[]) => void;
  limit: number;
}

export default function ModelSelection({ id, models, selected, add, limit }: Props) {
  const [country, setCountry] = useState("");
  const [access, setAccess] = useState("");
  const [provider, setProvider] = useState("");
  const [popular, setPopular] = useState(false);
  const [size, setSize] = useState(5);
  const [expanded, setExpanded] = useState(false);
  const usage = useQuery({
    queryKey: ["platform", "publicModelUsage"],
    queryFn: contributionsApi.publicModelUsage, staleTime: 300_000, retry: false,
  });
  const counts = usage.data ?? {};
  const filtered = shortlist(models, counts, country, access, popular, provider);
  const available = filtered.filter(model => !selected.includes(model.id));
  const batch = available.slice(0, Math.min(size, limit - selected.length));
  const countries = [...new Set(models.map(m => origin(m.id)).filter(Boolean))].sort();
  const providers = [...new Set(models.map(m => m.provider))].sort();
  const filteredBy = country || access || provider || popular;
  return (
    <div className="space-y-3">
      <ModelCombobox id={id} models={filtered} value="" onChange={modelId => {
        const model = filtered.find(m => m.id === modelId);
        if (model) add([model]);
      }} />
      <div className="flex flex-wrap items-center gap-2">
        {([
          ["Most used", popular, () => setPopular(!popular)],
          ["Outside China", country === "outside", () => setCountry(country === "outside" ? "" : "outside")],
          ["Open licenses", access === "open", () => setAccess(access === "open" ? "" : "open")],
        ] as const).map(([name, active, toggle]) => (
          <button type="button" key={name} aria-pressed={active}
            onClick={() => { toggle(); setExpanded(true); }}
            className="rounded-full border border-neutral-300 px-3 py-1.5 text-sm font-medium aria-pressed:border-primary-600 aria-pressed:bg-primary-600 aria-pressed:text-white dark:border-neutral-600">
            {name}
          </button>
        ))}
        {filteredBy && <button type="button" className="text-sm underline" onClick={() => {
          setAccess(""); setCountry(""); setProvider(""); setPopular(false); setExpanded(false);
        }}>Clear filters</button>}
      </div>
      <details open={expanded} onToggle={event => setExpanded(event.currentTarget.open)} className="rounded-xl border border-neutral-200 p-3 dark:border-neutral-700">
        <summary className="cursor-pointer text-sm font-medium">Filter and add models in bulk · {filtered.length} matches</summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <label className={s.label}>Developer country
            <select className={s.input} value={country} onChange={e => setCountry(e.target.value)}>
              <option value="">All countries</option><option value="outside">Outside China</option>
              {countries.map(c => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label className={s.label}>Model weights
            <select className={s.input} value={access} onChange={e => setAccess(e.target.value)}>
              <option value="">All licenses</option><option value="open">Apache 2.0 or MIT</option>
              <option value="weights">Open weights, including restricted licenses</option>
            </select>
          </label>
          <label className={s.label}>Provider
            <select className={s.input} value={provider} onChange={e => setProvider(e.target.value)}>
              <option value="">All providers</option>
              {providers.map(p => <option key={p}>{p}</option>)}
            </select>
          </label>
        </div>
        <p className={s.hint}>Most used ranks models by the number of public evaluations on this platform. Country refers to the developer. Country and license filters omit unclassified releases. Open licenses refer to weights only.</p>
        {usage.isError && <p role="status">Usage counts are unavailable. You can still pick models individually.</p>}
        {usage.isLoading && <p role="status">Loading usage counts…</p>}
        {!usage.isLoading && !batch.length && <p role="status">No more models match these filters.</p>}
        {!!batch.length && <>
          <ul className="my-3 max-h-48 divide-y overflow-y-auto text-sm dark:divide-neutral-700">
            {batch.map(model => <li key={model.id} className="py-2 [overflow-wrap:anywhere]">
              <strong>{model.name}</strong>
              <span className="block text-xs text-neutral-600 dark:text-neutral-300">
                {[model.provider, origin(model.id), license(model.id), counts[model.id] ? counts[model.id] + " evaluations" : ""].filter(Boolean).join(" · ")}
              </span>
            </li>)}
          </ul>
          <div className="flex flex-wrap items-center gap-2">
            <select className={s.input + " !w-auto"} aria-label="Batch size" value={size} onChange={e => setSize(Number(e.target.value))}>
              {[3,5,10,20].map(n => <option key={n} value={n}>Up to {n}</option>)}
            </select>
            <button type="button" className={s.secondary} disabled={usage.isLoading} onClick={() => add(batch)}>
              Add {batch.length} {batch.length === 1 ? "model" : "models"}
            </button>
          </div>
        </>}
      </details>
    </div>
  );
}
