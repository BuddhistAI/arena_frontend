import type { MouseEvent } from "react";
import { Link, type To } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowRight } from "lucide-react";
import type { Evaluation } from "../../types/platform";
import { platformLanguageName } from "./platformUtils";
import { resultLanguage } from "./rankings";
import { languagesInAddress } from "./taskRanking";

/** Links to other languages, before one link to all of them. */
const MOST_LINKS = 3;

/** For a kind of work without results in the chosen language: that it has
 *  none, and where the others are. Their numbers are not shown here: they
 *  would look like results in the chosen language. */
export function OtherLanguages({ message, tests, linkOf, onOpen }: {
  message: string;
  /** All tests of the kind of work, the closest to the choice first. */
  tests: Evaluation[];
  /** Without a test: all languages. */
  linkOf: (test?: Evaluation) => To;
  onOpen: (event: MouseEvent) => void;
}) {
  const { t } = useTranslation();
  const label = (test: Evaluation) => {
    const code = resultLanguage(test);
    const from = test.task === "translation" ? test.input_language ?? "" : "";
    const names = { language: platformLanguageName(code), from: platformLanguageName(from) };
    if (!code && !from) return t("site.find.columns.unstated");
    if (test.task !== "translation") return t("site.find.columns.see", names);
    return t(`site.find.results.${!code ? "from" : from ? "pair" : "into"}`, names);
  };
  // One link for each language; results that state none come last.
  const languagesOf = (test: Evaluation) => JSON.stringify(languagesInAddress(test)).toLowerCase();
  const byLanguages = tests.filter((test, index) => tests.findIndex((other) => languagesOf(other) === languagesOf(test)) === index);
  const stated = (test: Evaluation) => languagesInAddress(test).some(([, code]) => code);
  const links = [...byLanguages.filter(stated), ...byLanguages.filter((test) => !stated(test))];
  const few = links.length > MOST_LINKS + 1 ? links.slice(0, MOST_LINKS) : links;
  const link = (key: string, to: To, text: string) => (
    <li key={key}>
      <Link to={to} onClick={onOpen} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-primary-700 underline-offset-2 hover:underline dark:text-primary-300">
        {text}<ArrowRight size={16} aria-hidden="true" className="shrink-0" />
      </Link>
    </li>
  );
  return (
    <>
      <p className="text-sm leading-6 text-neutral-700 [&:lang(bo)]:leading-8 dark:text-neutral-300">{message}</p>
      <ul className="mt-1">
        {few.map((test) => link(test.id, linkOf(test), label(test)))}
        {few.length < links.length && link("all", linkOf(), t("site.find.results.all"))}
      </ul>
    </>
  );
}
