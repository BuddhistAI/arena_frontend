/** One task in a row of tasks to pick from; pressed while it filters the list. */
export function TaskChip({ selected, onClick, children }: {
  selected: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <button type="button" aria-pressed={selected} onClick={onClick}
      className={`inline-flex min-h-10 shrink-0 items-center whitespace-nowrap rounded-full border px-3.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500 ${selected
        ? "border-primary-600 bg-primary-600 font-medium text-white dark:border-primary-400 dark:bg-primary-400 dark:text-neutral-950"
        : "border-neutral-300 bg-white text-neutral-700 hover:border-primary-400 hover:bg-primary-50 dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"}`}>
      {children}
    </button>
  );
}
