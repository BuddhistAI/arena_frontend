import type { ReactNode } from "react";
import { Layers, Lock, MessagesSquare } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import type { ArenaChallenge } from "../types/arenaChallenge";
import { arenaChallengeSummary } from "../utils/arena";

// Four banner tints, picked by the card's position so neighbours differ:
// sand, sage, rose and sky, each with its own accent for the label and icons.
export const TINTS = [
  { sky: "#FBF1E6", far: "#EBD9C6", near: "#D9BFA4", sun: "#E9A06B", accent: "#9C4A1F" },
  { sky: "#EAF3EE", far: "#CFE2D7", near: "#A9C9B7", sun: "#F2D38A", accent: "#2F6B4F" },
  { sky: "#FBEDEE", far: "#F0D3D6", near: "#E2B3B9", sun: "#F4C9A8", accent: "#9B3B4E" },
  { sky: "#ECF1F8", far: "#D3DEEC", near: "#B3C5DD", sun: "#F3D9A4", accent: "#2E4F86" },
] as const;

export type Tint = (typeof TINTS)[number];

// A quiet mountain landscape drawn in the card's tint: a sun, two ranges and
// a few birds. Decorative only.
export const Landscape = ({ tint }: { tint: Tint }) => (
  <svg
    aria-hidden
    viewBox="0 0 400 160"
    preserveAspectRatio="xMaxYMax slice"
    className="absolute inset-0 w-full h-full"
  >
    <rect width="400" height="160" fill={tint.sky} />
    <circle cx="300" cy="62" r="30" fill={tint.sun} opacity="0.75" />
    <path
      d="M150 160 L215 78 L250 110 L300 52 L345 96 L372 74 L400 98 L400 160 Z"
      fill={tint.far}
    />
    <path d="M210 160 L262 104 L292 128 L332 92 L376 132 L400 118 L400 160 Z" fill={tint.near} />
    <path
      d="M236 34 q4 -4 8 0 q4 -4 8 0 M262 24 q3 -3 6 0 q3 -3 6 0 M214 46 q3 -3 6 0 q3 -3 6 0"
      fill="none"
      stroke={tint.accent}
      strokeOpacity="0.45"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
  </svg>
);

interface ArenaChallengeGridProps {
  // Every Arena Challenge the user may battle in, Live and Closed.
  arenaChallenges: ArenaChallenge[];
  onStart?: (arenaChallengeId: string) => void;
  // Replaces each card's Start / Results button (e.g. an admin's "View
  // Battles"); given the Arena Challenge and its card's tint.
  renderAction?: (arenaChallenge: ArenaChallenge, tint: Tint) => ReactNode;
}

// Human Eval's landing page: one card per Arena Challenge, with how many
// preset questions it has, its description and how many Battles have been
// voted on. Live ones start an evaluation; Closed ones point to their results
// (or each card shows renderAction's control instead).
const ArenaChallengeGrid = ({ arenaChallenges, onStart, renderAction }: ArenaChallengeGridProps) => {
  const { t } = useTranslation();

  return (
    <ul className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {arenaChallenges.map((arenaChallenge, index) => {
        const tint = TINTS[index % TINTS.length];
        const live = arenaChallenge.status === "live";
        return (
          <li
            key={arenaChallenge.id}
            className="flex flex-col rounded-2xl overflow-hidden border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 shadow-sm"
          >
            <div className="relative h-36 sm:h-40">
              <Landscape tint={tint} />
              <div className="relative h-full flex flex-col justify-center px-6 sm:px-7">
                <p
                  className="flex items-center gap-1.5 text-xs font-semibold tracking-widest uppercase"
                  style={{ color: tint.accent }}
                >
                  <Layers aria-hidden className="w-4 h-4" />
                  {arenaChallenge.question_count > 0
                    ? t("arena.cards.questions", { count: arenaChallenge.question_count })
                    : t("arena.cards.ownQuestions", { context: arenaChallenge.type })}
                </p>
                <h3 className="mt-1 font-serif text-3xl sm:text-4xl text-neutral-900 leading-tight max-w-[70%]">
                  {arenaChallenge.name}
                </h3>
              </div>
            </div>
            <div className="flex flex-col flex-1 gap-5 px-6 sm:px-7 py-5">
              <div className="flex-1">
                <p className="text-neutral-700 dark:text-neutral-200">
                  {arenaChallenge.description || arenaChallengeSummary(arenaChallenge, t)}
                </p>
                {(arenaChallenge.access === "evaluators" || !live) && (
                  <p className="mt-2 flex flex-wrap gap-2 text-xs font-medium">
                    {arenaChallenge.access === "evaluators" && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300">
                        <Lock aria-hidden className="w-3 h-3" />
                        {t("arena.cards.assigned")}
                      </span>
                    )}
                    {!live && (
                      <span className="px-2 py-0.5 rounded-full bg-neutral-200 text-neutral-700 dark:bg-neutral-700 dark:text-neutral-300">
                        {t("arena.status.closed")}
                      </span>
                    )}
                  </p>
                )}
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-sm text-neutral-600 dark:text-neutral-300">
                  <MessagesSquare aria-hidden className="w-4 h-4" style={{ color: tint.accent }} />
                  {t("arena.cards.battles", { count: arenaChallenge.battle_count })}
                </span>
                {renderAction ? (
                  renderAction(arenaChallenge, tint)
                ) : live ? (
                  <button
                    type="button"
                    onClick={() => onStart?.(arenaChallenge.id)}
                    className="px-5 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-neutral-800"
                  >
                    {t("arena.cards.start")}
                  </button>
                ) : (
                  <Link
                    to="/leaderboards"
                    className="px-5 py-2.5 rounded-lg border border-neutral-300 dark:border-neutral-600 text-neutral-800 dark:text-neutral-100 text-sm font-semibold hover:bg-neutral-50 dark:hover:bg-neutral-700"
                  >
                    {t("arena.cards.results")}
                  </Link>
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
};

export default ArenaChallengeGrid;
