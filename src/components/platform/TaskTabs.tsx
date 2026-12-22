import { useEffect, useState, type RefObject } from "react";
import { Link, type To } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AlignLeft, BookOpen, ChevronLeft, ChevronRight, Languages, LayoutGrid, Mic, ScanText, Scissors, Search, SpellCheck, type LucideIcon } from "lucide-react";
import { sameName, tabsOf } from "./presets";
import { taskLabel } from "./platformUtils";

const ICONS: Record<string, LucideIcon> = {
  question_answer: BookOpen,
  transcription: Mic,
  ocr: ScanText,
  translation: Languages,
  summarization: AlignLeft,
  text_correction: SpellCheck,
  segmentation: Scissors,
  search: Search,
};

const TAB = "flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-md px-3 text-sm font-medium hover:bg-neutral-100 hover:text-neutral-950 aria-[current=true]:bg-primary-100 aria-[current=true]:text-primary-800 dark:hover:bg-neutral-800 dark:hover:text-white dark:aria-[current=true]:bg-primary-950 dark:aria-[current=true]:text-primary-200";
const WITH = "text-neutral-800 dark:text-neutral-200";
const WITHOUT = "text-neutral-500 dark:text-neutral-400";
const ARROW = "absolute inset-y-0 z-10 flex w-11 items-center justify-center bg-(--bg) text-neutral-700 hover:text-primary-700 dark:text-neutral-300 dark:hover:text-primary-300";

/** One row with a tab for each kind of work. It moves sideways when it is wider than the screen. */
export function TaskTabs({ withResults, chosen, notHere, linkOf, notHereLink, row }: {
  /** The tasks with public results; undefined until they are known. */
  withResults?: string[];
  chosen: string[];
  /** "My task is not here" is chosen. */
  notHere: boolean;
  linkOf: (tasks: string[]) => To;
  notHereLink: To;
  row: RefObject<HTMLDivElement | null>;
}) {
  const { t, i18n } = useTranslation();
  const { first, empty } = tabsOf(withResults, chosen);
  const [more, setMore] = useState({ left: false, right: false });
  const measure = () => {
    const box = row.current;
    if (!box) return;
    const left = box.scrollLeft > 4;
    const right = box.scrollLeft + box.clientWidth < box.scrollWidth - 4;
    setMore((now) => (now.left === left && now.right === right ? now : { left, right }));
  };

  // The tab in use is in sight when the row is wider than the screen.
  const order = `${i18n.resolvedLanguage} ${notHere ? "not_here" : chosen.join()} ${first.join()} ${empty.join()}`;
  useEffect(() => {
    const box = row.current;
    const tab = box?.querySelector<HTMLElement>("[aria-current=true]");
    if (box && tab) box.scrollLeft = tab.offsetLeft - (box.clientWidth - tab.offsetWidth) / 2;
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- measure reads only the row
  }, [order]);

  const move = (way: 1 | -1) => row.current?.scrollBy({ left: way * row.current.clientWidth * 0.7, behavior: "smooth" });
  const tabOf = (task: string, tone: string) => {
    const Icon = ICONS[task];
    return (
      <Link key={task} to={linkOf([task])} aria-current={!notHere && chosen.map(sameName).includes(task)} className={`${TAB} ${tone}`}>
        {Icon && <Icon size={16} aria-hidden="true" />}
        {taskLabel(task)}
        {tone === WITHOUT && <span className="sr-only">({t("site.find.tabs.none")})</span>}
      </Link>
    );
  };
  return (
    // Edge to edge on phones.
    <nav aria-label={t("site.find.need")} className="relative mb-4 max-sm:-mx-4">
      {/* For the mouse and the finger; the keyboard goes from tab to tab. */}
      {more.left && <button type="button" tabIndex={-1} aria-hidden="true" onClick={() => move(-1)} className={`${ARROW} left-0`}><ChevronLeft size={20} /></button>}
      <div ref={row} onScroll={measure} className="relative flex scroll-mt-20 gap-1 overflow-x-auto [scrollbar-width:none] max-sm:px-4 [&::-webkit-scrollbar]:hidden">
        <Link to={linkOf([])} aria-current={!notHere && !chosen.length} className={`${TAB} ${WITH}`}>
          <LayoutGrid size={16} aria-hidden="true" />
          {t("site.find.overview")}
        </Link>
        {first.map((task) => tabOf(task, WITH))}
        {empty.length > 0 && <span aria-hidden="true" className="ml-2 flex shrink-0 items-center whitespace-nowrap border-l border-neutral-300 pl-4 pr-1 text-sm text-neutral-600 dark:border-neutral-600 dark:text-neutral-400">{t("site.find.tabs.noneYet")}</span>}
        {empty.map((task) => tabOf(task, WITHOUT))}
        <Link to={notHereLink} aria-current={notHere} className={`${TAB} ${WITH}`}>{t("site.find.notHere")}</Link>
      </div>
      {more.right && <button type="button" tabIndex={-1} aria-hidden="true" onClick={() => move(1)} className={`${ARROW} right-0`}><ChevronRight size={20} /></button>}
    </nav>
  );
}
