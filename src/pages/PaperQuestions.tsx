// The questions of one exam paper, for the BuddhistAI team: paste the typed
// paper, correct what was found, save (design:
// docs/designs/2026-12-22-exam-paper-questions.md).
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CircleAlert, LoaderCircle } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { ArenaRequestError } from "../api/arenaRequest";
import { examPapersApi, type PaperContent, type PaperQuestion } from "../api/examPapers";
import { SmartLink } from "../components/about/AboutUI";
import { card, h3, muted } from "../components/about/aboutStyles";
import { errorText, formStyles } from "../components/studio/formUtils";
import { SignInNotice } from "../components/studio/FormUI";
import { useAuth } from "../auth/use-auth-hook";
import { COLLECTIONS, paperById } from "../data/testSets/collections";
import type { ExamPaper } from "../data/testSets";
import { paperStudioLink } from "../data/testSets/sections";
import { inOrder, splitPaper, TITLE_LENGTH } from "../data/testSets/splitPaper";
import { useIsAdmin } from "../hooks/useCommunity";
import { useCurrentUser } from "../hooks/useUsers";
import { usePaperName } from "../hooks/usePaperName";
import { scriptLang } from "../lib/script";

const MAX_CHARACTERS = 2000;
const MAX_QUESTIONS = 300;

interface Row {
  key: number;
  text: string;
  section: string;
}

const notice = "rounded-lg bg-saffron-50 px-3 py-2 text-sm leading-6 text-saffron-900 dark:bg-saffron-900/30 dark:text-saffron-100";

export default function PaperQuestions() {
  const { t } = useTranslation();
  const { paperId = "" } = useParams();
  const { isAuthenticated } = useAuth();
  const isAdmin = useIsAdmin();
  const user = useCurrentUser();
  const paper = paperById(paperId);
  const content = useQuery({
    queryKey: ["exam-papers", "paper", paperId],
    queryFn: () => examPapersApi.read(paperId),
    enabled: isAdmin && Boolean(paper),
    // Always the newest version, and never replaced under someone's edits.
    gcTime: 0,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    retry: 1,
  });

  const frame = (children: React.ReactNode) => (
    <div className="page-frame mx-auto w-full max-w-4xl px-4 pb-16 pt-3 text-neutral-900 sm:px-6 sm:pt-5 lg:pt-8 dark:text-neutral-100">{children}</div>
  );
  if (!paper) return frame(
    <><p className="mb-3">{t("testSets.questions.unknown", { id: paperId })}</p><SmartLink to="/tests">{t("testSets.questions.back")}</SmartLink></>);
  if (!isAuthenticated) return frame(<SignInNotice />);
  if (!isAdmin) return frame(user.isLoading
    ? <p role="status">{t("common.loading")}</p>
    : <><p className="mb-3">{t("testSets.questions.teamOnly")}</p><SmartLink to="/tests">{t("testSets.questions.back")}</SmartLink></>);
  if (content.isError) return frame(
    <div role="alert" className="space-y-3"><p>{errorText(content.error)}</p>
      <button type="button" className={formStyles.secondary} onClick={() => void content.refetch()}>{t("testSets.questions.retry")}</button></div>);
  if (!content.data) return frame(<p role="status">{t("common.loading")}</p>);
  return frame(<Editor key={paperId} paper={paper} saved={content.data} />);
}

