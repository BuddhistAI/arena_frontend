import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AlertTriangle, ArrowRight, BookOpen, Languages, ScanText } from "lucide-react";
import { useAuth } from "../auth/use-auth-hook";
import { useMyAssignments } from "../hooks/useMyAssignments";
import { usePlatformEvaluationPage } from "../hooks/usePlatform";
import { useRankedTasks, useSupportSummary } from "../hooks/useCommunity";
import { PRESETS, presetLink, type PresetId } from "../components/platform/presets";
import { STEPS, type StepNumber } from "../components/navigation";
import { StepNumberMark } from "../components/Steps";
import { ui } from "../components/ui/styles";
import { NowCards } from "../components/home/NowCards";
import { ResultOfTheDay } from "../components/home/ResultOfTheDay";
import { kindsWithResults } from "../components/home/homeContent";

const PRESET_ICONS: Record<PresetId, typeof BookOpen> = {
  knowledge: BookOpen,
  translation: Languages,
  transcription: ScanText,
};

const h2 = "font-display text-2xl font-extrabold leading-tight tracking-tight text-neutral-900 sm:text-3xl dark:text-neutral-50";
const muted = "text-sm leading-6 text-neutral-600 dark:text-neutral-400";
const link = "font-medium text-primary-700 underline-offset-2 hover:underline dark:text-primary-300";

function AssignmentsLine() {
  const { t } = useTranslation();
  const { isAuthenticated } = useAuth();
  const { toGrade } = useMyAssignments();
  if (!isAuthenticated || !toGrade.length) return null;
  return (
    <p role="status" className="mb-6 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-primary-200 bg-primary-50 px-4 py-3 text-sm dark:border-primary-800 dark:bg-primary-950/40">
      <span>{t("site.home.assigned", { count: toGrade.length })}</span>
      <Link to="/evaluate" className={link}>{t("site.tabs.grade")}</Link>
    </p>
  );
}

const HOW: Record<StepNumber, { text: string; link: string }> = {
  1: { text: "site.home.how.paper", link: "site.home.how.paperLink" },
  2: { text: "site.home.how.test", link: "site.steps.helpTest" },
  3: { text: "site.home.how.result", link: "site.steps.seeResults" },
};

