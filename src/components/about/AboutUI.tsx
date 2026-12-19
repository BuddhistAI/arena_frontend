// Shared pieces of the About, Partners and Test sets pages.
import type { ReactNode } from "react";
import { ExternalLink } from "lucide-react";
import { Link } from "react-router-dom";
import { h2, link } from "./aboutStyles";

export function Eyebrow({
  children,
  tone = "saffron",
}: {
  children: ReactNode;
  tone?: "saffron" | "lapis" | "neutral" | "good" | "risk";
}) {
  const color = {
    saffron: "text-saffron-600 dark:text-saffron-400",
    lapis: "text-primary-700 dark:text-primary-300",
    neutral: "text-neutral-500 dark:text-neutral-400",
    good: "text-green-700 dark:text-green-400",
    risk: "text-red-700 dark:text-red-400",
  }[tone];
  return (
    <p className={`text-sm font-medium ${color}`}>
      {children}
    </p>
  );
}

export function Badge({
  children,
  tone = "planned",
}: {
  children: ReactNode;
  tone?: "planned" | "lapis" | "good" | "neutral";
}) {
  const color = {
    planned: "bg-saffron-100 text-saffron-800 dark:bg-saffron-900/60 dark:text-saffron-200",
    lapis: "bg-primary-100 text-primary-800 dark:bg-primary-900/60 dark:text-primary-200",
    good: "bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-200",
    neutral: "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200",
  }[tone];
  return (
    <span
      className={`inline-flex w-fit items-center whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-semibold ${color}`}
    >
      {children}
    </span>
  );
}

export function Section({
  id,
  eyebrow,
  title,
  children,
  first = false,
}: {
  id?: string;
  eyebrow?: ReactNode;
  title?: ReactNode;
  children?: ReactNode;
  first?: boolean;
}) {
  return (
    <section
      id={id}
      aria-labelledby={id && (title ?? eyebrow) ? `${id}-title` : undefined}
      className={`flex scroll-mt-6 flex-col gap-5 py-10 sm:py-12 ${first ? "" : "border-t border-neutral-200 dark:border-neutral-700"}`}
    >
      {/* The title says what the section is; a section without one uses its label as the heading. */}
      {(title ?? eyebrow) && (
        <h2 id={id ? `${id}-title` : undefined} className={h2}>
          {title ?? eyebrow}
        </h2>
      )}
      {children}
    </section>
  );
}

/** An internal route or an external https link, with the right element. */
export function SmartLink({
  to,
  className = link,
  children,
}: {
  to: string;
  className?: string;
  children: ReactNode;
}) {
  if (to.startsWith("/"))
    return (
      <Link to={to} className={className}>
        {children}
      </Link>
    );
  if (to.startsWith("#"))
    return (
      <a href={to} className={className}>
        {children}
      </a>
    );
  return (
    <a href={to} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
      <ExternalLink className="size-3.5 shrink-0 self-center" aria-hidden />
    </a>
  );
}

export function HeroPage({ children }: { children: ReactNode }) {
  return (
    <div className="page-frame mx-auto w-full max-w-5xl px-4 pb-16 pt-6 text-neutral-900 sm:px-6 lg:px-8 lg:pt-10 dark:text-neutral-100">
      {children}
    </div>
  );
}
