import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowRight, HandHeart, MessageCircleQuestion, Newspaper, type LucideIcon } from "lucide-react";
import { useSampleQuestions } from "../../hooks/usePlatform";
import { runOf } from "../../hooks/useTaskRankings";
import { scriptLang } from "../../lib/script";
import type { Evaluation } from "../../types/platform";
import { formatDate } from "../studio/formUtils";
import { resultsLink, summaryOf } from "../platform/aboutTests";
import { evaluationLink, platformLanguageName } from "../platform/platformUtils";
import { rankingMethod, siteLanguage } from "../platform/rankings";
import { ui } from "../ui/styles";
import { dayNumber, needsOf, newsOf, plainQuestions, questionTest, turn, type Need } from "./homeContent";

const LINK = "font-medium text-primary-700 underline-offset-2 hover:underline dark:text-primary-300";

function Card({ title, icon: Icon, tone = "", children, to, link }: { title: string; icon: LucideIcon; tone?: "help" | ""; children: ReactNode; to: string; link: string }) {
  return (
    <li className={`${ui.card} flex flex-col p-5 ${tone ? "!border-saffron-300 dark:!border-saffron-800" : ""}`}>
      <h3 className={`flex items-center gap-2 text-xs font-semibold uppercase tracking-wide ${tone ? "text-saffron-800 dark:text-saffron-200" : "text-primary-800 dark:text-primary-200"}`}><Icon size={18} aria-hidden="true" className="shrink-0" />{title}</h3>
      {children}
      <Link to={to} className={`${LINK} mt-auto inline-flex min-h-11 items-center gap-1.5 self-start pt-2 text-sm`}>
        {link}<ArrowRight size={16} aria-hidden="true" className="shrink-0" />
      </Link>
    </li>
  );
}

const LEAD = "mt-2 font-display text-lg/7 font-bold text-neutral-950 [overflow-wrap:anywhere] [&:lang(bo)]:leading-9 dark:text-neutral-50";
const TEXT = "mt-2 text-sm leading-6 text-neutral-700 dark:text-neutral-300";

function QuestionCard({ test, day }: { test: Evaluation; day: number }) {
  const { t, i18n } = useTranslation();
  const samples = useSampleQuestions(test.id, rankingMethod(test), runOf(test) ?? null);
  const question = turn(plainQuestions(samples.data?.items), day);
  if (!question) return null;
  const count = summaryOf(test)?.entry_count;
  const language = test.input_language && siteLanguage(test.input_language);
  const other = language && language !== siteLanguage(i18n.resolvedLanguage ?? i18n.language);
  return (
    <Card icon={MessageCircleQuestion} title={t("site.home.today.question")} to={resultsLink(test)} link={t("site.home.today.questionLink")}>
      <p lang={scriptLang(question)} className={`${LEAD} line-clamp-6`}>{question}</p>
      <p className={TEXT}>
        {[other ? platformLanguageName(language) : "", t("site.home.today.questionOf", { count: samples.data!.case_count }), count ? t("platform.find.compared", { count }) : ""].filter(Boolean).join(" · ")}
      </p>
    </Card>
  );
}

function NewsCard({ tests }: { tests: Evaluation[] }) {
  const { t } = useTranslation();
  const news = newsOf(tests);
  if (!news.length) return null;
  return (
    <Card icon={Newspaper} title={t("site.home.today.new")} to="/evaluations" link={t("site.home.today.newLink")}>
      <ul className="mt-2 space-y-3">
        {news.map(({ test, kind, date }) => (
          <li key={test.id} className="text-sm leading-6">
            <span className="block text-xs text-neutral-600 dark:text-neutral-400">{t(`site.home.today.${kind}`)} · <time dateTime={date}>{formatDate(date)}</time></span>
            <Link to={kind === "results" ? resultsLink(test) : evaluationLink("/evaluations", test.id)} lang={scriptLang(test.name)} className={`${LINK} [overflow-wrap:anywhere]`}>{test.name}</Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function NeedCard({ need }: { need: Need }) {
  const { t } = useTranslation();
  if (need.id === "grade") return (
    <Card icon={HandHeart} tone="help" title={t("site.home.today.help")} to={evaluationLink("/evaluate", need.test.id)} link={t("site.tabs.grade")}>
      <p className={LEAD}>{t("site.home.today.gradeTitle")}</p>
      <p lang={scriptLang(need.test.name)} className={TEXT}>{need.test.name}</p>
    </Card>
  );
  const test = need.id === "noResult" ? need.test : undefined;
  // Visitors can only look at a test that a team has for itself: another exam paper helps more.
  const open = test?.participant_access === "public";
  return (
    <Card icon={HandHeart} tone="help" title={t("site.home.today.help")} to={test && open ? evaluationLink("/evaluations", test.id) : "/tests/new"} link={t(open ? "platform.shared.openEvaluation" : "site.steps.createPaper")}>
      <p className={LEAD}>
        {need.id === "noResult" ? t("site.home.today.noResult", { work: t(need.kind.label) })
          : t("site.home.today.noLanguage", { work: t(need.kind.label), language: platformLanguageName(need.language) })}
      </p>
      <p className={TEXT}>{test ? t(open ? "site.home.today.noResultTest" : "site.home.today.noResultTeam", { name: test.name }) : t("site.home.today.noResultText")}</p>
    </Card>
  );
}

/** Three cards that change by themselves. One without content is left out. */
export function NowCards({ tests, complete }: { tests: Evaluation[]; complete: boolean }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  // The day the page was opened: nothing changes while a person reads.
  const [day] = useState(() => dayNumber());
  const test = questionTest(tests, locale);
  const need = turn(needsOf(tests, locale, complete), day);
  if (!tests.length) return null;
  return (
    <section aria-labelledby="now-title">
      <h2 id="now-title" className="font-display text-2xl font-extrabold leading-tight tracking-tight text-neutral-900 sm:text-3xl dark:text-neutral-50">{t("site.home.today.title")}</h2>
      <ul className="mt-5 grid gap-4 md:grid-flow-col md:auto-cols-fr">
        {test && <QuestionCard test={test} day={day} />}
        <NewsCard tests={tests} />
        {need && <NeedCard need={need} />}
      </ul>
    </section>
  );
}
