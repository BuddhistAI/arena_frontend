// Multiple choice, for the owner (design: docs/designs/2026-12-25-multiple-choice.md):
// an AI makes the questions, people confirm them, other AIs check whether the
// choices give the answer away, and the rest becomes an exam paper of its own.
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BookCheck, EyeOff, ListChecks, PenLine, RefreshCw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { papersApi } from "../../api/papers";
import { useAuth } from "../../auth/use-auth-hook";
import type { ChoicesPurpose, PaperDetail } from "../../types/papers";
import { FormFeedback } from "../studio/FormUI";
import { formStyles as s } from "../studio/formUtils";
import { ui } from "../ui/styles";
import { AskAI, RunState } from "./AskAI";
import { atWork } from "./atWork";
import { choicesPath, paperPath } from "./kinds";

export function MakeChoices({ paper }: { paper: PaperDetail }) {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState<ChoicesPurpose | null>(null);
  const query = useQuery({
    queryKey: ["platform", "choices", currentUser?.id, paper.id, paper.version], queryFn: () => papersApi.choices(paper.id), retry: 1,
    refetchInterval: ({ state }) => atWork(state.data?.run) ? 3000 : false,
  });
  const refresh = () => void queryClient.invalidateQueries({ queryKey: ["platform", "choices"] });
  const publish = useMutation({ mutationFn: () => papersApi.publishChoices(paper.id), onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["platform"] }) });
  const data = query.data;
  const { total = 0, confirmed = 0, to_make: toMake = 0, stay_open: stayOpen = 0, no_key: noKey = 0, to_check: toCheck = 0, given_away: givenAway = 0, ready = 0 } = data ?? {};
  // Without a confirmed answer there is nothing to make them from.
  if (data && !total && !toMake && !data.run && !data.paper && !stayOpen) return null;
  const busy = atWork(data?.run);
  const unconfirmed = total - confirmed;
  const next = unconfirmed ? "confirm" : givenAway ? "rewrite" : toCheck ? "giveaway" : data?.to_publish ? "publish" : "choices";
  const look = (step: string) => step === next ? s.primary : s.secondary;
  return (
    <section aria-labelledby="paper-choices" className={`${s.card} space-y-4`}>
      <h2 id="paper-choices" className={ui.h2}>{t("papers.choices.title")}</h2>
      <FormFeedback error={query.error ?? publish.error} />
      {data && (
        <>
          {total > 0 && <p className="text-xl font-semibold">{t("papers.choices.ready", { done: confirmed, total })}</p>}
          <ul className="space-y-1 text-sm leading-6">
            {stayOpen > 0 && <li>{t("papers.choices.stayOpen", { count: stayOpen })}</li>}
            {noKey > 0 && <li>{t("papers.choices.noKey", { count: noKey })}</li>}
            {givenAway > 0 && <li>{t("papers.choices.givenAway", { count: givenAway })}</li>}
            {data.paper && <li><Link to={paperPath(data.paper)} className="font-medium underline">{t("papers.choices.paper")}</Link></li>}
          </ul>
          <RunState run={data.run} onStop={() => papersApi.stopChoices(paper.id).then(refresh)} />
          {open && !busy ? (
            <AskAI key={open} name={["choices", paper.id, open, toMake, toCheck, givenAway]} options={() => papersApi.choicesOptions(paper.id, open)}
              count={(count) => t(`papers.choices.count.${open}`, { count })} action={t(`papers.choices.do.${open}`)} sent={t(`papers.choices.sent.${open}`)}
              onStart={(body) => papersApi.startChoices(paper.id, { ...body, purpose: open })} onDone={() => { setOpen(null); refresh(); }} onClose={() => setOpen(null)}>
              <p className="text-sm leading-6">{t(`papers.choices.how.${open}`)}</p>
            </AskAI>
          ) : (
            <div className="flex flex-wrap gap-2">
              {unconfirmed > 0 && <Link to={choicesPath(paper.id)} className={look("confirm")}><PenLine size={17} aria-hidden="true" />{t("papers.choices.confirm", { count: unconfirmed })}</Link>}
              {givenAway > 0 && !busy && <button type="button" className={look("rewrite")} onClick={() => setOpen("rewrite")}><RefreshCw size={17} aria-hidden="true" />{t("papers.choices.do.rewrite")}</button>}
              {toCheck > 0 && !busy && <button type="button" className={look("giveaway")} onClick={() => setOpen("giveaway")}><EyeOff size={17} aria-hidden="true" />{t("papers.choices.do.giveaway")}</button>}
              {data.to_publish && (
                <button type="button" className={look("publish")} disabled={publish.isPending} onClick={() => publish.mutate()}>
                  <BookCheck size={17} aria-hidden="true" />{t("papers.choices.publish", { count: ready })}
                </button>
              )}
              {toMake > 0 && !busy && <button type="button" className={look("choices")} onClick={() => setOpen("choices")}><ListChecks size={17} aria-hidden="true" />{t("papers.choices.do.choices")}</button>}
              {!unconfirmed && total > 0 && <Link to={choicesPath(paper.id)} className={s.quiet}>{t("papers.choices.look")}</Link>}
            </div>
          )}
          {data.to_publish && toCheck > 0 && !open && <p className="text-sm leading-6">{t("papers.choices.unchecked", { count: toCheck })}</p>}
        </>
      )}
    </section>
  );
}
