// One exam paper at /tests/paper/:id (design: docs/designs/2026-12-22-papers-and-tests.md, 2).
import { useId, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { ArrowLeft, FlaskConical, Globe2, LockKeyhole, Pencil, Trash2, Type } from "lucide-react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArenaRequestError } from "../api/arenaRequest";
import { papersApi } from "../api/papers";
import { AddTexts } from "../components/papers/AddTexts";
import { Corrections } from "../components/papers/Corrections";
import { draftWords } from "../components/papers/draftWords";
import { Drafts } from "../components/papers/Drafts";
import { Grading } from "../components/papers/Grading";
import { JudgeAnswers } from "../components/papers/JudgeAnswers";
import { MakeChoices } from "../components/papers/MakeChoices";
import { MakeKey } from "../components/papers/MakeKey";
import { TextProgress } from "../components/papers/TextProgress";
import { canTest, cannotTest, getsAnswers, hasMedia, kindIcon, paperLanguages, paperPath, paperSize, testPath } from "../components/papers/kinds";
import { QuestionInputs, noQuestions, questionsFile, useQuestionsProblem } from "../components/papers/QuestionInputs";
import { SharingFields, sharingFields, sharingOf } from "../components/papers/SharingFields";
import { EmptyState, PageHeading, PlatformPage, QueryState } from "../components/platform/PlatformUI";
import { evaluationLink, methodLabel } from "../components/platform/platformUtils";
import { FormFeedback, SubmitButton } from "../components/studio/FormUI";
import { formStyles as s } from "../components/studio/formUtils";
import { ui } from "../components/ui/styles";
import { usePaper } from "../hooks/usePapers";
import { scriptLang } from "../lib/script";
import type { Paper, PaperDetail, PaperQuestion, PaperVersion } from "../types/papers";

const FIRST = 10;

function QuestionList({ questions }: { questions: PaperQuestion[] }) {
  const { t } = useTranslation();
  const [all, setAll] = useState(false);
  const shown = all ? questions : questions.slice(0, FIRST);
  return (
    <>
      <ol className={`${ui.card} mt-3 divide-y divide-neutral-200 dark:divide-neutral-700`}>
        {shown.map((question, index) => (
          <li key={question.id} className="flex gap-3 px-4 py-3 text-sm leading-6">
            <span className="w-7 shrink-0 tabular-nums text-neutral-500 dark:text-neutral-400">{index + 1}</span>
            <div className="min-w-0">
              <p lang={scriptLang(question.input)} className="whitespace-pre-line [overflow-wrap:anywhere]">{question.input}</p>
              {question.file && question.file !== question.input && <p className="text-neutral-600 [overflow-wrap:anywhere] dark:text-neutral-400">{question.file}</p>}
              {question.file && question.answer === null && <p className="mt-1 text-neutral-600 dark:text-neutral-400">{t(question.unclear ? "papers.fix.unclear" : "papers.texts.noText")}</p>}
              {question.answer !== undefined && question.answer !== null && (
                <p className="mt-1 text-neutral-600 [overflow-wrap:anywhere] dark:text-neutral-400">
                  <span className="font-medium">{t("papers.page.answer")}: </span>
                  <span lang={typeof question.answer === "string" ? scriptLang(question.answer) : undefined}>{typeof question.answer === "string" ? question.answer : JSON.stringify(question.answer)}</span>
                </p>
              )}
            </div>
            {question.file && <span className={`${ui.pill} ml-auto shrink-0 self-start`}>{t(question.set === "practice" ? "papers.texts.practice" : "papers.texts.test")}</span>}
          </li>
        ))}
      </ol>
      {questions.length > FIRST && (
        <button type="button" className={`${s.secondary} mt-3`} onClick={() => setAll(!all)}>
          {all ? t("papers.list.showFewer") : t("papers.list.showAll", { count: questions.length })}
        </button>
      )}
    </>
  );
}

function Questions({ paper, onCorrect }: { paper: PaperDetail; onCorrect?: () => void }) {
  const { t } = useTranslation();
  return (
    <section aria-labelledby="paper-questions">
      <h2 id="paper-questions" className={ui.h2}>{t(hasMedia(paper.kind) ? `papers.create.headings.${paper.kind}` : "papers.page.questions")}</h2>
      {onCorrect && <button type="button" className={`${s.quiet} -ml-3`} onClick={onCorrect}><Type size={17} aria-hidden="true" />{t("papers.texts.correct")}</button>}
      {paper.has_key && !paper.can_manage && <p className={`${ui.muted} mt-1`}>{t("papers.page.keyPrivate")}</p>}
      <QuestionList key={paper.version} questions={paper.questions} />
    </section>
  );
}

/** For the owner, once the questions were replaced: what changed and when.
 * An older version opens in place. */
function Versions({ paper, versions }: { paper: PaperDetail; versions: PaperVersion[] }) {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState<number | null>(null);
  const old = useQuery({
    queryKey: ["platform", "paper", "version", paper.id, open],
    queryFn: () => papersApi.version(paper.id, open!), enabled: open !== null, retry: 1,
  });
  return (
    <section aria-labelledby="paper-versions">
      <h2 id="paper-versions" className={ui.h2}>{t("papers.page.versions")}</h2>
      <p className={`${ui.muted} mt-1`}>{t("papers.page.versionsHint")}</p>
      <ul className={`${ui.card} mt-3 divide-y divide-neutral-200 dark:divide-neutral-700`}>
        {versions.map((item) => (
          <li key={item.version} className="px-4 py-3 text-sm leading-6">
            <div className="flex flex-wrap items-center justify-between gap-x-3">
              <span>
                <span className="font-medium">{t("papers.page.version", { version: item.version })}</span>
                {` · ${paperSize(t, { ...item, kind: paper.kind })} · ${new Date(`${item.created_at.replace(/Z$/, "")}Z`).toLocaleDateString(i18n.language)}`}
              </span>
              {item.version === paper.version ? <span className={ui.muted}>{t("papers.page.versionNow")}</span> : (
                <button type="button" className={s.quiet} aria-expanded={open === item.version}
                  aria-label={t(open === item.version ? "papers.page.versionHide" : "papers.page.versionShow", { version: item.version })}
                  onClick={() => setOpen(open === item.version ? null : item.version)}>
                  {t(open === item.version ? "papers.page.hide" : "papers.page.show")}
                </button>
              )}
            </div>
            {item.note && <p lang={scriptLang(item.note)} className="text-neutral-600 [overflow-wrap:anywhere] dark:text-neutral-400">{item.note}</p>}
            {open === item.version && (
              <QueryState loading={old.isPending} error={old.error} onRetry={() => void old.refetch()}>
                {old.data && <QuestionList questions={old.data.questions} />}
              </QueryState>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Tests({ paper }: { paper: PaperDetail }) {
  const { t } = useTranslation();
  return (
    <section aria-labelledby="paper-tests">
      <h2 id="paper-tests" className={ui.h2}>{t("papers.page.tests")}</h2>
      {paper.tests.length === 0 ? <p className={`${ui.muted} mt-1`}>{t("papers.page.noTests")}</p> : (
        <ul className={`${ui.card} mt-3 divide-y divide-neutral-200 dark:divide-neutral-700`}>
          {paper.tests.map((test) => (
            <li key={test.id} className="px-4 py-2 text-sm">
              <Link to={evaluationLink(paper.can_manage && (paper.access === "private" || test.status === "draft") ? "/studio" : "/evaluations", test.id)} lang={scriptLang(test.name)}
                className="inline-flex min-h-11 items-center font-medium text-primary-700 hover:underline dark:text-primary-300">{test.name}</Link>
              <span className="block pb-1 text-neutral-600 dark:text-neutral-400">
                {[test.methods.map(methodLabel).join(", "), test.paper_version && t("papers.page.version", { version: test.paper_version })].filter(Boolean).join(" · ")}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Everything the owner can change. Deleting asks once more. */
function OwnerTools({ paper }: { paper: PaperDetail }) {
  const { t } = useTranslation();
  const id = useId();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [name, setName] = useState(paper.name);
  const [sharing, setSharing] = useState(() => sharingOf(paper));
  const [questions, setQuestions] = useState(noQuestions);
  const [note, setNote] = useState("");
  const [tried, setTried] = useState(false);
  const [asking, setAsking] = useState(false);
  const problem = useQuestionsProblem(questions, paper.kind, paper.task);
  const refresh = () => void queryClient.invalidateQueries({ queryKey: ["platform"] });
  const change = useMutation({ mutationFn: () => papersApi.change(paper.id, { name: name.trim(), ...sharingFields(sharing) }), onSuccess: refresh });
  const replace = useMutation({
    mutationFn: () => papersApi.replaceQuestions(paper.id, questionsFile(questions), questions.media, note.trim()),
    onSuccess: () => { setQuestions(noQuestions); setNote(""); setTried(false); refresh(); },
  });
  const remove = useMutation({
    mutationFn: () => papersApi.remove(paper.id),
    onSuccess: () => { navigate("/tests", { replace: true }); refresh(); },
  });
  const submit = (run: () => void) => (event: FormEvent) => { event.preventDefault(); run(); };
  return (
    <details className={`${s.card} group`}>
      <summary className="flex min-h-11 cursor-pointer items-center gap-2 font-semibold"><Pencil size={17} aria-hidden="true" />{t("papers.page.changeTitle")}</summary>
      <div className="mt-4 space-y-8">
        <form className="space-y-4" onSubmit={submit(() => change.mutate())}>
          <div>
            <label htmlFor={`${id}-name`} className={s.label}>{t("papers.create.name")}</label>
            <input id={`${id}-name`} className={s.input} required maxLength={180} value={name} onChange={(event) => setName(event.target.value)} />
          </div>
          <SharingFields kind={paper.kind} value={sharing} onChange={setSharing} />
          {paper.access === "public" && sharing.access === "private" && <p className="text-sm font-medium">{t("papers.page.copies")}</p>}
          <FormFeedback error={change.error} success={change.isSuccess ? t("papers.page.saved2") : undefined} />
          <SubmitButton pending={change.isPending}>{t("papers.page.save")}</SubmitButton>
        </form>
        <form className="space-y-3 border-t border-neutral-200 pt-5 dark:border-neutral-700" onSubmit={submit(() => { setTried(true); if (!problem) replace.mutate(); })}>
          <h3 className="font-semibold">{t(hasMedia(paper.kind) ? `papers.texts.replace.${paper.kind}` : "papers.page.replace")}</h3>
          <p className="text-sm leading-6">{t("papers.page.ownCopy")} {t("papers.page.versionsHint")}{(hasMedia(paper.kind) || getsAnswers(paper.kind)) && ` ${t("papers.drafts.goToo", { context: draftWords(paper.kind) })}`}</p>
          <QuestionInputs kind={paper.kind} task={paper.task} value={questions} onChange={setQuestions} />
          <div>
            <label htmlFor={`${id}-note`} className={s.label}>{t("papers.page.note")}</label>
            <input id={`${id}-note`} className={s.input} maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} />
          </div>
          <FormFeedback error={(tried ? problem : null) ?? replace.error} success={replace.isSuccess ? t("papers.page.saved2") : undefined} />
          <button type="submit" disabled={replace.isPending} className={s.secondary}>{t("papers.page.replaceButton")}</button>
        </form>
        <div className="space-y-3 border-t border-neutral-200 pt-5 dark:border-neutral-700">
          <h3 className="font-semibold">{t("papers.page.delete")}</h3>
          <p className="text-sm leading-6">{t("papers.page.deleteText")} {t("papers.page.ownCopy")}</p>
          <FormFeedback error={remove.error} />
          {asking ? (
            <div className="flex flex-wrap gap-2">
              <button type="button" autoFocus className={s.secondary} onClick={() => setAsking(false)}>{t("papers.page.cancel")}</button>
              <button type="button" disabled={remove.isPending} className={ui.danger} onClick={() => remove.mutate()}>{t("papers.page.deleteConfirm")}</button>
            </div>
          ) : (
            <button type="button" className={ui.danger} onClick={() => setAsking(true)}><Trash2 size={17} aria-hidden="true" />{t("papers.page.delete")}</button>
          )}
        </div>
      </div>
    </details>
  );
}

function Facts({ paper, counted }: { paper: Paper; counted: boolean }) {
  const { t } = useTranslation();
  const Icon = kindIcon(paper.kind);
  const Access = paper.access === "public" ? Globe2 : LockKeyhole;
  return (
    <div className="-mt-3 mb-5 space-y-1 text-sm leading-6 text-neutral-700 dark:text-neutral-300">
      <p className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <span className="inline-flex items-center gap-1.5"><Icon size={16} aria-hidden="true" />{t(`papers.kinds.${paper.kind}`)}</span>
        <span>{paperLanguages(paper)}</span>
        <span>{counted ? t(`papers.texts.${paper.kind}`, { count: paper.question_count }) : paperSize(t, paper)}</span>
        <span className="inline-flex items-center gap-1.5"><Access size={16} aria-hidden="true" />{t(paper.access === "public" ? "papers.create.everyone" : "papers.create.onlyMe")}</span>
        <span>{t("papers.page.version", { version: paper.version })}</span>
      </p>
      {paper.maker && <p>{t("papers.list.madeBy")}: {paper.maker}{paper.license && ` · ${t("papers.create.license")}: ${paper.license}`}</p>}
      {paper.access === "public" && !paper.owned && <p>{paper.publisher ? t("papers.list.sharedBy", { name: paper.publisher }) : t("papers.list.sharedUnknown")}</p>}
      {paper.description && <p lang={scriptLang(paper.description)} className="whitespace-pre-line [overflow-wrap:anywhere]">{paper.description}</p>}
      {paper.made_from && <Link to={paperPath(paper.made_from)} className="text-sm font-medium underline">{t("papers.choices.openPaper")}</Link>}
    </div>
  );
}

export default function PaperPage() {
  const { t } = useTranslation();
  const { id } = useParams();
  const [params] = useSearchParams();
  const query = usePaper(id);
  const paper = query.data;
  const [adding, setAdding] = useState(false);
  // The owner of recordings or page images sees how many correct texts there are.
  const progress = Boolean(paper && hasMedia(paper.kind) && paper.can_manage);
  const answers = Boolean(paper && getsAnswers(paper.kind) && paper.can_manage);
  const missing = query.error instanceof ArenaRequestError && query.error.status === 404;
  return (
    <PlatformPage>
      <Link to="/tests" className={`${s.quiet} -ml-3`}><ArrowLeft size={16} aria-hidden="true" />{t("papers.page.back")}</Link>
      {missing ? (
        <EmptyState title={t("papers.page.missing")} action={<Link to="/tests" className={s.primary}>{t("papers.page.toList")}</Link>} />
      ) : (
        <QueryState loading={query.isPending} error={query.error} onRetry={() => void query.refetch()}>
          {paper && (
            <>
              {params.get("saved") === "1" && <div className="mb-4"><FormFeedback success={t("papers.page.saved")} /></div>}
              <PageHeading title={paper.name} action={progress ? undefined : canTest(paper)
                ? <Link to={testPath(paper)} className={s.primary}><FlaskConical size={17} aria-hidden="true" />{t("papers.page.test")}</Link>
                : <span className="text-sm font-medium">{cannotTest(t, paper)}</span>} />
              <Facts paper={paper} counted={progress} />
              <div className="max-w-3xl space-y-8">
                {progress && <TextProgress paper={paper} adding={adding} onAdd={() => setAdding(!adding)} />}
                {adding && paper.can_manage && <AddTexts paper={paper} onClose={() => setAdding(false)} />}
                {(progress || answers) && <Drafts key={`${paper.id} ${paper.version}`} paper={paper} />}
                {progress && <Corrections paper={paper} />}
                {answers && <Grading key={paper.version} paper={paper} />}
                {answers && <MakeKey paper={paper} />}
                {answers && <JudgeAnswers paper={paper} />}
                {answers && <MakeChoices paper={paper} />}
                <Questions paper={paper} onCorrect={hasMedia(paper.kind) && paper.has_key && paper.can_manage && !adding ? () => setAdding(true) : undefined} />
                <Tests paper={paper} />
                {paper.versions && paper.versions.length > 1 && <Versions paper={paper} versions={paper.versions} />}
                {paper.can_manage && <OwnerTools key={paper.id} paper={paper} />}
              </div>
            </>
          )}
        </QueryState>
      )}
    </PlatformPage>
  );
}
