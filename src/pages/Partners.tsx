import { useTranslation } from "react-i18next";
import { Building2 } from "lucide-react";
import {
  Badge,
  Eyebrow,
  HeroPage,
  Section,
  SmartLink,
} from "../components/about/AboutUI";
import {
  DISCUSSIONS_URL,
  KNOWLEDGE_BASE_TEST_SETS_URL,
  buttons,
  card,
  h3,
  muted,
} from "../components/about/aboutStyles";
import { safeExternalUrl } from "../components/studio/formUtils";
import { PARTNERS, type Partner } from "../data/testSets";

const ROLE_TONE: Record<string, "lapis" | "good" | "planned" | "neutral"> = {
  papers: "lapis",
  examiners: "good",
  funding: "planned",
  data: "neutral",
  running: "neutral",
};

// Exam partners give papers or examiners. The others fund or run the work.
const isExamPartner = (partner: Partner) =>
  partner.roles.some((role) => role === "papers" || role === "examiners");

function PartnerCard({ partner }: { partner: Partner }) {
  const { t } = useTranslation();
  const url = safeExternalUrl(partner.url);
  const meta = [
    t(`partners.kinds.${partner.kind}`, { defaultValue: partner.kind }),
    partner.tradition,
    partner.country,
  ].filter(Boolean);
  return (
    <li className={`${card} gap-3`}>
      <div className="flex h-16 items-center">
        {partner.logo ? (
          <img
            src={partner.logo}
            alt={t("partners.list.logoAlt", { name: partner.name })}
            className="max-h-14 max-w-[220px] object-contain dark:rounded-md dark:bg-white dark:p-1.5"
            loading="lazy"
          />
        ) : (
          <span
            aria-hidden
            className="flex size-14 items-center justify-center rounded-xl bg-neutral-100 text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400"
          >
            <Building2 className="size-6" />
          </span>
        )}
      </div>
      <div>
        <h3 className={h3}>{partner.name}</h3>
        <p className="mt-0.5 text-sm text-neutral-600 dark:text-neutral-400">{meta.join(" · ")}</p>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {partner.roles.map((role) => (
          <Badge key={role} tone={ROLE_TONE[role] ?? "neutral"}>
            {t(`partners.roles.${role}`, { defaultValue: role })}
          </Badge>
        ))}
      </div>
      {(partner.about || partner.focus) && (
        <p className={muted}>{partner.about || partner.focus}</p>
      )}
      {url && (
        <p className="mt-auto text-sm">
          <SmartLink to={url}>{t("partners.list.website")}</SmartLink>
        </p>
      )}
    </li>
  );
}

export default function Partners() {
  const { t } = useTranslation();
  const exam = PARTNERS.filter(isExamPartner);
  const others = PARTNERS.filter((partner) => !isExamPartner(partner));
  return (
    <HeroPage>
      <header className="flex flex-col gap-5 pb-12 pt-4 sm:pt-8">
        <Eyebrow>{t("partners.title")}</Eyebrow>
        <h1 className="max-w-[18ch] font-display text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
          {t("partners.heading")}
        </h1>
        <p className="max-w-3xl text-lg leading-8 text-neutral-800 dark:text-neutral-200">
          {t("partners.intro")}
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <SmartLink to="#join" className={buttons.primary}>
            {t("partners.become")}
          </SmartLink>
          <SmartLink to="/about" className={buttons.outline}>
            {t("partners.about")}
          </SmartLink>
        </div>
      </header>

      <Section eyebrow={t("partners.what.eyebrow")}>
        <div className="sharp-grid md:grid-cols-2">
          <div className={`${card} p-6`}>
            <Badge tone="lapis">{t("partners.roles.papers")}</Badge>
            <h3 className={`${h3} text-xl`}>{t("partners.what.papersTitle")}</h3>
            <p className={muted}>{t("partners.what.papersBody")}</p>
          </div>
          <div className={`${card} p-6`}>
            <Badge tone="good">{t("partners.roles.examiners")}</Badge>
            <h3 className={`${h3} text-xl`}>{t("partners.what.examinersTitle")}</h3>
            <p className={muted}>{t("partners.what.examinersBody")}</p>
          </div>
        </div>
        <p className={muted}>{t("partners.what.other")}</p>
      </Section>

      <Section id="list" eyebrow={t("partners.list.eyebrow")}>
        <ul className="sharp-grid sm:grid-cols-2 lg:grid-cols-3">
          {others.map((partner) => (
            <PartnerCard key={partner.name} partner={partner} />
          ))}
        </ul>
        <h3 className={`${h3} mt-4 text-xl`}>{t("partners.list.examTitle")}</h3>
        {exam.length ? (
          <ul className="sharp-grid sm:grid-cols-2 lg:grid-cols-3">
            {exam.map((partner) => (
              <PartnerCard key={partner.name} partner={partner} />
            ))}
          </ul>
        ) : (
          <p className={`${muted} max-w-3xl rounded-xl border border-dashed border-neutral-300 p-5 dark:border-neutral-600`}>
            {t("partners.list.examEmpty")}
          </p>
        )}
        <p className="text-xs text-neutral-600 dark:text-neutral-400">
          {t("partners.list.source")}{" "}
          <SmartLink to={KNOWLEDGE_BASE_TEST_SETS_URL}>GitHub</SmartLink>
        </p>
      </Section>

      <Section id="fund" eyebrow={t("site.partners.fundEyebrow")} title={t("site.partners.fundTitle")}>
        <p className={`${muted} max-w-3xl`}>{t("site.partners.fundBody")}</p>
        <div>
          <SmartLink to={DISCUSSIONS_URL} className={buttons.outline}>
            {t("partners.join.button")}
          </SmartLink>
        </div>
      </Section>

      <Section id="join" eyebrow={t("partners.join.eyebrow")} title={t("partners.join.title")}>
        <ol className="sharp-grid sm:grid-cols-2 lg:grid-cols-4">
          {(["step1", "step2", "step3", "step4"] as const).map((step) => (
            <li key={step} className={`${card} p-4`}>
              <span className="font-display text-lg font-extrabold text-primary-700 dark:text-primary-300">
                {t(`partners.join.${step}.title`)}
              </span>
              <p className={muted}>{t(`partners.join.${step}.body`)}</p>
            </li>
          ))}
        </ol>
        <p className={muted}>{t("partners.join.note")}</p>
        <div className="flex flex-wrap gap-3">
          <SmartLink to="/evaluations/help" className={buttons.primary}>
            {t("partners.join.private")}
          </SmartLink>
          <SmartLink to={DISCUSSIONS_URL} className={buttons.outline}>
            {t("partners.join.button")}
          </SmartLink>
        </div>
      </Section>
    </HeroPage>
  );
}
