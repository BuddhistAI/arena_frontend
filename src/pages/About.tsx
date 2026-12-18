import { useTranslation } from "react-i18next";
import {
  Badge,
  Eyebrow,
  HeroPage,
  Section,
  SmartLink,
} from "../components/about/AboutUI";
import {
  DISCUSSIONS_URL,
  GITHUB_URL,
  body,
  buttons,
  card,
  h3,
  muted,
  softCard,
} from "../components/about/aboutStyles";

const AGENCY = [
  "clients",
  "jobs",
  "candidates",
  "exams",
  "examiners",
  "recommendation",
  "gaps",
] as const;
const EVALUATIONS = ["speech", "knowledge", "ocr", "translation"] as const;
const GAP_STEPS = ["build", "run", "find", "fill", "again"] as const;
const FAQ = ["care", "learn", "favour", "improve", "own", "replace"] as const;
const AUDIENCES = [
  { key: "communities", to: "/find" },
  { key: "voters", to: "/evaluate?method=human" },
  { key: "builders", to: "/studio" },
  { key: "supporters", to: "/support" },
] as const;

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
  "Khyentse Foundation",
  "Italian Buddhist Union",
  "Buddha Educational Foundation",
];

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className={`${muted} list-disc space-y-1 pl-5`}>
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