/** The whole site in three steps, each with its page. */
function ThreeSteps() {
  const { t } = useTranslation();
  const results = usePlatformEvaluationPage({}, 1, 1, "discovery");
  return (
    <section aria-labelledby="how-title">
      <h2 id="how-title" className={h2}>{t("site.home.how.title")}</h2>
      <ol className="mt-5 grid gap-4 md:grid-cols-3">
        {STEPS.map(({ number, path, label }) => (
          <li key={number} className={`${ui.card} flex flex-col p-5 ${number === 3 ? "!border-primary-200 dark:!border-primary-800" : "!border-saffron-200 dark:!border-saffron-800"}`}>
            <h3 className="flex items-center gap-3 text-lg font-semibold">
              <StepNumberMark number={number} />
              {t(label)}
            </h3>
            <p className="mb-3 mt-2 text-sm leading-6 text-neutral-700 dark:text-neutral-300">{t(HOW[number].text)}</p>
            <Link to={path} className={`${link} mt-auto inline-flex min-h-11 items-center gap-1.5 self-start text-sm`}>
              {t(HOW[number].link)}
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ol>
      {results.isSuccess && results.data.total > 0 && (
        <p className="mt-3 text-sm font-medium">{t("site.home.how.count", { count: results.data.total })}</p>
      )}
    </section>
  );
}

function WorkCards() {
  const { t } = useTranslation();
  const ranked = useRankedTasks();
  const withResults = new Set((ranked.data?.items ?? []).map((item) => item.task));
  return (
    <section aria-labelledby="work-title">
      <h2 id="work-title" className={h2}>{t("site.home.work.title")}</h2>
      <ul className="mt-5 grid gap-4 md:grid-cols-3">
        {PRESETS.map((preset) => {
          const Icon = PRESET_ICONS[preset.id];
          const empty = ranked.isSuccess && !preset.tasks.some((task) => withResults.has(task));
          return (
            <li key={preset.id} className={`${ui.card} relative flex flex-col p-5 transition-colors hover:border-primary-400 focus-within:ring-2 focus-within:ring-primary-500`}>
              <Icon className="size-6 text-primary-700 dark:text-primary-300" aria-hidden="true" />
              <h3 className="mt-3 text-lg font-semibold">
                <Link to={presetLink(preset)} className="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none">
                  {t(preset.label)}
                </Link>
              </h3>
              <p className={`${muted} mt-1`}>{t(preset.hint)}</p>
              {empty && (
                <p className="relative z-10 mt-3 text-sm text-neutral-600 dark:text-neutral-400">
                  {t("site.home.work.noResult")}{" "}
                  <Link to="/what-works" className={link}>{t("site.home.work.seeShared")}</Link>
                </p>
              )}
              <ArrowRight className="mt-auto ml-auto size-4 pt-0 text-primary-600 dark:text-primary-300" aria-hidden="true" />
            </li>
          );
        })}
      </ul>
      <Link to="/find" className={`${ui.quiet} -ml-3 mt-3`}>{t("site.home.work.more")}</Link>
    </section>
  );
}

function SupportSection() {
  const { t } = useTranslation();
  const support = useSupportSummary();
  // With card gifts off (no payment page), the offer form is the way to give.
  const gifts = !support.isSuccess || Boolean(support.data.donation_url);
  const give = (fund?: string) => (gifts ? `/support${fund ? `?fund=${fund}` : ""}#give` : "/support?contribute=1");
  const organizations = support.data?.partners.map((partner) => partner.name) ?? [];
  const donors = support.data?.supporters?.map((supporter) => supporter.name) ?? [];
  const cards = [
    { to: give("testing"), title: "site.home.support.testing", text: "site.home.support.testingText" },
    { to: give("graders"), title: "site.home.support.graders", text: "site.home.support.gradersText" },
    { to: "/partners", title: "site.home.support.partner", text: "site.home.support.partnerText" },
  ];
  return (
    <section id="support" aria-labelledby="support-title" className="scroll-mt-6 rounded-2xl bg-saffron-50 p-5 sm:p-8 dark:bg-saffron-950/30">
      <h2 id="support-title" className={h2}>{t("site.home.support.title")}</h2>
      <p className="mt-3 max-w-3xl text-base leading-7">{t("site.home.intro")}</p>
      <p className="mt-2 max-w-3xl text-base leading-7">{t("site.home.support.text")}</p>
      <p className="mt-2 max-w-3xl text-base leading-7">{t("site.home.support.named")}</p>
      <Link to={give()} className={`${ui.primary} mt-5`}>{t("site.home.support.button")}</Link>
      <ul className="mt-6 grid gap-4 md:grid-cols-3">
        {cards.map((card) => (
          <li key={card.title} className={`${ui.card} relative p-5 hover:border-primary-400 focus-within:ring-2 focus-within:ring-primary-500`}>
            <h3 className="font-semibold">
              <Link to={card.to} className="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none">{t(card.title)}</Link>
            </h3>
            <p className={`${muted} mt-1`}>{t(card.text)}</p>
          </li>
        ))}
      </ul>
      <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm">
        <Link to="/about" className={link}>{t("site.home.support.howItWorks")}</Link>
        <Link to="/support#budget" className={link}>{t("site.home.support.budget")}</Link>
      </div>
      {support.isSuccess && (organizations.length > 0 || donors.length > 0) && (
        <div className="mt-7 border-t border-saffron-200 pt-5 dark:border-saffron-900">
          <h3 className="font-semibold">{t("site.home.supporters.title")}</h3>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            {[["site.home.supporters.organizations", organizations], ["site.home.supporters.donors", donors]].map(([title, names]) =>
              (names as string[]).length > 0 && (
                <div key={title as string}>
                  <h4 className="text-sm font-medium text-neutral-600 dark:text-neutral-400">{t(title as string)}</h4>
                  <ul className="mt-1 flex flex-wrap gap-2">
                    {(names as string[]).map((name) => <li key={name} className={ui.pill}>{name}</li>)}
                  </ul>
                </div>
              ))}
          </div>
        </div>
      )}
    </section>
  );
}

function LinkList({ title, items }: { title: string; items: { to: string; label: string; text: string }[] }) {
  const { t } = useTranslation();
  return (
    <section aria-label={t(title)}>
      <h2 className="text-lg font-semibold">{t(title)}</h2>
      <ul className="mt-3 divide-y divide-neutral-200 dark:divide-neutral-800">
        {items.map((item) => (
          <li key={item.label} className="py-3">
            <Link to={item.to} className={link}>{t(item.label)}</Link>
            <p className={muted}>{t(item.text)}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Every public test. More would need several requests; then the gaps stay unsaid. */
const MOST_TESTS = 100;

/** Home: what BuddhistAI is, the two ways in, a result, a question, news and a
 *  gap that change by themselves, how it works in three steps, the three kinds
 *  of work, how to help. Nothing here is invented: scores come from the
 *  rankings, and everyone sees the same, signed in or not. */
export default function Landing() {
  const { t, i18n } = useTranslation();
  const list = usePlatformEvaluationPage({}, 1, MOST_TESTS, "evaluations", true, true);
  const tests = list.data?.items ?? [];
  // After an error, asking again is not a new start.
  const kinds = list.isPending && !list.errorUpdateCount ? null : kindsWithResults(tests, i18n.resolvedLanguage ?? i18n.language);
  // The BuddhistAI mark (a caliper measuring the wheel): decoration, only where there is room beside the words.
  const logo = <img src="/logo.png" alt="" width="400" height="400" data-testid="home-logo"
    className="mx-auto hidden size-56 shrink-0 object-contain lg:block dark:invert" />;
  return (
    <div className="page-frame mx-auto w-full max-w-6xl space-y-12 px-4 pt-6 pb-4 text-neutral-900 sm:px-6 lg:px-8 lg:pt-10 dark:text-neutral-100">
      <div>
        <AssignmentsLine />
        <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_26rem] lg:gap-12">
          <div className="min-w-0">
            <h1 className="font-display text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
              {t("site.home.title")}{" "}
              <span className="block text-primary-700 dark:text-primary-300">{t("site.home.titleAccent")}</span>
            </h1>
            <p className="mt-5 max-w-3xl text-lg leading-8 text-neutral-800 dark:text-neutral-200">{t("site.home.introStrong")}</p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link to="/find" className={`${ui.primary} !text-base`}>{t("site.home.doors.find")}</Link>
              <Link to="/evaluations" className={`${ui.secondary} !text-base`}>{t("site.steps.helpTest")}</Link>
              <a href="#support" className={`${link} inline-flex min-h-11 items-center px-1`}>{t("site.home.doors.support")}</a>
            </div>
          </div>
          <ResultOfTheDay kinds={kinds} fallback={logo} />
        </div>
      </div>
      <NowCards tests={tests} complete={list.isSuccess && list.data.total <= tests.length} />
      <ThreeSteps />
      <WorkCards />
      <SupportSection />
      <div className="grid gap-8 md:grid-cols-2">
        <LinkList title="site.home.learn.title" items={[
          { to: "/what-works", label: "site.menu.whatWorks", text: "site.home.learn.whatWorks" },
          { to: "/what-works?suggest=1&kind=workflow", label: "site.common.shareHow", text: "site.home.learn.share" },
          { to: "/tests", label: "site.menu.tests", text: "site.home.learn.tests" },
        ]} />
        <LinkList title="site.home.contribute.title" items={[
          { to: "/evaluations", label: "site.tabs.browse", text: "site.home.contribute.browse" },
          { to: "/evaluate", label: "site.tabs.grade", text: "site.home.contribute.grade" },
          { to: "/studio?action=create", label: "site.common.createEvaluation", text: "site.home.contribute.create" },
          { to: "/evaluations/help", label: "site.tabs.help", text: "site.home.contribute.help" },
          { to: "/about#examiners", label: "site.common.scholars", text: "site.home.contribute.scholars" },
        ]} />
      </div>
      <section className="flex flex-col items-start gap-4 rounded-2xl border border-saffron-300 p-5 sm:flex-row sm:items-center sm:justify-between dark:border-saffron-800">
        <p className="flex items-center gap-3 text-base font-medium">
          <AlertTriangle className="size-5 shrink-0 text-saffron-600 dark:text-saffron-300" aria-hidden="true" />
          {t("site.home.reportStrip")}
        </p>
        <Link to="/report" className={ui.secondary}>{t("site.header.report")}</Link>
      </section>
    </div>
  );
}
