import { useState } from "react";
import { Plus } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import ArenaAdminLayout from "../components/ArenaAdminLayout";
import ArenaPromptInput from "../components/ArenaPromptInput";
import ArenaTryPrompt from "../components/ArenaTryPrompt";
import type { PromptHandoff } from "../components/ArenaChallengeCreateForm";
import type { PromptSource, SkillPreview } from "../types/arenaChallenge";
import { promptOf } from "../utils/arena";
import { cardClass } from "../components/arenaClasses";

const labelClass = "block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2";

// Admin page that only tries a prompt: write one or import a skill, run it on
// any model with sample text, and when it works, take it to the New Arena
// Challenge page. Nothing is stored here.
const AdminArenaTryPrompt = () => {
  const { t } = useTranslation();
  const handoff = (useLocation().state as PromptHandoff | null) ?? null;
  const [source, setSource] = useState<PromptSource>(handoff?.source ?? "write");
  const [written, setWritten] = useState(handoff?.prompt ?? "");
  const [skill, setSkill] = useState<SkillPreview | null>(handoff?.skill ?? null);
  const prompt = promptOf(source, written, skill);

  return (
    <ArenaAdminLayout title={t("arenaAdmin.pages.tryPrompt")} subtitle={t("arenaAdmin.tryPromptSubtitle")}>
      <section className={`${cardClass} space-y-2`}>
        <p className={labelClass}>{t("arenaAdmin.prompt")}</p>
        <ArenaPromptInput
          id="try-prompt-text"
          source={source}
          onSourceChange={setSource}
          written={written}
          onWrittenChange={setWritten}
          skill={skill}
          onSkillChange={setSkill}
        />
      </section>

      <section className={cardClass}>
        <ArenaTryPrompt prompt={prompt} />
      </section>

      {prompt.trim() !== "" && (
        <Link
          to="/admin/arena-challenges/new"
          state={{ source, prompt: written, skill } satisfies PromptHandoff}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" aria-hidden />
          {t("arenaAdmin.createWithThisPrompt")}
        </Link>
      )}
    </ArenaAdminLayout>
  );
};

export default AdminArenaTryPrompt;
