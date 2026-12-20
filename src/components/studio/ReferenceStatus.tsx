import { useTranslation } from "react-i18next";
import { ArrowRight, CircleAlert, CircleCheck } from "lucide-react";
import type { QuestionPreview } from "../../api/contributions";
import type { CaseKind } from "./formUtils";

// Under "With reference answers": where the reference answers go, and how
// many questions still lack one, with a way to get there.
export default function ReferenceStatus({ kind, preview, busy, onGo }: {
  kind: CaseKind;
  preview?: QuestionPreview;
  busy?: boolean;
  onGo: () => void;
}) {
  const { t } = useTranslation();
  if (busy) return null;
  const count = preview?.count ?? 0;
  const missing = count - (preview?.references ?? 0);
  const done = count > 0 && missing <= 0;
  return (
    <div
      role="status"
      className={`flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border px-3 py-2 text-sm ${
        done
          ? "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200"
          : "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
      }`}
    >
      {done ? <CircleCheck aria-hidden className="size-4 shrink-0" /> : <CircleAlert aria-hidden className="size-4 shrink-0" />}
      <span className="min-w-0 flex-1">
        {count === 0
          ? t("studioSetup.referenceAnswers.statusEmpty", { context: kind })
          : done
          ? t("studioSetup.referenceAnswers.statusDone", { context: kind, count })
          : t("studioSetup.referenceAnswers.statusMissing", { context: kind, count, missing })}
      </span>
      {!done && (
        <button type="button" onClick={onGo} className="inline-flex items-center gap-1 font-medium underline-offset-2 hover:underline">
          {t("studioSetup.referenceAnswers.goToInputs", { context: kind })}
          <ArrowRight aria-hidden className="size-3.5" />
        </button>
      )}
    </div>
  );
}
