import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  AlertTriangle, ArrowRight, BookOpen, CirclePlus, Cpu, FilePenLine, Handshake, Landmark, Languages, LifeBuoy, Lightbulb, PenLine, RefreshCw, Scale, ScanText, Users,
  type LucideIcon,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { GROUPS, gapsApi } from "../api/gaps";
import { useAuth } from "../auth/use-auth-hook";
import { useMyAssignments } from "../hooks/useMyAssignments";
import { usePlatformEvaluationPage } from "../hooks/usePlatform";
import { useRankedTasks, useSupportSummary } from "../hooks/useCommunity";
import { PRESETS, presetLink, type PresetId } from "../components/platform/presets";
import { MENU_ICONS, STEPS, type StepNumber } from "../components/navigation";
import { StepNumberMark } from "../components/Steps";
import { ui } from "../components/ui/styles";
import { NowCards } from "../components/home/NowCards";
import { ResultOfTheDay } from "../components/home/ResultOfTheDay";
import { EXECUTING_PARTNER, SPONSORS, type Sponsor } from "../data/sponsors";
import { kindsWithResults } from "../components/home/homeContent";

const PRESET_ICONS: Record<PresetId, LucideIcon> = {
  knowledge: BookOpen,
  translation: Languages,
  transcription: ScanText,
};

const h2 = "font-display text-2xl font-extrabold leading-tight tracking-tight text-neutral-900 sm:text-3xl dark:text-neutral-50";
const muted = "text-sm leading-6 text-neutral-600 dark:text-neutral-400";
const link = "font-medium text-primary-700 underline-offset-2 hover:underline dark:text-primary-300";

/** An icon on a tinted square, beside or above words that say the same. */
function IconTile({ icon: Icon, tone = "blue" }: { icon: LucideIcon; tone?: "blue" | "gold" }) {
  return (
    <span className={`flex size-12 shrink-0 items-center justify-center ${tone === "gold"
      ? "bg-saffron-100 text-saffron-800 dark:bg-saffron-900 dark:text-saffron-200"
      : "bg-primary-100 text-primary-700 dark:bg-primary-900 dark:text-primary-200"}`}>
      <Icon size={24} aria-hidden="true" />
    </span>
  );
}

