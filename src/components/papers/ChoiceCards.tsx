import type { ReactNode } from "react";
import { Check, type LucideIcon } from "lucide-react";

export interface Choice<T extends string> {
  id: T;
  label: string;
  text?: string;
  icon: LucideIcon;
}

/** One choice of a few, each an icon with its word. Native radio buttons, so
 *  the arrow keys and screen readers work as people expect. */
export function ChoiceCards<T extends string>({ name, legend, tip, choices, value, onChange, columns = "grid-cols-2 sm:grid-cols-3" }: {
  name: string;
  legend: string;
  tip?: ReactNode;
  choices: Choice<T>[];
  value: T | null;
  onChange: (value: T) => void;
  columns?: string;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-lg font-semibold">{legend}</legend>
      {tip}
      <div className={`grid gap-2 ${columns}`}>
        {choices.map((choice) => (
          <CheckCard key={choice.id} type="radio" name={name} choice={choice} checked={value === choice.id} onChange={() => onChange(choice.id)} />
        ))}
      </div>
    </fieldset>
  );
}

/** A card that is on or off, or one of several (type "radio"). */
export function CheckCard<T extends string>({ type, name, choice, checked, onChange }: {
  type: "radio" | "checkbox";
  name: string;
  choice: Choice<T>;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  const Icon = choice.icon;
  return (
    <label className="relative flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border border-neutral-300 bg-white px-3 py-2.5 text-sm font-medium transition-colors hover:border-primary-400 has-checked:border-primary-600 has-checked:bg-primary-50 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary-500 dark:border-neutral-600 dark:bg-neutral-900 dark:has-checked:border-primary-400 dark:has-checked:bg-primary-950/40">
      <input type={type} name={name} value={choice.id} checked={checked} onChange={(event) => onChange(event.target.checked)} className="sr-only" />
      <Icon size={20} aria-hidden="true" className="shrink-0 text-primary-700 dark:text-primary-300" />
      <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
        {choice.label}
        {choice.text && <span className="block text-sm font-normal leading-5 text-neutral-600 dark:text-neutral-400">{choice.text}</span>}
      </span>
      {checked && <Check size={18} aria-hidden="true" className="shrink-0 text-primary-700 dark:text-primary-300" />}
    </label>
  );
}