export default function About() {
  const { t } = useTranslation();
  const list = (prefix: string, keys: readonly string[]) =>
    keys.map((key) => t(`${prefix}.${key}`));
  return (
    <HeroPage>
      <header className="flex flex-col gap-5 pb-12 pt-4 sm:pt-8">
        <Eyebrow>{t("about.eyebrow")}</Eyebrow>
        <h1 className="max-w-[24ch] font-display text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
          {t("about.heading")}
        </h1>
        <p className="max-w-3xl text-lg leading-8 text-neutral-800 dark:text-neutral-200">
          {t("about.intro")}
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <SmartLink to="/find" className={buttons.primary}>
            {t("about.cta.find")}
          </SmartLink>
          <SmartLink to="#examiners" className={buttons.outline}>
            {t("about.cta.examiners")}
          </SmartLink>
          <SmartLink to="#faq" className={buttons.quiet}>
            {t("about.cta.faq")}
          </SmartLink>
        </div>
        <p className={muted}>{t("about.free")}</p>
      </header>

      <Section eyebrow={t("about.why.eyebrow")} title={t("about.why.title")}>
        <p className={body}>{t("about.why.body")}</p>
        <div className="grid gap-4 md:grid-cols-2">
          <div className={`${card} border-red-300 p-6 dark:border-red-800`}>
            <Eyebrow tone="risk">{t("about.why.riskLabel")}</Eyebrow>
            <h3 className={`${h3} text-xl`}>{t("about.why.riskTitle")}</h3>
            <p className={muted}>{t("about.why.riskBody")}</p>
          </div>
          <div className={`${card} border-green-300 p-6 dark:border-green-800`}>
            <Eyebrow tone="good">{t("about.why.hopeLabel")}</Eyebrow>
            <h3 className={`${h3} text-xl`}>{t("about.why.hopeTitle")}</h3>
            <p className={muted}>{t("about.why.hopeBody")}</p>
          </div>
        </div>
        <p className={muted}>{t("about.why.teachers")}</p>
      </Section>

      <Section eyebrow={t("about.how.eyebrow")} title={t("about.how.title")}>
        <p className={body}>{t("about.how.body")}</p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {AGENCY.map((key) => (
            <div key={key} className={card}>
              <Eyebrow tone="neutral">{t(`about.how.${key}.label`)}</Eyebrow>
              <h3 className={h3}>
                {t(`about.how.${key}.title`)}{" "}
                {key === "gaps" && <Badge>{t("about.starting")}</Badge>}
              </h3>
              <p className={muted}>{t(`about.how.${key}.body`)}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section eyebrow={t("about.mission1.eyebrow")} title={t("about.mission1.title")}>
        <p className={body}>{t("about.mission1.body")}</p>
        <div
          className="overflow-x-auto rounded-xl border border-neutral-200 bg-white dark:border-neutral-700 dark:bg-neutral-900"
          role="region"
          aria-label={t("about.mission1.tableLabel")}
          tabIndex={0}
        >
          <table className="w-full min-w-[640px] border-collapse text-left text-sm leading-6">
            <thead className="bg-neutral-100 dark:bg-neutral-800">
              <tr>
                {(["evaluation", "material", "judge", "status"] as const).map((col) => (
                  <th key={col} scope="col" className="px-4 py-2.5 font-semibold">
                    {t(`about.mission1.col.${col}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {EVALUATIONS.map((row) => (
                <tr key={row} className="border-t border-neutral-200 align-top dark:border-neutral-700">
                  <th scope="row" className="px-4 py-3 font-semibold">
                    {t(`about.mission1.rows.${row}.evaluation`)}
                  </th>
                  <td className="px-4 py-3">{t(`about.mission1.rows.${row}.material`)}</td>
                  <td className="px-4 py-3">{t(`about.mission1.rows.${row}.judge`)}</td>
                  <td className="px-4 py-3">
                    {row === "translation" ? (
                      <Badge>{t(`about.mission1.rows.${row}.status`)}</Badge>
                    ) : (
                      t(`about.mission1.rows.${row}.status`)
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className={`${muted} text-xs`}>
          {t("about.mission1.tableNote")}{" "}
          <SmartLink to="/leaderboards">{t("sidebar.leaderboards")}</SmartLink>
        </p>
        <p className={muted}>
          {t("about.mission1.traditions")}{" "}
          <SmartLink to="#examiners">{t("about.mission1.tellUs")}</SmartLink>
        </p>
        <div className={softCard}>
          <h3 className={h3}>{t("about.mission1.readTitle")}</h3>
          <p className={muted}>{t("about.mission1.readBody")}</p>
        </div>
        <div className={card}>
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
            <h3 className={h3}>{t("about.mission1.judgedTitle")}</h3>
            <Badge>{t("about.planned")}</Badge>
          </div>
          <p className={muted}>{t("about.mission1.judgedBody")}</p>
        </div>
        <div>
          <SmartLink to="/find" className={buttons.primary}>
            {t("about.cta.find")}
          </SmartLink>
        </div>
      </Section>

      <Section eyebrow={t("about.mission2.eyebrow")} title={t("about.mission2.title")}>
        <p className={body}>{t("about.mission2.body")}</p>
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {GAP_STEPS.map((step, index) => (
            <li key={step} className={`${card} p-4`}>
              <span
                aria-hidden
                className={`font-display text-2xl font-extrabold ${index < 3 ? "text-primary-600 dark:text-primary-300" : "text-green-700 dark:text-green-400"}`}
              >
                {index + 1}
              </span>
              <h3 className={h3}>{t(`about.mission2.steps.${step}.title`)}</h3>
              <p className={muted}>{t(`about.mission2.steps.${step}.body`)}</p>
            </li>
          ))}
        </ol>
        <div className="grid gap-4 md:grid-cols-2">
          <div className={`${card} border-2 border-green-600 p-6 dark:border-green-500`}>
            <Eyebrow tone="good">{t("about.mission2.searchLabel")}</Eyebrow>
            <h3 className={`${h3} text-xl`}>{t("about.mission2.searchTitle")}</h3>
            <p className={muted}>{t("about.mission2.searchBody")}</p>
          </div>
          <div className={`${card} p-6`}>
            <Eyebrow tone="neutral">{t("about.mission2.trainLabel")}</Eyebrow>
            <h3 className={`${h3} text-xl`}>{t("about.mission2.trainTitle")}</h3>
            <p className={muted}>{t("about.mission2.trainBody")}</p>
          </div>
        </div>
        <div className={softCard}>
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
            <h3 className={h3}>{t("about.mission2.ownTitle")}</h3>
            <Badge>{t("about.planned")}</Badge>
          </div>
          <p className={muted}>{t("about.mission2.ownBody")}</p>
        </div>
        <div>
          <SmartLink to={DISCUSSIONS_URL} className={buttons.outline}>
            {t("about.mission2.tellGap")}
          </SmartLink>
        </div>
      </Section>

      <Section eyebrow={t("about.roles.eyebrow")} title={t("about.roles.title")}>
        <div
          id="examiners"
          className={`${card} scroll-mt-6 gap-4 border-2 border-primary-600 p-6 sm:p-8 dark:border-primary-400`}
        >
          <Eyebrow tone="lapis">{t("about.roles.examinersLabel")}</Eyebrow>
          <h3 className="font-display text-2xl font-extrabold">{t("about.roles.examinersTitle")}</h3>
          <p className={body}>{t("about.roles.examinersBody")}</p>
          <div className="grid gap-3 md:grid-cols-3">
            {(["step1", "step2", "step3"] as const).map((step) => (
              <div key={step} className="flex flex-col gap-1 rounded-xl bg-primary-50 p-4 dark:bg-primary-900/40">
                <span className="font-display text-lg font-extrabold text-primary-700 dark:text-primary-300">
                  {t(`about.roles.${step}.title`)}
                </span>
                <p className={muted}>{t(`about.roles.${step}.body`)}</p>
              </div>
            ))}
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            <div className="flex flex-col gap-2">
              <h4 className={`${h3} text-base`}>{t("about.roles.canDo")}</h4>
              <Bullets items={list("about.roles.canDoItems", ["papers", "judge", "write", "retest"])} />
            </div>
            <div className="flex flex-col gap-2">
              <h4 className={`${h3} text-base`}>{t("about.roles.rules")}</h4>
              <Bullets
                items={list("about.roles.rulesItems", [
                  "own",
                  "noJudge",
                  "private",
                  "permission",
                  "named",
                  "anonymous",
                  "credit",
                ])}
              />
            </div>
            <div className="flex flex-col gap-2">
              <h4 className={`${h3} text-base`}>{t("about.roles.impact")}</h4>
              <p className={muted}>{t("about.roles.impactBody")}</p>
            </div>
          </div>
          <p className={muted}>
            <SmartLink to="/partners">{t("about.roles.partnersNote")}</SmartLink>
          </p>
          <p className={muted}>{t("about.roles.today")}</p>
          <div className="flex flex-wrap gap-3">
            <SmartLink to={DISCUSSIONS_URL} className={buttons.primary}>
              {t("about.roles.become")}
            </SmartLink>
            <SmartLink to="/docs" className={buttons.outline}>
              {t("about.roles.howEvaluation")}
            </SmartLink>
          </div>
          <p className={`${muted} text-xs`}>{t("about.roles.contactNote")}</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {AUDIENCES.map(({ key, to }) => (
            <div key={key} id={key === "supporters" ? "support" : undefined} className={card}>
              <h3 className={h3}>{t(`about.roles.${key}.title`)}</h3>
              <p className={muted}>
                <b className="text-neutral-900 dark:text-neutral-100">{t("about.roles.whatYouDo")}</b>{" "}
                {t(`about.roles.${key}.do`)}
              </p>
              <p className={muted}>
                <b className="text-neutral-900 dark:text-neutral-100">{t("about.roles.yourImpact")}</b>{" "}
                {t(`about.roles.${key}.impact`)}
              </p>
              <SmartLink
                to={to}
                className={
                  key === "supporters"
                    ? "mt-auto font-semibold text-saffron-700 hover:underline dark:text-saffron-300"
                    : "mt-auto font-medium text-primary-700 hover:underline dark:text-primary-300"
                }
              >
                {t(`about.roles.${key}.link`)}
              </SmartLink>
            </div>
          ))}
        </div>
      </Section>

      <Section eyebrow={t("about.who.eyebrow")} title={t("about.who.title")}>
        <p className={body}>{t("about.who.body")}</p>
        <div className="grid gap-4 md:grid-cols-3">
          <div className={card}>
            <h3 className={h3}>{t("about.who.contributors")}</h3>
            <p className={muted}>{[...CONTRIBUTORS, "WeBuddhist"].join(" · ")}</p>
            <SmartLink to={GITHUB_URL} className="inline-flex items-center gap-1 text-xs font-medium text-primary-700 hover:underline dark:text-primary-300">
              {t("about.who.contributorsNote")}
            </SmartLink>
          </div>
          <div className={card}>
            <h3 className={h3}>{t("about.who.supporters")}</h3>
            <p className={muted}>{SUPPORTERS.join(" · ")}</p>
            <p className="text-xs text-neutral-600 dark:text-neutral-400">
              <SmartLink to="/support">{t("sidebar.support")}</SmartLink>
              {" · "}
              <SmartLink to="/partners">{t("sidebar.partners")}</SmartLink>
            </p>
          </div>
          <div className={card}>
            <h3 className={h3}>{t("about.who.daily")}</h3>
            <p className={muted}>{t("about.who.dailyBody")}</p>
            <p className="text-xs">
              <SmartLink to="/partners">{t("about.who.dailyNote")}</SmartLink>
            </p>
          </div>
        </div>
        <p className={muted}>
          <b className="text-neutral-900 dark:text-neutral-100">{t("about.who.contact")}</b>{" "}
          <SmartLink to={DISCUSSIONS_URL}>{t("about.who.discussions")}</SmartLink>
          {" · "}
          <SmartLink to={GITHUB_URL}>{t("about.who.github")}</SmartLink>
        </p>
      </Section>

      <Section id="faq" eyebrow={t("about.faq.eyebrow")} title={t("about.faq.title")}>
        <div className="grid gap-4 md:grid-cols-2">
          {FAQ.map((key) => (
            <div key={key} className={card}>
              <h3 className={h3}>{t(`about.faq.items.${key}.q`)}</h3>
              <p className={muted}>{t(`about.faq.items.${key}.a`)}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section eyebrow={t("about.status.eyebrow")}>
        <div className="grid gap-4 md:grid-cols-2">
          <div className={card}>
            <h3 className={`${h3} text-green-700 dark:text-green-400`}>{t("about.status.ready")}</h3>
            <Bullets
              items={list("about.status.readyItems", [
                "ranked",
                "dated",
                "studio",
                "judging",
                "resources",
                "languages",
              ])}
            />
          </div>
          <div className={card}>
            <h3 className={`${h3} text-saffron-700 dark:text-saffron-300`}>{t("about.status.planned")}</h3>
            <Bullets
              items={list("about.status.plannedItems", [
                "scholars",
                "translation",
                "value",
                "challenges",
                "gaps",
              ])}
            />
          </div>
        </div>
      </Section>
    </HeroPage>
  );
}