/** A card that is one large link: icon, name, one line. */
function LinkTile({ to, icon, title, text, tone }: { to: string; icon: LucideIcon; title: string; text: string; tone?: "blue" | "gold" }) {
  return (
    <li className={`${ui.card} relative flex items-start gap-4 p-4 transition-colors hover:border-primary-400 focus-within:ring-2 focus-within:ring-primary-500`}>
      <IconTile icon={icon} tone={tone} />
      <div className="min-w-0">
          <h3 className="font-semibold leading-6">
            <Link to={to} className="after:absolute after:inset-0 focus-visible:outline-none">{title}</Link>
          </h3>
          <p className={`${muted} [&:lang(bo)]:mt-1`}>{text}</p>
        </div>
      </li>
    );
  }

  function AssignmentsLine() {
    const { t } = useTranslation();
    const { isAuthenticated } = useAuth();
    const { toGrade } = useMyAssignments();
    if (!isAuthenticated || !toGrade.length) return null;
    return (
      <p role="status" className="mb-6 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-primary-200 bg-primary-50 px-4 py-3 text-sm text-neutral-900 dark:border-primary-800 dark:bg-primary-900 dark:text-neutral-100">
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
      <section id="how-it-works" aria-labelledby="how-title" className="scroll-mt-6 grid items-center gap-x-14 gap-y-8 lg:grid-cols-[18rem_minmax(0,1fr)] xl:grid-cols-[25rem_minmax(0,1fr)]">
        {/* The whole logo, big: a caliper measures the wheel of the Dharma, with AI at its center. */}
        <img src="/logo-large.svg" alt="BuddhistAI" width="1008" height="862" loading="lazy" className="mx-auto h-auto w-full max-w-72 sm:max-w-96 lg:max-w-none dark:invert" />
        <div className="min-w-0">
        <h2 id="how-title" className={h2}>{t("site.home.how.title")}</h2>
        <ol className={`${ui.card} mt-5 grid divide-y divide-neutral-200 md:grid-cols-3 md:divide-x md:divide-y-0 dark:divide-neutral-700`}>
          {STEPS.map(({ number, id, path, label }) => {
            const Icon = MENU_ICONS[id];
            return (
              <li key={number} className="relative flex flex-col p-5 sm:p-6">
                <div className="flex items-center justify-between">
                  <Icon size={32} strokeWidth={1.5} aria-hidden="true" className={number === 3 ? "text-primary-700 dark:text-primary-300" : "text-saffron-700 dark:text-saffron-300"} />
                  <StepNumberMark number={number} />
                </div>
                <h3 className="mt-4 text-lg font-semibold">{t(label)}</h3>
                <p className="mb-2 mt-1 text-sm leading-6 text-neutral-700 md:pr-3 dark:text-neutral-300">{t(HOW[number].text)}</p>
                <Link to={path} className={`${link} mt-auto inline-flex min-h-11 items-center gap-1.5 self-start text-sm`}>
                  {t(HOW[number].link)}
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
                {/* The arrow to the next step, on the line between the two. */}
                {number < 3 && (
                  <span aria-hidden="true" className="absolute -bottom-3.5 left-1/2 z-10 flex size-7 -translate-x-1/2 items-center justify-center border border-neutral-200 bg-white md:-right-3.5 md:bottom-auto md:left-auto md:top-1/2 md:-translate-y-1/2 md:translate-x-0 dark:border-neutral-700 dark:bg-neutral-900">
                    <ArrowRight size={14} className="rotate-90 md:rotate-0" />
                  </span>
                )}
              </li>
            );
          })}
        </ol>
        {results.isSuccess && results.data.total > 0 && (
          <p className="mt-3 text-sm font-medium">{t("site.home.how.count", { count: results.data.total })}</p>
        )}
      </div>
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
            <li key={preset.id} className={`${ui.card} relative flex gap-4 p-4 transition-colors hover:border-primary-400 focus-within:ring-2 focus-within:ring-primary-500 md:flex-col md:p-5`}>
              <div className="flex items-start justify-between">
                <IconTile icon={Icon} />
                <ArrowRight className="hidden size-5 text-primary-600 md:block dark:text-primary-300" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h3 className="text-lg font-semibold">
                  <Link to={presetLink(preset)} className="after:absolute after:inset-0 focus-visible:outline-none">
                    {t(preset.label)}
                  </Link>
                </h3>
                <p className={muted}>{t(preset.hint)}</p>
                {empty && (
                  <p className="relative z-10 mt-1 text-sm text-neutral-600 md:mt-3 dark:text-neutral-400">
                    {t("site.home.work.noResult")}{" "}
                    <Link to="/what-works" className={link}>{t("site.home.work.seeShared")}</Link>
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <Link to="/find" className={`${ui.quiet} mt-3 !px-0`}>{t("site.home.work.more")}<ArrowRight size={16} aria-hidden="true" /></Link>
    </section>
  );
}

function SupportSection() {
  const { t } = useTranslation();
  const support = useSupportSummary();
  // With card gifts off (no payment page), the offer form is the way to give.
  const gifts = !support.isSuccess || Boolean(support.data.donation_url);
  const give = (fund?: string) => (gifts ? `/support${fund ? `?fund=${fund}` : ""}#give` : "/support?contribute=1");
  const donors = support.data?.supporters?.map((supporter) => supporter.name) ?? [];
  const cards = [
    { to: give("testing"), icon: Cpu, title: "site.home.support.testing", text: "site.home.support.testingText" },
    { to: give("graders"), icon: Users, title: "site.home.support.graders", text: "site.home.support.gradersText" },
    { to: "/partners", icon: Handshake, title: "site.home.support.partner", text: "site.home.support.partnerText" },
  ];
  return (
    <section id="support" aria-labelledby="support-title" className="scroll-mt-6 rounded-2xl border border-saffron-200 bg-saffron-50 p-5 sm:p-8 dark:border-saffron-800 dark:bg-saffron-950/60">
      <h2 id="support-title" className={h2}>{t("site.home.support.title")}</h2>
      <p className="mt-3 max-w-3xl text-base leading-7">{t("site.home.intro")}</p>
      <p className="mt-2 max-w-3xl text-base leading-7">{t("site.home.support.text")}</p>
      <Link to={give()} className={`${ui.primary} mt-5`}>{t("site.home.support.button")}</Link>
      <ul className="mt-6 grid gap-4 lg:grid-cols-3">
        {cards.map((card) => <LinkTile key={card.title} to={card.to} icon={card.icon} title={t(card.title)} text={t(card.text)} tone="gold" />)}
      </ul>
      <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm">
        <Link to="/about" className={link}>{t("site.home.support.howItWorks")}</Link>
        <Link to="/support#budget" className={link}>{t("site.home.support.budget")}</Link>
      </div>
      {donors.length > 0 && (
        <div className="mt-7 border-t border-saffron-200 pt-5 dark:border-saffron-900">
          <h3 className="font-semibold">{t("site.home.supporters.donors")}</h3>
          <ul className="mt-3 flex flex-wrap gap-2">
            {donors.map((name) => (
              <li key={name} className="flex min-h-11 items-center border border-neutral-200 bg-white px-3 text-sm font-medium dark:border-neutral-700 dark:bg-neutral-900">{name}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

/** What a person can do or learn here, beyond the three steps. */
const TAKE_PART: { to: string; icon: LucideIcon; label: string; text: string }[] = [
  { to: "/evaluate", icon: Scale, label: "site.tabs.grade", text: "site.home.contribute.grade" },
  { to: "/evaluations/new", icon: CirclePlus, label: "site.common.createEvaluation", text: "site.home.contribute.create" },
  { to: "/evaluations/help", icon: LifeBuoy, label: "site.tabs.help", text: "site.home.contribute.help" },
  { to: "/what-works", icon: Lightbulb, label: "site.menu.whatWorks", text: "site.home.learn.whatWorks" },
  { to: "/what-works?suggest=1&kind=workflow", icon: PenLine, label: "site.common.shareHow", text: "site.home.learn.share" },
  { to: "/about#examiners", icon: Landmark, label: "site.common.scholars", text: "site.home.contribute.scholars" },
  { to: "/gaps", icon: FilePenLine, label: "gaps.home.tile", text: "gaps.home.tileText" },
];

function TakePart() {
  const { t } = useTranslation();
  return (
    <section aria-labelledby="part-title">
      <h2 id="part-title" className={h2}>{t("site.home.takePart")}</h2>
      <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {TAKE_PART.map((item) => <LinkTile key={item.to} to={item.to} icon={item.icon} title={t(item.label)} text={t(item.text)} />)}
      </ul>
    </section>
  );
}

/** Improve AI together (design: docs/designs/2026-12-23-improve-ai-together.md):
 *  find a mistake, write facts with sources, test again. One compact band,
 *  not a second copy of "How it works". Counts only from 3 public gaps. */
function ImproveTogether() {
  const { t } = useTranslation();
  const gaps = useQuery({ queryKey: ["platform", "gaps"], queryFn: gapsApi.list, staleTime: 60_000 });
  const counts = gaps.data && gaps.data.total >= 3
    ? GROUPS.filter((status) => gaps.data.counts[status] > 0).map((status) => `${gaps.data.counts[status]} ${t(`gaps.status.${status}`)}`).join(" · ")
    : "";
  const steps: { icon: LucideIcon; title: string; text: string; to?: string; link?: string }[] = [
    { icon: AlertTriangle, title: "gaps.home.find", text: "gaps.home.findText", to: "/report", link: "site.header.report" },
    { icon: FilePenLine, title: "gaps.home.write", text: "gaps.home.writeText", to: "/gaps", link: "gaps.home.writeLink" },
    { icon: RefreshCw, title: "gaps.home.test", text: "gaps.home.testText" },
  ];
  return (
    <section aria-labelledby="improve-title" className="rounded-2xl border border-saffron-300 p-5 sm:p-6 dark:border-saffron-800">
      <h2 id="improve-title" className={h2}>{t("gaps.home.title")}</h2>
      <ol className="mt-4 grid gap-5 md:grid-cols-3">
        {steps.map(({ icon: Icon, title, text, to, link: label }, index) => (
          <li key={title} className="flex gap-3">
            <Icon className="mt-0.5 size-6 shrink-0 text-saffron-700 dark:text-saffron-300" aria-hidden="true" />
            <div className="min-w-0">
              <h3 className="font-semibold"><span className="sr-only">{index + 1}. </span>{t(title)}</h3>
              <p className={muted}>{t(text)}</p>
              {to && label && (
                <Link to={to} className={`${link} mt-1 inline-flex min-h-11 items-center gap-1.5 text-sm`}>
                  {t(label)}<ArrowRight size={16} aria-hidden="true" />
                </Link>
              )}
            </div>
          </li>
        ))}
      </ol>
      {counts && <p className="mt-3 text-sm font-medium">{t("gaps.home.counts", { list: counts })}</p>}
    </section>
  );
}

/** A label above one white strip of logos. White in dark mode too: the logos are drawn for a white page. */
function LogoStrip({ label, items, className }: { label: string; items: Sponsor[]; className: string }) {
  return (
    <div>
      <h3 className="text-sm font-medium text-neutral-600 dark:text-neutral-400">{label}</h3>
      <ul className={`mt-2 border border-neutral-200 bg-[white] dark:border-neutral-700 ${className}`}>
        {items.map(({ name, url, logo, height }) => (
          <li key={name} className="first:col-span-2 sm:first:col-span-1">
            <a href={url} target="_blank" rel="noopener noreferrer" className="flex h-20 items-center justify-center px-3 transition-opacity hover:opacity-70">
              <img src={logo} alt={name} style={{ height }} className="w-auto max-w-full object-contain" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The organizations behind the project, at the end of Home. */
function SponsorsAndPartners() {
  const { t } = useTranslation();
  return (
    <section aria-labelledby="sponsors-title">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6">
        <h2 id="sponsors-title" className={h2}>{t("site.home.supporters.title")}</h2>
        <Link to="/partners" className={`${ui.quiet} !px-0`}>{t("site.home.support.partner")}<ArrowRight size={16} aria-hidden="true" /></Link>
      </div>
      <div className="mt-3 grid gap-4 lg:grid-cols-[3fr_1fr]">
        <LogoStrip label={t("site.home.supporters.sponsors")} items={SPONSORS} className="grid grid-cols-2 sm:grid-cols-3" />
        <LogoStrip label={t("partners.roles.running")} items={[EXECUTING_PARTNER]} className="" />
      </div>
    </section>
  );
}

/** Every public test. More would need several requests; then the gaps stay unsaid. */
const MOST_TESTS = 100;

const { find: FindIcon, evaluations: TestIcon } = MENU_ICONS;

/** Home (design: docs/designs/2026-12-22-nicer-home-and-menu-icons.md): what
 *  BuddhistAI is, the two ways in and a result; the three kinds of work; a
 *  question, news and a gap that change by themselves; how it works in three
 *  steps; how to help and take part. Nothing here is invented: scores come from the
 *  rankings, and everyone sees the same, signed in or not. */
export default function Landing() {
  const { t, i18n } = useTranslation();
  const list = usePlatformEvaluationPage({}, 1, MOST_TESTS, "evaluations", true, true);
  const tests = list.data?.items ?? [];
  // After an error, asking again is not a new start.
  const kinds = list.isPending && !list.errorUpdateCount ? null : kindsWithResults(tests, i18n.resolvedLanguage ?? i18n.language);
  return (
    <div className="text-neutral-900 dark:text-neutral-100 [&_:is(h1,h2,h3):lang(bo)]:!leading-[1.75]">
      <div className="relative overflow-hidden bg-primary-950 text-white">
        <div className="relative mx-auto w-full max-w-6xl px-4 pb-10 pt-8 sm:px-6 lg:px-8 lg:pb-14 lg:pt-12">
          {/* The wheel of the logo stands around the result, very faint, and alone when there is no result: decoration. */}
          <img src="/logo.png" alt="" width="400" height="400" data-testid="home-logo" className="pointer-events-none absolute -right-[413px] top-1/2 hidden size-[1280px] max-w-none -translate-y-[59%] object-contain opacity-[0.08] invert lg:block" />
          <div className="relative"><AssignmentsLine /></div>
          <div className="relative grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_26rem] lg:gap-12">
            {/* A light focus ring: the usual blue one cannot be seen on this band. */}
            <div className="min-w-0 [--lapis:var(--color-primary-200)]">
              <h1 className="font-display text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
                {t("site.home.title")}{" "}
                <span className="block text-saffron-400">{t("site.home.titleAccent")}</span>
              </h1>
              <p className="mt-5 max-w-2xl text-lg leading-8 text-primary-100">{t("site.home.introStrong")}</p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link to="/find" className={`${ui.button} bg-white !text-base font-semibold text-neutral-950 hover:bg-primary-100`}>
                  <FindIcon size={18} aria-hidden="true" />{t("site.home.doors.find")}
                </Link>
                <Link to="/evaluations" className={`${ui.button} border border-primary-300 !text-base font-medium text-white hover:bg-primary-900`}>
                  <TestIcon size={18} aria-hidden="true" />{t("site.steps.helpTest")}
                </Link>
                <a href="#support" className="inline-flex min-h-11 items-center font-medium text-primary-200 sm:px-1 underline-offset-2 hover:underline">{t("site.home.doors.support")}</a>
              </div>
            </div>
            <ResultOfTheDay kinds={kinds} />
          </div>
        </div>
        <div aria-hidden="true" className="ruler relative text-saffron-400/60" />
      </div>
      <div className="mx-auto w-full max-w-6xl space-y-14 px-4 pb-4 pt-10 sm:px-6 lg:px-8 lg:pt-12">
        <WorkCards />
        <NowCards tests={tests} complete={list.isSuccess && list.data.total <= tests.length} />
        <ThreeSteps />
        <ImproveTogether />
        <SupportSection />
        <TakePart />
        <SponsorsAndPartners />
      </div>
    </div>
  );
}