function Editor({ paper, saved: initial }: { paper: ExamPaper; saved: PaperContent }) {
  const { t, i18n } = useTranslation();
  const { evaluationName, lineage } = usePaperName();
  const queryClient = useQueryClient();
  const nextKey = useRef(0);
  const toRow = (question: PaperQuestion): Row => ({ key: nextKey.current++, text: question.text, section: question.section ?? "" });
  const [saved, setSaved] = useState(initial);
  const [rows, setRows] = useState<Row[]>(() => initial.questions.map(toRow));
  const [left, setLeft] = useState<string[]>([]);
  const [numbers, setNumbers] = useState<number[]>([]);
  const [unnumbered, setUnnumbered] = useState(false);
  const [checked, setChecked] = useState(initial.checked);
  const [source, setSource] = useState("");
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [error, setError] = useState<{ message: string; conflict?: boolean } | null>(null);
  const boxes = useRef(new Map<number, HTMLTextAreaElement>());

  // Closing the tab, or following any link of the site, would lose the work.
  const unsaved = dirty || source.trim() !== "";
  useEffect(() => {
    if (!unsaved) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    const ask = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.("a[href]");
      if (!link || link.getAttribute("target") === "_blank" || link.getAttribute("href")?.startsWith("#")) return;
      if (!window.confirm(t("testSets.questions.leave"))) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", ask, true);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("click", ask, true);
    };
  }, [unsaved, t]);
  // The browser's Back button: one extra history entry of this page takes the
  // first Back, so there is time to ask.
  const guarded = useRef(false);
  const unsavedNow = useRef(unsaved);
  useEffect(() => {
    unsavedNow.current = unsaved;
    if (!unsaved || guarded.current) return;
    guarded.current = true;
    window.history.pushState({ ...window.history.state, unsaved: true }, "");
  }, [unsaved]);
  useEffect(() => {
    const back = () => {
      // Still in the page: a link to a part of it, such as "Skip to content",
      // or the way back from there.
      if (!guarded.current || window.location.hash || window.history.state?.unsaved) return;
      if (unsavedNow.current && !window.confirm(t("testSets.questions.leave"))) {
        window.history.pushState({ ...window.history.state, unsaved: true }, "");
        return;
      }
      guarded.current = false;
      window.history.back();
    };
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, [t]);

  /** Every change to the questions needs a new look at the original paper. */
  const change = (next: Row[]) => {
    setRows(next);
    setChecked(false);
    setDirty(true);
    setJustSaved(false);
    setError(null);
  };
  const find = () => {
    if (rows.length && !window.confirm(t("testSets.questions.replace"))) return;
    const found = splitPaper(source);
    change(found.questions.map(toRow));
    setLeft(found.left);
    setNumbers(found.numbers);
    setUnnumbered(found.numbers.length === 0);
    setSource("");
  };
  const edit = (index: number, fields: Partial<Row>) =>
    change(rows.map((row, i) => (i === index ? { ...row, ...fields } : row)));
  const split = (index: number) => {
    const row = rows[index];
    const at = boxes.current.get(row.key)?.selectionStart ?? 0;
    const parts = [row.text.slice(0, at).trim(), row.text.slice(at).trim()];
    if (parts.some((part) => !part)) return setError({ message: t("testSets.questions.placeCursor", { number: index + 1 }) });
    change(rows.flatMap((item, i) => (i === index ? [{ ...item, text: parts[0] }, toRow({ text: parts[1], section: item.section })] : [item])));
  };
  const join = (index: number) =>
    change(rows.flatMap((row, i) => (i === index ? [] : [i === index - 1 ? { ...row, text: `${row.text}\n${rows[index].text}`.trim() } : row])));
  /** A short last line is usually the title of the section that follows. */
  const takeOutLastLine = (index: number) => {
    const lines = rows[index].text.trimEnd().split("\n");
    const line = lines.pop()!.trim();
    const following = rows[index + 1];
    // A section that is already there for the next question stays.
    const title = Boolean(following) && line.length <= TITLE_LENGTH && (!following.section || following.section === rows[index].section);
    const before = following?.section;
    let same = true;
    change(rows.map((row, i) => {
      if (i === index) return { ...row, text: lines.join("\n").trimEnd() };
      if (!title || i <= index) return row;
      same = same && row.section === before;
      return same ? { ...row, section: line } : row;
    }));
    if (!title && line) setLeft([...left, line]);
  };
  const save = async () => {
    const blank = rows.findIndex((row) => !row.text.trim());
    if (blank >= 0) return setError({ message: t("testSets.questions.empty", { number: blank + 1 }) });
    const long = rows.findIndex((row) => row.text.trim().length > MAX_CHARACTERS);
    if (long >= 0) return setError({ message: t("testSets.questions.tooLong", { number: long + 1 }) });
    if (rows.length > MAX_QUESTIONS) return setError({ message: t("testSets.questions.tooMany", { count: MAX_QUESTIONS }) });
    setSaving(true);
    setError(null);
    try {
      const result = await examPapersApi.save(paper.id, {
        base_version: saved.version, checked,
        questions: rows.map(({ text, section }) => ({ text: text.trim(), ...(section.trim() && { section: section.trim() }) })),
      });
      setSaved(result);
      setDirty(false);
      setJustSaved(true);
      void queryClient.invalidateQueries({ queryKey: ["exam-papers", "list"] });
    } catch (reason) {
      const conflict = reason instanceof ArenaRequestError && reason.status === 409;
      setError({ message: conflict ? t("testSets.questions.conflict") : errorText(reason), conflict });
    } finally {
      setSaving(false);
    }
  };

  const institution = i18n.language === "bo" ? paper.institution_bo || paper.institution : paper.institution || paper.institution_bo;
  const college = COLLECTIONS.find((group) => group.institution === paper.institution)?.papers ?? [];
  const following = college[college.findIndex((item) => item.id === paper.id) + 1];

  return (
    <>
      <Link to="/tests" className={`${formStyles.quiet} -ml-3`}><ArrowLeft className="size-4" aria-hidden />{t("testSets.questions.back")}</Link>
      <header className="mb-6 mt-2 space-y-1">
        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          {[lineage(paper), paper.id, institution, paper.exam_year].filter(Boolean).join(" · ")}
        </p>
        <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
          {t("testSets.questions.title", { paper: paper.subject || paper.title || paper.id })}
        </h1>
        {paper.subject && paper.title && <p lang="bo" className="font-bo text-lg leading-8">{paper.title}</p>}
        <p className={muted}>{t("testSets.papers.notPublic")}</p>
      </header>

      {/* Nothing can change while it is being saved. */}
      <fieldset disabled={saving} className="min-w-0">
      <section className={`${card} mb-6`}>
        <label htmlFor="paper-source" className={h3}>{t("testSets.questions.paste")}</label>
        <p id="paper-source-hint" className={muted}>{t("testSets.questions.pasteHint")}</p>
        <textarea id="paper-source" aria-describedby="paper-source-hint" rows={rows.length ? 3 : 10} value={source}
          lang={scriptLang(source)} onChange={(event) => setSource(event.target.value)} className={formStyles.input} />
        <button type="button" className={`${rows.length ? formStyles.secondary : formStyles.primary} w-fit`} disabled={!source.trim()} onClick={find}>
          {t("testSets.questions.find")}
        </button>
      </section>

      {rows.length > 0 && (
        <section aria-labelledby="paper-questions" className="space-y-4">
          <h2 id="paper-questions" className="text-xl font-bold" aria-live="polite">{t("testSets.questions.found", { count: rows.length })}</h2>
          {unnumbered && <p className={notice}>{t("testSets.questions.unnumbered")}</p>}
          {numbers.length > 0 && !inOrder(numbers) && (
            <p className={notice}>{t("testSets.questions.gap", { numbers: numbers.join(", ") })}</p>
          )}
          <p className={muted}>{t("testSets.questions.sectionHint")}</p>
          <ol className="space-y-4">
            {rows.map((row, index) => (
              <li key={row.key} className={`${card} gap-3`}>
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <label htmlFor={`question-${row.key}`} className="font-semibold">{t("testSets.questions.question", { number: index + 1 })}</label>
                  <label className="flex min-w-0 flex-1 items-center justify-end gap-2 text-sm">
                    <span className="shrink-0 text-neutral-600 dark:text-neutral-400">{t("testSets.questions.section")}</span>
                    <input value={row.section} maxLength={200} lang={scriptLang(row.section)} aria-label={t("testSets.questions.sectionOf", { number: index + 1 })}
                      onChange={(event) => edit(index, { section: event.target.value })} className={`${formStyles.input} max-w-64`} />
                  </label>
                </div>
                <textarea id={`question-${row.key}`} value={row.text} lang={scriptLang(row.text)}
                  ref={(element) => { if (element) boxes.current.set(row.key, element); else boxes.current.delete(row.key); }}
                  rows={Math.min(8, Math.max(2, row.text.split("\n").length + Math.floor(row.text.length / 90)))}
                  onChange={(event) => edit(index, { text: event.target.value })} className={`${formStyles.input} leading-8`} />
                {row.text.trim().includes("\n") && <p className="text-sm text-saffron-900 dark:text-saffron-100">{t("testSets.questions.lastLine")}</p>}
                <div className="flex flex-wrap gap-x-1">
                  <button type="button" className={formStyles.quiet} onClick={() => split(index)}>{t("testSets.questions.split")}</button>
                  {index > 0 && <button type="button" className={formStyles.quiet} onClick={() => join(index)}>{t("testSets.questions.join")}</button>}
                  {row.text.trim().includes("\n") && (
                    <button type="button" className={formStyles.quiet} onClick={() => takeOutLastLine(index)}>{t("testSets.questions.takeOut")}</button>
                  )}
                  <button type="button" className={formStyles.quiet} onClick={() => change(rows.filter((_, i) => i !== index))}>{t("testSets.questions.remove")}</button>
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}
      <button type="button" className={`${formStyles.secondary} mt-4`} onClick={() => change([...rows, toRow({ text: "", section: "" })])}>
        {t("testSets.questions.add")}
      </button>

      {left.length > 0 && (
        <section aria-labelledby="paper-left" className="mt-6">
          <h2 id="paper-left" className={h3}>{t("testSets.questions.left")}</h2>
          <p className={muted}>{t("testSets.questions.leftHint")}</p>
          <ul className="mt-2 divide-y divide-neutral-200 rounded-xl border border-neutral-200 dark:divide-neutral-800 dark:border-neutral-700">
            {left.map((line, index) => (
              <li key={`${index}-${line}`} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2">
                <span lang={scriptLang(line)} className="min-w-0 flex-1 break-words text-sm leading-7">{line}</span>
                <button type="button" className={formStyles.quiet} onClick={() => {
                  setLeft(left.filter((_, i) => i !== index));
                  change([...rows, toRow({ text: line })]);
                }}>{t("testSets.questions.useLine")}</button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {(rows.length > 0 || saved.version > 0) && (
        <div className="mt-6 space-y-3 border-t border-neutral-200 pt-5 dark:border-neutral-700">
          <label className="flex min-h-11 items-center gap-3 text-sm font-medium">
            <input type="checkbox" className="size-5 shrink-0" checked={checked}
              onChange={(event) => { setChecked(event.target.checked); setDirty(true); setJustSaved(false); }} />
            {t("testSets.questions.compared")}
          </label>
          {error && (
            <div role="alert" className="flex items-start gap-2 text-sm text-red-700 dark:text-red-400">
              <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden /><p>{error.message}</p>
            </div>
          )}
          <button type="button" className={formStyles.primary} disabled={saving || !dirty} onClick={() => void save()}>
            {saving && <LoaderCircle className="size-4 animate-spin" aria-hidden />}
            {t("testSets.questions.save")}
          </button>
          {justSaved && (
            <div role="status" className="space-y-3">
              <p className="text-sm font-medium">
                {t("testSets.questions.saved", { count: rows.length })} {!saved.checked && rows.length > 0 && t("testSets.questions.savedUnchecked")}
              </p>
              <div className="flex flex-wrap gap-2">
                {following && <SmartLink to={`/tests/papers/${following.id}`} className={formStyles.primary}>{t("testSets.questions.next")}</SmartLink>}
                {rows.length > 0 && (
                  <SmartLink to={paperStudioLink("human", evaluationName(paper), [paper.id])} className={formStyles.secondary}>{t("testSets.papers.gradePeople")}</SmartLink>
                )}
              </div>
            </div>
          )}
        </div>
      )}
      </fieldset>
    </>
  );
}
