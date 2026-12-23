import { useEffect, useRef } from "react";
import { ui } from "../components/ui/styles";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, BookOpen } from "lucide-react";
import { Trans, useTranslation } from "react-i18next";
import DocsMarkdown from "../components/docs/DocsMarkdown";
import CopyText from "../components/docs/CopyText";
import ScorerCards from "../components/docs/ScorerCards";
import ReferenceDocs from "../components/docs/ReferenceDocs";
import terminology from "../content/docs/terminology.md?raw";
import community from "../content/docs/community.md?raw";
import overview from "../content/docs/overview.md?raw";
import benchmarkPrompt from "../content/docs/create-a-benchmark-prompt.md?raw";
import createABenchmark from "../content/docs/create-a-benchmark.md?raw";
import benchmarkForAi from "../content/docs/create-a-benchmark-ai.md?raw";
import skillPrompt from "../content/docs/improve-a-skill-prompt.md?raw";
import improveASkill from "../content/docs/improve-a-skill.md?raw";
import skillForAi from "../content/docs/improve-a-skill-ai.md?raw";
import scoring from "../content/docs/scoring.md?raw";
import scoringExamples from "../content/docs/scoring-examples.md?raw";
import evaluationGuide from "../content/docs/evaluation-guide.md?raw";
import platform from "../content/docs/platform.md?raw";
import challenges from "../content/docs/challenges.md?raw";
import submitting from "../content/docs/submitting.md?raw";
import scorersIntro from "../content/docs/scorers-intro.md?raw";
import scorersLocal from "../content/docs/scorers-local.md?raw";
import creatingAChallenge from "../content/docs/creating-a-challenge.md?raw";
import arena from "../content/docs/arena.md?raw";
import api from "../content/docs/api.md?raw";
import constitution from "../../docs/product-constitution.md?raw";
import { constitutionBody, docSections, type DocSectionId } from "../content/docs/sections";

import { API_BASE_URL as SERVER_URL } from "../api/base";

const sections = docSections;

/** A section people give to their own AI: the text to copy, the full
 * instructions for an AI that cannot open links, and the page for people. */
function ForYourAi({ prompt, instructions, page }: { prompt: string; instructions: string; page: string }) {
  return (
    <>
      <p className="mb-3 leading-relaxed text-neutral-700 dark:text-neutral-300"><Trans i18nKey="docsPage.forYourAi.give" /></p>
      <CopyText text={prompt.trim()} label="docsPage.forYourAi.copy" shown />
      <details className="mt-4 rounded-lg border border-neutral-200 p-4 dark:border-neutral-700">
        <summary className="cursor-pointer font-medium text-primary-700 dark:text-primary-300">
          <Trans i18nKey="docsPage.forYourAi.instructions" />
        </summary>
        <div className="mt-4"><CopyText text={instructions.trim()} label="docsPage.forYourAi.copyInstructions" /></div>
        <div className="mt-5"><DocsMarkdown text={instructions} /></div>
      </details>
      <div className="mt-8"><DocsMarkdown text={page} /></div>
    </>
  );
}

const sectionBodies: Record<DocSectionId, React.ReactNode> = {
  overview: <DocsMarkdown text={overview} />,
  community: <DocsMarkdown text={community} />,
  terminology: <DocsMarkdown text={terminology} />,
  "create-a-benchmark": <ForYourAi prompt={benchmarkPrompt} instructions={benchmarkForAi} page={createABenchmark} />,
  "improve-a-skill": <ForYourAi prompt={skillPrompt} instructions={skillForAi} page={improveASkill} />,
  scoring: (
    <>
      <DocsMarkdown text={scoring} />
      <details className="mt-5 rounded-lg border border-neutral-200 p-4 dark:border-neutral-700">
        <summary className="cursor-pointer font-medium text-primary-700 dark:text-primary-300">
          <Trans i18nKey="docsPage.scoringDetails" />
        </summary>
        <div className="mt-5">
          <DocsMarkdown text={scoringExamples} />
        </div>
      </details>
    </>
  ),
  "evaluation-guide": <DocsMarkdown text={evaluationGuide} />,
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
  "product-constitution": <DocsMarkdown text={constitutionBody(constitution)} />,
  reference: <ReferenceDocs />,
};

// How BuddhistAI works: public, one page. It shows one section at a time; the
// address after the # names it, so old links still open their section.
const Docs = () => {
  const { t } = useTranslation();
  const { hash } = useLocation();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const wanted = hash.slice(1) || (params.has("article") ? "reference" : "");
  const index = Math.max(0, sections.findIndex(({ id }) => id === wanted));
  const section = sections[index];
  const next = sections[index + 1];
  const title = useRef<HTMLHeadingElement>(null);
  const shown = useRef(section.id);
  // Another section starts at its top, also for keyboards and screen readers.
  useEffect(() => {
    if (shown.current === section.id) return;
    shown.current = section.id;
    // Not away from the list of sections: arrow keys go through it.
    if (!(document.activeElement instanceof HTMLSelectElement)) title.current?.focus({ preventScroll: true });
    if (!hash) document.getElementById("main-content")?.scrollTo?.({ top: 0 });
  }, [section.id, hash]);

  return (
    <div className="page-frame max-w-6xl mx-auto px-4 py-3 sm:p-6">
      <div className="flex items-center gap-3 mb-2">
        <BookOpen className="w-8 h-8 text-primary-600 dark:text-primary-400" />
        <h1 className={`${ui.h1}`}>{t("docsPage.title")}</h1>
      </div>
      <select className="my-4 w-full rounded-lg border border-neutral-300 bg-white p-3 dark:border-neutral-700 dark:bg-neutral-900 lg:hidden"
        aria-label={t("docsPage.jumpToSection")} value={section.id}
        onChange={event => navigate({ hash: event.target.value })}>
        {sections.map(({ id, titleKey }) => <option value={id} key={id}>{t(titleKey)}</option>)}
      </select>

      <div className="lg:grid lg:grid-cols-[12rem_1fr] lg:gap-10">
        <nav aria-label={t("docsPage.sectionsNav")} className="hidden lg:block">
          <ul className="flex flex-wrap gap-2 lg:sticky lg:top-6 lg:flex-col lg:gap-0.5">
            {sections.map(({ id, titleKey }) => (
              <li key={id}>
                <Link
                  to={{ hash: id }}
                  aria-current={section.id === id ? "true" : undefined}
                  className={`block rounded-md px-3 py-1.5 text-sm transition-colors ${
                    section.id === id
                      ? "bg-primary-50 dark:bg-primary-900/20 font-medium text-primary-600 dark:text-primary-400"
                      : "text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-800 dark:hover:text-neutral-200"
                  }`}
                >
                  {t(titleKey)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="min-w-0">
          <section key={section.id} id={section.id} aria-labelledby="docs-section-title" className="scroll-mt-6">
            <h2 ref={title} tabIndex={-1} id="docs-section-title" className="outline-none mb-4 border-b border-neutral-200 dark:border-neutral-700 pb-2 text-2xl font-semibold text-neutral-800 dark:text-neutral-100">
              {t(section.titleKey)}
            </h2>
            {sectionBodies[section.id]}
          </section>
          {next && (
            <Link to={{ hash: next.id }} className="mt-10 inline-flex min-h-11 items-center gap-2 font-medium text-primary-700 hover:underline dark:text-primary-300">
              {t("site.steps.next", { name: t(next.titleKey) })}<ArrowRight className="size-4" aria-hidden />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};

export default Docs;
