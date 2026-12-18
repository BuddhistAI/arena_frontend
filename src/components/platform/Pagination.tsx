import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { platformStyles as s } from "./platformStyles";

// The first, last, current and neighbouring pages; null stands for a gap.
function pageButtons(page: number, pageCount: number): (number | null)[] {
  const shown = [...new Set([1, page - 1, page, page + 1, pageCount])]
    .filter((number) => number >= 1 && number <= pageCount)
    .sort((a, b) => a - b);
  return shown.flatMap((number, index) => {
    const skipped = index > 0 ? number - shown[index - 1] - 1 : 0;
    // A gap of one page shows that page: "…" would take the same room.
    if (skipped === 1) return [number - 1, number];
    return skipped > 1 ? [null, number] : [number];
  });
}

/** Previous, numbered and Next buttons; nothing when all fits on one page. */
export function Pagination({
  label,
  page,
  pageSize,
  total,
  onChange,
}: {
  label: string;
  page: number;
  pageSize: number;
  total: number;
  onChange: (page: number) => void;
}) {
  const { t } = useTranslation();
  const pageCount = Math.ceil(total / pageSize);
  if (pageCount <= 1) return null;
  const first = (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, total);
  return (
    <nav
      aria-label={label}
      className="mt-6 flex flex-wrap items-center justify-between gap-3"
    >
      <p className={s.muted}>
        {t("platform.pagination.showing", { first, last, total })}
      </p>
      <div className="flex flex-wrap items-center gap-0.5 sm:gap-1">
        <button
          type="button"
          className={`${s.textButton} !px-1.5 sm:!px-2.5`}
          disabled={page === 1}
          onClick={() => onChange(page - 1)}
          aria-label={t("platform.pagination.previousPage")}
        >
          <ChevronLeft size={16} aria-hidden="true" />
          <span className="hidden sm:inline">{t("platform.pagination.previous")}</span>
        </button>
        {pageButtons(page, pageCount).map((number, index) =>
          number === null ? (
            <span
              key={`gap-${index}`}
              className="px-1 text-neutral-500"
              aria-hidden="true"
            >
              …
            </span>
          ) : (
            <button
              key={number}
              type="button"
              className={`${number === page ? s.primaryButton : s.textButton} min-w-9 !px-2 sm:min-w-10`}
              aria-label={t("platform.pagination.page", { number })}
              aria-current={number === page ? "page" : undefined}
              onClick={() => onChange(number)}
            >
              {number}
            </button>
          ),
        )}
        <button
          type="button"
          className={`${s.textButton} !px-1.5 sm:!px-2.5`}
          disabled={page === pageCount}
          onClick={() => onChange(page + 1)}
          aria-label={t("platform.pagination.nextPage")}
        >
          <span className="hidden sm:inline">{t("platform.pagination.next")}</span>
          <ChevronRight size={16} aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
