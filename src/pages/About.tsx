// About BuddhistAI: the short answer, then one line for each thing to read more
// about, closed until a person opens it (design: docs/designs/2026-12-22-less-text.md).
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Badge, Eyebrow, Fold, HeroPage, SmartLink } from "../components/about/AboutUI";
import { DISCUSSIONS_URL, GITHUB_URL, buttons, card, h2, h3, muted } from "../components/about/aboutStyles";

const AGENCY = ["clients", "jobs", "candidates", "exams", "examiners", "recommendation", "gaps"] as const;
const GAP_STEPS = ["build", "run", "find", "fill", "again"] as const;
const FAQ = ["learn", "favour", "improve", "own", "replace"] as const;
const RULES = ["own", "noJudge", "private", "permission", "named", "anonymous", "credit"] as const;
const PLANNED = ["scholars", "translation", "challenges", "gaps"] as const;

// Names as they appear on the Support and Partners pages and on GitHub.
const CONTRIBUTORS = [
  "kaldan007",
  "tenkus47",
  "ngawangtrinley",
  "lobsam",
  "tentse",
  "Karma-Tsering",
  "dhakar66",
  "drupchen",
];
const SUPPORTERS = [
  "Italian Buddhist Union",
  "Buddha Educational Foundation",
  "Khyentse Foundation",
];

const strong = "font-semibold text-neutral-900 dark:text-neutral-100";

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className={`${muted} max-w-3xl list-disc space-y-1 pl-5`}>
      {items.map((item) => <li key={item}>{item}</li>)}
    </ul>
  );
}

/** Names and what they mean, one under the other. */
function Meanings({ items }: { items: { name: ReactNode; text: ReactNode }[] }) {
  return (
    <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
      {items.map(({ name, text }, index) => (
        <div key={index}>
          <dt className={strong}>{name}</dt>
          <dd className={muted}>{text}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function About() {
  const { t } = useTranslation();
  return (
    <HeroPage>
      <header className="flex flex-col gap-5 pb-8 pt-4 sm:pt-8">
        <h1 className="max-w-[24ch] font-display text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl [&:lang(bo)]:leading-[1.6]">
          {t("about.heading")}
        </h1>
        <p className="max-w-3xl text-lg leading-8 text-neutral-800 dark:text-neutral-200">{t("about.intro")}</p>
        <div className="flex flex-wrap gap-3 pt-1">
          <SmartLink to="/find" className={buttons.primary}>{t("about.cta.find")}</SmartLink>
          <Link to="#examiners" className={buttons.outline}>{t("about.cta.examiners")}</Link>
        </div>
      </header>

      <div className="border-t border-neutral-200 dark:border-neutral-700">
        <Fold title={t("about.why.title")}>
          <div className="sharp-grid md:grid-cols-2">
            <div className={`${card} border-red-300 dark:border-red-800`}>
              <Eyebrow tone="risk">{t("about.why.riskLabel")}</Eyebrow>
              <h3 className={h3}>{t("about.why.riskTitle")}</h3>
              <p className={muted}>{t("about.why.riskBody")}</p>
            </div>
            <div className={`${card} border-green-300 dark:border-green-800`}>
              <Eyebrow tone="good">{t("about.why.hopeLabel")}</Eyebrow>
              <h3 className={h3}>{t("about.why.hopeTitle")}</h3>
              <p className={muted}>{t("about.why.hopeBody")}</p>
            </div>
          </div>
        </Fold>

        <Fold title={t("about.how.title")}>
          <Meanings items={AGENCY.map((key) => ({
            name: <>{t(`about.how.${key}.label`)}: {t(`about.how.${key}.title`)} {key === "gaps" && <Badge>{t("about.starting")}</Badge>}</>,
            text: t(`about.how.${key}.body`),
          }))} />
        </Fold>

        <Fold id="read-a-ranking" title={t("about.mission1.readTitle")}>
          <p className={`${muted} max-w-3xl`}>{t("about.mission1.readBody")}</p>
        </Fold>

        <Fold title={t("about.mission2.title")}>
          <ol className="grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-5">
            {GAP_STEPS.map((step, index) => (
              <li key={step}>
                <p className={strong}>{index + 1}. {t(`about.mission2.steps.${step}.title`)}</p>
                <p className={muted}>{t(`about.mission2.steps.${step}.body`)}</p>
              </li>
            ))}
          </ol>
          <Meanings items={[
            { name: t("about.mission2.searchTitle"), text: t("about.mission2.searchBody") },
            { name: t("about.mission2.trainTitle"), text: t("about.mission2.trainBody") },
          ]} />
          <SmartLink to="/improve#gaps" className={buttons.outline}>{t("gaps.home.writeLink")}</SmartLink>
        </Fold>

        <Fold id="examiners" title={t("about.cta.examiners")}>
          <p className={`${muted} max-w-3xl`}>{t("about.roles.examinersBody")}</p>
          <ol className="grid gap-x-6 gap-y-4 md:grid-cols-3">
            {(["step1", "step2", "step3"] as const).map((step) => (
              <li key={step}>
                <p className={strong}>{t(`about.roles.${step}.title`)}</p>
                <p className={muted}>{t(`about.roles.${step}.body`)}</p>
              </li>
            ))}
          </ol>
          <h3 className={h3}>{t("about.roles.rules")}</h3>
          <Bullets items={RULES.map((key) => t(`about.roles.rulesItems.${key}`))} />
          <p className={`${muted} max-w-3xl`}>{t("about.roles.today")} {t("about.roles.contactNote")}</p>
          <div className="flex flex-wrap gap-3">
            <SmartLink to={DISCUSSIONS_URL} className={buttons.primary}>{t("about.roles.become")}</SmartLink>
            <SmartLink to="/docs#arena" className={buttons.outline}>{t("about.roles.howEvaluation")}</SmartLink>
          </div>
        </Fold>

        <Fold title={t("about.who.title")}>
          <Meanings items={[
            { name: t("about.who.contributors"), text: <>{[...CONTRIBUTORS, "WeBuddhist"].join(" · ")}<br /><SmartLink to={GITHUB_URL}>{t("about.who.contributorsNote")}</SmartLink></> },
            { name: t("about.who.supporters"), text: <>{SUPPORTERS.join(" · ")}<br /><SmartLink to="/partners">{t("sidebar.partners")}</SmartLink></> },
            { name: t("about.who.daily"), text: t("about.who.dailyBody") },
            { name: t("about.who.contact"), text: <SmartLink to={DISCUSSIONS_URL}>{t("about.who.discussions")}</SmartLink> },
          ]} />
        </Fold>

        <Fold title={t("about.status.planned")}>
          <Bullets items={PLANNED.map((key) => t(`about.status.plannedItems.${key}`))} />
        </Fold>
      </div>

      <section id="faq" aria-labelledby="faq-title" className="scroll-mt-6 pt-10">
        <h2 id="faq-title" className={h2}>{t("about.faq.title")}</h2>
        <div className="mt-4 border-t border-neutral-200 dark:border-neutral-700">
          {FAQ.map((key) => (
            <Fold key={key} level={3} title={t(`about.faq.items.${key}.q`)}>
              <p className={`${muted} max-w-3xl`}>{t(`about.faq.items.${key}.a`)}</p>
            </Fold>
          ))}
        </div>
      </section>
    </HeroPage>
  );
}
