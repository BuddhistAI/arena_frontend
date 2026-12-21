import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { DISCUSSIONS_URL, FOOTER_LINKS, type FooterLinkItem } from "./navigation";

export function FooterLink({ link, className, onClick }: { link: FooterLinkItem; className: string; onClick?: () => void }) {
  const { t } = useTranslation();
  return link.external
    ? <a href={link.to} target="_blank" rel="noopener noreferrer" className={className} onClick={onClick}>{t(link.label)}</a>
    : <Link to={link.to} className={className} onClick={onClick}>{t(link.label)}</Link>;
}

/** The end of every page but the embedded ones and the grading screen. */
export default function SiteFooter() {
  const { t, i18n } = useTranslation();
  const machineTranslated = !(i18n.resolvedLanguage ?? i18n.language).startsWith("en");
  return (
    <footer className="mt-10 border-t border-neutral-200 bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-950">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
          <div className="flex items-center gap-2">
            <img src="/logo.png" alt="" width="400" height="400" className="size-9 object-contain dark:invert" />
            <p className="max-w-sm text-sm leading-6 text-neutral-600 dark:text-neutral-400">{t("site.footer.tagline")}</p>
          </div>
          <nav aria-label={t("site.footer.label")}>
            <ul className="flex flex-wrap gap-x-5 gap-y-1">
              {FOOTER_LINKS.map((link) => (
                <li key={link.label}>
                  <FooterLink link={link}
                    className="inline-flex min-h-11 items-center text-sm font-medium text-neutral-700 underline-offset-2 hover:text-primary-700 hover:underline dark:text-neutral-300 dark:hover:text-primary-300" />
                </li>
              ))}
            </ul>
          </nav>
        </div>
        {machineTranslated && (
          <p className="mt-5 text-xs leading-5 text-neutral-500 dark:text-neutral-400">
            {t("site.footer.translationNotice")}{" "}
            <a href={DISCUSSIONS_URL} target="_blank" rel="noopener noreferrer" className="font-medium text-primary-700 underline dark:text-primary-300">
              {t("site.footer.translationLink")}
            </a>
          </p>
        )}
      </div>
    </footer>
  );
}
