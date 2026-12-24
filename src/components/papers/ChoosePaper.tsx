import { useId, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { FileText, Plus } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { usePaper, usePapers } from "../../hooks/usePapers";
import type { Paper } from "../../types/papers";
import { EmptyState, QueryState } from "../platform/PlatformUI";
import { formStyles as s } from "../studio/formUtils";
import { canTest, cannotTest, hasMedia, kindIcon, paperLanguages, paperSize } from "./kinds";

/** Asks for the exam paper of a new test, and shows `children` once there is
 * one. The choice stands in the address as `?paper=`. */
export default function ChoosePaper({ accepts = canTest, children }: {
  /** Which papers can be used; others are not in the list. */
  accepts?: (paper: Paper) => boolean;
  children: (paper: Paper) => ReactNode;
}) {
  const { t } = useTranslation();
  const id = useId();
  const [params, setParams] = useSearchParams();
  const requested = params.get("paper");
  const choose = (paper: string) => {
    const next = new URLSearchParams(params);
    if (paper) next.set("paper", paper);
    else next.delete("paper");
    setParams(next, { replace: true });
  };
  const papers = usePapers();
  const listed = papers.data?.find((paper) => paper.id === requested);
  // A paper someone sent a link to need not be in this person's list.
  const linked = usePaper(requested && papers.isSuccess && !listed ? requested : null);
  const paper: Paper | undefined = listed ?? linked.data;
  const usable = (papers.data ?? []).filter(accepts);
  const groups = [
    { label: t("papers.start.yours"), items: usable.filter((item) => item.owned) },
    { label: t("papers.start.ready"), items: usable.filter((item) => !item.owned) },
  ].filter((group) => group.items.length);
  const Icon = paper ? kindIcon(paper.kind) : FileText;
  const refused = paper && !accepts(paper);

  return (
    <QueryState loading={papers.isPending || (Boolean(requested) && linked.isLoading)} error={papers.error} onRetry={() => void papers.refetch()}>
      <div className="space-y-8">
        {!usable.length && !paper ? (
          <EmptyState icon={<FileText size={23} aria-hidden="true" />} title={t("papers.start.none")}
            action={<Link to="/tests/new" className={s.primary}><Plus size={17} aria-hidden="true" />{t("papers.start.create")}</Link>} />
        ) : (
          <section className="max-w-3xl">
            <label htmlFor={`${id}-paper`} className="mb-2 block text-lg font-semibold">{t("papers.start.paper")}</label>
            <select id={`${id}-paper`} className={s.input} value={paper?.id ?? ""}
              onChange={(event) => choose(event.target.value)}>
              <option value="">{t("papers.start.choose")}</option>
              {paper && !usable.includes(paper) && <option value={paper.id}>{paper.name}</option>}
              {groups.map((group) => (
                <optgroup key={group.label} label={group.label}>
                  {group.items.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </optgroup>
              ))}
            </select>
            {paper && (
              <p className="mt-2 flex flex-wrap items-center gap-x-3 text-sm leading-6 text-neutral-700 dark:text-neutral-300">
                <span className="inline-flex items-center gap-1.5"><Icon size={16} aria-hidden="true" />{t(`papers.short.${paper.kind}`)}</span>
                <span>{paperLanguages(paper)}</span>
                <span>{hasMedia(paper.kind) ? paperSize(t, paper) : t("papers.questions", { count: paper.question_count })}</span>
              </p>
            )}
            {requested && linked.isError && <p role="alert" className="mt-2 text-sm font-medium">{t("papers.start.unavailable")}</p>}
            {refused && <p role="alert" className="mt-2 text-sm font-medium">{canTest(paper) ? t("papers.start.notForSkills") : cannotTest(t, paper)}</p>}
            <Link to="/tests/new" className={`${s.quiet} -ml-3 mt-1`}><Plus size={17} aria-hidden="true" />{t("papers.start.create")}</Link>
          </section>
        )}
        {paper && !refused && children(paper)}
      </div>
    </QueryState>
  );
}
