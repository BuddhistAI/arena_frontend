// One line for each paper on /tests, with its details in place (design:
// docs/designs/2026-12-22-papers-and-tests.md, 2).
import { useId, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ChevronRight, Download, FileText, FlaskConical, Globe2, LockKeyhole, Plus, type LucideIcon } from "lucide-react";
import { TEST_SETS, type ExamPaper, type TestSet } from "../../data/testSets";
import { getFilesLink, kindOfSet, newPaperLink } from "../../data/testSets/sections";
import { scriptLang } from "../../lib/script";
import type { Paper } from "../../types/papers";
import { SmartLink } from "../about/AboutUI";
import { formStyles as s, safeExternalUrl } from "../studio/formUtils";
import { ui } from "../ui/styles";
import { canTest, cannotTest, hasMedia, kindIcon, paperLanguages, paperPath, paperSize, testPath } from "./kinds";

export function useLabels() {
  const { t } = useTranslation();
  return {
    kind: (id: string) => t(`testSets.kinds.${id}`, { defaultValue: id }),
    access: (id: string) => t(`testSets.access.${id}`, { defaultValue: id }),
    accessHint: (id: string) => t(`testSets.accessHint.${id}`, { defaultValue: "" }),
    use: (id: string) => t(`testSets.use.${id}`, { defaultValue: id }),
    tradition: (id: string) => t(`testSets.traditionNames.${id}`, { defaultValue: id }),
    lineage: (id: string) => t(`testSets.papers.lineages.${id}`, { defaultValue: id }),
    format: (id: string) => t(`testSets.papers.formats.${id}`, { defaultValue: id }),
  };
}

/** Access words that need no explanation after them. */
const PLAIN_ACCESS = ["private", "none-yet"];

function Fact({ label, value }: { label: string; value?: ReactNode }) {
  if (!value) return null;
  return (
    <div className="min-w-0">
      <dt className="text-xs font-semibold text-neutral-600 dark:text-neutral-400">{label}</dt>
      <dd className="text-sm leading-6 [overflow-wrap:anywhere]">{value}</dd>
    </div>
  );
}

export const Rows = ({ label, children }: { label: string; children: ReactNode }) => (
  <ul aria-label={label} className={`${ui.card} divide-y divide-neutral-200 dark:divide-neutral-700`}>{children}</ul>
);

/** The line: an icon, the name, one line of facts, and one button or status. A tap on the name opens the details. */
function Row({ icon: Icon, name, facts, action, children }: {
  icon: LucideIcon; name: string; facts: ReactNode; action?: ReactNode; children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <li className="px-3 py-2 sm:px-4">
      <div className="flex items-center gap-3">
        <h3 className="min-w-0 flex-1">
          <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}
            className="flex min-h-11 w-full items-start gap-3 rounded-lg py-1 text-left focus-visible:outline-2 focus-visible:outline-primary-500">
            <Icon size={20} aria-hidden="true" className="mt-0.5 shrink-0 text-primary-700 dark:text-primary-300" />
            <span className="min-w-0 flex-1">
              <span lang={scriptLang(name)} className="block font-medium leading-6 [overflow-wrap:anywhere]">{name}</span>
              <span className="block text-sm font-normal leading-5 text-neutral-600 dark:text-neutral-400">{facts}</span>
            </span>
            <ChevronRight size={16} aria-hidden="true" className={`mt-1 shrink-0 text-neutral-500 transition-transform motion-reduce:transition-none dark:text-neutral-400 ${open ? "rotate-90" : ""}`} />
          </button>
        </h3>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      <div id={id} hidden={!open} className="space-y-3 pb-2 pl-8 pt-1">{open && children}</div>
    </li>
  );
}

const list = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(" · ");

/** A paper on this site: the person's own, or one shared with everyone. */
export function SitePaperRow({ paper }: { paper: Paper }) {
  const { t } = useTranslation();
  const Access = paper.access === "public" ? Globe2 : LockKeyhole;
  return (
    <Row icon={kindIcon(paper.kind)} name={paper.name}
      facts={<>
        {list(t(`papers.short.${paper.kind}`), paperLanguages(paper), hasMedia(paper.kind) ? paperSize(t, paper) : t("papers.questions", { count: paper.question_count }))}
        {paper.owned && <> · <Access size={13} aria-hidden="true" className="mb-0.5 inline" /> {t(paper.access === "public" ? "papers.list.shared" : "papers.list.private")}</>}
      </>}
      action={canTest(paper)
        ? <SmartLink to={testPath(paper)} className={`${s.secondary} !px-3`}>
            <FlaskConical size={16} aria-hidden="true" /><span aria-hidden="true">{t("papers.list.test")}</span><span className="sr-only">{t("papers.list.testWith", { name: paper.name })}</span>
          </SmartLink>
        : <span className="block max-w-28 text-right text-xs leading-4 text-neutral-600 sm:max-w-none dark:text-neutral-400">{cannotTest(t, paper)}</span>}>
      <dl className="grid gap-2 sm:grid-cols-2">
        <Fact label={t("papers.list.madeBy")} value={paper.maker} />
        <Fact label={t("papers.create.license")} value={paper.license} />
        <Fact label={t("papers.list.answerKey")} value={paper.has_key ? t("papers.withKey") : null} />
      </dl>
      {paper.access === "public" && !paper.owned && <p className="text-sm">{paper.publisher ? t("papers.list.sharedBy", { name: paper.publisher }) : t("papers.list.sharedUnknown")}</p>}
      <SmartLink to={paperPath(paper.id)} className={s.secondary}><FileText size={16} aria-hidden="true" />{t("papers.list.openPaper")}</SmartLink>
    </Row>
  );
}

