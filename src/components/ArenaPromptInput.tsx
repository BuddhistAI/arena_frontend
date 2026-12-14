import { useTranslation } from "react-i18next";
import ArenaSkillImport from "./ArenaSkillImport";
import type { ArenaChallengeType, PromptSource, SkillPreview } from "../types/arenaChallenge";

const inputClass =
  "w-full px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg bg-white dark:bg-neutral-700 text-neutral-700 dark:text-neutral-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent";
const pickClass =
  "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer focus-within:ring-2 focus-within:ring-blue-500";

const PROMPT_SOURCES: PromptSource[] = ["write", "skill"];

interface ArenaPromptInputProps {
  // Names the radio group, so two inputs on one page stay apart.
  id: string;
  source: PromptSource;
  onSourceChange: (source: PromptSource) => void;
  written: string;
  onWrittenChange: (prompt: string) => void;
  skill: SkillPreview | null;
  onSkillChange: (skill: SkillPreview | null) => void;
  // Picks the placeholder's example: translation or question answering.
  context?: ArenaChallengeType;
}

// Write an Arena Prompt, or import one from a skill on GitHub. Used by the
// New Arena Challenge page and the Try prompt page.
const ArenaPromptInput = ({
  id,
  source,
  onSourceChange,
  written,
  onWrittenChange,
  skill,
  onSkillChange,
  context = "translation",
}: ArenaPromptInputProps) => {
  const { t } = useTranslation();
  return (
    <div className="space-y-3">
      <div role="radiogroup" aria-label={t("arenaAdmin.prompt")} className="flex flex-wrap gap-2">
        {PROMPT_SOURCES.map((option) => (
          <label
            key={option}
            className={
              source === option
                ? `${pickClass} border-blue-600 bg-blue-600 text-white`
                : `${pickClass} border-neutral-300 dark:border-neutral-600 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-700`
            }
          >
            <input
              type="radio"
              name={`${id}-source`}
              value={option}
              checked={source === option}
              onChange={() => onSourceChange(option)}
              className="sr-only"
            />
            {t(`arenaAdmin.promptSources.${option}`)}
          </label>
        ))}
      </div>
      {source === "write" ? (
        <textarea
          id={id}
          aria-label={t("arenaAdmin.prompt")}
          value={written}
          onChange={(e) => onWrittenChange(e.target.value)}
          rows={6}
          placeholder={t("arenaAdmin.promptPlaceholder", { context })}
          className={`${inputClass} font-mono text-sm`}
        />
      ) : (
        <ArenaSkillImport skill={skill} onChange={onSkillChange} />
      )}
    </div>
  );
};

export default ArenaPromptInput;
