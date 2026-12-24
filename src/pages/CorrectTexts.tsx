// People correct the texts of recordings or page images, one file at a time,
// at /tests/paper/:id/correct (design: docs/designs/2026-12-24-correct-the-drafts.md).
import { useCallback, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArenaRequestError } from "../api/arenaRequest";
import { papersApi } from "../api/papers";
import { useAuth } from "../auth/use-auth-hook";
import { paperPath } from "../components/papers/kinds";
import { CheckerEditor, Media, OwnerEditor, type Flush } from "../components/papers/TextEditor";
import { EmptyState, PageHeading, PlatformPage, QueryState } from "../components/platform/PlatformUI";
import { FormFeedback, SignInNotice } from "../components/studio/FormUI";
import { formStyles as s } from "../components/studio/formUtils";
import { ui } from "../components/ui/styles";
import { scriptLang } from "../lib/script";
import type { PaperTexts } from "../types/papers";

type Entry = PaperTexts["files"][number];
/** What this person still has to do. */
const open = (role: PaperTexts["role"], file: Entry) => role === "checker" ? file.check === null
  : file.status === "open" || file.status === "started" || file.check === "differs";

function Work({ id, texts }: { id: string; texts: PaperTexts }) {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();
  const [params, setParams] = useSearchParams();
  const [round, setRound] = useState(0);
  const flush = useRef<Flush | null>(null);
  const top = useRef<HTMLHeadingElement>(null);
  const { files, role } = texts;
  // Chosen once: the page must not jump when the list is read again.
  const [first] = useState(() => (files.find((file) => open(role, file)) ?? files[0]).file);
  const asked = params.get("file");
  const current = files.some((file) => file.file === asked) ? asked! : first;
  const place = Math.max(0, files.findIndex((file) => file.file === current));
  const [finished, setFinished] = useState(false);
  const item = useQuery({
    queryKey: ["platform", "textItem", currentUser?.id, id, current, round], queryFn: () => papersApi.text(id, current),
    // The revision must be the latest whenever a file is opened.
    gcTime: 0, staleTime: Infinity, retry: 1,
  });
  const refresh = useCallback(() => void queryClient.invalidateQueries({ queryKey: ["platform", "texts"] }), [queryClient]);
  const show = (file: string) => {
    setFinished(false);
    setRound((count) => count + 1);
    setParams({ file }, { replace: true });
    top.current?.focus();
    top.current?.scrollIntoView?.({ block: "start" });
  };
  const go = async (file: string) => { if (file !== current && (await flush.current?.()) !== false) show(file); };
  const next = () => {
    refresh();
    const later = [...files.slice(place + 1), ...files.slice(0, place)].find((file) => open(role, file));
    if (later) show(later.file);
    else { setFinished(true); setRound((count) => count + 1); }
  };
  const reload = () => { refresh(); setRound((count) => count + 1); };
  const entry = files[place];
  return (
    <div className="space-y-5">
      {finished && <FormFeedback success={t(role === "checker" ? "papers.fix.checkSent" : "papers.fix.allDone")} />}
      {role === "checker" && <p className="text-sm leading-6">{t("papers.fix.checkIntro")}</p>}
      {texts.rules && (
        <details className={`${ui.card} px-4`}>
          <summary className="min-h-11 cursor-pointer py-3 text-sm font-medium">{t("papers.fix.rules")}</summary>
          <p lang={scriptLang(texts.rules)} className="whitespace-pre-line pb-4 text-sm leading-6 [overflow-wrap:anywhere]">{texts.rules}</p>
        </details>
      )}
      <section aria-labelledby="correct-file" className={`${s.card} space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 id="correct-file" ref={top} tabIndex={-1} className="scroll-mt-4 font-semibold outline-none [overflow-wrap:anywhere]">{entry.file}</h2>
            <p className={ui.muted}>
              {[t("papers.fix.place", { place: place + 1, total: files.length }), entry.set === "practice" && t("papers.texts.practice"), entry.check && t(`papers.fix.check.${entry.check}`)].filter(Boolean).join(" · ")}
            </p>
          </div>
          <div className="flex gap-2">
            <button type="button" className={s.secondary} aria-label={t("papers.fix.previous")} disabled={place === 0} onClick={() => void go(files[place - 1].file)}><ArrowLeft size={17} aria-hidden="true" /></button>
            <button type="button" className={s.secondary} aria-label={t("papers.fix.next")} disabled={place === files.length - 1} onClick={() => void go(files[place + 1].file)}><ArrowRight size={17} aria-hidden="true" /></button>
          </div>
        </div>
        <div className={texts.kind === "pages" ? "grid gap-5 lg:grid-cols-2" : "space-y-4"}>
          <div className={texts.kind === "recordings" ? "sticky top-0 z-10 bg-white py-2 dark:bg-neutral-900" : ""}>
            <Media key={current} paperId={id} kind={texts.kind} file={current} />
          </div>
          <QueryState loading={item.isPending} error={item.error} onRetry={() => void item.refetch()}>
            {item.data && (role === "owner"
              ? <OwnerEditor key={`${current} ${round}`} paperId={id} item={item.data} language={texts.language} flush={flush} onDone={next} onSaved={refresh} onReload={reload} />
              : <CheckerEditor key={`${current} ${round}`} paperId={id} item={item.data} language={texts.language} onDone={next} onReload={reload} />)}
          </QueryState>
        </div>
      </section>
      <details className={`${ui.card} px-4`}>
        <summary className="min-h-11 cursor-pointer py-3 text-sm font-medium">{t("papers.fix.files")}</summary>
        <ul className="divide-y divide-neutral-200 pb-2 dark:divide-neutral-700">
          {files.map((file) => (
            <li key={file.file}>
              <button type="button" aria-current={file.file === current ? "true" : undefined} onClick={() => void go(file.file)}
                className="flex min-h-11 w-full flex-wrap items-center justify-between gap-x-4 py-2 text-left text-sm aria-[current]:font-semibold">
                <span className="[overflow-wrap:anywhere]">{file.file}</span>
                <span className="text-neutral-600 dark:text-neutral-400">{t(file.check ? `papers.fix.check.${file.check}` : `papers.fix.status.${file.status}`)}</span>
              </button>
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}

export default function CorrectTexts() {
  const { t } = useTranslation();
  const { id = "" } = useParams();
  const { isAuthenticated, isLoading, currentUser } = useAuth();
  const query = useQuery({
    queryKey: ["platform", "texts", currentUser?.id, id], queryFn: () => papersApi.texts(id), enabled: Boolean(currentUser?.id), retry: 1,
  });
  const texts = query.data;
  const missing = query.error instanceof ArenaRequestError && query.error.status === 404;
  if (!isLoading && !isAuthenticated) return <PlatformPage><PageHeading title={t("papers.fix.title")} /><SignInNotice title={t("papers.fix.signIn")} /></PlatformPage>;
  return (
    <PlatformPage>
      {texts?.role === "owner" && <Link to={paperPath(id)} className={`${s.quiet} -ml-3`}><ArrowLeft size={16} aria-hidden="true" />{t("papers.fix.back")}</Link>}
      {missing ? <EmptyState title={t("papers.page.missing")} /> : (
        <QueryState loading={query.isPending} error={texts ? null : query.error} onRetry={() => void query.refetch()}>
          {texts && (
            <>
              <PageHeading title={texts.name} />
              {texts.files.length ? <Work key={id} id={id} texts={texts} /> : <EmptyState title={t("papers.fix.nothingToCheck")} />}
            </>
          )}
        </QueryState>
      )}
    </PlatformPage>
  );
}