/** A set of the knowledge base: its files, if any, are on another site. */
export function KnownSetRow({ set }: { set: TestSet }) {
  const { t } = useTranslation();
  const label = useLabels();
  const url = safeExternalUrl(set.url);
  const where = safeExternalUrl(set.where);
  const files = getFilesLink(set);
  const parts = set.kind === "combined" ? TEST_SETS.filter((part) => part.buddhistbench) : [];
  const kind = kindOfSet(set);
  return (
    <Row icon={kindIcon(kind)} name={set.name}
      facts={list(t(`papers.short.${kind}`), set.languages?.join(", "))}
      action={files
        ? <SmartLink to={files} className={`${s.secondary} !px-3`}><Download size={16} aria-hidden="true" /><span aria-hidden="true">{t("papers.list.getFiles")}</span><span className="sr-only">{t("papers.list.getFilesOf", { name: set.name })}</span></SmartLink>
        : <span className="block max-w-28 text-right text-xs leading-4 text-neutral-600 sm:max-w-none dark:text-neutral-400">{label.access(set.access)}</span>}>
      {set.missing && (
        <p className="rounded-lg bg-saffron-50 px-3 py-2 text-sm leading-6 text-saffron-900 dark:bg-saffron-900/30 dark:text-saffron-100">
          <b>{t("testSets.sets.missing")}:</b> {set.missing}
        </p>
      )}
      <dl className="grid gap-2 sm:grid-cols-2">
        <Fact label={t("testSets.sets.size")} value={set.size} />
        <Fact label={t("testSets.card.kind")} value={list(label.kind(set.kind), label.use(set.use))} />
        <Fact label={t("testSets.sets.format")} value={set.format} />
        <Fact label={t("testSets.sets.level")} value={set.level} />
        <Fact label={t("testSets.sets.madeBy")} value={set.made_by} />
        <Fact label={t("testSets.sets.license")} value={set.license} />
        <Fact label={t("testSets.sets.traditions")} value={set.traditions.map(label.tradition).join(", ")} />
        <Fact label={t("testSets.card.access")} value={PLAIN_ACCESS.includes(set.access) ? label.access(set.access) : [label.access(set.access), label.accessHint(set.access)].filter(Boolean).join(": ")} />
      </dl>
      {parts.length > 0 && (
        <div>
          <h4 className="text-sm font-semibold">{t("testSets.bench.partsTitle")}</h4>
          <ul className="mt-1 space-y-1 text-sm">
            {parts.map((part) => <li key={part.name}>{part.name} · {t(`testSets.bench.state.${part.buddhistbench}`, { defaultValue: part.buddhistbench })}</li>)}
          </ul>
        </div>
      )}
      <p className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {url && <SmartLink to={url}>{t("testSets.sets.open")}</SmartLink>}
        {where && <SmartLink to={where}>{t("testSets.card.where")}</SmartLink>}
      </p>
    </Row>
  );
}

/** A monastic exam paper: we know it, and may not use it yet. The team can add its questions. */
export function ExamPaperRow({ paper, team }: { paper: ExamPaper; team: boolean }) {
  const { t, i18n } = useTranslation();
  const label = useLabels();
  const institution = i18n.language === "bo" ? paper.institution_bo || paper.institution : paper.institution || paper.institution_bo;
  const subject = paper.subject || paper.title;
  const name = subject
    ? t("testSets.papers.evalName", { id: paper.id, subject })
    : t("testSets.papers.evalNameLineage", { id: paper.id, lineage: label.lineage(paper.lineage) });
  return (
    <Row icon={kindIcon("written")} name={subject || t("testSets.papers.noTitle")}
      facts={list(label.lineage(paper.lineage), institution)}>
      <dl className="grid gap-2 sm:grid-cols-2">
        <Fact label="ID" value={paper.id} />
        {paper.subject && <Fact label={t("papers.create.name")} value={paper.title && <span lang="bo" className="font-bo">{paper.title}</span>} />}
        <Fact label={t("testSets.sets.level")} value={list(paper.year_of_study, paper.exam_year ? t("testSets.papers.examYear", { year: paper.exam_year }) : null)} />
        {team && <Fact label={t("testSets.sets.format")} value={paper.format && label.format(paper.format)} />}
      </dl>
      {team && paper.note && <p className="text-sm leading-6">{paper.note}</p>}
      {team && !paper.note && <SmartLink to={newPaperLink({ kind: "written", name, input_language: "bo" })} className={s.secondary}><Plus size={16} aria-hidden="true" />{t("papers.list.addQuestions")}</SmartLink>}
    </Row>
  );
}
