import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { platformApi } from "../../api/platform";
import { findUiLanguage } from "../../i18n/languages";
import type { TermOverviewItem } from "../../types/platform";
import { foldName, termName, termSearchText } from "../platform/termNames";
import { taskLabel } from "../platform/platformUtils";
import { TermNamesEditor } from "./TermNamesFields";
import { formStyles as s } from "./formUtils";

/** Every task (but the app's own) and tag, to fill in the names missing in
 * some UI language. Missing names first, most used first. */
export function TermNamesAdmin() {
  const { t } = useTranslation();
  const [onlyMissing, setOnlyMissing] = useState(true);
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const overview = useQuery({
    queryKey: ["platform", "terms"],
    queryFn: ({ signal }) => platformApi.termOverview(signal),
  });
  const wanted = foldName(search);
  const items = (overview.data?.items ?? []).filter(
    (item) => (!onlyMissing || item.missing.length) && foldName(termSearchText(item.key, item.names)).includes(wanted),
  );
  const id = (item: TermOverviewItem) => `${item.kind}:${item.key}`;
  const name = (item: TermOverviewItem) => (item.kind === "task" ? taskLabel(item.key, item.names) : termName(item.names, item.key));

  return (
    <section aria-labelledby="term-names-title" className={s.card}>
      <h2 id="term-names-title" className="text-lg font-semibold">{t("studio.terms.title")}</h2>
      <p className={s.hint}>{t("studio.terms.intro")}</p>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <input
          type="search"
          aria-label={t("studio.terms.search")}
          placeholder={t("studio.terms.search")}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className={`${s.input} max-w-xs`}
        />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={onlyMissing} onChange={(event) => setOnlyMissing(event.target.checked)} />
          {t("studio.terms.onlyMissing")}
        </label>
      </div>
      {overview.isLoading && <p role="status" className="mt-4 text-sm">{t("studio.terms.loading")}</p>}
      {overview.isError && <p role="alert" className="mt-4 text-sm text-red-600 dark:text-red-400">{t("studio.terms.failed")}</p>}
      {overview.data && !items.length && <p className="mt-4 text-sm">{onlyMissing ? t("studio.terms.allNamed") : t("studio.terms.none")}</p>}
      <ul className="mt-4 divide-y divide-neutral-200 dark:divide-neutral-700">
        {items.map((item) => (
          <li key={id(item)} className="py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="font-medium">
                  <span className="mr-2 rounded bg-neutral-100 px-1.5 py-0.5 text-xs font-medium uppercase text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
                    {item.kind === "task" ? t("studio.terms.task") : t("studio.terms.tag")}
                  </span>
                  {name(item)}
                </p>
                <p className="mt-0.5 text-xs text-neutral-600 dark:text-neutral-400">
                  {t("studio.terms.uses", { count: item.uses })}
                  {item.missing.length > 0 && (
                    <> · {t("studio.terms.missing", { languages: item.missing.map((code) => findUiLanguage(code)?.nativeName ?? code).join(", ") })}</>
                  )}
                </p>
              </div>
              <button
                type="button"
                aria-expanded={open === id(item)}
                onClick={() => setOpen(open === id(item) ? null : id(item))}
                className={s.quiet}
              >
                {item.missing.length ? t("studio.terms.addNames") : t("studio.terms.editNames")}
              </button>
            </div>
            {open === id(item) && (
              <div className="mt-3 rounded-lg border border-neutral-200 p-3 dark:border-neutral-700">
                <TermNamesEditor kind={item.kind} termKey={item.key} names={item.names} />
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
