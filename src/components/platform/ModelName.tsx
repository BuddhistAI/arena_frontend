import type { ReactNode } from "react";
import { makerInName, modelMaker } from "../../data/modelMakers";
import type { EvaluationMethod } from "../../types/platform";

/**
 * The logo of a model's maker, as on other AI rankings. Without a logo we
 * know of, the first letter of the name stands in its place, so names stay in
 * line. The name is always written next to it, so screen readers skip it.
 */
export function ModelLogo({ name, modelId, method, className = "" }: { name: string; modelId: string; method: EvaluationMethod; className?: string }) {
  const maker = modelMaker(name, modelId, method);
  if (maker) {
    return <img src={`/model-logos/${maker.logo}`} alt="" width={20} height={20} decoding="async"
      className={`size-5 shrink-0 object-contain ${maker.mono ? "dark:invert" : ""} ${maker.tile ? "dark:rounded-sm dark:bg-white" : ""} ${className}`} />;
  }
  const letter = Array.from(name.trim())[0]?.toUpperCase();
  return <span aria-hidden="true" className={`inline-flex size-5 shrink-0 select-none items-center justify-center rounded bg-neutral-200 text-[11px] font-semibold leading-none text-neutral-700 dark:bg-neutral-700 dark:text-neutral-200 ${className}`}>
    {letter}
  </span>;
}

/** The name of a model right beside its logo: the logo shows the maker, so only a screen reader needs its name. */
export function ShortName({ name, modelId, method }: { name: string; modelId: string; method: EvaluationMethod }) {
  const maker = makerInName(name, modelId, method);
  return <>{maker && <span className="sr-only">{maker}</span>}{name.slice(maker.length)}</>;
}

/** A model's logo, with its name and the lines about it beside the logo. */
export function WithModelLogo({ children, ...model }: { name: string; modelId: string; method: EvaluationMethod; children: ReactNode }) {
  return <div className="flex min-w-0 items-start gap-2">
    <ModelLogo {...model} />
    <div className="min-w-0 flex-1">{children}</div>
  </div>;
}
