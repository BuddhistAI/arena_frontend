import { useEffect, type ReactNode } from "react";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";
import MarkdownText from "./MarkdownText";

// Tibetan script anywhere in the text: set it in the Tibetan typeface.
export const TIBETAN = /[ༀ-࿿]/;

// One full-screen response, closed with Escape, × or a click outside. Its
// children take the place of the plain output.
const ExpandedResponse = ({
  label,
  output,
  onClose,
  children,
}: {
  label: string;
  output: string;
  onClose: () => void;
  children?: ReactNode;
}) => {
  const { t } = useTranslation();
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/40 p-4"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className="w-full max-w-4xl max-h-[90dvh] flex flex-col rounded-2xl bg-white dark:bg-neutral-800 shadow-xl"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200 dark:border-neutral-700">
          <h2 className="font-serif text-xl text-neutral-900 dark:text-neutral-100">{label}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("arena.battlePage.close")}
            className="p-1 rounded-md text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        {children ?? (
          <div
            lang={TIBETAN.test(output) ? "bo" : undefined}
            className={`overflow-y-auto px-6 py-5 ${TIBETAN.test(output) ? "font-bo text-lg leading-loose" : ""}`}
          >
            <MarkdownText text={output} />
          </div>
        )}
      </div>
    </div>
  );
};

export default ExpandedResponse;
