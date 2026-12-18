import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Loader2, Trophy } from "lucide-react";
import MarkdownText from "../MarkdownText";
import { TIBETAN } from "../ExpandedResponse";
import { platformStyles as s } from "./platformStyles";

export type Language = "bo" | "en" | "both";
export type Translation = "done" | "translating" | "failed" | "missing" | null;
// Null where the answer is not there in that language.
type InBoth = { en: string | null; bo: string | null };
type VotedAnswer = InBoth & { model_id: string; name: string };
export type VotedBattle = {
  id: string; voted_at: string; result: "a" | "b" | "draw" | "both_worst";
  translation_failed: boolean; a: VotedAnswer; b: VotedAnswer;
};

// The language picker's choices; each label is a key under platform.languages.
const LANGUAGES = ["bo", "en", "both"] as const;
const languageLabel = "text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400";

/** A human voting question in both languages, as uploaded first. */
export function BilingualQuestion({ uploaded, english, tibetan }: { uploaded: string; english: string; tibetan: string }) {
  const { t } = useTranslation();
  const versions = [
    { code: "bo", label: t("platform.languages.bo"), text: tibetan },
    { code: "en", label: t("platform.languages.en"), text: english },
  ].sort((a, b) => Number(b.text === uploaded) - Number(a.text === uploaded));
  return <dl className="space-y-3">
    {versions.map(({ code, label, text }) => <div key={code}>
      <dt className={languageLabel}>{label}</dt>
      <dd lang={code} className={`mt-1 whitespace-pre-wrap font-medium [overflow-wrap:anywhere] ${code === "bo" ? "font-bo text-lg leading-loose" : ""}`}>{text}</dd>
    </div>)}
  </dl>;
}

/** Why a question is there in one language only. */
export function TranslationStatus({ translation, error }: { translation?: Translation; error?: string | null }) {
  const { t } = useTranslation();
  if (translation === "translating") return <p role="status" className={`${s.muted} mt-2 flex items-center gap-2`}>
    <Loader2 size={14} className="animate-spin" aria-hidden />{t("platform.bilingual.translatingQuestion")}
  </p>;
  if (translation === "failed") return <p className="mt-2 text-sm text-amber-700 [overflow-wrap:anywhere] dark:text-amber-300">
    {t("platform.bilingual.questionNotTranslated")}{error && ` ${error}`}
  </p>;
  return null;
}

function Answer({ answer, language, chosen, segmented }: { answer: VotedAnswer; language: Language; chosen: boolean; segmented?: boolean }) {
  const { t } = useTranslation();
  const empty = !(answer.en ?? answer.bo ?? "").trim();
  return <section aria-label={answer.name}
    className={`min-w-0 rounded-lg border p-3 ${chosen ? "border-green-500 dark:border-green-600" : "border-neutral-200 dark:border-neutral-700"}`}>
    <header className="flex items-start justify-between gap-2">
      <h4 className="min-w-0 text-sm font-semibold [overflow-wrap:anywhere]">{answer.name}</h4>
      {chosen && <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-green-700 dark:text-green-400"><Trophy size={14} aria-hidden />{t("platform.shared.chosen")}</span>}
    </header>
    {empty ? <p className={`${s.muted} mt-2`}>{t("platform.shared.noVisibleAnswer")}</p>
      : (["bo", "en"] as const).filter(code => language === "both" || language === code).map(code => {
        const text = answer[code];
        return <div key={code} className="mt-3">
          <h5 className={languageLabel}>{t(`platform.languages.${code}`)}</h5>
          {text === null ? <p className={`${s.muted} mt-1 italic`}>{t("platform.bilingual.notAvailable", { context: code })}</p>
            : <div lang={code} className={`mt-1 max-h-96 overflow-y-auto py-3 ${TIBETAN.test(text) && code === "bo" ? "font-bo text-base leading-loose" : "text-sm"}`}>
              <MarkdownText text={text} segmented={segmented} />
            </div>}
        </div>;
      })}
  </section>;
}

/** The answers people voted on for one question, one vote at a time. */
export function VotedAnswers({ battles, count, segmented }: { battles: VotedBattle[]; count: number; segmented?: boolean }) {
  const { t } = useTranslation();
  const [index, setIndex] = useState(0);
  const [language, setLanguage] = useState<Language>("both");
  const battle = battles[index];
  if (!battle) return <p className={s.muted}>{t("platform.bilingual.noAnswers")}</p>;
  const outcome = battle.result === "draw" ? t("platform.shared.tie") : battle.result === "both_worst" ? t("platform.shared.bothPoor") : null;
  return <div className="space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-2">
      {battles.length > 1 ? <label className="flex items-center gap-2 text-sm">{t("platform.bilingual.vote")}
        <select className={`${s.input} !w-auto !py-1.5 !text-sm`} value={index} onChange={event => setIndex(Number(event.target.value))}>
          {battles.map((item, i) => <option key={item.id} value={i}>{t("platform.bilingual.voteOption", { index: i + 1, total: battles.length, a: item.a.name, b: item.b.name })}</option>)}
        </select>
      </label> : <p className="text-sm font-medium">{t("platform.bilingual.oneVote")}</p>}
      <div role="group" aria-label={t("platform.bilingual.showIn")} className="inline-flex rounded-lg border border-neutral-300 p-0.5 text-sm dark:border-neutral-700">
        {LANGUAGES.map(code => <button key={code} type="button" aria-pressed={language === code} onClick={() => setLanguage(code)}
          className="rounded-md px-3 py-1 font-medium text-neutral-700 hover:bg-neutral-100 aria-pressed:bg-primary-600 aria-pressed:text-white dark:text-neutral-200 dark:hover:bg-neutral-800 dark:aria-pressed:bg-primary-400 dark:aria-pressed:text-neutral-950">
          {t(`platform.languages.${code}`)}
        </button>)}
      </div>
    </div>
    {count > battles.length && <p className={s.muted}>{t("platform.bilingual.latestOf", { shown: battles.length, count })}</p>}
    {outcome && <p className="text-sm font-medium">{t("platform.shared.result", { outcome })}</p>}
    {battle.translation_failed && <p className="text-sm text-amber-700 dark:text-amber-300">{t("platform.bilingual.answersNotTranslated")}</p>}
    <div key={battle.id} className="grid gap-3 md:grid-cols-2">
      <Answer answer={battle.a} segmented={segmented} language={language} chosen={battle.result === "a"} />
      <Answer answer={battle.b} segmented={segmented} language={language} chosen={battle.result === "b"} />
    </div>
  </div>;
}
