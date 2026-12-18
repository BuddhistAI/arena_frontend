import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { BookOpen } from "lucide-react";
import { useTranslation } from "react-i18next";
import DocsMarkdown from "../components/docs/DocsMarkdown";
import ScorerCards from "../components/docs/ScorerCards";
import { useScorers } from "../hooks/useChallenges";
import overview from "../content/docs/overview.md?raw";
import platform from "../content/docs/platform.md?raw";
import challenges from "../content/docs/challenges.md?raw";
import submitting from "../content/docs/submitting.md?raw";
import scorersIntro from "../content/docs/scorers-intro.md?raw";
import scorersLocal from "../content/docs/scorers-local.md?raw";
import creatingAChallenge from "../content/docs/creating-a-challenge.md?raw";
import arena from "../content/docs/arena.md?raw";
import api from "../content/docs/api.md?raw";

import { API_BASE_URL as SERVER_URL } from "../api/base";

// Section ids are part of the docs' public links (e.g. /docs#scorers): keep them stable.
const sections = [
  { id: "overview", titleKey: "docsPage.sections.overview" },
  { id: "platform", titleKey: "docsPage.sections.platform" },
  { id: "challenges", titleKey: "docsPage.sections.challenges" },
  { id: "submitting", titleKey: "docsPage.sections.submitting" },
  { id: "scorers", titleKey: "docsPage.sections.scorers" },
  { id: "creating-a-challenge", titleKey: "docsPage.sections.creatingAChallenge" },
  { id: "arena", titleKey: "docsPage.sections.arena" },
  { id: "api", titleKey: "docsPage.sections.api" },
] as const;

type SectionId = (typeof sections)[number]["id"];

const sectionBodies: Record<SectionId, React.ReactNode> = {
  overview: <DocsMarkdown text={overview} />,
  platform: <DocsMarkdown text={platform} />,
  challenges: <DocsMarkdown text={challenges} />,
  submitting: <DocsMarkdown text={submitting} />,
  scorers: (
    <>
      <DocsMarkdown text={scorersIntro} />
      <div className="my-6">
        <ScorerCards />
      </div>
      <DocsMarkdown text={scorersLocal} />
    </>
  ),
  "creating-a-challenge": <DocsMarkdown text={creatingAChallenge} />,
  arena: <DocsMarkdown text={arena} />,
  api: <DocsMarkdown text={api.replaceAll("{{SERVER_URL}}", SERVER_URL)} />,
};

// How BuddhistAI Arena works: public, one page, one anchor per section.
const Docs = () => {
  const { t } = useTranslation();
  const { hash } = useLocation();
  const navigate = useNavigate();
  const [activeId, setActiveId] = useState<string>(hash.slice(1) || sections[0].id);
  // The Scorer cards load after the page, pushing later sections down, so
  // scroll to the linked section again once they have settled.
  const { isFetched: scorersSettled } = useScorers();

  useEffect(() => {
    if (!hash) return;
    setActiveId(hash.slice(1));
    document.getElementById(hash.slice(1))?.scrollIntoView({ block: "start" });
  }, [hash, scorersSettled]);

  // Highlight the section being read: the first one crossing the top third of the screen.
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting);
        if (visible.length > 0) setActiveId(visible[0].target.id);
      },
      { rootMargin: "0px 0px -66% 0px" },
    );
    sections.forEach(({ id }) => {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    });
    return () => observer.disconnect();
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-4 py-3 sm:p-6">
      <div className="flex items-center gap-3 mb-2">
        <BookOpen className="w-8 h-8 text-primary-600 dark:text-primary-400" />
        <h1 className="text-3xl font-bold text-neutral-700 dark:text-neutral-100">{t("docsPage.title")}</h1>
      </div>
      <select className="my-4 w-full rounded-lg border border-neutral-300 bg-white p-3 dark:border-neutral-700 dark:bg-neutral-900 lg:hidden"
        aria-label={t("docsPage.jumpToSection")} value={activeId}
        onChange={event => navigate({ hash: event.target.value })}>
        {sections.map(section => <option value={section.id} key={section.id}>{t(section.titleKey)}</option>)}
      </select>

      <div className="lg:grid lg:grid-cols-[12rem_1fr] lg:gap-10">
        <nav aria-label={t("docsPage.sectionsNav")} className="hidden lg:block">
          <ul className="flex flex-wrap gap-2 lg:sticky lg:top-6 lg:flex-col lg:gap-0.5">
            {sections.map((section) => (
              <li key={section.id}>
                <Link
                  to={{ hash: section.id }}
                  className={`block rounded-md px-3 py-1.5 text-sm transition-colors ${
                    activeId === section.id
                      ? "bg-primary-50 dark:bg-primary-900/20 font-medium text-primary-600 dark:text-primary-400"
                      : "text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-800 dark:hover:text-neutral-200"
                  }`}
                >
                  {t(section.titleKey)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="min-w-0 space-y-12">
          {sections.map((section) => (
            <section key={section.id} id={section.id} className="scroll-mt-6">
              <h2 className="mb-4 border-b border-neutral-200 dark:border-neutral-700 pb-2 text-2xl font-semibold text-neutral-800 dark:text-neutral-100">
                {t(section.titleKey)}
              </h2>
              {sectionBodies[section.id]}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Docs;
