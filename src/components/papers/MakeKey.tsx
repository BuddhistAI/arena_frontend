// The answer key, for the owner (design: docs/designs/2026-12-25-make-the-answer-key.md):
// propose the correct answers, the way to the page where people confirm them,
// and the step that puts the confirmed ones into the exam paper.
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BookCheck, KeyRound, PenLine } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { papersApi } from "../../api/papers";
import { useAuth } from "../../auth/use-auth-hook";
import type { PaperDetail } from "../../types/papers";
import { FormFeedback } from "../studio/FormUI";
import { formStyles as s } from "../studio/formUtils";
import { ui } from "../ui/styles";
import { AskAI, RunState } from "./AskAI";
import { atWork } from "./atWork";
import { keyPath } from "./kinds";

export function MakeKey({ paper }: { paper: PaperDetail }) {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const query = useQuery({
    queryKey: ["platform", "key", currentUser?.id, paper.id, paper.version], queryFn: () => papersApi.key(paper.id), retry: 1,
    refetchInterval: ({ state }) => atWork(state.data?.run) ? 3000 : false,
  });
  const refresh = () => void queryClient.invalidateQueries({ queryKey: ["platform", "key"] });
  const publish = useMutation({
    mutationFn: () => papersApi.publishKey(paper.id),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["platform"] }),
  });
  const key = query.data;
  const toMake = key?.to_make ?? 0;
  const waiting = key?.to_publish ?? 0;
  const proposed = key?.questions.filter((question) => question.status === "proposed").length ?? 0;
  const confirmed = key?.questions.filter((question) => question.status === "confirmed").length ?? 0;
  const busy = atWork(key?.run);
  // Before the first grade there is nothing to make a key from.
  if (key && !toMake && !proposed && !key.run && !key.questions.some((question) => question.answers)) return null;
  return (
    <section aria-labelledby="paper-key" className={`${s.card} space-y-4`}>
      <h2 id="paper-key" className={ui.h2}>{t("papers.key.title")}</h2>
      <FormFeedback error={query.error ?? publish.error} success={publish.isSuccess && !waiting ? t("papers.key.published") : undefined} />
      {key && (
        <>
          <p className="text-xl font-semibold">{t("papers.key.ready", { done: confirmed, total: key.questions.length })}</p>
          <RunState run={key.run} onStop={() => papersApi.stopKey(paper.id).then(refresh)} />
          {open && !busy ? (
            <AskAI name={["key", paper.id, toMake]} options={() => papersApi.keyOptions(paper.id)} count={(count) => t("papers.key.count", { count })} action={t("papers.key.make")}
              sent={t("papers.key.sent")} without={t("papers.key.without")} onStart={(body) => papersApi.makeKey(paper.id, body)}
              onDone={() => { setOpen(false); refresh(); }} onClose={() => setOpen(false)}>
              <p className="text-sm leading-6">{t("papers.key.how")}</p>
            </AskAI>
          ) : (
            <div className="flex flex-wrap gap-2">
              {proposed > 0 && <Link to={keyPath(paper.id)} className={s.primary}><PenLine size={17} aria-hidden="true" />{t("papers.key.confirm", { count: proposed })}</Link>}
              {waiting > 0 && (
                <button type="button" className={proposed ? s.secondary : s.primary} disabled={publish.isPending} onClick={() => publish.mutate()}>
                  <BookCheck size={17} aria-hidden="true" />{t("papers.key.publish", { count: waiting })}
                </button>
              )}
              {toMake > 0 && !busy && (
                <button type="button" className={proposed || waiting ? s.secondary : s.primary} onClick={() => setOpen(true)}><KeyRound size={17} aria-hidden="true" />{t("papers.key.make")}</button>
              )}
              {!proposed && confirmed > 0 && <Link to={keyPath(paper.id)} className={s.quiet}>{t("papers.key.look")}</Link>}
            </div>
          )}
        </>
      )}
    </section>
  );
}
